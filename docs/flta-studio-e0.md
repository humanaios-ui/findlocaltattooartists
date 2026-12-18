# FLTA Virtual-Home-Studio (VHS) — FLTA-STUDIO-E0
Operator direction 2026-12-05: implement the creative functions within one room. Produce FLTA promotional content and give participating artists tools to produce their own content. Retain existing #1519 rights research, #1520 DRIP room navigation, #1523 R2/R4/R5 gates and marketing PR #18. No new service or separate database. authority_effect: NONE; #1495 / Z-010 Content only remains unchanged.

## Local prototype
[Open the standalone HTML source](prototypes/flta-studio-e0.html). Save and open locally in a supported browser. No public route or build entrypoint. No dependency or provider changes; no intended network upload, file picker, microphone, actual recording, live product capture, storage service, account, payment or publication. Lumen Vey is fictional; editable lesson text is not technically restricted to fictional content. Do not enter sensitive or third-party text. Two purpose modes: FLTA promotion and fictional artist promotion. Actual production role/tenant isolation not implemented.

- Art: deterministic original geometric linework, three variants, PNG export.
- Sound: locally synthesized three-second tone WAV, explicit playback, editable fictional lesson text export. Not an artist recording or voice generator.
- Capture: synthetic product mock PNG, clearly marked concept, no claim of live UI.
- Rights: independent proposed uses (portfolio, FLTA promo, artist promo, education, adaptation, virtual studio, merchandise, AI training), none selected by default; no licenses created. Manifest only records proposed uses and HOLD. Future actual rights verification needs owner/asset/license/scope/term/revocation evidence.
- Production: three scenes, 360x640, nine-second silent WebM using browser canvas/MediaRecorder, cancel, reset, frame export and playback. Audio is separate; actual narration/mixing/captions not implemented. If browser lacks support, export still frames. No auto-publish or hidden service calls.
- Library: local downloadable draft manifest; no persistent or multi-tenant library yet. Clear resets browser state, cannot remove already downloaded files.

## Test evidence (author test, not independent acceptance)
Exact HTML SHA-256 af9459d8961f6c9d781e7b20b1f5ecd074377491ba5fe047a8482c10c127adeb; expected Git blob 368ba8898ed1c5c3b0748e30a4fc882a47f3e849. Headless Chromium Playwright set_content on exact file, 390x844, hashed script/style CSP. File URL navigation blocked by test browser administrator policy; used direct page content harness (not an end-user file-open test). Initial wait_for_function string eval blocked by CSP; changed test to locator assertions, did not weaken CSP. 18/18 checks PASS: room loads, no mobile horizontal overflow, permissions default empty, art changes, artist mode, rights held, manifest scope, art PNG, mock PNG, sound no autoplay, WAV signature, lesson label, preview canvas, cancellation no output, WebM signature and bytes, reset, zero HTTP(S) requests and no JS errors. ffprobe independently read VP8 360x640, duration 8.901069s, 165632 bytes. Real Safari/iOS/Mac, playback review, accessibility, persistence, media rights and independent reviewer acceptance pending. Browser prototype only, no production readiness or B3/B5 claim.

## Pilot participation — HOLD
Operator requested talks for the participating artist, one authorized original design, one educational recording and one approved product capture. Retain those four prerequisites; no external outreach or recruitment initiated, no actual asset collected. Prepare a private discussion with prospective artist, operator and Randy once contact and scope authorized:
1. Artist participation: what help would actually be useful? Voluntary, decline/withdraw without disadvantage; confirm artist's preferred attribution and return deliverable.
2. Original design: artist selects one design, verifies authorship and third-party rights; separate written permission for portfolio, FLTA promotion and artist promotion; all other uses default off. Discuss territory, term, channel, attribution, revocation and any compensation; no AI training or commercial license by implication.
3. Educational recording: artist chooses topic; obtain recording, likeness/voice, edit and distribution permission separately; review script and final cut; no voice cloning or unapproved recording. Avoid client or sensitive information.
4. Product capture: use an approved exact build, synthetic dataset and sanitized screen; record SHA, date, rights and reviewer. Mark demo/roadmap; no private live credentials.
Return agreed artwork exports, educational short and artist promo to artist for permitted use. Record actual usefulness, time, cost and corrections separately. No license wording adopted as legal agreement; qualified review needed.

## Next gate
R2 Access policy checkpoint in #1523 comment 7434464843 records an exact two-identity allowlist; hostname, route, isolated staging, JWT/alternate-host validation and actual login are not established by that record. After independent review of this prototype and approved scope, map one room into existing DRIP navigation and secure private review environment; verify author isolation, permission and withdrawal enforcement, media limits, provenance hashes, reviewed capture and R5 evidence handoff. No new checklist gates, checkbox acceptance, production route or invitations. Public distribution stays HOLD under MVP #1. Dot remains progression owner.

## VHS room designation and red-team remediation
VHS is the named FLTA room for both FLTA promotion and artist-controlled production. Preserve FLTA-STUDIO-E0 as experiment ID. See [VHS red-team remediation and deployment contract](flta-vhs-red-team-e0.md) for F-01–F-05, frame isolation, browser replay and ledger quarantine requirements. All findings remain OPEN; this update does not modify the HTML or repeat tests. Map to F5 in #1521 and R2/R3/R4/R5 in #1523; private room first after isolation, scope and independent review. No additional marketplace launch requirement, publishing or real pilot authority.

## Retained long-term vision — artist-controlled digital representation
See [VHS Virtual World License vision](flta-vhs-virtual-world-license.md). Preserve FLTA-LICENSE-E0 and FLTA-CRT-E0 under #1519; portable avatar, individual scoped rights and controlled virtual environments are staged research, not available functionality. GTA VI remains a baseline concept; physical robotic application is separately held. VHS-D1 remains the next engineering gate.

The vision document now records ordered implementation steps and an open-source precedent mapping for two later capabilities, both still HOLD and non-authoritative:
- **E3 real-time virtual tattoo** (live artist giving a fictional character a tattoo in a controlled local room). Requires E1 surface, E2 policy, closed D1 remediations, and independent review. Multiplayer and game injection remain out of scope. Precedent candidates include MeshCoat, Nexus Vertex Painter, tattooyar, and TattLab; none are adopted.
- **E5 non-contact robotic simulation** and **E6 physical research**. E5 is simulation only with all actuator commands denied. Precedent candidates include tatbot (MIT, research scope) and robotart; temporary-ink projects are not permanent-tattoo precedents. E6 requires separate qualified engineering, legal, safety, and consent reviews; no physical execution is authorized. Blackdot remains a commercial precedent candidate only.

Neither capability is implied by the current offline studio prototype or marketplace gates. See the vision document for the full step lists, precedent table, and boundaries. No open-source code is imported by this documentation.

## VHS-D1 superseding prototype checkpoint
The earlier editable lesson and manifest description is historical: D1 replaces it with fixed fictional lesson selection and versioned non-authoritative artifact register. Read [D1 replay and remaining holds](prototypes/VHS-D1-REPLAY.md). Local test evidence is 35/35 Node + CSP PASS, 25 browser PASS / 2 BLOCKED. No secure-context browser hash receipt, file/HTTP navigation proof, live ledger, independent reviewer or production isolation established. VHS-D2 remains HOLD.

## D1.1 offline provenance-boundary checkpoint
See [D1.1 replay](prototypes/VHS-D1-1-REPLAY.md). Workspace fail-closed startup, self-attested v3 sidecar/register, missing digest hold, unified URL ownership, disclosure card and WAV metadata now implemented locally. Earlier D1 details are historical. Author-run local tests only; native secure browser hashing and hosted framing/auth remain unverified; no rights grant or deployment.
