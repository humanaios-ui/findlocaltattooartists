-- DRAFT ONLY. Apply only in an independently approved isolated synthetic staging project.
-- Depends on the existing FLTA public.is_admin() and auth.users contracts.
begin;
create table public.ibi_researchers (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.ibi_researchers enable row level security;
revoke all on public.ibi_researchers from public, anon, authenticated;
grant select on public.ibi_researchers to authenticated;
create policy ibi_member_read on public.ibi_researchers for select to authenticated
 using (user_id = (select auth.uid()) and (select public.is_admin()));
create function public.ibi_valid_object(obj jsonb, keys text[], required_keys text[])
returns boolean language plpgsql immutable security invoker set search_path = pg_catalog as $$
declare k text;
begin
 if jsonb_typeof(obj) is distinct from 'object' then return false; end if;
 if (select count(*) from jsonb_object_keys(obj)) <> cardinality(keys) then return false; end if;
 foreach k in array keys loop
  if not (obj ? k) or jsonb_typeof(obj->k) is distinct from 'string'
     or length(obj->>k)>1000 then return false; end if;
 end loop;
 foreach k in array required_keys loop
  if coalesce(btrim(obj->>k),'')='' then return false; end if;
 end loop;
 return true;
end $$;
revoke all on function public.ibi_valid_object(jsonb,text[],text[]) from public, anon;
grant execute on function public.ibi_valid_object(jsonb,text[],text[]) to authenticated;
create table public.ibi_report_revisions (
 owner_id uuid not null references auth.users(id) on delete cascade,
 shop_id text not null check (shop_id in ('HH','AH','FH','BE','TZ','AP','LB')),
 revision integer not null check(revision between 1 and 1000),
 answers jsonb not null check(public.ibi_valid_object(answers,
 array['Identity','Location','People','Capabilities','Rights','Demand','Operations','Resources','Economics','Compliance','Relationships','Outcomes'],array[]::text[])),
 wwnl jsonb not null check(public.ibi_valid_object(wwnl,
 array['question','reason','source','response','next'],array['question','reason','source','next'])),
 created_at timestamptz not null default clock_timestamp(),
 primary key(owner_id,shop_id,revision)
);
alter table public.ibi_report_revisions enable row level security;
revoke all on public.ibi_report_revisions from public, anon, authenticated;
grant select on public.ibi_report_revisions to authenticated;
grant insert(owner_id,shop_id,revision,answers,wwnl) on public.ibi_report_revisions to authenticated;
create policy ibi_own_read on public.ibi_report_revisions for select to authenticated using (
 owner_id=(select auth.uid()) and (select public.is_admin()) and
 exists(select 1 from public.ibi_researchers m where m.user_id=(select auth.uid())));
create policy ibi_own_append on public.ibi_report_revisions for insert to authenticated with check (
 owner_id=(select auth.uid()) and (select public.is_admin()) and
 exists(select 1 from public.ibi_researchers m where m.user_id=(select auth.uid())));
-- No update/delete grant or policy for app users. Administrative retention/deletion
-- must be separately approved. Enforce contiguous revisions even via direct Data API.
create function public.ibi_check_revision() returns trigger
 language plpgsql security invoker set search_path=pg_catalog,public as $$
declare prior integer;
begin
 if new.owner_id is distinct from auth.uid() or not public.is_admin()
    or not exists(select 1 from public.ibi_researchers where user_id=auth.uid()) then
    raise exception 'IBI authorization' using errcode='42501';
 end if;
 select coalesce(max(revision),0) into prior from public.ibi_report_revisions
   where owner_id=new.owner_id and shop_id=new.shop_id;
 if new.revision<>prior+1 then raise exception 'IBI revision conflict' using errcode='23505'; end if;
 return new;
end $$;
revoke all on function public.ibi_check_revision() from public, anon;
grant execute on function public.ibi_check_revision() to authenticated;
create trigger ibi_contiguous_revision before insert on public.ibi_report_revisions
 for each row execute function public.ibi_check_revision();
commit;
