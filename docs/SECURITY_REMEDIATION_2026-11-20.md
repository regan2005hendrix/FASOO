# Security remediation — 20 November 2026

The application fixes are live at https://fasoofood.vercel.app/. Security release: PR #7, merge commit 46339e1. This report supersedes the security conclusions in the older audit document.

## Fixed and verified

- Rotated the exposed admin password and the HMAC session secret in Vercel production, preview, and development settings. The previous password and signed session were rejected in live tests. The replacement values are in the ignored local `.env.local`; no credentials are included here.
- Redacted the exposed value from the current audit document. Git history was preserved. Old deployment portals are contained by the firewall rule below.
- Added server-only import guards to privileged database helpers.
- Restricted profile creation to the authenticated owner and standard customer defaults. A database trigger rejects customer changes to role, gold membership, or identity. Existing memberships were preserved; normal profile edits passed.
- Removed browser write access to orders, order items, referral stats/redemptions, and reward vouchers. The validated order endpoint now writes through the server client. Owned reads still work.
- Removed public execution of the privileged referral RPC and internal trigger functions; fixed the referral function search path.
- Replaced instance-local login throttling with an atomic database limiter. Added application throttling, cross-origin rejection, HTML escaping, Retry-After responses, and controlled failure behavior.
- Patched vulnerable transitive dependencies. Website and separate Sanity Studio dependency audits: zero reported vulnerabilities. Both lockfiles are patched. Removed the duplicate Browserslist configuration that blocked production builds.

## Deployment access

The approved Vercel rule denies `/admin`, `/api/admin`, `/delivery`, and `/api/delivery` (including their subpaths) when the host is not `fasoofood.vercel.app`. It does not enable Vercel Authentication. The public website and public pages on older deployment URLs remain visible. Live portals retain their existing application logins.

Verified: live public pages 200, unauthenticated live APIs 401, old portal routes 403, old public pages 200. Encoded paths were also blocked. Rule ID: `rule_portal_access_only_through_the_public_website_e5bLBb`.

## Verification

- Production webpack build, TypeScript, Sanity Studio build, focused ESLint passed. Existing unrelated `any` lint errors remain in order/referral source.
- 29 live API/database checks passed, including signup/profile editing, role and membership protection, reward/order forgery rejection, shared throttling, referral retrieval, and a validated temporary COD pickup order. Its client-supplied price was overwritten by catalog pricing. No payment or email was sent.
- The temporary account and order were removed; database cleanup checks returned zero remaining fixtures.
- Seven published CMS pages matched current Sanity headings/body at 1440px and 390px. Partner track controls and homepage → dish drawer → cart worked at both widths, without overflow or browser exceptions.
- Scanned 288 tracked text files and 21 deployed JavaScript chunks across six routes: no configured private key values found. This is a scoped check, not a guarantee against every possible vulnerability.
- Runtime error review found Node localStorage experimental warnings, with no application exception in the inspected entries.

## Remaining provider work

PostGIS is owned by `supabase_admin` in `public`. Verification showed that the attempted SQL REVOKE did not remove its grants; this item is **not fixed**. `public.addresses.coordinates` uses geography, so dropping/recreating the extension could affect saved addresses. Supabase recommends a Support-assisted move to `extensions` when PostGIS columns exist. No custom functions with incompatible fixed search paths were found. No reference rows were updated/deleted since statistics reset; that is not a complete incident investigation.

Prepared Support request (not sent):

> Please move PostGIS from public to extensions in project trtapfwydcikmkbclyfh without dropping the extension or dependent data. public.addresses.coordinates uses geography. Please preserve address data, indexes, and dependencies, and keep extensions outside the exposed Data API schemas. We need to resolve the spatial_ref_sys/public PostGIS Security Advisor findings.

[Supabase remediation guidance](https://supabase.com/kb/troubleshooting/security-advisor-flags-spatial_ref_sys-and-other-postgis-objects-in-the-public-schema-f9d408)

Leaked-password protection remains disabled. The organization is on the Free plan; this feature requires Pro or above. No plan upgrade was made. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)

## Database migration history

Migration filenames use the exact versions recorded in Supabase: `20261120065619_server_security_rate_limits.sql` and `20261120071203_harden_customer_writes_and_security_limits.sql`. Do not reapply these changes as new migrations.
