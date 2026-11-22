# Live location correction — 22 November 2026

## Confirmed defects and evidence limits

The old reverse-geocoding code mixed neighbourhood, city and district labels. A locality such as Sonapur could appear as the main location even when the municipality was Mira-Bhayandar. Checkout requested low-accuracy readings, allowed cached readings up to a minute old, and ignored the browser's reported accuracy. Provider failures could become apparently successful nearest-hub locations with guessed PIN codes, including a Mumbai default. The server also tried a browser-only BigDataCloud endpoint as a fallback.

The original phone coordinates and accuracy were not recorded, so these defects do not prove which one caused that particular detection. Sonapur can be a map locality; a different locality label alone does not establish an incorrect GPS position.

## Changes

- Home and checkout share a fresh high-accuracy GPS helper: no cached fix, maximum accepted age 15 seconds, and maximum reported uncertainty 250 metres. Inaccurate fixes are rejected rather than presented as precise.
- Detection waits for an improved fix and makes bounded fresh requests when stationary watches or transient position errors do not deliver one. Permission denial stops immediately. The entire sensor stage has a 15-second deadline; address lookup has a separate 10-second deadline.
- Closing a location/address dialog or leaving the page cancels detection. Late results cannot overwrite a newer manual choice.
- Structured GeocodeJSON keeps locality and city separate. Mira municipality spelling variants normalize to Mira-Bhayandar, displayed before its locality. Other cities are not forced to Mira-Bhayandar or Mumbai.
- Real device coordinates are preserved. Missing PIN codes stay blank and require confirmation. Distant mapped address objects and results without a city fail safely.
- Provider failures, timeouts and throttling remain failures. The existing location is retained and manual address entry remains available.
- Public provider requests use the existing shared database rate limiter (one application-wide request per second), cached address lookups and OpenStreetMap attribution. `NOMINATIM_BASE_URL` can select a compatible HTTPS provider without code changes. There are no database migrations or new credentials.

## Verification and repeatable checks

Run `npm run test:location` for the 25 sensor, parser and route regression tests. The dedicated GitHub workflow runs these on relevant pull requests and changes to main.

Run `npm run test:location:browser -- https://YOUR-PREVIEW-HOST` with Chrome installed for mobile and desktop UI integration checks. It uses simulated browser coordinates, intercepted map responses and a fully mocked customer account. It does not create real accounts, orders or payments. Results and screenshots are written under ignored `test-results/live-location/`.

The browser scenarios cover coarse-to-precise readings, city-first display, preserving the old selection on provider failure, cancelling a pending lookup, checkout address population and clearing an unavailable PIN. A separate real preview API request for representative Mira Road coordinates returned Mira-Bhayandar with PIN 401107 and preserved the input coordinates. Those sample coordinates are not the user's measured location.

TypeScript and focused lint checks are included in verification. Browser emulation cannot validate the original phone's GPS hardware or permissions. Accurate map labels still depend on browser/device readings and provider map data; users must confirm the delivery address. No permanent guarantee of GPS accuracy is possible.

Recorded result: all 25 regression tests passed locally and in GitHub Actions; all six browser scenarios passed against preview commit `cf39a9b`, with screenshots inspected at 390px and 1440px. The Vercel preview build, TypeScript and focused lint checks passed. Production has not been promoted by this change.

## Provider references

- [Nominatim reverse geocoding limitations and structured format](https://nominatim.org/release-docs/develop/api/Reverse/)
- [Nominatim public-service usage policy](https://operations.osmfoundation.org/policies/nominatim/)
- [BigDataCloud endpoint authentication and browser-only restrictions](https://www.bigdatacloud.com/docs/authentication)
- [Browser-reported GPS accuracy](https://developer.mozilla.org/en-US/docs/Web/API/GeolocationCoordinates/accuracy)

The public Nominatim service has a strict application-wide request limit and no availability guarantee. A higher-volume deployment should configure a suitable compatible provider or self-hosted instance; do not remove throttling to increase traffic.
