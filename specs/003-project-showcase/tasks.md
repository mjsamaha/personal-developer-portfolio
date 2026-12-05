---
description: "Implementation tasks for Project Showcase"
---

# Tasks: Project Showcase

**Input**: [Spec](./spec.md), [plan](./plan.md), [research](./research.md), [data model](./data-model.md), [backend contract](./contracts/backend-functions.md), [route contract](./contracts/routes.md), and [quickstart](./quickstart.md).

**Tests**: Include the contract tests and acceptance checks specified by the plan and constitution. Write failing cases before the corresponding implementation; reuse the existing Vitest and `convex-test` helpers.

## Format: `[ID] [P?] [Story?] Description`

- `[P]` marks work that can run on disjoint files once its listed prerequisites are complete. Tests sharing a file must not run as parallel edits.
- `[US1]`–`[US8]` identify the story phases. Source paths are relative to the repository root.

## Path Conventions

App Router routes live under `app/`, reusable views under `components/`, backend functions under `convex/`, and tests under `tests/`.

**Media dependency**: Media Management owns the asset schema, private R2 origin, shared media HTTP delivery, authenticated preview, and transactional usage checks. Its current public-CDN design is not sufficient. T024–T030 and image acceptance in T045 are blocked until the dependency meets T002. Do not create a temporary asset table, expose a bucket URL, or mark the image story complete with fixtures alone. Other stories can proceed without images; if needed, add the optional cover field and attachment table in US4 rather than making the base schema depend on unreleased media. Complete US4 before signing off on the full Project Showcase.

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 [P] Verify Node 22+, npm, existing `react-markdown`/`remark-gfm` and the lint, format, typecheck, test, and build commands in `package.json`; confirm `vitest.config.ts` includes `tests/convex/**/*.test.ts` and `tests/unit/**/*.test.ts`. Reuse them without adding duplicate tooling.
- [X] T002 [P] Check the Media Management dependency against `specs/004-media-management/plan.md`, `specs/003-project-showcase/research.md` §14, and the deployed integration in `convex/http.ts`, `convex/media.ts`, `convex/lib/mediaUsage.ts`, and `components/admin/media/media-picker.tsx`: require private-only R2, no public origin or cached copies, server-streamed `no-store` delivery, authenticated admin preview, and transactional delete/alt-text guards. Keep US4 blocked and report the missing pieces if any gate fails; this must not block image-free work.

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T003 [P] Extend `convex/lib/validators.ts` with shared field errors and validation: stage `"planned" | "in-progress" | "released" | "archived"` (required); image kind `"screenshot" | "diagram"` (required); title (required, 1–160 chars), slug (required, unique, 1–96 chars, lowercase hyphenated ASCII; proposed at create), summary (required, 1–300 chars), description (required, 1–20,000 chars, Markdown), objectives (optional, ≤5,000 chars, Markdown), features (array, ≤20 items, each 1–200 chars), architecture (optional, ≤10,000 chars, Markdown), repo/live/documentation URLs (optional, `https:`, ≤500 chars each), release info (optional, ≤300 chars), exactly one existing category, distinct IDs of existing technologies (zero allowed), caption (optional, ≤200 chars), taxonomy name (required, unique, 1–60 chars), and a maximum of 20 attached images.
- [X] T004 [P] Implement shared `slugify`/`isValidSlug` in `convex/lib/slugs.ts` (lowercase, hyphenated ASCII; never generate an automatic collision suffix) and stable featured/`sortOrder`/`_creationTime` ordering in `lib/projects/sort.ts`.
- [X] T005 [P] Promote the existing `components/portfolio/markdown-content.tsx`, `components/admin/portfolio/status-badge.tsx`, and `components/admin/portfolio/reorder-buttons.tsx` to shared `components/markdown-content.tsx`, `components/admin/status-badge.tsx`, and `components/admin/reorder-buttons.tsx`; update their existing consumers. Keep raw HTML inert, allow project rendering to disallow inline images, retain text status labels and 40px reorder targets.
- [X] T006 Add `projects`, `projectCategories`, `projectTechnologies`, and `projectTechnologyMemberships` to `convex/schema.ts` after T003. Add the project indexes `by_slug`, `by_status_slug`, `by_status_sortOrder`, `by_status_categoryId`, taxonomy `by_slug`/`by_nameKey`, and membership `by_projectId`, `by_technologyId`, `by_status_technologyId_categoryId`. Use `nameKey` as trimmed lowercase `name`; only projects own `status`, while membership mirrors its parent's `status` and `categoryId`. Use required `sortOrder`/`featured`/`updatedAt`, optional epoch-ms `publishedAt`, initial `featured: false`, and the shared status union `draft | review | published | archived`. Confirm target tables have no existing project data; otherwise widen, backfill memberships, verify completeness, and enable indexed reads and guards in a subsequent deployment.
- [X] T007 Implement foundation `adminList` queries in `convex/projectCategories.ts` and `convex/projectTechnologies.ts` after T006, with `requireAdmin` first. Categories sort by `sortOrder` then `_creationTime`; technologies sort alphabetically.
- [X] T008 [P] Test ASCII slug generation/validation and featured/order/tie behavior in `tests/unit/projects/slugs.test.ts` and `tests/unit/projects/sort.test.ts` after T004.

## Phase 3: User Story 1 - Visitor browses the project list (P1)

**Goal**: Show published projects only, featured first, with readable cards and a neutral empty state.

**Independent test**: Seed published entries plus draft, review, and archived entries; open `/projects` anonymously and check order, visible fields, and the empty state. Verify that cards point at the detail addresses; following them is gated by US2 for release.

### Tests

- [X] T009 [P] [US1] Add the anonymous `listPublished` contract cases to `tests/convex/projects.test.ts`: only published entries, expected card data, no unpublished taxonomy options, and stable featured/order/tie behavior.

### Implementation

- [X] T010 [US1] Implement `listPublished` in `convex/projects.ts` using `by_status_sortOrder` constrained to published and the T004 comparator. Return project cards, published-only filter options, and initially empty active filters; add indexed filter arguments in US5 and cover data in US4.
- [X] T011 [P] [US1] Build `components/projects/project-card.tsx`, `components/projects/project-list.tsx`, and `components/projects/stage-label.tsx` from the public shape in `specs/003-project-showcase/contracts/backend-functions.md`: title, summary, taxonomy, stage text, featured indicator, plain detail link, and neutral no-projects state. Image handling arrives in US4.
- [X] T012 [US1] After T010 and T011, create `app/projects/page.tsx` with static metadata and a request-time Server Component under Suspense where required; await `connection()` before the uncached Convex query. Never embed published data in static chrome or prefetch a project response.

## Phase 4: User Story 2 - Visitor reads project details (P1)

**Goal**: Render public project content, metadata, and sitemap entries only while published.

**Independent test**: Seed one fully populated and one minimal published project; open detail from the list in at most two page views. Missing optional sections are absent, external links send no referrer, and draft/review/archived/deleted/unknown slugs behave identically.

### Tests

- [X] T013 [P] [US2] Add `getPublishedBySlug` and `listPublishedSlugs` contract cases in `tests/convex/projects.test.ts` after T009: identical null for all non-public addresses, correct detail projection, and no unpublished sitemap slugs.

### Implementation

- [X] T014 [US2] Implement `getPublishedBySlug` via `by_status_slug` using both fields, and `listPublishedSlugs` via `by_status_sortOrder` constrained to published, in `convex/projects.ts` after T010. Return only safe public fields and `{ slug, updatedAt }` for the sitemap; US4 adds scoped image data.
- [X] T015 [P] [US2] Build `components/projects/project-detail-sections.tsx` after T005/T011: detail fields, optional sections omitted entirely, inert Markdown without inline images, and secure repository/live/documentation links with `target="_blank"` and `rel="noopener noreferrer"`.
- [X] T016 [US2] Create `app/projects/[slug]/page.tsx` after T014 and T015. Fetch uncached data at request time for both detail and metadata; return the same `notFound()` outcome and no project-specific metadata for all non-public addresses.
- [X] T017 [P] [US2] Add request-time `app/sitemap.ts` and expose it through `app/robots.ts` after T014. Use the canonical site origin, include `/projects` and only published detail URLs, and keep admin and media URLs out.

## Phase 5: User Story 3 - Admin authors and publishes projects (P1)

**Goal**: Admin can author, preview Markdown fields, manage status, and remove projects without a deployment.

**Independent test**: As admin, create and preview a draft without saving preview changes, publish it, edit it live, then archive it. Confirm visibility transitions, retained first publication timestamp, and refusal for non-admins. Seed taxonomy until US6 is complete.

### Tests

- [ ] T018 [P] [US3] Add CRUD/lifecycle cases to `tests/convex/projects.test.ts` after T013: auth denial for every query/mutation in this phase, defaults, stable slug after title edits, atomic validation, timestamp retention, archive vs. confirmed deletion of never-published drafts, and membership synchronization on taxonomy/category/status edits and deletion.

### Implementation

- [ ] T019 [US3] Implement `adminList`, `adminGet`, `adminCreate`, `adminUpdate`, `adminSetStatus`, and `adminRemove` in `convex/projects.ts` after T014 and T007. Call `requireAdmin` first, check slug uniqueness using `by_slug` in the write transaction, keep the slug unchanged on title-only edits, use `convex/lib/ordering.ts` for last position, synchronize memberships atomically, stamp first `publishedAt`, and audit each successful write once through `convex/lib/audit.ts`. Only a never-published draft can be hard-deleted with confirmation; previously published projects are archived. US4 adds attachment deletion and publication gates.
- [ ] T020 [P] [US3] Build `components/admin/projects/project-form.tsx` after T003/T005/T007: all authoring fields, slug suggestion/editing, taxonomy controls, per-field errors without dropping input, and formatted description/objectives/architecture live preview without a save. Do not add a full-page preview route (FR-040).
- [ ] T021 [US3] Implement `app/admin/projects/page.tsx` after T019: list every status, indexed status filter, clear status/stage/featured labels, and appropriate archive or named delete confirmation.
- [ ] T022 [US3] Implement `app/admin/projects/new/page.tsx` and `app/admin/projects/[id]/page.tsx` after T019/T020: save drafts, edit, change status, and confirm removal where appropriate. Inherit `app/admin/layout.tsx` access gate and `noindex`; leave room for US4's image panel.
- [ ] T023 [US3] Add the Projects entry to `components/admin/admin-sidebar.tsx` after T021/T022. Add the taxonomy links in T037 once their pages exist.

## Phase 6: User Story 4 - Admin manages project images (P1)

**Goal**: Attach, caption, order, cover, and detach existing images without exposing unpublished media.

**Independent test**: Attach three ready images, order them, set a cover, and publish. Confirm gallery/cover rendering, usage and alt-text protection, and that detaching or unpublishing revokes the saved attachment URL on a new request.

### Tests

- [ ] T024 [P] [US4] With T002 satisfied, add tests in `tests/convex/projects-media.test.ts` for image-admin authorization, ready assets, duplicate and 21st attachment rejection, blank alt text at attach/publish, cover ownership/clear, ordering, usage and last-detach deletion, and alt-text edit rejection for published usages only. Exercise the shared HTTP route with missing/malformed/mismatched scopes, each non-public status, detach, shared assets, `no-store`, and storage failure without an R2 URL leak.

### Implementation

- [ ] T025 [US4] With T002 satisfied, widen `convex/schema.ts` with `projectImages` and optional `projects.coverAssetId`; use media IDs referencing existing ready assets, required `projectId`, `assetId`, `kind` and `sortOrder`, and optional `caption` (≤200 chars). Add `by_project_sortOrder`, `by_project_asset`, and `by_assetId`; no child lifecycle field. A cover must reference one of its parent's own attachments.
- [ ] T026 [US4] After T019 and T025, implement image attach/detach/move/update/set-cover in `convex/projects.ts`, using `requireAdmin`, scoped ordering, the 20-image cap, ready assets, duplicate and cover ownership checks, and the published alt-text gate. Add the all-attachments publish check and hard-delete cleanup. Detach clears the cover atomically when applicable, reports the clear, and adds `coverAssetId` to its single detach audit entry.
- [ ] T027 [US4] After T025/T026, register indexed project usages through `convex/lib/mediaUsage.ts` and the Projects provider in `convex/projects.ts`; expose project ID/title/status/admin link to the media library. In `convex/media.ts` verify that its authorized delete and alt-text mutations consume the provider in the write transaction: block deletion in any status and blank/whitespace-only alt text with a published usage; allow non-blank replacement.
- [ ] T028 [US4] After T027, register `/media/projects/<slug>/<attachmentId>` in the shared `convex/http.ts` delivery path. Add the typed internal resolver in `convex/projects.ts` using `by_status_slug`, attachment ownership and ready-image/non-blank-alt checks. Use the private stream, same uncached 404 for unavailable scopes, uncached 5xx on storage failure, verified media type/`nosniff`, and no raw key, redirect, signed URL, or cached conditional response.
- [ ] T029 [US4] After T026/T028, update `convex/projects.ts` public card/detail projections with scoped URL, dimensions, non-blank alt text, and gallery metadata only for published projects. Update `components/projects/project-card.tsx`, `components/projects/project-gallery.tsx`, and `components/projects/project-detail-sections.tsx` to use `next/image` unoptimized, original aspect ratio, neutral placeholders, ordered muted captions, distinguishable kinds, and no decorative framing.
- [ ] T030 [P] [US4] After T022/T026, integrate the authenticated Media Management picker in `components/admin/projects/image-picker.tsx` and `app/admin/projects/[id]/page.tsx`; support attach, kind, caption, move, detach, cover selection, field errors, and cover-clear notification without adding upload UI.

## Phase 7: User Story 5 - Visitor filters projects (P2)

**Goal**: Use shareable, published-only filters with category AND match-any technology, ignoring only invalid values.

**Independent test**: Load category, technology, and combined URLs; mix a valid technology with an unpublished-only or unknown one; then test all-invalid and valid-but-no-match URLs. Reload preserves valid selections and clearing restores the full list.

### Tests

- [ ] T031 [P] [US5] Extend `tests/convex/projects.test.ts` after T018 with category/technology/combined filters, deduplicated matches, ordered published-only options, mixed-invalid and all-invalid normalization, and valid selections returning no matches.

### Implementation

- [ ] T032 [US5] After T010/T019, extend `listPublished` in `convex/projects.ts` to return options and normalized active filters in the same snapshot. Use `by_status_categoryId` for category-only and `by_status_technologyId_categoryId` for each selected technology, union/deduplicate by project ID, confirm published parents, and keep the standard order. Do not scan projects for technology matches. Sequence shared-file edits with US4.
- [ ] T033 [US5] After T012/T032, add `components/projects/project-filters.tsx` and integrate in `app/projects/page.tsx`. Read/write `?category=` and comma-separated `?tech=`; change selections through document navigation without a submit step or cached RSC replay. Offer only returned options, distinguish both empty states, and support a clear-all action.

## Phase 8: User Story 6 - Admin manages categories and technologies (P2)

**Goal**: Create, rename, order categories, and delete only unused taxonomy records.

**Independent test**: Assign a category and technology to a project in draft and then published status. Confirm both block deletion in either state, renames update public labels and options, and unused records delete after confirmation.

### Tests

- [ ] T034 [P] [US6] Add auth, name/slug uniqueness, indexed all-status usage refusal, successful unused deletion, and category-neighbor reorder cases in `tests/convex/projectCategories.test.ts` and `tests/convex/projectTechnologies.test.ts`.

### Implementation

- [ ] T035 [P] [US6] After T007, implement category writes in `convex/projectCategories.ts`: `requireAdmin`, trimmed 1–60 character unique name and lowercase hyphenated slug via `by_nameKey`/`by_slug`, category ordering, four status-prefixed usage lookups via `by_status_categoryId`, and one audit record on success.
- [ ] T036 [P] [US6] After T007, implement technology writes in `convex/projectTechnologies.ts`: `requireAdmin`, trimmed 1–60 character unique name and lowercase hyphenated slug via `by_nameKey`/`by_slug`, any-status usage lookup via memberships `by_technologyId`, no project scan, and one audit record on success.
- [ ] T037 [US6] After T023/T035/T036, add `components/admin/projects/category-technology-form.tsx`, `app/admin/projects/categories/page.tsx`, and `app/admin/projects/technologies/page.tsx`; expose them in `components/admin/admin-sidebar.tsx`. Include category reorder, clear in-use errors and named delete confirmation. Technology display stays alphabetical.

## Phase 9: User Story 7 - Admin orders and features projects (P2)

**Goal**: Admin controls order and featured placement from the list.

**Independent test**: Reorder two published projects and feature one; reload the anonymous list and verify featured-first ordering with stable ties.

### Tests

- [ ] T038 [P] [US7] Extend `tests/convex/projects.test.ts` after T031 with signed-out/non-admin denial for `adminMove` and `adminSetFeatured`, end-of-list handling, stable ties, and public order after each successful change.

### Implementation

- [ ] T039 [US7] After T019, add `adminMove` and `adminSetFeatured` to `convex/projects.ts` with `requireAdmin` first, shared ordering, and one audit entry per successful change. Sequence with other `convex/projects.ts` writes.
- [ ] T040 [US7] After T021/T039, add labeled reorder controls and the featured toggle to `app/admin/projects/page.tsx`; retain status filtering and show clear mutation failures.

## Phase 10: User Story 8 - Every admin change is auditable (P2)

**Goal**: Exactly one audit record per successful change, none on rejection, field names only.

**Independent test**: Perform each admin change and inspect audit entries; detaching the cover is one action with `coverAssetId` among changed fields. Denied and invalid mutations leave no audit entry or content change.

### Tests and audit integration

- [ ] T041 [US8] After T026/T027/T035/T036/T039, reuse `tests/convex/helpers/audit-assertions.ts` in `tests/convex/projects.test.ts`, `tests/convex/projects-media.test.ts`, `tests/convex/projectCategories.test.ts`, and `tests/convex/projectTechnologies.test.ts`. Assert actor, action, entity type/ID, changed field names (including combined detach), one record per successful change, and no body text or record on rejection. Resolve any failure at the originating mutation in `convex/projects.ts`, `convex/projectCategories.ts`, or `convex/projectTechnologies.ts`.

## Phase 11: Polish & Cross-Cutting Concerns

- [ ] T042 [P] Verify and correct WCAG AA contrast, semantic headings, keyboard operation, visible focus, reduced motion, 320px layout, 40px controls, non-color-only labels, image alt text, and photography treatment in `app/projects/page.tsx`, `app/projects/[slug]/page.tsx`, `app/admin/projects/page.tsx`, and `components/projects/project-filters.tsx`; check the other routes/components named in `specs/003-project-showcase/contracts/routes.md`.
- [ ] T043 [P] Update `docs/Data Model and Schema Conventions.md` and `docs/High-level application overview.md` in the implementation PR with indexed membership, publishing and sitemap behavior, scoped private delivery, and the Media Management dependency decision.
- [ ] T044 Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build` as declared in `package.json`; require CI and Vercel preview before completing the feature.
- [ ] T045 After T044, execute and record the production-mode and preview checks in `specs/003-project-showcase/quickstart.md`: warm anonymous list, filtered list, detail/metadata, sitemap and saved image URLs, then unpublish and verify subsequent requests expose none of the project data or bytes. Also verify detach, shared-image scope, no direct R2 access or optimizer URL, <10-minute authoring, ≤60-second published edit, ≤2 page views, and ≤2 filtering interactions. Record observed timings and headers, not configuration values.

## Dependencies & Execution Order

```text
Setup → Foundation → US1 → US2
                  ├→ US3 → US4 (also needs US1, US2, and the Media Management gate)
                  │      ├→ US5 (also needs US1)
                  │      └→ US7
                  └→ US6
US3 + US4 + US6 + US7 → US8
All stories → polish → production-mode and preview sign-off
```

- Priorities do not block image-free stories behind the Media Management gate. When US4 is waiting, finish US5–US7 on the base contracts; finish the media audit cases and full sign-off after US4.
- Run test-authoring and disjoint UI work in parallel where marked, but serialize changes to `convex/projects.ts`, `tests/convex/projects.test.ts`, `app/projects/page.tsx`, and `app/admin/projects/page.tsx`. Do not start a `[P]` task before its listed prerequisites.

## Parallel Examples

| Story | Example |
| --- | --- |
| US1 | T009 contract tests and T011 cards/stage/list can proceed independently. |
| US2 | T013 contract tests and T015 detail sections can proceed independently once T011 is complete. |
| US3 | T018 lifecycle tests and T020 form work can proceed on separate files. |
| US4 | Once the gate passes, T024 contract tests and T025 schema work use separate files; T030 UI may proceed alongside T027/T028 after T026. |
| US5 | T031 tests and T032 backend work use different files; T033 follows the backend contract. |
| US6 | T034 tests, T035 category writes, and T036 technology writes use different files. |
| US7 | T038 tests and T039 mutations use separate files once their shared-file prerequisites clear. |
| US8 | T041 is one test integration task to avoid overlapping edits; after it lands, the different suites can run independently. |

## Implementation Strategy

1. **List checkpoint**: Complete setup, the foundation, and US1. Seed fixtures and verify published-only list output before adding authoring or images.
2. **Smallest visitor MVP**: Finish US2 so list cards open real detail pages; do not ship dead links. This is image-free and can be demonstrated with seeded content.
3. **Authoring and curation**: Complete US3, US5, US6, and US7 while the Media Management dependency is pending. Once it clears, complete US4 and finish US8.
4. **Release gate**: Complete polish and production-mode/preview checks for the entire feature; do not call an image-free checkpoint the full release.
