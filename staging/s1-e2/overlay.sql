-- Apply ONLY after the frozen S1-E1 overlay in a disposable synthetic DB.
begin;
grant select (shop_name,bio,hours,featured,featured_until,created_at,updated_at) on public.listings to flta_beta_catalogue;
grant select (tag,byte_size,created_at) on public.portfolio_images to flta_beta_catalogue;
-- Staging writer can insert a request only for a currently approved listing.
-- No booking SELECT, UPDATE or DELETE grants, no elevated provider key.
create role flta_beta_booking nologin noinherit nosuperuser nobypassrls nocreatedb nocreaterole;
grant usage on schema public to flta_beta_booking;
grant select(id,artist_id,slug,published,moderation_status,display_name) on public.listings to flta_beta_booking;
create policy beta_booking_target on public.listings for select to flta_beta_booking using(published and moderation_status='approved');
grant insert(id,listing_id,artist_id,guest_name,guest_email,guest_phone,preferred_city,notes,preferred_dates,age_acknowledged_at,manage_token) on public.booking_requests to flta_beta_booking;
create policy beta_booking_insert on public.booking_requests for insert to flta_beta_booking with check (
  status='requested' and age_acknowledged_at is not null and
  exists(select 1 from public.listings l where l.id=listing_id and l.artist_id=booking_requests.artist_id and l.published and l.moderation_status='approved')
);
commit;
