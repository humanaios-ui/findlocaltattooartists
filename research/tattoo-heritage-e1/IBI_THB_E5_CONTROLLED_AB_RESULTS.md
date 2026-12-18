# FLTA E5 — Separate IBI + THB versus DRIP-guided joined evidence

**Date:** 2026-12-05 · **Study status:** automated UI exercise only, no human participants · **authority_effect: NONE**

## Identical evidence, different presentation

Condition **A** presented three cards separately: historical source, IBI business evidence, and WWNL/resource question. Condition **B** presented the **same words, links and five questions** in a sequential DRIP path. Four synthetic scenarios were tested: Fine Line/Fort Walton Beach (LB indexed style report and disputed address); Japanese/Phoenix (historical influence vs current unknown studios); diverse Indigenous traditions/global (separate cultural authorities); and Anime (historical source unknown).

The standalone, zero-network HTML trial was executed in Chromium at desktop (1200 px) and mobile (390 px), also with reduced motion. Three browser scripts per arm/scenario yielded **12 runs per arm**, **60/60 correct answers per arm**, **zero false claims under correct-answer scripts**, and **12/12 task completions per arm**. Negative controls submitted five deliberately incorrect answers for each of four scenarios per arm, yielding **8/8 expected five-false-claim outcomes**. Evidence fingerprints were identical between arms. No unexpected network requests, JavaScript errors or horizontal overflow were detected.

| Measure | A separate | B connected DRIP |
|---|---:|---:|
| Scripted trials | 12 | 12 |
| Quiz accuracy under answer-key script | 60/60 | 60/60 |
| Incorrect claims under answer-key script | 0 | 0 |
| Task complete under script | 12/12 | 12/12 |
| Median scripted elapsed time | 332.5 ms | 325.0 ms |
| Real participants | 0 | 0 |
| Real human comprehension difference | **UNKNOWN** | **UNKNOWN** |

The **7.5 ms median gap is not evidence of faster human navigation**. Both arms were driven by an automated answer key, so these outcomes establish reproducible scoring and functional parity, not a real-world benefit. This result does **not** justify rollout or redesign. The interactive HTML and raw automation JSON remain local research artifacts unless separately reviewed and admitted.

## Next independent comparison

Independent humans or consented evaluators must be randomly assigned to A/B with balanced cases; the evaluator must not see the answer key. Capture user completion, quiz correctness, false claims about artists or cultural rights, elapsed real human time, navigation steps, and accessibility issues. Publish only aggregated, consent-safe results after independent review. Compare against baseline; stop if the guided journey produces more false associations or blocked keyboard use.

No deployment, live IBI desk data, scraped artwork, contact with businesses, account or booking action occurred.
