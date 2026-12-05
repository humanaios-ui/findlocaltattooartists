# VHS — artist-controlled digital representation and Virtual World License

Status: retained operator-approved product vision / research only. Existing FLTA-STUDIO-E0 and FLTA-LICENSE-E0 remain controlling experiment identifiers. No new architecture, service, queue, legal license, commercial admission or execution authority. authority_effect: NONE. Preserve #1495 / Z-010 cap, #1 marketplace MVP, #1521 deployment sequence, #1523 release gates, and VHS-F01–F09 holds.

## Intention
Help participating artists voluntarily extend their creative work into digital environments. VHS is the single FLTA room where assets may eventually be created, reviewed and associated with scoped permissions. An artist-controlled portable avatar could represent the artist in games, virtual studios, education and, after separate validation, a robot-mediated service. Return agreed attribution, usable content and compensation where separately contracted. Do not claim ownership of an entire artistic style; license only specific assets or rights actually controlled by the grantor. No blanket perpetual use, biometric capture, voice cloning, training, sublicensing or onward transfer implied by portfolio upload.

## Reuse existing research
Canonical intake: [Operations #1519 / FLTA-LICENSE-E0 and PRECEDENT-E0](https://github.com/humanaios-ui/operations/issues/1519), existing FLTA-CRT-E0 synthetic research, [DRIP #1520](https://github.com/humanaios-ui/operations/issues/1520), [VHS room](flta-studio-e0.md), [VHS remediation contract](flta-vhs-red-team-e0.md). #1519 records agent-reported 23/23 synthetic licensing checks, two 30-day grants for one fictional Lumen Vey design and lesson, and 22 additional format/handoff tests (45 total including reused 23). ODRL RDF round-trip and partial VRM GLB metadata/geometry checked; full avatar rig, native Godot import/render, real signatures, cross-engine enforcement, real income and human acceptance UNKNOWN. These historical results were not replayed here. Do not double-count. Reuse original fictional assets if exact package/rights verified; do not substitute a real artist. VHS offline studio's 18 browser checks apply only to its own frozen synthetic prototype. No source code or real asset added by this vision.

## Rights model — Virtual World License (working product term, not legal instrument)
A collection of independent grants, default denied. For each asset/version and proposed use, record authenticated grantor and actual rights basis, asset digest, permitted action, allowed licensee/runtime/channel, purpose, territory, term, attribution/duties, adaptation, onward transfer, compensation where agreed, consent/review references, withdrawal/expiry and evidence status. Distinguish likeness (including scans), voice/recordings, motion, specific original artwork, instruction/lesson material, avatar model/rig, and approved behavior. Each requires its own applicable permissions; AI training, voice synthesis, virtual tattoo, game distribution, educational use, marketing, physical robotic application, and sublicensing are separate. Artist retains choice and can decline. Qualified legal/privacy review before collecting real likeness or entering actual agreements. Revocation prevents future authorized use in controlled runtimes; cannot promise deletion or enforcement of copies outside FLTA. No exclusive claim on general style, no impersonation or misrepresentation of synthetic output as human action.

Use [ODRL](https://www.w3.org/TR/odrl-model/) to represent permissions/prohibitions/duties; [VRM](https://vrm.dev/en/vrm/meta/license/) for portable avatar metadata and [Godot](https://godotengine.org/license/) for a controlled simulation candidate. Metadata is not consent or enforcement. [Blackdot](https://blackdot.tattoo/policies/terms-of-service) is a precedent candidate for licensing specific designs for automated tattoo application, not proof of FLTA interoperability or safety. [SAG-AFTRA digital replica agreement example](https://www.sagaftra.org/sag-aftra-x-narrativ) is a precedent for explicit voice-use scope/compensation, not FLTA legal advice. Precedent links retained from prior research; verify current terms and specific licenses before adoption. Resource Miner #588: identify specific gaps, pin source/date and license, test minimal mechanism; no installs, paid resources or outreach by default.

## Open-source precedent mapping (not adoption)
Mapping only. No code is imported, no dependency is added, and no license is accepted by this document. Verify the exact license, commit, and terms before any reuse. Precedents illustrate possible mechanisms; they do not grant rights, prove safety, or create interoperability.

### E3 — interactive 3D surface painting (virtual tattoo)
| Precedent | Role | Observed license (verify) | Notes for FLTA |
|---|---|---|---|
| [stuyk/meshcoat](https://github.com/stuyk/meshcoat) | Local-first 3D texture painter (Three.js). Offline, no telemetry. | GPL-3.0-or-later | Strong offline/local model. GPL terms must be evaluated before any shared code. |
| [undomick/godot-nexus-vertex-painter](https://github.com/undomick/godot-nexus-vertex-painter) | Godot 4 vertex-color painting with brush and procedural modes. | MIT | Aligns with existing Godot simulation candidate. Vertex color is not full UV texture painting. |
| [amirsolic/tattooyar](https://github.com/amirsolic/tattooyar) | Three.js + DecalGeometry tattoo placement on anatomical GLB parts. | Check repo | Placement/preview precedent, not freehand stroke recording. |
| [gCarius/TattLab](https://github.com/gCarius/TattLab) | Three.js arm-model visualizer with upload and real-time positioning. | Check repo | Visualizer only. |
| [manthrax/monkeypaint](https://github.com/manthrax/monkeypaint) | Three.js GPU mesh painting with GLB export. | Check repo | Brush-to-UV pattern. |
| [Aphene/texture-painter](https://github.com/Aphene/texture-painter) | Browser 3D texture painting with stickers/decals. | Check repo | Lightweight browser precedent. |

None of these implement authenticated artist session + non-authoritative quarantine + explicit consent binding. Those remain FLTA-specific requirements.

### E5 — non-contact robotic simulation
| Precedent | Role | Observed license (verify) | Notes for FLTA |
|---|---|---|---|
| [hu-po/tatbot](https://github.com/hu-po/tatbot) | Open robotics for skin: teleoperation, vision, Inkmap, simulation, safety scope. | MIT | Closest public research precedent. Explicitly research/software, not a tattooing service or medical device. Practice-skin and mock-arm paths exist; physical human-skin work is behind interlocks in their safety scope. |
| [conru/robotart](https://github.com/conru/robotart) | Simulation and control of a painting robot. | Check repo | Non-contact painting simulation pattern. |
| [mcgingras/MadTatter](https://github.com/mcgingras/MadTatter) | SVG → G-code for a temporary-ink machine. | Check repo | Temporary ink only (Inkbox). Not permanent tattoo. |
| [baribeau/InkBot](https://github.com/baribeau/InkBot) | Temporary tattoo drawing robot (Lego/EV3 + Inkbox). | Check repo | Temporary only. |

Use these only to study interfaces and simulation boundaries. FLTA E5 still requires an explicit fail-closed equipment boundary that rejects all actuator/depth/skin-contact commands.

### E6 — physical application (research only)
| Precedent | Role | Notes |
|---|---|---|
| Blackdot | Commercial automated tattoo device. | Already recorded as precedent candidate for design licensing, not open-source, not an integration target, and not a safety clearance. |
| Owen Trueblood prototype (documented, not fully open-source) | UR5 + linear stage depth control experiments. | Illustrates depth-sensing difficulty; not adopted. |

No open-source project listed here authorizes or demonstrates safe permanent human-skin tattooing under FLTA governance. E6 remains a separate qualified engineering, legal, and safety review. No physical execution is authorized.

## Runtime boundaries and evidence
1. Human artist controls source assets and scopes. VHS creates draft manifests; VHS-F08 prohibits treating unsigned client records as authority. Independent rights review, authenticated consent and byte binding required before any real authorization.
2. Portable representation: original mesh, rig, voice/motion/lesson assets with explicit scope. Each controlled runtime enforces a validated policy at point of use. Log version, grant, runtime, action, decision, receipt and verified outcome separately. Never infer legal permission from a hash, checkbox or successful export.
3. GTA VI remains a target simulation scenario/baseline concept, not a dependency, working integration or permission to inject code into a game. Use a controlled original Godot environment first; no third-party game modification, IP import, anti-cheat bypass, or distribution. Actual GTA VI support/creator permission UNKNOWN; only permitted official interfaces if separately reviewed and authorized.
4. Robotics: avatar/representation separate from equipment-specific control. Robot simulation must remain non-contact, with no actuator access or executable human-skin procedure. Any physical study needs separately authorized qualified engineering, equipment-specific validation, human safety, infection-control, jurisdiction/legal review, supervision and stop controls; no human testing, physical execution or claim of safe operation. A virtual-world license is not a physical safety clearance.

## Staged research map (proposed, not admitted or executed here)
| Stage | Evidence target | Current disposition |
|---|---|---|
| E0 VHS | Synthetic media and non-authoritative register; VHS-F01–F09 negative replay | Offline prototype exists; remediation/independent review pending |
| E1 digital artist | Fictional portable rigged avatar, original design, synthetic voice/lesson; verify format and permissions | HOLD; native Godot and full VRM not demonstrated |
| E2 virtual-world license | Separate scoped grants, permitted/denied/expired/revoked use; missing/forged/stale policy fails closed | Partial prior synthetic fixture; independent replay pending |
| E3 virtual studio | One fictional virtual tattoo in controlled room, no real person or game injection | HOLD — see implementation steps and open-source mapping |
| E4 cross-runtime | Same frozen policy/asset across two permitted runtimes, equivalent expected decision and recorded usage; detect unsupported action, stale/copy mismatch and revocation | HOLD |
| E5 robotic simulation | Non-contact digital representation handoff to independently validated simulated equipment boundary; deny all physical commands | HOLD — see implementation steps and open-source mapping |
| E6 physical research | Separate qualified/legal/safety feasibility review and explicit scope decision | HOLD; no physical execution authorized — see implementation steps and open-source mapping |

### E3 — Real-time virtual tattoo (live artist → virtual character)
**Disposition: HOLD.** Not present in current VHS HTML, marketplace, or release-desk code. Requires prior acceptance of E1 (usable character surface) and E2 (fail-closed policy), plus closed VHS-D1 remediations and independent exact-head review of the interactive prototype.

Ordered implementation steps (local single-user first; multiplayer and game injection remain out of scope):
1. Interactive renderer: local canvas or controlled Godot scene that accepts brush input at interactive rates and draws on a 3D surface. No network upload in the first fixture. Precedent candidates: MeshCoat (local texture painting), Nexus Vertex Painter (Godot), tattooyar / TattLab (placement visualizers). None are adopted.
2. Character surface: mesh with UV/skin mapping sufficient for stroke placement. Reuse only fictional or explicitly granted assets; no real-person scan without separate likeness consent.
3. Brush and stroke model: pressure, width, opacity, color, undo/redo. Record strokes as versioned data, not only a final raster.
4. Session identity: authenticated artist (or synthetic fixture identity), explicit design/use consent, revision counter, and the same non-authoritative quarantine contract already in `docs/prototypes/quarantine.mjs`. Output remains `QUARANTINE` / `authority_effect: NONE` until separate rights review.
5. Negative tests: fabricated manifest with matching hashes never elevates authority; missing consent, stale revision, or wrong surface fails closed; no network calls in offline mode.
6. Independent review of the exact build: SHA, observed interactive behavior, accessibility, and resource bounds. No claim of readiness from author tests alone.

Multiplayer shared rooms, third-party game injection, and any real-person body surface remain separate later gates.

### E5 — Non-contact robotic simulation
**Disposition: HOLD.** Simulation only. All physical/actuator commands denied by the equipment boundary.

Ordered implementation steps:
1. Define a narrow equipment-boundary interface that accepts only non-contact parameters (design reference, scale, placement on a virtual surface) and explicitly rejects any actuator, depth, or skin-contact command. Study patterns from tatbot (safety scope, mock arm) and robotart (painting simulation); do not import.
2. Style parameters may be derived only from specific artist-granted designs and parameters, never from a claim on general style. Require the same authenticated grant + digest binding as E2.
3. Handoff from the E3 virtual session (or a frozen design package) produces a quarantined instruction packet. The simulated equipment boundary must fail closed on missing grant, stale digest, or any physical command.
4. Log version, grant, decision, and receipt separately. No claim that successful simulation is a safety clearance.
5. Independent review of the boundary and negative tests before any further stage.

### E6 — Physical robotic application research
**Disposition: HOLD. No physical execution authorized.** A virtual-world license is not a physical safety clearance.

Ordered prerequisites (not software increments):
1. Separate qualified engineering review of any candidate device: kinematics, sensing, emergency stop, infection-control surface, and jurisdiction-specific medical/device classification.
2. Explicit artist consent for the exact designs, parameters, and physical application; revocation path that stops future authorized use.
3. Human supervision model and stop controls. Unsupervised physical execution is outside current governance.
4. Legal and privacy review before any human-skin study. No human testing is authorized by this document.
5. Blackdot remains a precedent candidate only (commercial, not open-source); no integration or interoperability claim is made here. Open-source temporary-ink projects (MadTatter, InkBot) are not permanent-tattoo precedents.

Crossing from E5 simulation into real skin requires an explicit operator decision after the above reviews. It is not implied by marketplace, offline studio, or virtual-tattoo work.

Next eligible work remains VHS-D1 remediation and independent exact-head replay, alongside recovering/replaying the existing local FLTA-LICENSE-E0 package. No engine integration or capture until applicable prerequisites reviewed; four real-pilot inputs still HOLD. B2 bounded function, B3 actual human benefit and B5 net benefit separate; actual benefit UNKNOWN. No new launch dependency or acceptance checkbox. Dot retains progression ownership.
