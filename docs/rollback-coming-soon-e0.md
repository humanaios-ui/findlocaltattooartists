# Rollback checkpoint — Coming Soon cutover

The apex route was moved on 2026-12-04T18:31Z.

| Item | Value |
|---|---|
| Zone | `findlocaltattooartists.com` `74e96c7deedd75bc088f202628bc6449` |
| Route | `6c2a5027ed6144cfab392d06eedddcce` |
| Pattern | `findlocaltattooartists.com/*` |
| Now serves | `flta-public-landing` version `5bd4cf63-652c-4fe0-bc2a-7968c792db27` |
| Git SHA uploaded | `30873efe348706b0fc57d95accfe046ab605bfa9` |
| Previous script, still deployed | `findlocaltattooartists` (last modified 2026-12-03T14:03:15Z) |

`www` is not a Worker route. It still returns 301 to the apex. That redirect was left alone.

Pre-cutover response markers remain in `launch/rollback/production-2026-12-04.json`, captured 2026-12-04T18:04:16Z:

| Request | Result to restore |
|---|---|
| `https://findlocaltattooartists.com/` | 200, title `Poco Loco’s Local Tattoo Artists`, SHA-256 `cc148dd8119e84eb9007a8e26b7b7545f2eb274535093800a4e0c30e6b9e4182` |
| `https://findlocaltattooartists.com/search` | 200 |
| `https://findlocaltattooartists.com/artist/login` | 200 |
| `https://www.findlocaltattooartists.com/` | 301 to `https://findlocaltattooartists.com/` |
| `http://findlocaltattooartists.com/` | 200 marketplace page at capture time. After cutover the Worker answers HTTP with 308 to HTTPS. |

## How to roll back

1. Do not delete Worker `findlocaltattooartists`.
2. PUT the same route back to that script. Pattern stays `findlocaltattooartists.com/*`.
3. Do not change DNS, nameservers, or mail.
4. Re-check the table above. Home and search must show Poco Loco again, and they must not be 404.

The local test `node --test launch/rollback.test.mjs` still proves the checkpoint markers. The live route was not flipped back after the cutover, because that would take the accepted page down. The reverse change is the same route update that was used to go forward.

## Observed after the move

- `/` 200, title `Find Local Tattoo Artists | Coming Soon`, no script, `cache-control: no-store`.
- `/assets/landing.css` 200, `text/css`, contains `hero-life`.
- `/assets/flta-world-gorilla.webp` 200, SHA-256 `31135c9f243ef1a40be33edc0877dc2d34755d2d5248427603423e8c3db60a6e`.
- `/search`, `/artist/login`, and `/terms` 404.
- `https://www.findlocaltattooartists.com/` 301 to the apex.
- `http://findlocaltattooartists.com/` 308 to HTTPS.
- `https://flta-public-landing.humanaios.workers.dev/` 404.
- The first homepage request was a Cloudflare cache HIT of the old page. The next request was the Coming Soon page. Cache purge returned 401 for this token. New responses send `no-store`.
