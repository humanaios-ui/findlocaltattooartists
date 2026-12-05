# Tattoo Heritage Band — FLTA Tattoo Heritage E1 (research, not release approval)

**Room name ratified:** **Tattoo Heritage Band**. This is the user-facing name of the optional tattoo history, styles, artist-lineage and personal collection experience. “Band” denotes a voluntary creative community, **not** biological family, proven artistic descent, or an identity credential. The generic Tattoo Family Album remains an opt-in feature inside the Band, not the room name.

**Human direction, 2026-12-05:** Ratify *tattoo history → style taxonomy → tattoo-artist artistic lineage / “genetics”* and a **generic Tattoo Family Album** concept. Use the repository's real webpage styles; remap DRIP's embodied movement and global/local resource selection. Exclude all **personal family albums and named genealogy projects from this integration**. No personal records are read, uploaded, transferred or deleted. The independent Heritage Miner reader is preserved separately.

**Authority effect: NONE for code, data, publication, grants or site deployment.** This is a research/implementation proposal for independently reviewed admission. Do not merge or expose a live feature from this study alone.

## Existing contract and exact reuse

- `src/lib/styles.ts` is authoritative for **14 names/slugs**, checked at exact PR head by `movement.test.mjs`. Do **not** mutate the marketplace taxonomy on this branch.
- `src/lib/search.ts`, `src/lib/cities.ts` and FLTA issue #1 restrict actual artist discovery to **Phoenix and Fort Walton Beach**; no global-supply promise. Read the *exact* latest source for any deployment implementation.
- `src/lib/guide-navigation.ts` + `src/components/WitnessGuide.astro` are a small **route-aware DRIP guide**, not an avatar motion engine or source of permission.
- Operations #1520 defines the **conceptual** DRIP hero: breathing idle; map on back; geographic zoom; zoom out to selected virtual shop; accessible direct routes; optional silent-by-default voice and separately regulated sound. The movement is **not presently a verified live application**.
- Operations #1519 and #1091 distinguish **candidate resources** from **controlled/available resources** and support global educational knowledge versus location-limited availability. The open FLTA PR #24 is an **IBI private research desk**, not verified as the specific global/local selection PR the operator recalled. Preserve that link as unresolved rather than guessing.
- FLTA #9 / Operations #1523 retain staging, production release, legal, security, marketing and human-review gates. No new route, public ingestion, account/booking/payment API or redirect in this candidate.

## Graph: three boundaries and source semantics

**GLOBAL / history** `HistoricalSource --CONTEXT_FOR--> Style` is a supported contextual link, **not proof of single style origin**, cultural ownership, historical artist identity, teaching, or copyright permission. E1 initially had three grounded links and eleven `UNKNOWN` histories. The bounded E2 source audit now links **10/14 contexts**, retains **4 UNKNOWN histories** (Geometric, Color Realism, Ornamental, Anime), and independently verifies **zero exclusive style origins**. See `HISTORY_RESEARCH_E2.md` and `history-research.test.mjs`. A museum category is not artist lineage or a license.

**LOCAL / artists** `Artist --SELF_REPORTED_STYLE--> Style` can only become publicly discoverable on a verified, moderated, published artist profile in a supported market. Unverified artist matches remain absent, not hypothetical listings. `Artist --TAUGHT--> Artist` requires a dated, attributable teaching/apprenticeship source and participant permission; resemblance or shared style does not establish teacher lineage. `Artist --INFLUENCED_BY--> Artist` remains a distinct evidence type. This is **artistic lineage**, never inherited DNA.

**PERSONAL / Tattoo Family Album** is a generic, optional, owner-controlled collection of original or licensed tattoo stories and art. It has no automatic human genealogy or artist access, no public-default setting, and no personal-name link. A client explicitly chooses what to share in a later reviewed flow. No individual or family identity is present here.

**Cultural boundary:** The FLTA `tribal` style is an overly broad *marketplace category*, not a statement that multiple Indigenous cultural traditions share one origin or are publicly reproducible. History links must name source and nation when supported. A source link never grants commercial artwork reproduction. Traditional/ceremonial imagery remains on HOLD pending permission from appropriate rights/cultural authorities. Avoid training models on protected designs.

## DRIP movement remap (design only)

| Context | Movement concept | Public output | Boundary |
|---|---|---|---|
| `HOME_IDLE` | DRIP breathes; geographic map on his back | World overview plus style/history door | Idle motion is optional; no tracking |
| `REGION_FOCUS` | Zoom into selected map area | Real marketplace city filter *only* for Phoenix/FWB | Other cities: history yes; local service NO |
| `STYLE_HISTORY` | DRIP turns toward book/gallery | Museum/source links and explicit source limits | Links ≠ reproduction rights; context ≠ origin |
| `STYLE_GRAPH` | DRIP opens artist/style timeline | 14 exact FLTA styles; source states; documented teaching edges | Similarity does not prove lineage |
| `ARTIST_SELECTION` | DRIP zooms back out | Published moderated artist profile, if one is actually verified | No invented artist or availability |
| `VIRTUAL_STUDIO` | DRIP opens **selected** door | Existing artist route/portfolio *after* verified choice | No speculative booking/payment |
| `RESOURCE_CENTER` | DRIP's open hand presents choices | Global lessons vs location-scoped verified artist/work resources | Need and permission gate; never eligibility claim |
| `PRIVATE_ALBUM` | DRIP opens optional generic album | Consent-controlled owner collection | Not a family genealogy upload, no cross-service sync |
| `HOLD` | DRIP offers grounded fallback | Explanation, direct route, return | Avoid false success or coercive animation |

Conventional map/list and keyboard routes remain available. Respect reduced-motion preferences, give mute controls for any separately approved audio. Do not convert narration into authority or claim that the Gorilla asset is available for unrestricted remix: see `docs/artwork-rights-e0.md`.

## Verified source specimens / external research

- The Henry Ford, early-20th-century Percy Waters tattoo flash: https://www.thehenryford.org/collections/explore/articles/tatoo-history-at-thf (historical example for FLTA `traditional`; not unique style origin)
- Museum of Fine Arts Boston, *Tattoos in Japanese Prints*: https://www.mfa.org/exhibition/tattoos-in-japanese-prints (Japanese visual culture context; not a blanket translation of irezumi into all modern `japanese` work)
- Smithsonian/NMAI, *History and Renaissance of Native Tattoos* (2026-07-31): https://www.smithsonianmag.com/blogs/national-museum-american-indian/2026/07/31/the-history-and-renaissance-of-native-tattoos/ (cultural distinctness, authority and appropriation concerns; `tribal` category warning)

No external source imagery is copied; the URLs are links only. **Source availability and historical interpretation require independent review.** No real artist connection or benefit has been verified.

## Executable E1 evaluation

From repository root:

```sh
node --test research/tattoo-heritage-e1/movement.test.mjs
python3 -m http.server 8000
# open http://127.0.0.1:8000/research/tattoo-heritage-e1/preview.html
```

The source-tied tests verify: exact 14 styles; context-only museum links; unknown histories held; no false cultural origins; no false artist lineages; no verified public artist fabricated from synthetic data; global research remains discoverable while unsupported local supply is rejected; no invisible album sharing; accessible reduced-motion fallback; no authority or network side effects. The visual file is a **small source-fed HTML storyboard** with fictional artist names and a placeholder DRIP shape, not the licensed real hero and not a FLTA deployable route.

**B2 only (function):** Deterministic synthetic invariants. **B3 (human benefit): UNKNOWN.** Necessary next test: one consenting *fictional* artist, one original design, one public history entry; compare baseline style-search versus graph + DRIP motion on comprehension, time, wrong-turns, false local availability and unauthorized disclosure. Do not add a new database or global search platform for this experiment.

## Tattoo Heritage Band hero entrance (E1 research-only)

The existing FLTA **production homepage** is still static (`src/pages/index.astro` uses `hero.png` as a CSS background); its DRIP guide (`src/lib/guide-navigation.ts`) is route/context help, **not** an animated hero. The approved DRIP Gatekeeper concept is documented under Operations #1520.

The updated storyboard now exposes the bounded route **`HOME_IDLE` (concept breathing) → `HERITAGE_BAND` (DRIP reveals an optional global-history door) → `STYLE_HISTORY` / `STYLE_GRAPH` → `HOME_IDLE`**, with a reduced-motion equivalent and no fabricated production path. The existing geography route remains **`HOME_IDLE` → `REGION_FOCUS` (back-map zoom for a supported market) → verified artist selection → virtual shop**, with a HOLD for nonexistent/fictional artist profiles. DRIP's open hand remains the global/local resource chooser.

**Not implemented in the real homepage:** a rigged Gorilla DRIP, breathing hero, interactive map projected onto its back, map-camera transition, opened room/virtual shop animation, identity-bound personal album, or server-side authenticated gateway. Hero asset permissions, mapping sources, accessibility and no-false-artist gates require separate review before a deployable implementation. No existing homepage navigation, deployed assets or artist booking flows were changed by this experiment.

## E3: Historical cultural transmission research (nine case studies)

The optional Tattoo Heritage Band research now includes `transmission-cases-e3.json`, `transmission-cases-e3.test.mjs` and `TRANSMISSION_RESEARCH_E3.md`. Nine documented transmission mechanisms are kept distinct: printed flash and tools, visual influences, named master study, community-to-studio adaptation, practitioner learning, Māori revival supported by Sāmoan practitioners, Tongan revival guided by named Sāmoan masters, separately governed Native tattoo revival, and one documented contemporary watercolor technique. Each source has an explicit limit; **only Horihide → Ed Hardy is treated as a named studied-with link** in the bounded case set. Teaching evidence is not a biological genealogy or an artwork license. No production route or new artist connection is introduced. Run `node --test research/tattoo-heritage-e1/transmission-cases-e3.test.mjs` and check the E3 workflow. DRIP's four-agent propagation remains a **synthetic learning exercise**, not a reconstruction of any historical artist network.

## E4: IBI × Tattoo Heritage Band (pinned cross-branch source replay)

The smallest **read-only** shared path is `IBI public-source business signal → WWNL question → Resource Miner relevance candidate`, alongside the already source-linked THB historical context. It is **not** a verified local artist match, apprenticeship, payment, training, grants, photo license or private IBI record import. Reuse IBI [PR #24](https://github.com/humanaios-ui/findlocaltattooartists/pull/24) source IDs and source restrictions; **do not duplicate its field desk, data model, private notes, or unpublished staging access in this THB branch**. Dot retains ownership of IBI candidate progression.

Files: `IBI_THB_INTEGRATION_E4.md`, `ibi-thb-bridge-e4.mjs`, `ibi-thb-e4.test.mjs`; CI `.github/workflows/ibi-thb-e4-cross-branch.yml` independently checks the pinned IBI PR #24 public cohort and gap map against the THB research head. The sole IBI example with an explicit reported style, LB/Fine Line, stays **REPORTED_UNVERIFIED** with a conflicting location; it cannot be advertised to visitors. The other historical networks cannot be projected onto a present-day artist without new evidence and the artist's consent. No product code or deployment changed. `authority_effect: NONE`.
