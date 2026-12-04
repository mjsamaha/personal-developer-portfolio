# Quickstart: Validation Guide

## Prerequisites

- Feature 001 (Platform Foundation and Admin Sign-In) is already set up: Clerk, Convex, `ADMIN_CLERK_USER_IDS`, and the admin shell all work (see [specs/001-platform-admin-signin/quickstart.md](../001-platform-admin-signin/quickstart.md)).
- Node.js 22 LTS, npm, `.env.local` populated as in feature 001. Set non-secret `SITE_URL=http://localhost:3000` for local checks; set the expected HTTPS origin in deployed environments.

## Run

```text
npm install              # picks up react-markdown + remark-gfm after they're added to package.json
npx convex dev            # terminal 1: syncs schema and functions
npm run dev                # terminal 2: Next.js on localhost
```

## Automated checks

```text
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Expected: all pass; `tests/convex/{profile,experiences,education,skills,certifications}.test.ts` cover the cases in [contracts/backend-functions.md](./contracts/backend-functions.md), plus a plain unit test for `lib/portfolio/group-skills.ts` and `lib/portfolio/dates.ts`.

## Manual scenarios

Mapped to the acceptance scenarios in [spec.md](./spec.md).

1. With no profile created yet, open `/` → neutral "nothing published yet" state, no error (US1-2, Edge Cases).
2. Sign in as the administrator, open `/admin/portfolio/profile`, fill in display name/headline/bio, save as draft → `/` is unchanged (US2-1, US2-3).
3. Try saving the profile with the display name cleared → rejected with a field message, nothing stored (US2-2).
4. Set the profile status to published → a fresh request to `/` shows the introduction; check the audit log (via Convex dashboard, no viewer yet) for a `profile.save` record (US2-3, US6-1).
5. Edit the published bio and save → the change appears on `/` without a separate publish step (US2-4).
6. Create one experience, one education, one skill (in a category), and one certification entry; leave each as draft → none appear on `/` (US3-6, US4-2).
7. Publish each of the four entries above → all appear on `/`, in admin-defined order; an experience with no end date shows "Present"; a certification with a past expiry date is marked expired (US3-1–5).
8. Add a second skill in the same category with different casing/spacing (e.g. "languages " vs "Languages") → both display under one heading using the first-entered casing (US3-4, clarification).
9. Create a second entry in one section, reorder it above the first with the move-up control → `/` reflects the new order (US4-4).
10. Request `/` with the experience published, then archive it → the next fresh anonymous request omits it; the entry remains visible as archived in `/admin/portfolio/experience` (US4-5).
11. Confirm permanent deletion of a new, never-published draft. Repeat with a never-published review entry and a formerly published entry returned to draft: they can be archived but not deleted. For an already archived entry, the Remove action is not offered and a direct backend attempt is rejected (FR-022).
12. Add an email and three links (one per kind) to the profile, publish → contact section on `/` shows the email as a working but non-plain-text `mailto:` link and three labelled links that open in a new tab without a `referrer` (US5-1, US5-5, clarification).
13. Try saving a link with an `http://` URL or a certification `credentialUrl` with a non-`https` scheme → rejected (US5-3, Edge Cases).
14. Attempt every `admin*` Convex function as a signed-out user and as a signed-in non-admin → all rejected (US2-5, US6-2, SC-006).
15. Tab through `/` and the `/admin/portfolio/*` pages; resize to phone width → fully keyboard operable, visible focus ring, no horizontal scroll (SC-008).

## Production-build checks

After `npm run build`, run `npm run start` with the same Convex deployment and `SITE_URL`.

- Request `/sitemap.xml` and `/robots.txt`. The sitemap lists the configured absolute home URL and no admin URLs. Robots advertises that sitemap and disallows `/admin`. Inspect authenticated admin pages for inherited `noindex, nofollow`; check that `/` has no such restriction.
- Review the query implementations as well as running the published-only tests: the profile uses `by_status_key` and all four lists use `by_status_sortOrder`; all five constrain `status = "published"` inside the index.
- For each list type, time creating and publishing an entry through the admin UI (under two minutes); for the profile, time its first publication separately. Update already published content and make fresh anonymous requests until the edit appears (within one minute of saving). Before unpublishing or archiving, request the page and metadata, then verify the next fresh response omits the withdrawn content. With the profile unpublished and at least one background row published, the background still renders.
- Verify FR-031: no profile media fields in the feature schema, no admin CV or photo controls, and no public download, photo slot, or placeholder.

## Audit verification

Since there is no audit viewer yet, inspect `auditLogs` in the Convex dashboard: one record per successful write with the signed-in admin's `actorId`, the action, entity table and ID, and changed field names only. Check archive and delete separately. Rejected calls write no change record; records contain no content bodies, email addresses, or credentials.
