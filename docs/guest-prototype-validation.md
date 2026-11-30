# Guest discovery prototype — acceptance plan

Refs #1. Scope: search UX only, no changes to query matching, permissions, payments, data collection, deployment or moderation. Baseline main `daa39510d5128db0084370c90dc295590a278a64`.

## Local synthetic replay (not yet executed)

Run `npm ci`, `npm run check`, `npm test`, `npm run build`, then `npm run dev` with no Supabase or external mail credentials. Use only the local fictional fixtures. At mobile width 390px and desktop width 1280px, record the observed result for each case; no actual guest data.

| Case | Action | Expected result |
|---|---|---|
| G01 | Open `/search` | City picker; both supported cities; explanation that booking requires artist confirmation; no payment |
| G02 | Search `fine line` or select Phoenix and fine-line | Approved fictional matching artist only; profile reachable |
| G03 | Search `zz-no-match-zz` | Explicit no-match state and links to both supported cities |
| G04 | Search `Miami` | Outside-service-area notice; no substitution of other artists |
| G05 | Click clear search and filters | `/search` without query parameters; city picker |
| G06 | Use keyboard Tab and Enter | Search and recovery links reachable; visible focus |
| G07 | Search pending Casey Quinn and hidden Riley Cho | No public matching card |
| G08 | Open approved artist profile, request a booking using synthetic guest details, inspect demo inbox, then have the fictional artist confirm | Request is not presented as confirmed until artist action; no external email or payment |

Record pass/fail/not run and evidence per case, including viewport, branch SHA and independent reviewer. A source inspection is not a browser run. No test result has been claimed by this document. CI and manual replay must pass before requesting owner merge.

## Learning evidence

Skills demonstrated by the change: reviewing an existing codebase, defining a product problem, identifying failure states, designing recovery paths, writing accessible HTML, version control, and preparing acceptance tests. Individual proficiency and external course completion remain unverified; the owner must perform and record their own learning activity. No public launch or new authority is implied.
