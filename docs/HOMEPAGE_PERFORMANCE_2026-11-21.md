# Homepage performance — 21 November 2026

Target: at least 97 on mobile and desktop. **Not achieved or verified in this session. Keep this branch in draft; do not promote on the basis of these scores.**

Branch: `codex/homepage-performance`. Production was not changed.

Preview: https://fasoofood-947sd6l3e-loan-readiness.vercel.app/

## Implementation

- Supply public CMS banners, categories, kitchens, layout, curated dishes and video configuration in the server render, removing six browser requests and their repeated content replacement. Reuse the public API serializers without loopback HTTP. Cache each result and the homepage with 30-second revalidation. Only public catalog data enters this cache; no customer/session data is cached.
- Preserve client retry and existing catalog fallbacks if a source fails. Category/product deep links retain the existing client flow. Coupon and server checkout price validation are unchanged. CMS edits require refresh/revalidation; nested caches can add another revalidation cycle.
- Resize Sanity banners directly at Sanity's CDN, avoiding double image optimization and its cold-start cost. Preload the first banner's responsive resource while preserving separate mobile/desktop assets and fallback artwork.
- Remove the global raw fallback-image preload. Preload the existing Jakarta font.
- Download sign-in and referral dialogs when opened. Load lower-page video within 200px of the viewport, preserving its frame dimensions, and pause it when it leaves that region.
- Move existing interactive UI into HomePageClient to allow the root route to fetch public data server-side. This is not a redesign.
- Exclude generated audit snapshots from TypeScript application compilation. Those snapshots contain obsolete source copies and generated unrelated type errors after the route split.

## Lighthouse evidence

Lighthouse 13.6.0, Chrome 157; default simulated mobile throttling and desktop preset. No CPU multiplier was changed to manufacture a passing score. Raw JSON reports remain locally in audit-output.

| Run | Device | Score | FCP | LCP | TBT | CLS | Speed index | CPU benchmark |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Initial production | Mobile | 92 | 1.2s | 3.0s | 160ms | .020 | 2.6s | 2965 |
| Initial production | Desktop | 97 | 0.6s | 1.2s | 0ms | .008 | 0.9s | See raw report |
| Later production control | Mobile | 73 | 1.1s | 3.0s | 830ms | .020 | 3.9s | 1233 |
| Final preview | Mobile | 50 | 2.2s | 4.1s | 1970ms | .000 | 7.3s | 741 |
| Final preview | Desktop | 52 | 0.9s | 2.4s | 870ms | .000 | 2.6s | 1009 |
| Unchanged production after final preview | Desktop | 45 | 0.7s | 2.8s | 1200ms | .008 | 6.0s | 853 |

Production also dropped substantially without a deployment. The machine benchmark varied roughly fourfold. These are not controlled initial-versus-final comparisons; they neither establish 97 nor rule out a regression. The final preview had zero measured layout shift, but that alone does not satisfy the performance target.

An independent Google PageSpeed API request was rejected because its shared anonymous quota was exhausted. The PageSpeed web UI attempt timed out.

## Verification

The server-rendered preview passed 21 checks across mobile (390x844) and desktop (1440x900): no horizontal overflow; video absent initially and loaded near viewport; referral dialog; referral-to-sign-in; desktop signup; search; customization; cart persistence; cart rendering; guest checkout. Both viewports had zero page exceptions and zero follow-up requests for the six server-supplied catalog sources. No account/order/payment was created. A final repeat against the CDN/font preview is tracked in the local homepage-flow-results.json.

TypeScript and focused ESLint passed. The first local production build passed; subsequent server-rendering and CDN/font preview deployments reached READY on Vercel.

## Release gate

Repeat comparable mobile and desktop measurements on a stable runner or a PageSpeed API with available quota. Investigate remaining hydration/long tasks if the target is still missed. Keep the PR in draft until repeated results establish at least 97 on both. After an owner-approved release, recheck the canonical production URL. Functionality checks are not a substitute for the performance gate.
