// Staging-only request binding. Never infer authorization from a host or a header.
import {verify} from '../../review/worker.mjs';
import {createProtectedMarketplace} from '../s1-e2/marketplace';
export type ProtectedMarketplace = ReturnType<typeof createProtectedMarketplace>;
type Env=Parameters<typeof createProtectedMarketplace>[1];
type Sql=Parameters<typeof createProtectedMarketplace>[2];
type Media=Parameters<typeof createProtectedMarketplace>[3];
export const betaOrigin='https://beta.findlocaltattooartists.com';
export function marketplaceRequestMode(request: Request, local: string | undefined, hosted: string | undefined) {
 const url = new URL(request.url);
 if (local === '1') return hosted === '1' ? 'closed' : 'local';
 if (hosted === '1') return url.origin === betaOrigin ? 'hosted' : 'closed';
 return url.hostname === new URL(betaOrigin).hostname ? 'closed' : 'standard';
}

export function hostedAccessEnv(env: NodeJS.ProcessEnv) {
 return {
  S1_MODE: 'synthetic-only',
  REVIEW_MODE: 'synthetic-only',
  ACCESS_ISSUER: env.FLTA_BETA_ACCESS_ISSUER,
  ACCESS_AUD: env.FLTA_BETA_ACCESS_AUD,
  REVIEW_EMAILS: env.FLTA_BETA_ACCESS_EMAILS,
 };
}
export async function verifyHostedBeta(request: Request, env: NodeJS.ProcessEnv, fetcher: typeof fetch = fetch) {
 return new URL(request.url).origin === betaOrigin &&
  Boolean(await verify(request.headers.get('cf-access-jwt-assertion'), hostedAccessEnv(env), fetcher));
}

export function closed(status:number){return new Response('Staging unavailable',{status,headers:{'cache-control':'private, no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'}})}
export async function bindMarketplace(request:Request,env:Env,sql:Sql,media:Media,fetcher:typeof fetch=fetch):Promise<ProtectedMarketplace|null>{
 if(env.S1_MODE!=='synthetic-only'||new URL(request.url).origin!==betaOrigin)return null;
 if(!(await verify(request.headers.get('cf-access-jwt-assertion'),env,fetcher)))return null;
 return createProtectedMarketplace(request,env,sql,media,fetcher);
}
export function allowedRoute(request:Request){
 const u=new URL(request.url);
 if(request.method==='GET')return ['/search','/phoenix','/fort-walton-beach'].includes(u.pathname)||/^\/artists\/[a-z0-9-]+$/.test(u.pathname)||/^\/api\/staging\/images\/[0-9a-f-]{36}$/i.test(u.pathname);
 return request.method==='POST'&&u.pathname==='/api/bookings'&&request.headers.get('origin')===betaOrigin;
}
