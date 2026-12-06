// Unmounted adapter. Wire only after separate staging approval and SQL replay.
import type { APIRoute } from "astro";
import { readEnv, resolveMode } from "../../src/lib/mode";
import { createSupabase } from "../../src/lib/supabase";
import { handleDesk } from "./desk.mjs";
const unavailable = () => new Response("Not found", {status:404,headers:{"cache-control":"private, no-store","x-robots-tag":"noindex, nofollow"}});
const route: APIRoute = async ({request,locals,cookies}) => {
 const mode=resolveMode(readEnv());
 if(process.env.FLTA_IBI_MODE!=="synthetic-only"||mode.mode!=="supabase"||locals.demo||locals.user?.role!=="admin")return unavailable();
 const token=cookies.get("sb-access-token")?.value;
 if(!token)return unavailable();
 const client=createSupabase(mode.url,mode.anonKey,token);
 // Never use the service-role key for research data. Recheck token identity;
 // if a refreshed cookie isn't visible in this request, fail closed.
 const {data,error}=await client.auth.getUser(token);
 if(error||!data.user||data.user.id!==locals.user.id)return unavailable();
 return handleDesk(request,{
  enabled:process.env.FLTA_IBI_MODE,mode:mode.mode,demo:locals.demo,
  origin:process.env.FLTA_IBI_STAGING_ORIGIN,stagingUrl:process.env.FLTA_IBI_STAGING_SUPABASE_URL,
  dataUrl:mode.url,userId:data.user.id,role:locals.user.role
 },{
  async member(owner:string){
   const {data,error}=await client.from("ibi_researchers").select("user_id").eq("user_id",owner).maybeSingle();
   if(error)throw Error("member");return data?.user_id===owner;
  },
  async history(owner:string,shop:string){
   const {data,error}=await client.from("ibi_report_revisions").select("revision,answers,wwnl,created_at").eq("owner_id",owner).eq("shop_id",shop).order("revision",{ascending:false}).limit(10);
   if(error)throw Error("history");return data??[];
  },
  async append(owner:string,shop:string,input:{expected:number;answers:Record<string,string>;wwnl:Record<string,string>}){
   const {error}=await client.from("ibi_report_revisions").insert({owner_id:owner,shop_id:shop,revision:input.expected+1,answers:input.answers,wwnl:input.wwnl});
   if(error?.code==="23505")return "CONFLICT";
   if(error)throw Error("append");return "SAVED";
  }
 });
};
export const GET=route;
export const POST=route;
