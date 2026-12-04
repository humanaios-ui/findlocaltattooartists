const HOST = 'findlocaltattooartists.com';
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Find Local Tattoo Artists. Coming soon."><title>Find Local Tattoo Artists | Coming Soon</title><link rel="canonical" href="https://findlocaltattooartists.com/"><style>html{color-scheme:dark}body{margin:0;background:#240f18;color:#f5e7cd;font:1rem/1.6 system-ui,sans-serif}main{max-width:42rem;margin:auto;padding:clamp(2rem,8vw,7rem) 1.5rem;text-align:center}header{letter-spacing:.15em;text-transform:uppercase;color:#e1bd79}h1{font:700 clamp(2.5rem,8vw,5rem)/1.05 Georgia,serif;margin:1.5rem 0}p{max-width:34rem;margin:1rem auto}section{border:1px solid #b18e56;padding:1.25rem;margin-top:2rem;border-radius:12px}footer{margin-top:3rem;color:#decaa9}</style></head><body><main><header>FLTA</header><h1>Find Local Tattoo Artists</h1><p>Coming Soon</p><p>A place to discover tattoo artists and explore their work. We are building the experience carefully.</p><section aria-labelledby="tester"><h2 id="tester">Private tester entrance</h2><p>Invitation-only testing is not open yet.</p></section><footer>DRIP will guide the journey.</footer></main></body></html>`;
const HEADERS = Object.freeze({'content-type':'text/html; charset=utf-8','cache-control':'no-store','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','permissions-policy':'camera=(), microphone=(), geolocation=()','x-robots-tag':'noindex, nofollow'});
export function handle(request) {
  const url = new URL(request.url);
  const reply = (body, status, extra = {}) => new Response(request.method === 'HEAD' ? null : body, {status, headers:{...HEADERS,...extra}});
  if (url.protocol !== 'https:' || url.host !== HOST) return reply('Not found',404);
  if (request.method !== 'GET' && request.method !== 'HEAD') return reply('Method not allowed',405,{allow:'GET, HEAD'});
  if (url.pathname !== '/') return reply('Not available during prelaunch',404);
  return reply(PAGE,200,{'x-robots-tag':'index, follow'});
}
export default {fetch:handle};
