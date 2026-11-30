# Private prototype walkthrough — guest discovery to booking

Scope: existing two-city marketplace (M6–M9 in #1). Use fictional demo records only. This is a proposed acceptance script, not evidence of execution, public launch, legal approval, or user research.

## Setup

Use the Node version in `.nvmrc`. In an isolated checkout with no production environment variables or secrets, run `npm ci` and `npm run dev`. Open the local URL printed by Astro. Do not expose the dev server to the internet. Restart it before a fresh run; use the documented fictional accounts in README.md. For guest inputs use fictional names and addresses ending in `.invalid`. Never share private booking links, passwords or inbox contents in screenshots.

## Acceptance steps

| ID | Action | Expected observation |
| --- | --- | --- |
| G01 | Open home and search Phoenix | Public seed results only; Rosa Navarro appears before nonfeatured Leo Park. Pending Casey Quinn and hidden Riley Cho are absent. |
| G02 | Search with city Fort Walton Beach | Only that city's public listings appear (June Calder and Andre Wells). |
| G03 | Search for Destin | Explicit outside-service-area message and links to both supported cities. No artist results. |
| G04 | Set Phoenix and watercolor | No matches; explicit empty state and supported-city links. Clear search and filters returns to the city picker. |
| G05 | Open Rosa Navarro from search | Public profile and approved portfolio are visible. Booking is a request, not instant confirmation or payment. |
| G06 | Send a fictional guest booking request with age acknowledgment | Request is recorded as requested, with a private guest management link and local demo email evidence. Without age acknowledgment it must not succeed. |
| G07 | Use a separate browser session to sign in as the demo artist and confirm the request | Guest status becomes confirmed only after the artist decision; no money moves. |
| G08 | In the same demo, open the moderation queue as the demo operator | Pending listing and pending images can be reviewed independently. Approving a listing does not approve its images. |
| G09 | Repeat G03–G05 at narrow mobile width and using keyboard only | Recovery links are reachable, focus visible, and text readable without horizontal scrolling. |

## Figma design handoff

Use the existing brand and visual language, not a new brand. Create frames for mobile and desktop: search, results, no matches, outside service area, artist profile, request sent and confirmed. Connect recovery links to the supported city screens. Distinguish requested from confirmed in words, not color alone. Use fictional content and no private management URLs.

The Astro app is the functional reference; a Figma frame alone does not prove any booking or security behavior. No private registry, package installation, account change, or new library is required for this slice.

## Evidence and skills

Record base and tested commit SHA, date, browser and viewport, test ID, actual outcome, PASS/FAIL/NOT_RUN, and a redacted screenshot or reproducible note. Run `npm run check`, `npm test`, and `npm run build`. Record any skipped test separately. Require all nine manual checks to pass and CI to be green before calling this slice verified. Independent review precedes human merge.

Learning evidence: user-flow mapping, responsive UI, accessibility, form-state reasoning, functional QA, Git branching, and source-linked acceptance criteria. Credit only work actually performed by the learner; no claim of credential or course completion.

No new cities, payments, real customers, public deployment, registry publication, or production database changes.
