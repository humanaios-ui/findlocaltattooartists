# Standalone Worker runtime — E0

Verified 2026-12-04 in workerd `1.20261123.1` (the binary shipped with Wrangler 4.168.0). The entry was `launch/index.mjs` with the WebP loaded as a `Data` module, compatibility date `2026-11-30`. That date is the newest this binary accepts. Requests were absolute-form HTTPS sent straight at the Worker, so `request.url` was the public URL rather than a local dev host.

| Request | Result |
|---|---|
| `GET https://findlocaltattooartists.com/` | 200, Coming Soon, no `<script>` |
| `GET /assets/landing.css` | 200, contains `hero-life` |
| `GET /assets/flta-world-gorilla.webp` | 200, SHA-256 `31135c9f243ef1a40be33edc0877dc2d34755d2d5248427603423e8c3db60a6e`, magic RIFF/WEBP |
| `GET https://www.findlocaltattooartists.com/search?x=1` | 301 to `https://findlocaltattooartists.com/search?x=1` |
| `GET http://findlocaltattooartists.com/?x=1` | 308 to `https://findlocaltattooartists.com/?x=1` |
| `POST https://findlocaltattooartists.com/` | 405 |
| `GET https://flta-public-landing.workers.dev/` | 404 |
| `GET /search` and `GET /artist/login` | 404 |

The Worker started only after the artwork import passed the WebP magic gate. `launch/wrangler.jsonc` still has no routes. This run did not contact the Cloudflare API and did not change the live zone.
