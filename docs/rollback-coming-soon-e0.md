# Rollback checkpoint — before Coming Soon cutover

Captured 2026-12-04T18:04:16Z from the live zone. Production was still the Astro marketplace. The Coming Soon route was not attached.

Preserved markers are in `launch/rollback/production-2026-12-04.json`.

| Request | Live result to restore |
|---|---|
| `https://findlocaltattooartists.com/` | 200, title `Poco Loco’s Local Tattoo Artists`, SHA-256 `cc148dd8119e84eb9007a8e26b7b7545f2eb274535093800a4e0c30e6b9e4182` |
| `https://findlocaltattooartists.com/search` | 200, title `Search · Poco Loco’s Local Tattoo Artists` |
| `https://findlocaltattooartists.com/artist/login` | 200, artist login title |
| `https://www.findlocaltattooartists.com/` | 301 to `https://findlocaltattooartists.com/` |
| `http://findlocaltattooartists.com/` | 200, same marketplace page (Cloudflare answered HTTP directly) |

The production Worker name is `findlocaltattooartists`. It was not downloaded and it was not deleted. `flta-public-landing` has no routes.

## How to roll back

1. Leave Worker `findlocaltattooartists` deployed.
2. If the apex route is moved to `flta-public-landing`, point that route back at `findlocaltattooartists`.
3. Do not change DNS, nameservers, or mail.
4. Re-check the table above. Home and search must show Poco Loco again, and they must not be 404.

`node --test launch/rollback.test.mjs` switches a local gate from the Coming Soon handler back to these preserved markers and checks that home is Poco Loco and `/search` is not 404. That tests the checkpoint. It does not simulate the Cloudflare API, because the live route was not moved.
