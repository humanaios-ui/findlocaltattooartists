#!/usr/bin/env bash
# Synthetic-only PostgreSQL 17 backup / restore / migration rehearsal.
# Never connects to FTLA or any other existing server; no published port or network.
# Requires Docker and a locally present, reviewed postgres:17 image.
set -euo pipefail
umask 077
cd "$(git rev-parse --show-toplevel)"
unset DATABASE_URL PGHOST PGPORT PGUSER PGPASSWORD PGSERVICE PGSERVICEFILE PGDATABASE PGPASSFILE
candidate=supabase/migrations/20261206160000_beta_invites.sql
test "$(git hash-object "$candidate")" = b876ea8f277162e689578a4b09110cbbaca52be2
test "$(git hash-object supabase/tests/stubs.sql)" = fb29ac20c304a6320c15f140fdbf5ba13350c47a
command -v docker >/dev/null
docker image inspect postgres:17 >/dev/null
tmp="$(mktemp -d)"
cid=""
cleanup() {
  if [ -n "$cid" ]; then docker rm -f "$cid" >/dev/null 2>&1 || true; fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
start="$(date +%s)"
cid="$(docker run --rm -d --pull=never --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17)"
docker image inspect postgres:17 --format 'image={{.Id}} digests={{json .RepoDigests}}'
echo "source_head=$(git rev-parse HEAD)"
ready=0
for i in $(seq 1 45); do
  if docker exec "$cid" pg_isready -h 127.0.0.1 -U postgres -d postgres >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
test "$ready" = 1
run() { docker exec -i "$cid" psql -X -qAt -v ON_ERROR_STOP=1 -U postgres -d "$1"; }
docker exec "$cid" createdb -U postgres flta_baseline
run flta_baseline < supabase/tests/stubs.sql
run flta_baseline <<'SQL'
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
SQL
shopt -s nullglob
files=(supabase/migrations/*.sql)
test "${#files[@]}" -gt 1
for f in "${files[@]}"; do
  [ "$f" = "$candidate" ] && continue
  # Do not silently admit a newer migration into the pre-upgrade baseline.
  [[ "$(basename "$f")" < "$(basename "$candidate")" ]] || exit 1
  echo "baseline_file=$f blob=$(git hash-object "$f")"
  run flta_baseline < "$f"
done
# Synthetic replica of the observed shape, not a copy of real user data.
run flta_baseline <<'SQL'
insert into auth.users(id,email) values ('00000000-0000-4000-8000-000000000001','operator@example.invalid');
insert into public.user_roles(user_id,role) values
('00000000-0000-4000-8000-000000000001','admin'),
('00000000-0000-4000-8000-000000000001','artist');
insert into public.artists(user_id,email,age_acknowledged_at,image_rights_acknowledged_at)
values ('00000000-0000-4000-8000-000000000001','operator@example.invalid',now(),now());
SQL
snapshot() {
  local db="$1" target="$2" t
  : > "$target"
  for t in auth.users public.user_roles public.artists public.cities public.city_zips public.styles public.listings public.listing_styles public.portfolio_images public.booking_requests public.reports storage.buckets storage.objects; do
    printf '%s\n' "select '$t',count(*),md5(coalesce(string_agg(to_jsonb(x)::text,E'\\n' order by to_jsonb(x)::text),'')) from $t x;" | run "$db" >> "$target"
  done
  run "$db" >> "$target" <<'SQL'
select schemaname,tablename,policyname,roles,cmd,qual,with_check from pg_policies where schemaname in ('public','storage') order by schemaname,tablename,policyname;
select has_table_privilege('authenticated','public.artists','INSERT'),has_table_privilege('anon','public.listings','SELECT'),to_regclass('public.beta_invites') is null;
SQL
}
schema() {
  docker exec "$cid" pg_dump -U postgres --schema-only --no-owner "$1" | sed '/^\\restrict /d; /^\\unrestrict /d'
}
snapshot flta_baseline "$tmp/before.txt"
schema flta_baseline > "$tmp/schema-before.sql"
docker exec "$cid" pg_dump -U postgres -Fc flta_baseline > "$tmp/baseline.dump"
test -s "$tmp/baseline.dump"
sha256sum "$tmp/baseline.dump" | awk '{print "synthetic_dump_sha256=" $1}'
restore() {
  docker exec "$cid" createdb -U postgres -T template0 "$1"
  docker exec -i "$cid" pg_restore -U postgres --exit-on-error --single-transaction -d "$1" < "$tmp/baseline.dump"
  snapshot "$1" "$tmp/$1.txt"
  schema "$1" > "$tmp/$1-schema.sql"
  cmp "$tmp/before.txt" "$tmp/$1.txt"
  cmp "$tmp/schema-before.sql" "$tmp/$1-schema.sql"
}
restore flta_upgrade
echo "PASS synthetic baseline restore: data fingerprints, policies, grants, schema"
docker exec -i "$cid" psql -X -qAt --single-transaction -v ON_ERROR_STOP=1 -U postgres -d flta_upgrade < "$candidate"
run flta_upgrade <<'SQL'
do $$
begin
  if (select count(*) from auth.users) <> 1 or
     (select count(*) from public.user_roles) <> 2 or
     (select count(*) from public.artists) <> 1 then raise exception 'baseline changed'; end if;
  if to_regclass('public.beta_invites') is null then raise exception 'invite table absent'; end if;
  if not (select relrowsecurity from pg_class where oid='public.beta_invites'::regclass) then raise exception 'invite RLS absent'; end if;
  if has_table_privilege('authenticated','public.artists','INSERT') then raise exception 'old artist insert survives'; end if;
  if has_table_privilege('anon','public.beta_invites','SELECT') or has_table_privilege('authenticated','public.beta_invites','SELECT') then raise exception 'invite data readable'; end if;
  if has_function_privilege('anon','public.complete_artist_signup(uuid,text,uuid,uuid,integer)','EXECUTE') or
     has_function_privilege('authenticated','public.complete_artist_signup(uuid,text,uuid,uuid,integer)','EXECUTE') or
     not has_function_privilege('service_role','public.complete_artist_signup(uuid,text,uuid,uuid,integer)','EXECUTE') then raise exception 'signup privilege mismatch'; end if;
end $$;
insert into auth.users(id,email) values ('00000000-0000-4000-8000-000000000002','artist@example.invalid');
set role service_role;
select id as invite_id from public.create_beta_invite(repeat('a',64),'artist@example.invalid','artist','phoenix','',now()+interval '7 days',null,10) \gset
select claim_nonce as nonce from public.claim_beta_invite(repeat('a',64),'artist@example.invalid',600) \gset
select public.complete_artist_signup('00000000-0000-4000-8000-000000000002','artist@example.invalid',:'invite_id',:'nonce',600) as artist_id \gset
reset role;
do $$
begin
 if (select count(*) from public.user_roles where user_id='00000000-0000-4000-8000-000000000002' and role='artist') <> 1 or
    (select count(*) from public.artists where user_id='00000000-0000-4000-8000-000000000002' and invited_city_slug='phoenix') <> 1 or
    (select count(*) from public.beta_invites where redeemed_by='00000000-0000-4000-8000-000000000002') <> 1 then raise exception 'synthetic admission mismatch'; end if;
end $$;
SQL
echo "PASS candidate upgrade preserved fixture and admitted separate artist"
restore flta_rollback
snapshot flta_baseline "$tmp/baseline-after.txt"
cmp "$tmp/before.txt" "$tmp/baseline-after.txt"
echo "PASS independent rollback restore; original synthetic source unchanged"
echo "elapsed_seconds=$(($(date +%s)-start))"
echo "scope=synthetic_postgres_stubs; actual_FTLA_backup=NOT_RUN; real_Supabase_restore=NOT_RUN; authority_effect=NONE"
