# Quickstart: Validation Guide

## Prerequisites

- Feature 001 (Platform Foundation and Admin Sign-In) is set up: Clerk, Convex, `ADMIN_CLERK_USER_IDS`, admin shell (see [specs/001-platform-admin-signin/quickstart.md](../001-platform-admin-signin/quickstart.md)).
- **Media Management (Milestone 06) is integrated**: private R2 delivery, an authenticated picker/preview flow, usage and alt-text guards, three ready images with alt text, and a separate ready draft-only fixture without it. Use a real development or preview bucket for byte-delivery checks; direct R2 public access must be disabled.
- Node.js 22 LTS, npm, and environment configuration from Platform Foundation and Media Management. Use a test or preview deployment, not production content.

## Run

```text
npm ci                    # install the locked dependencies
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

Expected: all pass. Cover the [backend and media contracts](./contracts/backend-functions.md), including every admin function, indexed projection updates, and Media Management usage checks.

## Manual scenarios

Mapped to the acceptance scenarios in [spec.md](./spec.md).

1. With no categories created yet, try to create a project in `/admin/projects/new` → rejected/blocked until a category exists (Edge Cases).
2. Create at least two categories and a few technologies in `/admin/projects/categories` and `/admin/projects/technologies`.
3. Create a project with every optional field filled in (objectives, features, architecture, repo/live/documentation links, release info, category, two technologies), save as draft → open `/projects` and `/projects/<slug>` as an anonymous visitor: neither the list nor the direct address shows it (US1-4, US2-6).
4. Publish it → it appears on `/projects` (US1-1) and `/projects/<slug>` shows every section (US2-1–5); a second project with only required fields shows all optional sections cleanly omitted (US2-3).
5. Request `/projects/<made-up-slug>` and slugs for separate draft, review, archived, and deleted fixtures → identical "not found" result and no project metadata (US2-6). From `/projects`, reach the published details in at most two page views.
6. In the published project's edit page, attach three images from the media library, mark one as a diagram, add captions, reorder them, and set one as the cover → `/projects/<slug>` shows them in the saved order with captions, and the cover appears on the `/projects` card (US4-1–3).
7. Detach the image currently set as the cover → the project's cover is cleared and the admin is told; `/projects` card now shows the neutral placeholder (US4-4).
8. Try attaching an image with no alt text to the published project → rejected, naming the image (US4-5). Try publishing a different draft project that has such an image attached → also rejected (FR-028).
9. In the media library, verify the image lists its parent project and cannot be deleted while attached, including if the parent is a draft. With a published usage, try clearing or replacing alt text with spaces: rejected, old text preserved; non-blank replacement succeeds. After the last detach, confirm usage disappears and the deletion guard is released.
10. Publish two more projects in different categories using different technologies; mark one featured. On `/projects`, filter by category, then by one technology, then by two technologies together, then by category + technology together → each combination returns exactly the matching published set, and the featured project sorts first when included (US5-1–3, US7-2).
11. Reload a filtered `/projects` URL. Combine a valid category and valid technology with an unknown or unpublished-only technology → keep both valid filters. Try all-invalid values → unfiltered list. Try two valid filters with no intersection → no-match state with a clear control. Measure that choosing a category and one technology takes at most two interactions (SC-003).
12. Try to delete a category or technology that is still assigned to a project → refused with an explanation; delete one that is unused → succeeds (US6-3–4). Rename a category used by a published project → the new name appears on the public pages immediately (US6-5).
13. Reorder two published projects with the admin move controls and toggle featured on one → `/projects` reflects the new order and featured placement, including after a reload (US7-1–3).
14. Create a draft project, never publish it, delete it with confirmation → permanently gone, and its image attachments are gone, but the underlying media assets remain in the media library (US3-9, FR-023).
15. Attempt every `admin*` Convex function in `convex/projects.ts`, `projectCategories.ts`, and `projectTechnologies.ts` as a signed-out user and as a signed-in non-admin → all rejected (US3-10, SC-007).
16. Perform one of each admin action (create, edit, reorder, feature toggle, status change, archive, delete, image attach, image detach, image reorder, caption edit, cover change, category/technology create/rename/reorder/delete) and inspect the audit log (Convex dashboard data browser, `auditLogs` table) → one record per action, correct actor/action/entity/changed-field names, no `description`/`objectives`/`architecture`/`caption` text in any record (US8).
17. Tab through `/projects`, `/projects/<slug>`, and `/admin/projects/*`; resize to 320 px → fully keyboard operable, visible focus, no horizontal scroll, WCAG AA contrast, and alt text for every public image (SC-010).
18. In a visual check of a published project with screenshots and diagrams, confirm original aspect ratio, no frame/border/shadow/colored overlay, and captions below in muted text (SC-011, Design System §8).
19. Edit Markdown fields on an unsaved draft form → formatted, inert preview appears without a save; the draft has no full-page preview. Follow each of the three published external links and confirm no referrer is sent.

## Production-mode visibility and timing

1. After `npm run build`, run `npm run start`, then repeat on the Vercel preview. In an anonymous browser with caching enabled, load the list, a filtered list, the detail page, its metadata, `/sitemap.xml`, and the public image URL twice. Also use `curl -i <url>` to inspect actual response headers. Confirm the image URL returns the image without a redirect or an intermediate optimizer URL, uses `Cache-Control: no-store`, and has the expected content type. Confirm that no direct public R2 hostname or object URL can serve the bytes.
2. Set the project to draft (repeat for archive). After the mutation completes, reload/navigate in the same browser and make fresh network requests to the saved list/detail/sitemap and image URLs **without** cache-busting query strings. The project is absent from list, filters, metadata, and sitemap; the detail matches the unknown-slug result; the saved image URL returns 404 with no bytes. Verify a shared image is still served only by the other published project's URL. Repeat the saved-image check after detaching an attachment.
3. Time an admin going from an empty new-project form to a published project with images; record elapsed time (**less than 10 minutes**). Edit a published field, note the save time, then reload anonymously until its new text appears; record the delay (**at most 60 seconds**). These are distinct from the immediate post-commit unpublish check.

## Audit verification

Inspect the Convex dashboard's `auditLogs` table: exactly one record per successful change, none for a rejected operation, and field names only. A detach clearing the cover still produces one record, with `coverAssetId` among its changed fields.
