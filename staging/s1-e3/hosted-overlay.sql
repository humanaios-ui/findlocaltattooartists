-- Beta only, after s1-e1/isolation.sql and s1-e2/overlay.sql.
-- Supply passwords outside the migration through the approved secret store.
begin;
create role flta_beta_catalogue_login login noinherit nosuperuser nobypassrls nocreatedb nocreaterole noreplication;
create role flta_beta_booking_login login noinherit nosuperuser nobypassrls nocreatedb nocreaterole noreplication;
grant flta_beta_catalogue to flta_beta_catalogue_login;
grant flta_beta_booking to flta_beta_booking_login;

-- Only the restricted server role can resolve approved object keys. Existing
-- owner/admin metadata policies remain in effect for the moderation UI.
grant select (storage_path) on public.portfolio_images to flta_beta_catalogue;
create policy beta_portfolio_worker_reads on storage.objects
  as restrictive for select to anon, authenticated using (bucket_id <> 'portfolio');
commit;
