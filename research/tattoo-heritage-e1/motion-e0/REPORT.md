# FLTA / Tattoo Heritage Band — bounded chest-pulse motion E0

Experiment date: 2026-12-05  
Existing FLTA research: [PR #25](https://github.com/humanaios-ui/findlocaltattooartists/pull/25)  
Authority effect: **NONE**; research-only. No production route, release, user tracking, accounts, new DB, artist listings or legal rights.

## Objective

Test whether a user-invoked, 620 ms, silent chest-centered pulse clarifies that DRIP is opening the Tattoo Heritage Band **more effectively than a plain link**, without changing historical content or making the site less accessible.

The user-provided gorilla still is a **pose reference only**. Its provenance and redistribution rights remain UNKNOWN, so this study uses an original CSS-only geometrical placeholder. It is not a Gorilla rig, a biomechanical chest beat, a photograph, or a production DRIP image.

## Frozen experimental conditions

| Variable | A: Baseline | B: Intervention |
|---|---|---|
| Entry link | "Enter Tattoo Heritage Band" | Exact same link |
| Historical material | Same nine sourced E3 cases, same fourteen FLTA styles and four UNKNOWN modern histories | Identical DOM, citations and questions |
| Motion | None; immediate hash navigation | User-invoked 620 ms CSS pulse at geometric chest marker, then same hash navigation |
| Static/no-JS accessibility | Native `#room` anchor | Native `#room` anchor without JavaScript |
| Reduced motion | Direct link | Direct link, automatically no animation |
| During animation | N/A | Visible **Skip motion** button, immediately opens room |
| Audio, analytics, identity and external assets | None | None |

The comparison can be selected manually on the same offline HTML page. **No participant assignment, blinded evaluation or user data collection** has taken place. A person switching A→B learns the content, so within-person usage is a usability preview, not a valid blinded effectiveness result.

## Shared evidence and guardrails

The exact nine E3 case IDs/source URLs must match `../transmission-cases-e3.json`. The fourteen canonical style labels must match `../../../src/lib/styles.ts` and `../fixture.json` and must not silently mutate FLTA's product taxonomy. One named historical study relationship is documented in the E3 context; nine historical cases do not prove nine apprenticeships. Historical museum art is linked to its publisher only, not copied or commercially licensed. "Tribal" does not infer one origin or permission to reproduce ceremonial motifs.

## Automation results — functional verification only

Local Chromium browser automated checks, on desktop **1366×900** and mobile **390×844**, executed in source order:

- A opens the room through the same native link, without pulse.
- B activates the pulse, offers Skip, and opens the identical room.
- After the skip, the room's text content equals the baseline room content.
- `prefers-reduced-motion: reduce` bypasses pulse; source content remains available.
- Nine historical cards and fourteen style labels are visible in each condition.
- Three practice evidence-interpretation questions return a local-only **3/3** when given the expected answers.
- No JavaScript errors, outgoing network requests or mobile horizontal overflow detected in either viewport.

These checks validate control behavior and controlled content identity. The **3/3 is automated test input, NOT human comprehension or success**. Tool environment browser security policies may differ from an actual deployment.

## Follow-on human evaluation protocol, not yet run

1. Seek voluntary, informed reviewers; assign condition A or B before viewing, with the same tasks and sources. Do not collect name, genealogy, tattoo history, IP or analytics. Use approved research intake controls for any observations.
2. Task 1: Enter the Band. Task 2: Open a named historical source. Task 3: Identify which of four claims is actually supported (teacher, media influence, source-only context, unverified). Record completion, false teacher/origin/rights claims, time, error/return, perceived aggression, and motion comfort.
3. Test keyboard only, screen-reader semantics, reduced motion, high contrast, and mobile connection. Compare both variants against the direct-link baseline. No sound.
4. **Falsifier:** Reject or remove motion if it introduces access blockers, more false lineage or reuse-right claims, perceived threat, or worse completion without a demonstrable comprehension benefit. Improvements in click volume or animation time do not establish benefit.

### Measurable next decision

**Completed work:** functional A/B prototype and two-viewport acceptance tests.  
**Function demonstrated:** controls, bypass and identical content under automation.  
**Verified human benefit:** UNKNOWN.  
**Net benefit:** UNKNOWN.  
**Production release:** HOLD; independent accessibility, real user comprehension, current CI and hero asset rights must be reviewed before any live integration.

This research reuses the existing `movement.mjs`, `fixture.json`, E3 transmission cases, and DRIP Gatekeeper specification in Operations #1520. Do not build a new 3D engine or access-control service from this E0.