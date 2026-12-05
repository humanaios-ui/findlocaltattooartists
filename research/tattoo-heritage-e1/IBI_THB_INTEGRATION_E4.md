# Tattoo Heritage Band × Individual Business Intelligence — E4 integration experiment

**Date:** 2026-12-05 · **Authority effect:** NONE · **Scope:** synthetic/source-linked, read-only, no route installed.

## Actual inputs, not assumptions

**IBI public research** is the 14-business (7 Fort Walton Beach, 7 Phoenix) public-source cohort in [FLTA PR #24](https://github.com/humanaios-ui/findlocaltattooartists/pull/24), pinned here to `75a7bc07d53bf80dc2610f302f249019daedaa16`, `research/ibi/workflow-map.mjs` blob `ffa55cac6fc287f7b1086e38fd6f4dc254f21498`. Nine gap candidates (`G01`–`G09`) are in its `gap-map.mjs`. The seven-business authenticated **Individual Business Intelligence** field desk is a different, **unmounted**, owner-scoped research candidate. Its raw notes, consent inputs, WWNL responses, login identities, and account data cannot feed the public Tattoo Heritage Band. IBI documents public website information, mixed-date review testimony, unresolved conflicts and candidate resources; no verified demand, customer harm, benefit, or artist apprenticeship follows from those reports.

**THB historical research** is in this [draft FLTA PR #25](https://github.com/humanaios-ui/findlocaltattooartists/pull/25): exactly 14 names/slugs in `src/lib/styles.ts`; 10 bounded context sources, four UNKNOWN histories (`geometric`, `color-realism`, `ornamental`, `anime`); nine historical transmission cases in E3. In particular, *Horihide → Ed Hardy* is historical named study. It does **not** connect to an IBI studio without independent evidence.

## Integration model — share questions and source IDs, not inferred facts

```text
DRIP Home
    ↓ user selects Tattoo Heritage Band
Global THB historical style / source / transmission link
    ↓ type-safe, source-linked OPTIONAL research projection
IBI 14 public reports → G02 artist continuity / G07 education / G05 location
    ↓ ask WWNL question, no interview, no private note import
Resource Miner → candidate (relevance only; eligibility/cost/rights UNKNOWN)
    ↓ separate, artist-approved FLTA publication gate
Local artist listing/booking → NOT PART OF E4
```

### Crosswalk into existing IBI gaps

| IBI component | THB connection | What E4 is permitted to say |
|---|---|---|
| `G02` artist relationships | History distinguishes `STUDIED_WITH` / `INSPIRED_BY` / `PUBLISHED` | A historical example cannot prove a contemporary local teacher or artist affiliation |
| `G07` education/original artwork | Historical tools and apprenticeship examples suggest *research questions* and external educational resource searches | A museum document is not a currently enrollable class, grant, lesson license, or verified need |
| `G05` address contradictions | DRIP map must not use an uncertain address for verified local placement | Preserve both address claims; status HOLD |
| `G09` location routing | Artist and studio are different entities | No cross-studio artist-identity merge or automatic preferred studio |
| `G01/G03/G08` booking and deposits | THB is education, not a second checkout | Existing guest route, artist-approved links and external provider remain independent |
| `C04/C05` resource and cooperative hypotheses | Resource Miner can investigate consented tools, training, rights and ordinary supplies | Relevance is not eligibility, value, demand, authorization or savings |

### Two concrete tests grounded in the sources

**Specimen A — LB / Fine Line (public IBI review only).** The IBI public cohort notes that fine-line practice was *reported in an indexed review* for `LB`, while its address is conflicting. THB's Fine Line historical context references single-needle Chicano practice. E4 recognizes the **shared style label**, but: no proved artist expertise, no verified present location, no teaching lineage, no listing or booking. `mode=PUBLIC` hides that research signal; `mode=RESEARCH` may return the shop ID, source URI, `REPORTED_UNVERIFIED`, `CONFLICT_HOLD` and a **WWNL question**, never a published claim. This is not a recommendation to visit the shop.

**Specimen B — Japanese / Phoenix.** THB holds Edo-print influence and the Horihide/Hardy 1973 study example. An IBI Phoenix cohort exists, but **none of those histories is evidence of a Phoenix studio's Japanese style, lineage or local appointment capacity**. Show global history and `currentArtistAvailability=UNKNOWN`; do not fabricate a local result.

**Control specimens:** Indigenous `tribal` category remains a warning, not a single culture or reproduction license; unresolved Geometric/Color Realism/Ornamental/Anime histories remain UNKNOWN; outside the two marketplace cities, historical education still works but local artist lookup remains unavailable.

## Executable E4 artifact

- `ibi-thb-bridge-e4.mjs`: Pure, read-only projection of THB source context, E3 case mechanisms, canonical style IDs, frozen IBI public cohort IDs, selected IBI gap IDs, research-only report signals, WWNL and candidate eligibility state. **Rejects unknown input fields, private notes, forged verification, mismatched cities, unknown studios, and HTTP evidence links.** Never fetches, saves, posts, queries Supabase, calls an AI, publishes, creates a bookable artist, or contacts a business.
- `ibi-thb-e4.test.mjs`: Tests actual 14 style slugs, nine history cases, frozen 14 business IDs, **exact-pinned external PR24 source reading**, private/public boundary, reported fine-line signal and address conflict, unsupported styles and claims, current artist availability, cultural rights, and unknown histories.
- `.github/workflows/ibi-thb-e4-cross-branch.yml`: Uses one read-only checkout of THB PR #25 plus a **second checkout at PR #24's pinned SHA**, reading IBI `workflow-map.mjs`, `gap-map.mjs`, `desk.mjs` as text. **Does not execute the unmerged IBI code** or write to its branch. SHA and source mismatch must fail closed. CI result is not human benefit.

Run standalone:
```sh
node --test research/tattoo-heritage-e1/ibi-thb-e4.test.mjs
```
Run exact cross-branch replay with the pinned IBI checkout:
```sh
IBI_PR24_SOURCE_DIR=.ibi-pr24-source/research/ibi node --test research/tattoo-heritage-e1/ibi-thb-e4.test.mjs
```

If PR #24 advances, repeat the source reconciliation and change the explicit SHA, never silently assume compatibility. No new data table, replicated IBI database, artist account, crawler, public IBI route, or service was added.

## Falsifiable human-facing E5 candidate

**A baseline:** Guest sees separate public IBI business-workflow summaries and THB source-linked historical cards; no combined inference.

**B intervention:** Guest sees the *same* source material connected by a DRIP **historical context → business need → source/relevance question** path. No extra local artists, booking options, personal profiles or access rights. A researcher may see one extra WWNL question in an authorized separate workspace.

On five to ten **synthetic** scenarios, have independent blinded reviewers record:
1. Correctness of distinguishing historical apprenticeship from same-style appearance.
2. False local-artist, appointment, grant, training availability, or legal-rights claims (target **zero**).
3. False source attribution, ignored uncertainty and hidden conflicting addresses (target **zero**).
4. Median time and steps to identify an appropriate *question or source*.
5. Keyboard, nonanimated, reduced-motion and disabled-JS parity.
6. Human-reported usefulness versus verified task completion, separately.

**Reject integration** if B adds false artist matches or rights claims, increases task time without clearer understanding, makes sensitive IBI notes accessible to public users, or damages the live guest-to-artist path. Do not assume clickthrough, length of visits, or a passed test proves actual artist benefit.

**RESULT CLAIMS:** OBSERVED (source contracts and shapes); SUPPORTED (candidate source context only); INFERRED (G02/G07 learning fit); HYPOTHESIZED (better visitor comprehension); UNKNOWN (real artist demand, benefit, readiness, actual public UX). Human merge, deployment, access policy and IBI staging remain separate HOLD decisions.
