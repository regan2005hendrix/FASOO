# Restaurant image refresh — 22 November 2026

Created nine architectural interior concepts with the built-in image generator, with separate desktop and mobile exports for each restaurant. These are generated concepts for the FASOO prototype, not documentary photographs of existing premises.

## Deliverables

- 18 WebP files in `public/assets/restaurants/architecture-v2/`.
- Desktop: 1200 × 900 pixels; mobile: 600 × 600 pixels, with a square crop.
- Every original file is strictly below 200,000 bytes. Range: 67,148–199,948 bytes.
- Full prompts, encoding quality and per-file sizes: `docs/assets/restaurant-imagery-2026-11-22.json`.
- Matching Sanity asset references and previous image references for rollback: `docs/assets/restaurant-imagery-cms-2026-11-22.json`.

| Restaurant | Direction |
| --- | --- |
| Nori & Noodles | Cedar lantern bar with indigo tile and a circular ramen counter |
| Si Nonna's | Vaulted brick pizzeria with a sculptural mosaic oven |
| Curry Leaf & Co. | Restored courtyard with oxblood arches and a central tree |
| The Smash House | Chrome warehouse diner with red tile and leather stools |
| Green Theory Salads | Timber and glass conservatory with a botanical counter |
| Dolce & Crumb Bakery | Travertine patisserie with a pleated ceiling and plum marble |
| Pastificio & Co. | Cobalt arch framing an open pasta workshop |
| Royal Biryani House | Peacock-blue heritage dining room with sandstone screens |
| The Chilled Drink Bar | Ribbed green glass bar with amber pendants and blue terrazzo |

## Website integration

Published the image and mobileImage fields for the nine existing Sanity restaurant documents. No existing drafts were present, and source revision guards protected the edits. Only image fields were changed. Names, prices, dishes and ordering data were preserved.

Updated local fallback and error-image URLs on the separate `codex/restaurant-imagery` branch. Versioned asset URLs avoid reusing cached old images. This branch also fixes a pre-existing missing dependency in the restaurant-list memo: it did not recompute when Sanity restaurant data arrived, so the old fallback images remained visible until a filter changed. The new dependencies allow the cards to show fresh CMS content without an extra user interaction.

## Verification

The production restaurant feed returns all nine replacement desktop/mobile pairs. All 18 served image URLs were fetched and decoded as WebP below 200 KB; the largest served image was 78,398 bytes at the current API dimensions.

Preview commit `87666b3` passed 20 browser checks: all nine restaurant images loaded with the correct mobile asset at 390px and desktop asset at 1440px, and a restaurant menu opened on both layouts. No horizontal page overflow or browser exceptions were observed. Screenshots were visually inspected. The same fresh-load check failed on the old production frontend because its memo retained the static restaurant images; publishing CMS content alone does not repair that frontend bug.

TypeScript, diff checks and the Vercel preview build passed. Source code has not been merged to main or promoted to production. Merge and deploy the PR to activate the frontend refresh fix and versioned local fallbacks. Sanity media changes are already published.
