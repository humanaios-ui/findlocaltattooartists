const HTML = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Find Local Tattoo Artists | Coming Soon</title><meta name=\"description\" content=\"Find Local Tattoo Artists — the digital tattoo experience is coming soon.\"><link rel=\"canonical\" href=\"https://findlocaltattooartists.com/\"><link rel=\"stylesheet\" href=\"/assets/landing.css\"></head><body><main><div class=\"notice\">Coming soon · Public development preview</div><details class=\"motion-control\"><summary>Pause or resume DRIP motion</summary><p>Motion paused. Close this control to resume.</p></details><section class=\"original-hero\" aria-labelledby=\"hero-title\"><img src=\"/assets/flta-world-gorilla.webp\" alt=\"A black gorilla seen from behind with a sculpted topographical world map across its back\"><div class=\"original-hero-shade\"></div><h1 class=\"original-hero-title\" id=\"hero-title\"><span>Find Local</span><span>Tattoo Artists</span></h1><p>Connect with Tattoo Artists & Shops Worldwide <span class=\"sub\">Planned experience · Launch markets: Phoenix and Fort Walton Beach</span></p></section><section class=\"summary\"><p class=\"eyebrow\">FLTA / Local craft</p><h2>Find Local Tattoo Artists</h2><p>DRIP will guide you through discovery, artist profiles and the digital tattoo studio. We are building the experience now.</p><div class=\"tester\"><h2>Private tester entrance</h2><p>Invitation-only testing is not open yet.</p></div><p class=\"muted\">No public registration, booking or payment is available yet.</p></section></main></body></html>";
const CSS = "html{color-scheme:dark;background:#1a1a1d}*{box-sizing:border-box}body{margin:0;background:#1a1a1d;color:#f5efe6;font:1rem/1.6 system-ui,Arial,sans-serif}main{max-width:1160px;margin:0 auto}.notice{padding:9px 16px;background:#7a1f2b;color:#fff8f0;text-transform:uppercase;font-size:.75rem;letter-spacing:.08em;text-align:center}.original-hero{position:relative;height:min(72vh,680px);min-height:520px;overflow:hidden;background:#070707}.original-hero img{width:100%;height:100%;display:block;object-fit:cover;object-position:center 40%;transform-origin:50% 78%;transform:scale(1.04);animation:hero-life 20s ease-in-out infinite}@keyframes hero-life{0%,58%,100%{transform:scale(1.04) translateY(0) rotate(0deg)}7%{transform:scale(1.065) translateY(-1.1%)}14%{transform:scale(1.035) translateY(.15%)}22%{transform:scale(1.06) translateY(-.9%)}30%{transform:scale(1.038) translateY(.1%)}40%{transform:scale(1.058) translateY(-.7%)}50%{transform:scale(1.04) translateY(0)}68%{transform:scale(1.11) translateY(-2.6%) rotate(-.5deg)}76%{transform:scale(1.08) translateY(-.4%) rotate(.6deg)}86%{transform:scale(1.045) translateY(0) rotate(0deg)}}.motion-control{padding:.45rem 1rem;background:#222225;color:#f5efe6;text-align:center;font-size:.875rem}.motion-control summary{cursor:pointer;min-height:44px;line-height:44px;outline-offset:3px}.motion-control summary:focus-visible{outline:2px solid #f5efe6}.motion-control p{margin:.2rem 0 .65rem}.motion-control[open]+.original-hero img{animation-play-state:paused}@media (prefers-reduced-motion:reduce){.original-hero img{animation:none;transform:scale(1.04)}.motion-control{display:none}}.original-hero-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.66) 0%,transparent 27%,transparent 63%,rgba(0,0,0,.93) 100%)}.original-hero-title{position:absolute;z-index:1;top:7%;left:18px;right:18px;display:grid;color:#b85a2c;font-family:\"Old English Text MT\",Georgia,serif;font-size:clamp(43px,13vw,78px);line-height:.9;text-align:center;text-shadow:0 3px 18px #000,0 1px 0 #4f1c0c;margin:0}.original-hero-title span:last-child{margin-top:8px}.original-hero>p{position:absolute;z-index:1;left:24px;right:24px;bottom:28px;color:#fff;font-size:15px;font-weight:500;line-height:1.35;text-align:center;text-shadow:0 2px 12px #000;margin:0}.sub{display:block;font-size:.8rem;margin-top:.65rem}.summary{max-width:740px;margin:auto;padding:2rem 1.25rem 3rem;text-align:center}.eyebrow{color:#c58e93;font-size:.7rem;font-weight:600;letter-spacing:.17em;text-transform:uppercase}h2{font:500 clamp(1.4rem,4vw,2rem)/1.2 Georgia,serif}.tester{border:1px solid rgba(245,239,230,.25);background:#222225;padding:1rem;margin:1.5rem 0}.tester h2{margin:.3rem}.muted{color:#aaa39a;font-size:.85rem}@media(min-width:768px){.original-hero{height:min(78vh,760px)}.original-hero-title{top:6%;font-size:86px}.original-hero>p{bottom:38px;font-size:18px}}";
const HOST = 'findlocaltattooartists.com';
const CANONICAL = `https://${HOST}`;
const encoder = new TextEncoder();
const COMMON = Object.freeze({
  'content-security-policy': "default-src 'none'; script-src 'none'; style-src 'self'; img-src 'self'; font-src 'none'; connect-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; media-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
  'cross-origin-resource-policy': 'same-origin',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
  'x-dns-prefetch-control': 'off',
  'x-permitted-cross-domain-policies': 'none',
  'strict-transport-security': 'max-age=15552000',
});

function copyArtwork(artwork) {
  let bytes;
  try {
    if (typeof artwork === 'string' || artwork == null) throw new TypeError('Artwork required');
    bytes = new Uint8Array(artwork);
  } catch (error) {
    if (error instanceof TypeError && error.message === 'Artwork required') throw error;
    throw new TypeError('Artwork required');
  }
  const webp = bytes.byteLength >= 12
    && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  if (!webp) throw new TypeError('Artwork required');
  return bytes;
}

function byteLength(body) {
  if (typeof body === 'string') return encoder.encode(body).byteLength;
  return body.byteLength;
}

export function createHandler(artwork) {
  const bytes = copyArtwork(artwork);
  return function handle(request) {
    try {
      const url = new URL(request.url);
      const reply = (body, status, type = 'text/plain; charset=utf-8', extra = {}) => new Response(request.method === 'HEAD' ? null : body, {
        status,
        headers: {...COMMON, 'content-type': type, 'content-length': String(byteLength(body)), ...extra},
      });
      if (url.username || url.password) return reply('Not found', 404);
      const apex = `${CANONICAL}${url.pathname}${url.search}`;
      if (url.host === `www.${HOST}` && (url.protocol === 'http:' || url.protocol === 'https:') && (request.method === 'GET' || request.method === 'HEAD')) {
        if (new URL(apex).host !== HOST) return reply('Not found', 404);
        return reply('', 301, 'text/plain; charset=utf-8', {location: apex});
      }
      if (url.host !== HOST) return reply('Not found', 404);
      if (url.protocol === 'http:' && (request.method === 'GET' || request.method === 'HEAD')) {
        const location = `${CANONICAL}${url.pathname}${url.search}`;
        if (new URL(location).host !== HOST) return reply('Not found', 404);
        return reply('', 308, 'text/plain; charset=utf-8', {location});
      }
      if (url.protocol !== 'https:') return reply('Not found', 404);
      if (request.method !== 'GET' && request.method !== 'HEAD') return reply('Method not allowed', 405, undefined, {allow: 'GET, HEAD'});
      if (url.pathname === '/') return reply(HTML, 200, 'text/html; charset=utf-8', {'x-robots-tag': 'index, follow'});
      if (url.pathname === '/assets/landing.css') return reply(CSS, 200, 'text/css; charset=utf-8');
      if (url.pathname === '/assets/flta-world-gorilla.webp') return reply(bytes, 200, 'image/webp');
      return reply('Not found', 404);
    } catch {
      return new Response('Not found', {status: 404, headers: {...COMMON, 'content-type': 'text/plain; charset=utf-8'}});
    }
  };
}
