// Request-bound catalogue, booking and image policy. Transport is supplied by the runtime.
import { verify } from '../../review/worker.mjs';
import { runSearch, queryRecords, isFeaturedActive } from '../../src/lib/search';
import { isCitySlug, cityLabel } from '../../src/lib/cities';
import { styleName } from '../../src/lib/styles';
import { requireBookingAge, isEmail } from '../../src/lib/listing';
import { randomToken } from '../../src/lib/auth/webcrypto';
import { AppError } from '../../src/lib/errors';
import type { DataRepository, SearchRecord, PublicProfile, PortfolioImageRecord, BookingInput, BookingCreated } from '../../src/lib/types';

type Sql = (role: 'flta_beta_catalogue'|'flta_beta_booking', statement: string, params?: unknown[]) => Promise<Record<string, any>[]>;
type Env = { S1_MODE?: string; REVIEW_MODE?: string; ACCESS_ISSUER?: string; ACCESS_AUD?: string; REVIEW_EMAILS?: string };
export type Marketplace = Pick<DataRepository,'search'|'cityListings'|'publicProfile'|'createBooking'>;
const origin='https://beta.findlocaltattooartists.com';
const baseHeaders={'cache-control':'private, no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createProtectedMarketplace(request: Request, env: Env, sql: Sql, readImage: (id:string, approved:boolean)=>Promise<Uint8Array|null>, fetcher: typeof fetch=fetch,
  hosted?: { artistEmail(artistId: string): Promise<string> }): Marketplace & {image(id:string):Promise<Response>} {
  async function authorize() {
    if(env.S1_MODE!=='synthetic-only'||new URL(request.url).origin!==origin||!(await verify(request.headers.get('cf-access-jwt-assertion'),env,fetcher)))throw new AppError('forbidden');
  }
  async function rows(slug?: string) {
    await authorize();
    return sql('flta_beta_catalogue', `
      select l.id,l.slug,l.display_name,l.city_slug,l.shop_name,l.bio,l.hours,
        l.featured,l.featured_until,l.created_at,l.updated_at,
        array(select style_slug from public.listing_styles where listing_id=l.id order by style_slug) as styles,
        (select coalesce(jsonb_agg(jsonb_build_object(
          'id',i.id,'alt',i.alt_text,'tag',i.tag,'bytes',i.byte_size,
          'rightsAcknowledgedAt',i.rights_acknowledged_at,'createdAt',i.created_at
        ) order by i.created_at,i.id), '[]'::jsonb)
        from public.portfolio_images i where i.listing_id=l.id and i.moderation_status='approved'
          and i.rights_acknowledged_at is not null) as images
      from public.listings l
      where l.published and l.moderation_status='approved' and ($1::text is null or l.slug=$1)
      order by l.slug
    `, [slug ?? null]);
  }
  function images(row: Record<string, any>): PortfolioImageRecord[] {
    return (row.images as Array<Pick<PortfolioImageRecord, 'id'|'alt'|'tag'|'bytes'|'rightsAcknowledgedAt'|'createdAt'>>)
      .map(image => ({ ...image, listingId: row.id, moderationStatus: 'approved',
        rightsAcknowledgedAt: new Date(image.rightsAcknowledgedAt).toISOString(),
        createdAt: new Date(image.createdAt).toISOString(), url: '/api/staging/images/' + image.id }));
  }
  async function searchRecords():Promise<SearchRecord[]> {
    const out:SearchRecord[]=[];
    for(const r of await rows()){
      if(!isCitySlug(r.city_slug))continue;
      const photo=images(r)[0];
      out.push({slug:r.slug,displayName:r.display_name,citySlug:r.city_slug,shopName:r.shop_name,bio:r.bio,
        styleSlugs:r.styles,published:true,moderationStatus:'approved',featured:r.featured,
        featuredUntil:r.featured_until?new Date(r.featured_until).toISOString():null,
        updatedAt:new Date(r.updated_at).toISOString(),photoUrl:photo?.url??null,photoAlt:photo?.alt??null});
    }
    return out;
  }
  return {
    async search(input,now){return runSearch(await searchRecords(),input,now)},
    async cityListings(city,now){return queryRecords(await searchRecords(),{city,styleSlug:null,text:null},now??new Date())},
    async publicProfile(slug,now):Promise<PublicProfile|null>{
      const r=(await rows(slug))[0];if(!r||!isCitySlug(r.city_slug))return null;
      const styleSlugs: string[]=r.styles;
      const featuredUntil=r.featured_until?new Date(r.featured_until).toISOString():null;
      return {listing:{id:r.id,artistId:'',slug:r.slug,displayName:r.display_name,citySlug:r.city_slug,shopName:r.shop_name,bio:r.bio,hours:r.hours,contactPreference:'email',phone:null,zip:null,styleSlugs,published:true,moderationStatus:'approved',featured:r.featured,featuredUntil,createdAt:new Date(r.created_at).toISOString(),updatedAt:new Date(r.updated_at).toISOString()},images:images(r),cityLabel:cityLabel(r.city_slug),styles:styleSlugs.map(slug=>({slug,name:styleName(slug)})),featured:isFeaturedActive({featured:r.featured,featuredUntil},now??new Date())};
    },
    async createBooking(input:BookingInput):Promise<BookingCreated>{
      await authorize();
      if(request.method!=='POST'||request.headers.get('origin')!==origin)throw new AppError('origin');
      requireBookingAge(input.age);
      // The local replay never accepts a real notification address.
      const guestEmail=input.guestEmail.trim().toLowerCase(), guestName=input.guestName.trim();
      if(!isEmail(guestEmail)||(!hosted&&!guestEmail.endsWith('@example.invalid'))||guestName.length<2||input.guestPhone.replace(/\D/g,'').length<7||!isCitySlug(input.preferredCity)||input.notes.trim().length<3||input.preferredDates.trim().length<2)throw new AppError('booking');
      const id=crypto.randomUUID(),token=randomToken(),at=new Date().toISOString();
      const match=(await sql('flta_beta_booking',"select id,artist_id,slug,display_name from public.listings where slug=$1 and published and moderation_status='approved'",[input.listingSlug]))[0];
      if(!match)throw new AppError('booking');
      const artistEmail=hosted ? await hosted.artistEmail(match.artist_id) : 'artist@example.invalid';
      // Recheck the target in the INSERT policy and statement, rather than trust profile data.
      await sql('flta_beta_booking',"insert into public.booking_requests(id,listing_id,artist_id,guest_name,guest_email,guest_phone,preferred_city,notes,preferred_dates,age_acknowledged_at,manage_token) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",[id,match.id,match.artist_id,guestName,guestEmail,input.guestPhone.trim(),input.preferredCity,input.notes.trim().slice(0,2000),input.preferredDates.trim().slice(0,200),at,token]);
      return {booking:{id,listingId:match.id,artistId:match.artist_id,guestName,guestEmail,guestPhone:input.guestPhone.trim(),preferredCity:input.preferredCity,notes:input.notes.trim().slice(0,2000),preferredDates:input.preferredDates.trim().slice(0,200),status:'requested',proposedTime:null,artistNote:null,ageAcknowledgedAt:at,manageToken:token,createdAt:at,updatedAt:at},artistEmail,artistName:match.display_name,profileSlug:match.slug};
    },
    async image(id:string){
      const response=(status:number)=>new Response(null,{status,headers:baseHeaders});
      try{await authorize()}catch{return response(403)}
      if(request.method!=='GET'||!uuid.test(id)||new URL(request.url).pathname!=='/api/staging/images/'+id||new URL(request.url).search)return response(404);
      const found=(await sql('flta_beta_catalogue',"select id from public.portfolio_images where id=$1 and moderation_status='approved' and rights_acknowledged_at is not null",[id]))[0];
      if(!found&&!hosted)return response(404);
      const bytes=await readImage(id,Boolean(found));if(!bytes)return response(404);
      return new Response(new Uint8Array(bytes),{headers:{...baseHeaders,'content-type':'image/webp'}});
    },
  };
}
