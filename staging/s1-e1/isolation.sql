-- Staging-only overlay. Never include in ordinary production migrations.
-- The role has no login, no bypass, no inheritance, no write authority.
begin;
create role flta_beta_catalogue nologin noinherit nosuperuser nobypassrls nocreatedb nocreaterole;
drop policy listings_public_read on public.listings;
drop policy styles_join_public on public.listing_styles;
drop policy images_public_read on public.portfolio_images;
revoke select on public.listings, public.listing_styles, public.portfolio_images from public, anon;
grant usage on schema public to flta_beta_catalogue;
grant select (id,slug,display_name,city_slug,published,moderation_status) on public.listings to flta_beta_catalogue;
grant select (listing_id,style_slug) on public.listing_styles to flta_beta_catalogue;
grant select (id,listing_id,alt_text,moderation_status,rights_acknowledged_at) on public.portfolio_images to flta_beta_catalogue;
create policy beta_catalogue_read on public.listings for select to flta_beta_catalogue using (published and moderation_status='approved');
create policy beta_catalogue_styles on public.listing_styles for select to flta_beta_catalogue using (exists(select 1 from public.listings l where l.id=listing_id and l.published and l.moderation_status='approved'));
create policy beta_catalogue_images on public.portfolio_images for select to flta_beta_catalogue using (moderation_status='approved' and rights_acknowledged_at is not null and exists(select 1 from public.listings l where l.id=listing_id and l.published and l.moderation_status='approved'));
commit;
