-- Read-only schema check against the five migrations in supabase/migrations/.
-- Safe to paste into the Supabase SQL editor (or any Postgres session that can
-- read information_schema, pg_catalog, and storage.buckets).
--
-- This script does not apply migrations, insert or update rows, change grants,
-- or create objects. It only SELECTs and returns one row per check.
--
-- How to read the result: every row should have passed = true.
-- A false row means that check does not match the repository. "observed"
-- shows what the database has. See docs/schema-parity.md.
--
-- It does not prove row-level security behaves correctly for each role — that
-- is the existing tests/rls.integration.test.ts job, which writes fixtures and
-- must not be run against production. This file is the structural comparison
-- only (issue #9, live schema parity).

with expected_tables as (
  select unnest(array[
    'cities', 'city_zips', 'styles', 'user_roles', 'artists',
    'listings', 'listing_styles', 'portfolio_images', 'booking_requests', 'reports'
  ]::text[]) as name
),
expected_policies as (
  select unnest(array[
    'cities_read',
    'zips_read',
    'styles_read',
    'roles_select',
    'artists_select',
    'artists_insert',
    'listings_public_read',
    'listings_owner_read',
    'listings_owner_insert',
    'listings_owner_update',
    'styles_join_public',
    'styles_join_write',
    'images_public_read',
    'images_owner_read',
    'images_admin_update',
    'bookings_artist',
    'bookings_artist_update',
    'reports_admin_select',
    'reports_admin_update'
  ]::text[]) as name
),
expected_functions as (
  select unnest(array[
    'set_updated_at',
    'is_admin',
    'protect_listing',
    'requeue_listing_on_style_change',
    'enforce_listing_zip',
    'protect_booking',
    'protect_image'
  ]::text[]) as name
),
expected_triggers as (
  select unnest(array[
    'listings_updated_at',
    'bookings_updated_at',
    'listings_protect',
    'listing_styles_requeue',
    'listings_zip',
    'bookings_protect',
    'images_protect'
  ]::text[]) as name
),
expected_indexes as (
  select unnest(array[
    'listings_city_idx',
    'bookings_artist_idx',
    'bookings_token_idx',
    'images_listing_idx',
    'bookings_listing_idx',
    'bookings_city_idx',
    'city_zips_city_idx',
    'listing_styles_style_idx',
    'reports_listing_idx'
  ]::text[]) as name
),
expected_cities as (
  select * from (values
    ('phoenix', 'Phoenix', 'AZ'),
    ('fort-walton-beach', 'Fort Walton Beach', 'FL')
  ) as c(slug, name, state_code)
),
expected_styles as (
  select unnest(array[
    'traditional', 'neo-traditional', 'black-and-grey', 'japanese', 'fine-line',
    'illustrative', 'watercolor', 'blackwork', 'script', 'geometric',
    'color-realism', 'tribal', 'ornamental', 'anime'
  ]::text[]) as slug
),
forbidden_public_policies as (
  select unnest(array[
    'images_owner_insert',
    'images_owner_delete',
    'images_owner_update'
  ]::text[]) as name
),
forbidden_storage_policies as (
  select unnest(array[
    'portfolio_public_read',
    'portfolio_artist_insert',
    'portfolio_artist_delete'
  ]::text[]) as name
),
trigger_functions as (
  select unnest(array[
    'set_updated_at',
    'protect_listing',
    'requeue_listing_on_style_change',
    'enforce_listing_zip',
    'protect_booking',
    'protect_image'
  ]::text[]) as name
),
actual_tables as (
  select c.relname as name, c.relrowsecurity as rls
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
),
actual_policies as (
  select policyname as name
  from pg_policies
  where schemaname = 'public'
),
actual_functions as (
  select p.proname as name
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
),
actual_triggers as (
  select tg.tgname as name
  from pg_trigger tg
  join pg_class c on c.oid = tg.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and not tg.tgisinternal
),
actual_indexes as (
  select c.relname as name
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'i'
),
bucket as (
  select id, public, file_size_limit, allowed_mime_types
  from storage.buckets
  where id = 'portfolio'
),
is_admin_grants as (
  select
    exists (
      select 1 from information_schema.routine_privileges
      where routine_schema = 'public' and routine_name = 'is_admin'
        and privilege_type = 'EXECUTE' and grantee = 'authenticated'
    ) as authenticated_has_execute,
    exists (
      select 1 from information_schema.routine_privileges
      where routine_schema = 'public' and routine_name = 'is_admin'
        and privilege_type = 'EXECUTE' and grantee in ('anon', 'PUBLIC', 'public')
    ) as anon_or_public_has_execute
),
trigger_fn_grants as (
  select count(*)::text as observed
  from information_schema.routine_privileges
  where routine_schema = 'public'
    and routine_name in (select name from trigger_functions)
    and privilege_type = 'EXECUTE'
    and grantee in ('anon', 'authenticated', 'PUBLIC', 'public')
),
image_table_writes as (
  select coalesce(string_agg(privilege_type, ',' order by privilege_type), '') as observed
  from information_schema.table_privileges
  where table_schema = 'public'
    and table_name = 'portfolio_images'
    and grantee in ('anon', 'authenticated', 'PUBLIC', 'public')
    and privilege_type in ('INSERT', 'DELETE')
),
checks as (
  select
    'tables_present'::text as check_id,
    (select count(*)::text from expected_tables) as expected,
    (select count(*)::text from expected_tables e join actual_tables a on a.name = e.name) as observed,
    (select count(*) from expected_tables e join actual_tables a on a.name = e.name)
      = (select count(*) from expected_tables) as passed
  union all
  select
    'tables_rls_enabled',
    (select count(*)::text from expected_tables),
    (select count(*)::text from expected_tables e join actual_tables a on a.name = e.name and a.rls) as observed,
    (select count(*) from expected_tables e join actual_tables a on a.name = e.name and a.rls)
      = (select count(*) from expected_tables)
  union all
  select
    'policies_present',
    (select count(*)::text from expected_policies),
    (select count(*)::text from expected_policies e join actual_policies a on a.name = e.name),
    (select count(*) from expected_policies e join actual_policies a on a.name = e.name)
      = (select count(*) from expected_policies)
  union all
  select
    'no_extra_public_policies',
    '0 extras',
    (
      select coalesce(string_agg(name, ',' order by name), 'none')
      from actual_policies
      where name not in (select name from expected_policies)
    ),
    not exists (
      select 1 from actual_policies
      where name not in (select name from expected_policies)
    )
  union all
  select
    'forbidden_image_write_policies_absent',
    'absent',
    (
      select coalesce(string_agg(name, ',' order by name), 'absent')
      from actual_policies
      where name in (select name from forbidden_public_policies)
    ),
    not exists (
      select 1 from actual_policies
      where name in (select name from forbidden_public_policies)
    )
  union all
  select
    'functions_present',
    (select count(*)::text from expected_functions),
    (select count(*)::text from expected_functions e join actual_functions a on a.name = e.name),
    (select count(*) from expected_functions e join actual_functions a on a.name = e.name)
      = (select count(*) from expected_functions)
  union all
  select
    'triggers_present',
    (select count(*)::text from expected_triggers),
    (select count(*)::text from expected_triggers e join actual_triggers a on a.name = e.name),
    (select count(*) from expected_triggers e join actual_triggers a on a.name = e.name)
      = (select count(*) from expected_triggers)
  union all
  select
    'indexes_present',
    (select count(*)::text from expected_indexes),
    (select count(*)::text from expected_indexes e join actual_indexes a on a.name = e.name),
    (select count(*) from expected_indexes e join actual_indexes a on a.name = e.name)
      = (select count(*) from expected_indexes)
  union all
  select
    'cities_exact',
    '2 (phoenix, fort-walton-beach)',
    (
      select format('%s rows: %s', count(*), coalesce(string_agg(slug, ',' order by slug), ''))
      from public.cities
    ),
    (select count(*) from public.cities) = 2
    and not exists (
      select 1 from expected_cities e
      where not exists (
        select 1 from public.cities c
        where c.slug = e.slug and c.name = e.name and c.state_code = e.state_code
      )
    )
  union all
  select
    'styles_exact',
    '14 listed styles',
    (select count(*)::text from public.styles),
    (select count(*) from public.styles) = 14
    and not exists (
      select 1 from expected_styles e
      where not exists (select 1 from public.styles s where s.slug = e.slug)
    )
    and not exists (
      select 1 from public.styles s
      where not exists (select 1 from expected_styles e where e.slug = s.slug)
    )
  union all
  select
    'zips_counts',
    '103 total (101 phoenix, 2 fort-walton-beach)',
    (
      select format(
        '%s total (%s phoenix, %s fort-walton-beach)',
        count(*),
        count(*) filter (where city_slug = 'phoenix'),
        count(*) filter (where city_slug = 'fort-walton-beach')
      )
      from public.city_zips
    ),
    (select count(*) from public.city_zips) = 103
    and (select count(*) from public.city_zips where city_slug = 'phoenix') = 101
    and (select count(*) from public.city_zips where city_slug = 'fort-walton-beach') = 2
  union all
  select
    'portfolio_bucket',
    'private, 1572864 bytes, image/webp only',
    (
      select coalesce(
        format('public=%s, limit=%s, types=%s', b.public, b.file_size_limit, b.allowed_mime_types::text),
        'missing'
      )
      from (select 1) as _
      left join bucket b on true
    ),
    exists (
      select 1 from bucket b
      where b.public = false
        and b.file_size_limit = 1572864
        and b.allowed_mime_types = array['image/webp']::text[]
    )
  union all
  select
    'storage_portfolio_policies_absent',
    'absent',
    (
      select coalesce(string_agg(policyname, ',' order by policyname), 'absent')
      from pg_policies
      where schemaname = 'storage'
        and tablename = 'objects'
        and policyname in (select name from forbidden_storage_policies)
    ),
    not exists (
      select 1 from pg_policies
      where schemaname = 'storage'
        and tablename = 'objects'
        and policyname in (select name from forbidden_storage_policies)
    )
  union all
  select
    'is_admin_execute_authenticated_only',
    'authenticated only',
    (
      select format(
        'authenticated=%s, anon_or_public=%s',
        authenticated_has_execute,
        anon_or_public_has_execute
      )
      from is_admin_grants
    ),
    (select authenticated_has_execute and not anon_or_public_has_execute from is_admin_grants)
  union all
  select
    'trigger_functions_not_on_api',
    '0 execute grants to anon, authenticated, or public',
    (select observed from trigger_fn_grants),
    (select observed from trigger_fn_grants) = '0'
  union all
  select
    'portfolio_images_no_insert_or_delete_for_api_roles',
    'no INSERT or DELETE for anon, authenticated, or public',
    (select case when observed = '' then 'none' else observed end from image_table_writes),
    (select observed from image_table_writes) = ''
  union all
  select
    'listing_and_image_default_pending',
    'pending',
    (
      select format(
        'listings=%s, images=%s',
        (select column_default from information_schema.columns
         where table_schema = 'public' and table_name = 'listings' and column_name = 'moderation_status'),
        (select column_default from information_schema.columns
         where table_schema = 'public' and table_name = 'portfolio_images' and column_name = 'moderation_status')
      )
    ),
    (
      select column_default from information_schema.columns
      where table_schema = 'public' and table_name = 'listings' and column_name = 'moderation_status'
    ) like '%pending%'
    and (
      select column_default from information_schema.columns
      where table_schema = 'public' and table_name = 'portfolio_images' and column_name = 'moderation_status'
    ) like '%pending%'
)
select check_id, expected, observed, passed
from checks
order by check_id;
