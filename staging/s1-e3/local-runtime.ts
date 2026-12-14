// Only a private local PostgreSQL socket. No provider key, remote DB, storage or mail.
import {bindMarketplace, type ProtectedMarketplace} from './request-boundary';
import pg from 'pg';
import {lstat} from 'node:fs/promises';
const fixtureId='00000000-0000-4000-8000-000000000101';
const fixture=Buffer.from('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAgA0JaQAA3AA/vuUAAA=','base64');
export async function localMarketplace(request:Request):Promise<ProtectedMarketplace|null>{
 if(process.env.FLTA_S1_LOCAL!=='1')return null;
 const host=process.env.FLTA_S1_SOCKET??'';
 if(!/^\/tmp\/flta-s1-[a-zA-Z0-9_-]+\/socket$/.test(host))return null;
 const st=await lstat(host);if(!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid?.()||(st.mode&0o077)!==0)return null;
 const env={S1_MODE:'synthetic-only',REVIEW_MODE:'synthetic-only',ACCESS_ISSUER:process.env.FLTA_S1_ACCESS_ISSUER,ACCESS_AUD:process.env.FLTA_S1_ACCESS_AUD,REVIEW_EMAILS:process.env.FLTA_S1_EMAILS};
 return bindMarketplace(request,env,async(role,statement,params=[])=>{
  const user=role==='flta_beta_catalogue'?'flta_s1_catalogue_login':'flta_s1_booking_login';
  const client=new pg.Client({host,port:5432,database:'flta_s1_marketplace',user,password:'',ssl:false,connectionTimeoutMillis:3000,statement_timeout:3000});
  await client.connect();
  try{
   await client.query('begin');
   const identity=(await client.query('select session_user as name, rolsuper, rolbypassrls from pg_roles where rolname=session_user')).rows[0];
   if(!identity||identity.name!==user||identity.rolsuper||identity.rolbypassrls)throw Error('invalid local role');
   await client.query(role==='flta_beta_catalogue'?'set local role flta_beta_catalogue':'set local role flta_beta_booking');
   const r=await client.query(statement,params);await client.query('commit');return r.rows;
  }catch(e){await client.query('rollback');throw e}finally{await client.end()}
 },async id=>id===fixtureId?fixture:null);
}
