# Tattoo Heritage Band E2 — Source-bounded style-history research

Date: 2026-12-05 · HumanAIOS FLTA research extension · `authority_effect: NONE`

## Purpose and exact basis
Reopened `src/lib/styles.ts` (official FLTA current main; Git blob `e08edab5ae6a02d906424bd18517d2466d9d38c7`) and `research/tattoo-heritage-e1/fixture.json` (E1). Every E1 slug and display label was reproduced **exactly**: fourteen of fourteen. This is not a new marketplace taxonomy.

The older E1 record linked three distinct institutional contexts (The Henry Ford, Museum of Fine Arts Boston, and Smithsonian/NMAI) and marked eleven histories UNKNOWN. E2 added seven **bounded contextual links**, with no unsupported claim of exclusive invention or genealogy. Four histories remain UNKNOWN.

## Style-by-style source audit
| Current FLTA style | Status after E2 | Source and exact supported scope | Prohibited inference |
|---|---|---|---|
| Traditional | SUPPORTED_CONTEXT retained | The Henry Ford Percy Waters collection [link](https://www.thehenryford.org/collections/explore/articles/tatoo-history-at-thf) documents 1910s–1920s American flash | Not sole origin or first style founder |
| Neo-Traditional | SUPPORTED_CONTEXT new | Brick Store Museum [Stories in Ink](https://www.brickstoremuseum.org/exhibitions/onlineexhibits/storiesinink/) describes relation to American Traditional and Art Nouveau/Deco | Does not date or prove unique founder |
| Black & Grey Realism | SUPPORTED_CONTEXT new | Natural History Museum of Los Angeles County [exhibition](https://nhm.org/press/press-tattoo-exhibition-spotlights-southern-californian-artists-natural-history-museum-los) documents Chicano single-needle black/grey practice | Doesn't explain all modern black-and-grey *realism* |
| Japanese | SUPPORTED_CONTEXT retained | MFA Boston [Tattoos in Japanese Prints](https://www.mfa.org/exhibition/tattoos-in-japanese-prints) documents Edo woodblock iconography and historical practice | Not a single origin for all Japanese tattoo practice |
| Fine Line | SUPPORTED_CONTEXT new | NPR [Black and Gray and Brown](https://www.nprillinois.org/equity-justice/2018-04-15/black-and-gray-and-brown-a-tattoo-styles-chicano-roots) reports single-needle fine-line work in Chicano practice | Not sole origin of all contemporary Fine Line |
| Illustrative | SUPPORTED_CONTEXT new | Brick Store Museum [gallery](https://www.brickstoremuseum.org/exhibitions/onlineexhibits/storiesinink/) describes a broad etching, abstract and calligraphic approach | Not one continuous historical lineage |
| Watercolor | SUPPORTED_CONTEXT new | MCA Denver [Amanda Wachob: Tattoo This](https://mcadenver.org/exhibitions/amanda-wachob) attributes her distinct watercolor-like technique to 2008 | Not proof that every watercolor-like technique has one inventor |
| Blackwork | SUPPORTED_CONTEXT new | Brick Store Museum [gallery](https://www.brickstoremuseum.org/exhibitions/onlineexhibits/storiesinink/) describes a broad black-only category incorporating multiple visual traditions | Not one Indigenous cultural origin or artist family |
| Script | SUPPORTED_CONTEXT new | The Henry Ford [tattoo stencil possibly by Percy Waters](https://www.thehenryford.org/collections/explore/artifact/380264), c. 1915–1950, records a scroll-lettering instruction | Not earliest Script-style tattoo or entire modern category |
| Tribal | SUPPORTED_CAUTION retained | Smithsonian/NMAI [Native tattoos](https://www.smithsonianmag.com/blogs/national-museum-american-indian/2026/07/31/the-history-and-renaissance-of-native-tattoos/) documents distinct cultural rights and practices | No pan-Indigenous origin, ceremonial permissions, or inferred citizenship |
| Geometric | UNKNOWN | Historical geometric body markings exist across cultures, but no source was sufficient to link them to the full modern FLTA category | Do not invent a shared origin |
| Color Realism | UNKNOWN | Realism and photorealistic work are documented, but *Color Realism* as a distinct modern category remains unproven from consulted records | Do not equate all realism with color realism |
| Ornamental | UNKNOWN | Several separate cultural traditions have ornamental designs; no universal FLTA style origin established | Do not collapse separate traditions |
| Anime | UNKNOWN | General mass-media/pop-culture influence is documented; a direct authoritative history of the FLTA Anime style remains missing | Do not infer anime tattoo origins from Edo prints |

## Epistemic and acquisition notes

- `SUPPORTED_CONTEXT` means *the cited source documents a related historical practice, category description, or named artistic technique*, **not** that the style has an independently established origin.
- Brick Store Museum and MCA Denver provide substantive indexed page text, but direct automated opens were blocked. Verify those primary host pages with a human browser before making stronger claims.
- Three entries drawn from the **same Brick Store Museum page** are not three independent source confirmations.
- NPR reports practitioner testimony; it does not provide a complete academic reconstruction of the global Fine Line category.
- A historical photograph or design at a museum is not an available license; all source art remains `UNKNOWN_LINK_ONLY`. This candidate downloads no artwork.
- Cultural rights and the FLTA Tribal marketplace label remain distinct. Indigenous designs cannot be treated as unowned template art.
- No real artist teaching, apprenticeship or biological ancestry claim was added. All current artist graph edges remain synthetic.
- No family genealogy or personal record appears in this fixture.

## Baseline and measured change

| Metric | E1 | E2 |
|---|---:|---:|
| Current FLTA style slugs and labels | 14/14 | 14/14 |
| Linked bounded historical contexts | 3 | 10 |
| UNKNOWN history contexts | 11 | 4 |
| Independently verified unique style origins | 0 | 0 |
| Independently verified real artist-to-artist teacher links | 0 | 0 |
| Permission to reuse museum artworks | UNKNOWN | UNKNOWN |
| Live FLTA history UI rollout | None | None |

## Falsifiable next experiment

Present 10 context-linked and four UNKNOWN cards to independently recruited reviewers **blind to the expected classification**. Ask each to identify whether the source proves an example, a style origin, an apprenticeship, or artwork reuse rights. Reject this extension if more false-origin or false-permission interpretations appear than with the original E1 baseline. Validate source availability/claims with original institutional pages and independent reviewers before human-facing publication.

No CI output or successful data import is evidence of actual reader understanding. No merge or deployment is authorized.