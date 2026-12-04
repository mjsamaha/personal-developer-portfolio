# US2 Verification Record (T046, T047, T048)

Date: 2026-12-04

Status: **Partially complete.** T046 and T047 are done. T048 stays unchecked because it needs browser measurement and an accessibility scan that have not been run yet.

## Verified

| Check | Result |
| --- | --- |
| Shared accent (T046) | Every `PortfolioSection` renders one `span[data-section-accent]` under its `h2`, fully drawn in server markup, inside one sticky left-column element. The grid still has two children; ids, `aria-labelledby`, spacing and `scroll-mt-20` are unchanged. |
| No-JavaScript availability (T047) | In a production build the raw response for `/` contains the content inline: one `h1`, no pending Suspense boundary (`<!--$?-->`) and no hidden streamed segment (`<div hidden id="S:…">`). |
| Single `h1` | Pass in the raw response (one). The `loading.tsx` boundary that added a second `h1` is removed. |
| Route type | `/` builds as static with revalidate 1m and expire 1h. |
| Gates | `npm run lint`, `npm run typecheck`, `npm test` (14 files, 131 tests) and `npm run build` pass. |

## What changed to meet FR-042 and SC-013

1. Published reads moved into one `"use cache"` function with `cacheLife("minutes")` (`app/(portfolio)/page.tsx`). It also returns `today` and the year, because the prerender forbids reading the date outside a cache scope. Certificate expiry therefore uses a date at most one revalidation window old.
2. `ClerkProvider` moved from the root layout into `app/admin/layout.tsx` and a new `app/sign-in/layout.tsx`. In the root layout it read request data and forced every public page into a request-time hole. Public pages use no Clerk code.
3. `app/(portfolio)/loading.tsx` was removed. With it, React still wrapped the page in a Suspense boundary and emitted the content in a hidden segment that only JavaScript reveals.

Effects on release notes:

- **Publish latency:** newly published content on `/` appears within about one minute (revalidate 1m), at most one hour with a failing refresh (expire 1h).
- **No request-time loading state on `/`:** the static page is served instantly, so there is nothing to wait on.

## Still to do for T048

- Content against the baseline for every section; focus, hover and active states; status labels.
- AA contrast pairs; 320 px, 2560 px and zoom with no horizontal overflow; tab order.
- Automated accessibility scan (axe) with zero serious or critical findings.
- Confirm sign-in and the admin still work end to end now that `ClerkProvider` is scoped to those routes.
