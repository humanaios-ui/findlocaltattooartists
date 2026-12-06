-- Invite-only private beta. Server (service role) access only: no policy is
-- granted to anon or authenticated, so RLS denies every direct client query.
-- Only a SHA-256 hash of the invite code is stored.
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
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (expires_at > created_at)
);

alter table public.beta_invites enable row level security;
revoke all on public.beta_invites from anon, authenticated;
