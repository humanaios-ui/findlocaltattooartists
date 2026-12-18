# FLTA E6 — Reverse-engineering tattoo style development from IBI × THB

**Date:** December 5, 2026 · **Status:** research-only, source-bound · **Authority:** NONE · **No live integration**

## Intention and evidence correction

The IBI frozen public cohort is **14 businesses** (7 Fort Walton Beach, 7 Phoenix), **not 14 verified artists**. The current public data does not establish 14 artist histories or personal artistic development. This E6 experiment tests a bounded method to connect a business's own artist/style descriptions to FLTA's 14 style vocabulary and Tattoo Heritage Band's historical context without inventing teaching, rights, or training needs.

## Five stages to reverse-engineer without copying artwork

1. **Business and actor identity.** Distinguish studio, individual artist, physical studio and historic practitioner. Preserve source date and disagreements.
2. **Observable, authorized style evidence.** Examine a first-party artist bio and an attributed, permissioned work sample; separate *self-reported style*, *studio marketing*, *subject interest*, *third-party reports*, and *unverified visual classification*. Do not download or copy artwork or scrape galleries.
3. **Development over time.** Compare **dated** authorized portfolio specimens. Map technique shifts (line weight, shading, palette, subject, tools, client workflow), not people's ancestry. Without dated samples, development **UNKNOWN**.
4. **THB historical relationships.** Link a style to source-backed history without treating similarity as an apprenticeship. Teaching and influence are separate relationship types. Respect cultural authority and art rights.
5. **IBI → Resource Miner.** Ask What Should We Learn/Ask (WWNL) questions on technique, learning needs, attribution, portfolio import and tools. Search **existing** licensed/free resources only after the artist confirms a need; independently verify eligibility, cost, rights and actual benefit.

## Four public evidence specimens (not 14 verified artist mappings)

| IBI business | Public finding | Safe status | What must remain unknown |
|---|---|---|---|
| **TS — 27 Tattoo Studio, Phoenix** | Current first-party artist page identifies Anthony Triana (Blackwork, Geometric), Lina Lovely (Illustrative), Eric Jones (Neo-Traditional, Illustrative), Kaitlyn Egan (Traditional), and David O'Donnell (Neo-Traditional, Illustrative). | **Five published artist self-descriptions; eight stated style edges**, unverified independently. | Their chronological artistic development, training, master-student genealogy, ownership/permission to republish artwork. The site lists *anime* as a David subject interest, **not a verified FLTA Anime specialization**. |
| **GA — Grand Avenue Tattoo, Phoenix** | Current first-party service page lists Black & Grey Realism, Fine Line, Neo-Traditional, Traditional, Illustrative at the studio level. | **Five studio marketing style categories**, not attributed to a specific artist by this source. | Which artist practices which style, independent proficiency, or any named teacher. |
| **GW — GreyWash Ink Tattoo, Phoenix** | First-party service page describes broad black-and-grey tattoo work. | **Adjacent category only**; cannot silently promote into FLTA's narrower *Black & Grey Realism* credential. | A particular artist's realism proficiency and dated history. |
| **LB — Creating Beauty By Lana, Fort Walton Beach** | The pinned IBI public record reports Fine Line from a third-party style index and has a location conflict. | **Third-party reported, unverified, location HOLD.** | Artist/studio identity alignment, current availability, address, training history. |

**Remaining 10 IBI businesses:** No tattoo-style evidence was assessed in this narrow E6 replay. This does **not** mean they have no recognizable styles or lack expertise. The sources and artist histories require separate review, one business at a time.

## New discrepancy discovered

IBI PR #24 records 27 Tattoo Studio at **600 N 4th St #141**; its currently retrieved first-party artist page displays **600 N 4th Street 145F**. This is a candidate **G05 location conflict** (suite numbers), not an adjudicated correction. Hold the location claim and preserve both texts with retrieval time and URLs. Do not infer current physical service routing from either one without independent verification.

## Source and provenance

- IBI public 14-business frozen cohort, PR #24 pinned `75a7bc07d53bf80dc2610f302f249019daedaa16`: `research/ibi/workflow-map.mjs`. No private field desk content read or imported.
- FLTA canonical taxonomy: `src/lib/styles.ts`; THB PR #25 includes 10 source-linked contexts and nine transmission cases. The historical context gives **no** rights to clone artworks or assert teacher lineage.
- 27 Tattoo first-party artist descriptions: https://www.27tattoo.com/artists
- Grand Avenue studio first-party service description: https://grandavenuetattoo.com/get-a-tattoo/
- GreyWash studio first-party black-and-grey description: https://greywashtattoo.com/black-and-grey-tattoos-phoenix/
- LB third-party Fine Line index cited by pinned IBI: https://www.tattooshops.net/styles/fine-line/florida/

The source pages are public websites, but a self-description is not an independent license, certification, proven lineage, or artist authorization for FLTA inclusion.

## Executable checks and exact boundaries

- `style-development-e6.json`: fourteen public business records, supported/unknown style evidence and source links.
- `style-development-e6.mjs`: pure projection into **typed candidate** edges with `authority_effect:NONE`; no web calls, storage, profile or booking creation.
- `style-development-e6.test.mjs`: 14 tests (12 work without repo copies; two additional checks require source and pinned IBI checkout in CI). Checks that a subject interest cannot be silently promoted to a style, that studio and individual artist claims stay distinct, that address disputes remain, and that no lineage is manufactured.

**Synthetic local replay:** 14/14 assertions pass with external provenance checks not run locally (`CI` unset). Authoritative source alignment can only be admitted after separate repo checkout CI reads `src/lib/styles.ts` and pinned PR #24 public cohort. No human subject study or production test has occurred.

## E5 baseline comparison retained

The prior **E5 offline A/B trial** compared separate IBI and THB cards (A) with DRIP's connected History → Business → Resource question journey (B), using identical material for Fine Line, Japanese, Tribal and Anime. Browser automation ran 12 scripted tasks per arm, 60/60 correct answers in each, zero false claims under correct-answer scripts, and 12/12 completions each. Median scripted elapsed times: **333 ms A versus 325 ms B**. Those milliseconds reflect automation, **not real user speed or a proven improvement**. Eight negative-control runs produced five false-claim detections each. **Human participants: zero. Actual comprehension and human benefit: UNKNOWN.**

## Falsifiable next experiment

Compare two equivalent, consent-controlled flows for a fictional artist: **A** shows a public bio, style tag, and links separately; **B** shows the same sources arranged as a typed, source-linked DRIP / THB graph with one WWNL question. Ask five questions: Which artist self-reports what style? Is an anime subject a genre specialization? Is the studio's style an individual skill? Is a given teacher-student relationship documented? What is required before sharing a resource or artwork? Measure **correctness, unsupported claims, steps, elapsed human time, and task completion**. Falsify B if it increases false confidence or costs more time without a verified gain. Preserve a text-only and reduced-motion route.

**Disposition:** A narrow E6 research candidate lands on track with INTENT-OS and Resource Miner. No release, account changes, provider contact, scraped media, rights assumption, marketplace listing, automatic genealogy or legal/cultural permission. The Anderson family project remains excluded.
