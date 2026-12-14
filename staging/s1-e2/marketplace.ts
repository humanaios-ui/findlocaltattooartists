// Local synthetic integration only. A request-bound adapter, not a provider transport.
import { verify } from '../../review/worker.mjs';
import { runSearch, queryRecords, isFeaturedActive } from '../../src/lib/search';
import { isCitySlug, cityLabel } from '../../src/lib/cities';
import { styleName } from '../../src/lib/styles';
import { requireBookingAge, isEmail } from '../../src/lib/listing';
import { AppError } from '../../src/lib/errors';
import type { DataRepository, SearchRecord, PublicProfile, PortfolioImageRecord, BookingInput, BookingCreated } from '../../src/lib/types';

type Sql = (role: 'flta_beta_catalogue'|'flta_beta_booking', statement: string, params?: unknown[]) => Promise<Record<string, any>[]>;
type Env = { S1_MODE?: string; REVIEW_MODE?: string; ACCESS_ISSUER?: string; ACCESS_AUD?: string; REVIEW_EMAILS?: string };
export type Marketplace = Pick<DataRepository,'search'|'cityListings'|'publicProfile'|'createBooking'>;
const origin='https://beta.findlocaltattooartists.com';
const baseHeaders={'cache-control':'private, no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createProtectedMarketplace(request: Request, env: Env, sql: Sql, readFixtureImage: (id:string)=>Promise<Uint8Array|null>, fetcher: typeof fetch=fetch): Marketplace & {image(id:string):Promise<Response>} {
  async function authorize() {
    if(env.S1_MODE!=='synthetic-only'||new URL(request.url).origin!==origin||!(await verify(request.headers.get('cf-access-jwt-assertion'),env,fetcher)))throw new AppError('forbidden');
  }
  async function rows(slug?: string) {
    await authorize();
    return sql('flta_beta_catalogue',
      "select id,slug,display_name,city_slug,shop_name,bio,hours,published,moderation_status,featured,featured_until,created_at,updated_at from public.listings where published and moderation_status='approved' and ($1::text is null or slug=$1) order by slug",[slug??null]);
  }
  async function images(listingId:string):Promise<PortfolioImageRecord[]> {
    const rs=await sql('flta_beta_catalogue',"select id,listing_id,alt_text,tag,byte_size,moderation_status,rights_acknowledged_at,created_at from public.portfolio_images where listing_id=$1 and moderation_status='approved' and rights_acknowledged_at is not null order by created_at,id",[listingId]);
    return rs.map(i=>({id:i.id,listingId:i.listing_id,alt:i.alt_text,tag:i.tag,bytes:i.byte_size,moderationStatus:'approved',rightsAcknowledgedAt:new Date(i.rights_acknowledged_at).toISOString(),createdAt:new Date(i.created_at).toISOString(),url:'/api/staging/images/'+i.id}));
  }
  async function styles(id:string){return (await sql('flta_beta_catalogue','select style_slug from public.listing_styles where listing_id=$1 order by style_slug',[id])).map(x=>String(x.style_slug))}
  async function searchRecords():Promise<SearchRecord[]> {
    const rs=await rows(); const out:SearchRecord[]=[];
    for(const r of rs){if(!isCitySlug(r.city_slug))continue;const photo=(await images(r.id))[0];out.push({slug:r.slug,displayName:r.display_name,citySlug:r.city_slug,shopName:r.shop_name,bio:r.bio,styleSlugs:await styles(r.id),published:true,moderationStatus:'approved',featured:r.featured,featuredUntil:r.featured_until?new Date(r.featured_until).toISOString():null,updatedAt:new Date(r.updated_at).toISOString(),photoUrl:photo?.url??null,photoAlt:photo?.alt??null})}
    return out;
  }
  return {
    async search(input,now){return runSearch(await searchRecords(),input,now)},
    async cityListings(city,now){return queryRecords(await searchRecords(),{city,styleSlug:null,text:null},now??new Date())},
    async publicProfile(slug,now):Promise<PublicProfile|null>{
      const r=(await rows(slug))[0];if(!r||!isCitySlug(r.city_slug))return null;
      const styleSlugs=await styles(r.id);
      const featuredUntil=r.featured_until?new Date(r.featured_until).toISOString():null;
      return {listing:{id:r.id,artistId:'',slug:r.slug,displayName:r.display_name,citySlug:r.city_slug,shopName:r.shop_name,bio:r.bio,hours:r.hours,contactPreference:'email',phone:null,zip:null,styleSlugs,published:true,moderationStatus:'approved',featured:r.featured,featuredUntil,createdAt:new Date(r.created_at).toISOString(),updatedAt:new Date(r.updated_at).toISOString()},images:await images(r.id),cityLabel:cityLabel(r.city_slug),styles:styleSlugs.map(slug=>({slug,name:styleName(slug)})),featured:isFeaturedActive({featured:r.featured,featuredUntil},now??new Date())};
    },
    async createBooking(input:BookingInput):Promise<BookingCreated>{
      await authorize();
      if(request.method!=='POST'||request.headers.get('origin')!==origin)throw new AppError('origin');
      requireBookingAge(input.age);
      // No real booking identities or notification addresses in this synthetic lane.
      const guestEmail=input.guestEmail.trim().toLowerCase(), guestName=input.guestName.trim();
      if(!isEmail(guestEmail)||!guestEmail.endsWith('@example.invalid')||guestName.length<2||input.guestPhone.replace(/\D/g,'').length<7||!isCitySlug(input.preferredCity)||input.notes.trim().length<3||input.preferredDates.trim().length<2)throw new AppError('booking');
      const id=crypto.randomUUID(),token=crypto.randomUUID(),at=new Date().toISOString();
      const match=(await sql('flta_beta_booking',"select id,artist_id,slug,display_name from public.listings where slug=$1 and published and moderation_status='approved'",[input.listingSlug]))[0];
      if(!match)throw new AppError('booking');
      // Recheck the target in the INSERT policy and statement, rather than trust profile data.
      await sql('flta_beta_booking',"insert into public.booking_requests(id,listing_id,artist_id,guest_name,guest_email,guest_phone,preferred_city,notes,preferred_dates,age_acknowledged_at,manage_token) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",[id,match.id,match.artist_id,guestName,guestEmail,input.guestPhone.trim(),input.preferredCity,input.notes.trim().slice(0,2000),input.preferredDates.trim().slice(0,200),at,token]);
      return {booking:{id,listingId:match.id,artistId:match.artist_id,guestName,guestEmail,guestPhone:input.guestPhone.trim(),preferredCity:input.preferredCity,notes:input.notes.trim().slice(0,2000),preferredDates:input.preferredDates.trim().slice(0,200),status:'requested',proposedTime:null,artistNote:null,ageAcknowledgedAt:at,manageToken:token,createdAt:at,updatedAt:at},artistEmail:'artist@example.invalid',artistName:match.display_name,profileSlug:match.slug};
    },
    async image(id:string){
      const response=(status:number)=>new Response(null,{status,headers:baseHeaders});
      try{await authorize()}catch{return response(403)}
      if(request.method!=='GET'||!uuid.test(id)||new URL(request.url).pathname!=='/api/staging/images/'+id||new URL(request.url).search)return response(404);
      const found=(await sql('flta_beta_catalogue',"select id from public.portfolio_images where id=$1 and moderation_status='approved' and rights_acknowledged_at is not null",[id]))[0];
      if(!found)return response(404);
      // Fixture reader only; no storage path, signed URL, redirect or external fetch.
      const bytes=await readFixtureImage(id);if(!bytes)return response(404);
      return new Response(new Uint8Array(bytes),{headers:{...baseHeaders,'content-type':'image/webp'}});
    },
  };
}
