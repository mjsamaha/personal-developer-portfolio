# Quickstart: Validation Guide

## Prerequisites

- Feature 001 (Platform Foundation and Admin Sign-In) is already set up: Clerk, Convex, `ADMIN_CLERK_USER_IDS`, and the admin shell all work (see [specs/001-platform-admin-signin/quickstart.md](../001-platform-admin-signin/quickstart.md)).
- Node.js 22 LTS, npm, `.env.local` populated as in feature 001. No new environment variables are introduced by this feature.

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
4. Set the profile status to published → `/` shows the introduction within the revalidation window; check the audit log (via Convex dashboard, no viewer yet) for a `profile.save` record (US2-3, US6-1).
5. Edit the published bio and save → the change appears on `/` without a separate publish step (US2-4).
6. Create one experience, one education, one skill (in a category), and one certification entry; leave each as draft → none appear on `/` (US3-6, US4-2).
7. Publish each of the four entries above → all appear on `/`, in admin-defined order; an experience with no end date shows "Present"; a certification with a past expiry date is marked expired (US3-1–5).
8. Add a second skill in the same category with different casing/spacing (e.g. "languages " vs "Languages") → both display under one heading using the first-entered casing (US3-4, clarification).
9. Create a second entry in one section, reorder it above the first with the move-up control → `/` reflects the new order (US4-4).
10. Archive a published experience entry → disappears from `/` immediately but remains visible (as archived) in `/admin/portfolio/experience` (US4-5).
11. Create a new draft entry, delete it with confirmation → permanently gone from the admin list (US4-6); attempt to delete a previously-published (now archived) entry → the option is not offered / is rejected, only archive remains.
12. Add an email and three links (one per kind) to the profile, publish → contact section on `/` shows the email as a working but non-plain-text `mailto:` link and three labelled links that open in a new tab without a `referrer` (US5-1, US5-5, clarification).
13. Try saving a link with an `http://` URL or a certification `credentialUrl` with a non-`https` scheme → rejected (US5-3, Edge Cases).
14. Attempt every `admin*` Convex function as a signed-out user and as a signed-in non-admin → all rejected (US2-5, US6-2, SC-006).
15. Tab through `/` and the `/admin/portfolio/*` pages; resize to phone width → fully keyboard operable, visible focus ring, no horizontal scroll (SC-008).

## Audit verification

Since there is no audit viewer yet, inspect via the Convex dashboard's data browser (`auditLogs` table) after each scenario above: one record per successful action, `entityTable` matching the content type, `changedFields` naming only field names, and no `summary` containing a full bio/summary/email value.
