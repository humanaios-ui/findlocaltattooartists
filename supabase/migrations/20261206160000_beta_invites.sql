-- Invite-only private beta. This migration is unapplied anywhere; it replaces the
-- earlier draft in this PR. Every lifecycle step is one SQL function callable only
-- by the server (service_role), so concurrency and partial failure are decided by
-- Postgres, not by application code.
--
-- Invite states: active -> claimed (short lease) -> redeemed; or revoked / expired.
-- A claim is a lease with a random nonce. Only the holder of the nonce can complete
-- or release it. A lapsed lease can be claimed again, so an interrupted signup retries.

create table public.beta_invites (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  email text not null check (email = lower(email) and position('@' in email) > 1),
  participant_type text not null check (participant_type in ('artist', 'shop_representative_artist')),
  city_slug text not null references public.cities (slug) check (city_slug in ('phoenix', 'fort-walton-beach')),
  affiliation_note text not null default '' check (char_length(affiliation_note) <= 200),
  consent_recorded_at timestamptz not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  claimed_at timestamptz,
  claim_nonce uuid,
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  anonymized_at timestamptz,
  check (expires_at > created_at),
  check ((claimed_at is null) = (claim_nonce is null) or redeemed_at is not null)
);

alter table public.beta_invites enable row level security;
revoke all on public.beta_invites from public, anon, authenticated;

-- The city a participant was invited for. Listings must stay in it.
alter table public.artists add column invited_city_slug text references public.cities (slug);

-- Direct Supabase Auth signup creates an identity only. It must not be able to create
-- FLTA rows. Artist rows are written server-side by complete_artist_signup().
drop policy if exists artists_insert on public.artists;
revoke insert on public.artists from public, anon, authenticated;

create or replace function public.enforce_invited_city()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed text;
begin
  if public.is_admin() then
    return new;
  end if;
  select invited_city_slug into allowed from public.artists where id = new.artist_id;
  if allowed is not null and new.city_slug is distinct from allowed then
    raise exception 'city not permitted for this invitation';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_invited_city() from public, anon, authenticated;

create trigger listings_invited_city
  before insert or update of city_slug on public.listings
  for each row execute function public.enforce_invited_city();

-- Creation with a cap and one open invite per email, serialized by an advisory lock.
create or replace function public.create_beta_invite(
  p_code_hash text, p_email text, p_participant_type text, p_city_slug text,
  p_affiliation_note text, p_expires_at timestamptz, p_created_by uuid, p_cap int
) returns public.beta_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.beta_invites;
begin
  perform pg_advisory_xact_lock(hashtext('flta_beta_invites'));
  if (select count(*) from public.beta_invites
      where redeemed_at is null and revoked_at is null and expires_at > now()) >= p_cap then
    raise exception 'invite_cap';
  end if;
  if exists (select 1 from public.beta_invites
             where email = p_email and redeemed_at is null and revoked_at is null and expires_at > now()) then
    raise exception 'invite_open_exists';
  end if;
  insert into public.beta_invites
    (code_hash, email, participant_type, city_slug, affiliation_note, consent_recorded_at, expires_at, created_by)
  values
    (p_code_hash, p_email, p_participant_type, p_city_slug, p_affiliation_note, now(), p_expires_at, p_created_by)
  returning * into r;
  return r;
end;
$$;

-- Atomic claim. The single UPDATE is the compare-and-set; concurrent callers cannot both match.
create or replace function public.claim_beta_invite(p_code_hash text, p_email text, p_lease_seconds int)
returns public.beta_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.beta_invites;
begin
  update public.beta_invites
     set claimed_at = now(), claim_nonce = gen_random_uuid()
   where code_hash = p_code_hash
     and email = lower(p_email)
     and redeemed_at is null
     and revoked_at is null
     and expires_at > now()
     and (claimed_at is null or claimed_at < now() - make_interval(secs => p_lease_seconds))
  returning * into r;
  return r;
end;
$$;

create or replace function public.release_beta_invite(p_invite_id uuid, p_nonce uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  with released as (
    update public.beta_invites set claimed_at = null, claim_nonce = null
     where id = p_invite_id and claim_nonce = p_nonce and redeemed_at is null
    returning 1
  ) select exists (select 1 from released);
$$;

-- Only an unused invitation can be revoked here. Removing a redeemed participant's access is a
-- separate action (revoke_artist_access). Revoking a claimed-but-incomplete invite makes the
-- in-flight signup fail at completion.
create or replace function public.revoke_beta_invite(p_invite_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  cur public.beta_invites;
begin
  select * into cur from public.beta_invites where id = p_invite_id for update;
  if not found then return 'not_found'; end if;
  if cur.redeemed_at is not null then return 'already_redeemed'; end if;
  if cur.revoked_at is not null then return 'already_revoked'; end if;
  update public.beta_invites set revoked_at = now(), claimed_at = null, claim_nonce = null where id = p_invite_id;
  return 'revoked';
end;
$$;

-- Lets revoke_artist_access (no end-user JWT) hide listings; end users always carry auth.uid().
create or replace function public.protect_listing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() or (auth.uid() is null and current_setting('flta.system_action', true) = 'revoke_access') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.moderation_status is distinct from 'pending' or new.featured or new.featured_until is not null then
      raise exception 'artists cannot set moderation or featured';
    end if;
    return new;
  end if;
  if old.moderation_status = 'approved' and (
    new.display_name is distinct from old.display_name
    or new.bio is distinct from old.bio
    or new.city_slug is distinct from old.city_slug
    or new.shop_name is distinct from old.shop_name
    or new.phone is distinct from old.phone
    or new.hours is distinct from old.hours
    or new.contact_preference is distinct from old.contact_preference
    or new.zip is distinct from old.zip
  ) then
    new.moderation_status := 'pending';
  end if;
  if new.moderation_status is distinct from old.moderation_status
     and not (old.moderation_status = 'approved' and new.moderation_status = 'pending')
  then
    raise exception 'artists cannot change moderation, featured, or slug';
  end if;
  if new.featured is distinct from old.featured
     or new.featured_until is distinct from old.featured_until
     or new.artist_id is distinct from old.artist_id
     or new.slug is distinct from old.slug
  then
    raise exception 'artists cannot change moderation, featured, or slug';
  end if;
  return new;
end;
$$;

-- One transaction: role, artist row and invite redemption together, or nothing.
-- p_invite_id/p_nonce are null for open registration (BETA_INVITE_REQUIRED=0).
-- With an invitation the caller must hold a live claim: same nonce (never null), lease not lapsed,
-- invitation unexpired, unrevoked, unredeemed, and the invited email. A completed claim retried by
-- the same user (lost response) returns the existing artist instead of failing.
create or replace function public.complete_artist_signup(
  p_user_id uuid, p_email text, p_invite_id uuid, p_nonce uuid, p_lease_seconds int default 600
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.beta_invites;
  artist uuid;
  city text;
  has_invite boolean := false;
begin
  -- Per-user lock: concurrent completions for one identity are serialized.
  perform pg_advisory_xact_lock(hashtext('flta_user:' || p_user_id::text));
  if p_invite_id is not null then
    select * into inv from public.beta_invites where id = p_invite_id for update;
    has_invite := found;
    if has_invite and inv.redeemed_at is not null and inv.redeemed_by = p_user_id
       and p_nonce is not null and inv.claim_nonce = p_nonce and inv.email = lower(p_email) then
      select id into artist from public.artists where user_id = p_user_id;
      if artist is not null then return artist; end if;
    end if;
    if not has_invite
       or inv.revoked_at is not null
       or inv.redeemed_at is not null
       or inv.expires_at <= now()
       or p_nonce is null
       or inv.claim_nonce is null
       or inv.claim_nonce <> p_nonce
       or inv.claimed_at is null
       or inv.claimed_at < now() - make_interval(secs => p_lease_seconds)
       or inv.email <> lower(p_email) then
      raise exception 'invite_unavailable';
    end if;
    city := inv.city_slug;
  else
    select id into artist from public.artists where user_id = p_user_id;
    if artist is not null and exists (select 1 from public.user_roles where user_id = p_user_id and role = 'artist') then
      return artist;
    end if;
  end if;
  insert into public.user_roles (user_id, role) values (p_user_id, 'artist');
  insert into public.artists (user_id, email, age_acknowledged_at, image_rights_acknowledged_at, invited_city_slug)
    values (p_user_id, lower(p_email), now(), now(), city)
    returning id into artist;
  if p_invite_id is not null then
    update public.beta_invites set redeemed_at = now(), redeemed_by = p_user_id where id = p_invite_id;
  end if;
  return artist;
end;
$$;

-- Removes a participant's FLTA access without deleting data: no role, listing hidden and unpublished.
create or replace function public.revoke_artist_access(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  removed int;
begin
  -- Serialize role mutations within this synthetic candidate transaction.
  lock table public.user_roles in share row exclusive mode;
  if p_user_id is null or
     not exists (select 1 from public.user_roles where user_id=p_user_id and role='artist') or
     exists (select 1 from public.user_roles where user_id=p_user_id and role<>'artist') or
     not exists (select 1 from public.beta_invites where redeemed_by=p_user_id and redeemed_at is not null and anonymized_at is null) then
    return false;
  end if;
  perform set_config('flta.system_action', 'revoke_access', true);
  delete from public.user_roles where user_id = p_user_id and role = 'artist';
  get diagnostics removed = row_count;
  update public.listings set published = false, moderation_status = 'hidden'
   where artist_id in (select id from public.artists where user_id = p_user_id);
  perform set_config('flta.system_action', '', true);
  return removed > 0;
end;
$$;

-- Read-only review of identities that hold no artist role. Active participants are not listed.
--   revoked_retained  has an artist record or a redeemed invite: data is retained, never deletable here
--   signup_in_progress younger than p_older_than: may still be completing
--   unadmitted        no role, no artist record, no redemption, older than p_older_than
create or replace function public.auth_identity_review(p_older_than interval)
returns table (user_id uuid, email text, created_at timestamptz, classification text)
language sql
stable
security definer
set search_path = public
as $$
  select u.id, u.email::text, u.created_at,
         case
           when exists (select 1 from public.artists a where a.user_id = u.id)
             or exists (select 1 from public.beta_invites i where i.redeemed_by = u.id) then 'revoked_retained'
           when u.created_at >= now() - p_older_than then 'signup_in_progress'
           else 'unadmitted'
         end
    from auth.users u
   where not exists (select 1 from public.user_roles r where r.user_id = u.id)
   order by u.created_at;
$$;

-- Provenance check: does an Auth identity already exist for this address? Signup asks before calling Auth,
-- so an identity that exists afterwards can be attributed to this attempt, and one that existed before is never touched.
create or replace function public.auth_email_registered(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from auth.users u where lower(u.email) = lower(p_email));
$$;

-- Authorized removal step for the invitation record. Deleting the Auth user nulls redeemed_by but leaves email and
-- affiliation_note on the invitation. This replaces them, keeps the dates/city/consent timestamp for the audit trail,
-- and refuses while the invitation could still be used or the participant still exists. Run only by a human or an
-- explicitly authorized executor (service role / SQL editor); no application route calls it.
create or replace function public.anonymize_beta_invite(p_invite_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.beta_invites;
begin
  select * into inv from public.beta_invites where id = p_invite_id for update;
  if not found then return 'not_found'; end if;
  if inv.anonymized_at is not null then return 'already_anonymized'; end if;
  if inv.redeemed_by is not null then return 'participant_still_exists'; end if;
  if inv.redeemed_at is null and inv.revoked_at is null and inv.expires_at > now() then return 'invitation_still_open'; end if;
  update public.beta_invites
     set email = 'removed-' || id::text || '@invalid',
         affiliation_note = '',
         anonymized_at = now()
   where id = p_invite_id;
  return 'anonymized';
end;
$$;

-- There is deliberately no function that deletes from auth.users. Signup cannot prove it created an identity,
-- and direct deletion from the Auth tables is unverified against supported Supabase account management.
-- Identities are removed by a human in the Supabase dashboard (or auth.admin.deleteUser) after review.
-- tests/invite-review-findings.integration.test.ts asserts no such function exists and no API role can delete.

-- Artist status is the user_roles row, not artist ownership. Policies below require it, so removing
-- the role (revoke_artist_access) cuts database access even though the artist record is retained.
create or replace function public.is_artist()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'artist');
$$;
revoke all on function public.is_artist() from public, anon;
grant execute on function public.is_artist() to authenticated;

drop policy artists_select on public.artists;
create policy artists_select on public.artists
  for select to authenticated
  using ((select public.is_admin()) or ((select public.is_artist()) and user_id = (select auth.uid())));

drop policy listings_owner_read on public.listings;
create policy listings_owner_read on public.listings
  for select to authenticated
  using (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.artists a where a.id = artist_id and a.user_id = (select auth.uid())))
  );

drop policy listings_owner_insert on public.listings;
create policy listings_owner_insert on public.listings
  for insert to authenticated
  with check (
    moderation_status = 'pending'
    and featured = false
    and featured_until is null
    and (select public.is_artist())
    and exists (select 1 from public.artists a where a.id = artist_id and a.user_id = (select auth.uid()))
  );

drop policy listings_owner_update on public.listings;
create policy listings_owner_update on public.listings
  for update to authenticated
  using (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.artists a where a.id = artist_id and a.user_id = (select auth.uid())))
  )
  with check (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.artists a where a.id = artist_id and a.user_id = (select auth.uid())))
  );

drop policy styles_join_write on public.listing_styles;
create policy styles_join_write on public.listing_styles
  for all to authenticated
  using (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.listings l join public.artists a on a.id = l.artist_id
      where l.id = listing_id and a.user_id = (select auth.uid())))
  )
  with check (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.listings l join public.artists a on a.id = l.artist_id
      where l.id = listing_id and a.user_id = (select auth.uid())))
  );

drop policy images_owner_read on public.portfolio_images;
create policy images_owner_read on public.portfolio_images
  for select to authenticated
  using (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.listings l join public.artists a on a.id = l.artist_id
      where l.id = listing_id and a.user_id = (select auth.uid())))
  );

drop policy bookings_artist on public.booking_requests;
create policy bookings_artist on public.booking_requests
  for select to authenticated
  using (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.artists a where a.id = artist_id and a.user_id = (select auth.uid())))
  );

drop policy bookings_artist_update on public.booking_requests;
create policy bookings_artist_update on public.booking_requests
  for update to authenticated
  using (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.artists a where a.id = artist_id and a.user_id = (select auth.uid())))
  )
  with check (
    (select public.is_admin())
    or ((select public.is_artist()) and exists (
      select 1 from public.artists a where a.id = artist_id and a.user_id = (select auth.uid())))
  );

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'create_beta_invite(text,text,text,text,text,timestamptz,uuid,int)',
    'claim_beta_invite(text,text,int)',
    'release_beta_invite(uuid,uuid)',
    'revoke_beta_invite(uuid)',
    'complete_artist_signup(uuid,text,uuid,uuid,int)',
    'revoke_artist_access(uuid)',
    'auth_identity_review(interval)',
    'auth_email_registered(text)',
    'anonymize_beta_invite(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', fn);
    execute format('grant execute on function public.%s to service_role', fn);
  end loop;
end
$$;
