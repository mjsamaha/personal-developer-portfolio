# Quickstart: Validation Guide

## Prerequisites

- Feature 001 (Platform Foundation and Admin Sign-In) is set up: Clerk, Convex, `ADMIN_CLERK_USER_IDS`, admin shell (see [specs/001-platform-admin-signin/quickstart.md](../001-platform-admin-signin/quickstart.md)).
- **Media Management (Milestone 06) is implemented**: the `mediaAssets` table, its `adminList`/`adminGet` functions, and at least one `ready` image with alt text already uploaded through its admin UI. Scenarios below that involve images cannot run until this exists (research.md §1).
- Node.js 22 LTS, npm, `.env.local` populated as in feature 001. No new environment variables.

## Run

```text
npm install              # picks up react-markdown + remark-gfm if not already added by feature 002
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

Expected: all pass; `tests/convex/{projects,projectCategories,projectTechnologies}.test.ts` cover the cases in [contracts/backend-functions.md](./contracts/backend-functions.md), plus unit tests for `convex/lib/slugs.ts` and `lib/projects/sort.ts`.

## Manual scenarios

Mapped to the acceptance scenarios in [spec.md](./spec.md).

1. With no categories created yet, try to create a project in `/admin/projects/new` → rejected/blocked until a category exists (Edge Cases).
2. Create at least two categories and a few technologies in `/admin/projects/categories` and `/admin/projects/technologies`.
3. Create a project with every optional field filled in (objectives, features, architecture, repo/live/documentation links, release info, category, two technologies), save as draft → open `/projects` and `/projects/<slug>` as an anonymous visitor: neither the list nor the direct address shows it (US1-4, US2-6).
4. Publish it → it appears on `/projects` (US1-1) and `/projects/<slug>` shows every section (US2-1–5); a second project with only required fields shows all optional sections cleanly omitted (US2-3).
5. Request `/projects/<made-up-slug>` and the slug of the still-draft project from step 3 (before publishing) → identical "not found" result for both (US2-6).
6. In the published project's edit page, attach three images from the media library, mark one as a diagram, add captions, reorder them, and set one as the cover → `/projects/<slug>` shows them in the saved order with captions, and the cover appears on the `/projects` card (US4-1–3).
7. Detach the image currently set as the cover → the project's cover is cleared and the admin is told; `/projects` card now shows the neutral placeholder (US4-4).
8. Try attaching an image with no alt text to the published project → rejected, naming the image (US4-5). Try publishing a different draft project that has such an image attached → also rejected (FR-028).
9. Set the project back to draft → its images are no longer reachable from `/projects` or `/projects/<slug>` (Edge Cases).
10. Publish two more projects in different categories using different technologies; mark one featured. On `/projects`, filter by category, then by one technology, then by two technologies together, then by category + technology together → each combination returns exactly the matching published set, and the featured project sorts first when included (US5-1–3, US7-2).
11. Reload a filtered `/projects` URL directly, and share/open it fresh → the same filters apply; edit the URL to reference a nonexistent category slug → falls back to the unfiltered list (US5-6).
12. Try to delete a category or technology that is still assigned to a project → refused with an explanation; delete one that is unused → succeeds (US6-3–4). Rename a category used by a published project → the new name appears on the public pages immediately (US6-5).
13. Reorder two published projects with the admin move controls and toggle featured on one → `/projects` reflects the new order and featured placement, including after a reload (US7-1–3).
14. Create a draft project, never publish it, delete it with confirmation → permanently gone, and its image attachments are gone, but the underlying media assets remain in the media library (US3-9, FR-023).
15. Attempt every `admin*` Convex function in `convex/projects.ts`, `projectCategories.ts`, and `projectTechnologies.ts` as a signed-out user and as a signed-in non-admin → all rejected (US3-10, SC-007).
16. Perform one of each admin action (create, edit, reorder, feature toggle, status change, archive, delete, image attach, image detach, image reorder, caption edit, cover change, category/technology create/rename/reorder/delete) and inspect the audit log (Convex dashboard data browser, `auditLogs` table) → one record per action, correct actor/action/entity/changed-field names, no `description`/`objectives`/`architecture`/`caption` text in any record (US8).
17. Tab through `/projects`, `/projects/<slug>`, and `/admin/projects/*`; resize to phone width (320px) → fully keyboard operable, visible focus ring, no horizontal scroll, every image has alt text (SC-010).
18. In a visual check of a published project with screenshots and diagrams, confirm original aspect ratio, no frame/border/shadow/colored overlay, and captions below in muted text (SC-011, Design System §8).

## Audit verification

Since there is no audit viewer yet, inspect via the Convex dashboard's data browser (`auditLogs` table) after each scenario above: one record per successful action, `entityTable` matching `projects`/`projectImages`/`projectCategories`/`projectTechnologies`, `changedFields` naming only field names, and no `summary` containing `description`/`objectives`/`architecture`/`caption` text.
