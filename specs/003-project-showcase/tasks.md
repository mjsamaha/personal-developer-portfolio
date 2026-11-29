---

description: "Task list template for feature implementation"
---

# Tasks: Project Showcase

**Input**: Design documents from `/specs/003-project-showcase/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md (all present)

**Tests**: Included — constitution VII requires automated tests for authorization and published-only rules, and plan.md/contracts/backend-functions.md explicitly scope a Vitest + `convex-test` suite for this feature.

**Organization**: Tasks are grouped by user story (from spec.md) to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US8)
- Exact file paths are included in every description

## Path Conventions

Single Next.js + Convex repository (see plan.md Project Structure): `app/`, `components/`, `convex/`, `lib/`, `tests/` at the repository root.

## Cross-feature dependency note

This feature depends on **Media Management (Milestone 06)** for the `mediaAssets` table, image bytes, alt text, and the admin media-library browser UI (research.md §1). Tasks that read/write `mediaAssets` (T003, T033–T036) work against the documented contract (`docs/Data Model and Schema Conventions.md` §5.6) and their tests seed `mediaAssets` rows directly via `ctx.db.insert` until Media Management's real upload/browse UI exists. All other tasks are independent of that dependency.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencies and tooling this feature needs before any table or page exists

- [ ] T001 [P] Ensure `react-markdown` and `remark-gfm` are in `package.json` dependencies (add and run `npm install` if not already present from feature 002) — research.md §3; Tech Stack's documented Markdown rendering choice
- [ ] T002 [P] Ensure `vitest.config.ts` `test.include` covers both `tests/convex/**/*.test.ts` and `tests/unit/**/*.test.ts` (add the latter if not already present from feature 002), so the new pure-function unit tests execute in CI

**Checkpoint**: Tooling ready.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, shared validators, and shared helpers that every user story's functions and pages import

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 [P] Confirm `mediaAssets` exists in `convex/schema.ts`. If Media Management has already added it, do nothing. Otherwise add the minimal table definition per `docs/Data Model and Schema Conventions.md` §5.6 (`key`, `kind: "image" | "document"`, `contentType`, `sizeBytes`, `width?`, `height?`, `altText?`, `exif?`, `originalFilename?`, `uploadedBy`, `state: "pending" | "ready"`, indexes `by_key` and `by_state`) so `projectImages.assetId` and `projects.coverAssetId` can reference it; note in a code comment that Media Management's implementation must adopt this definition, not redefine it, when it lands (research.md §1)
- [ ] T004 [P] Add to `convex/lib/validators.ts`: `projectStage = v.union(v.literal("planned"), v.literal("in-progress"), v.literal("released"), v.literal("archived"))`; `projectImageKind = v.union(v.literal("screenshot"), v.literal("diagram"))`; field-length/count checks for `title` (1–160 chars), `slug` (1–96 chars, lowercase hyphenated ASCII), `summary` (1–300 chars), `description` (1–20,000 chars), `objectives` (≤5,000 chars), `features` (≤20 items, each 1–200 chars), `architecture` (≤10,000 chars), `releaseInfo` (≤300 chars), `technologyIds` (≤15 items), `projectImages` per project (≤20), `caption` (≤200 chars), `projectCategories.name`/`projectTechnologies.name` (1–60 chars); an `https:`-only URL check (≤500 chars) for `repoUrl`/`liveUrl`/`documentationUrl` (research.md §9–10)
- [ ] T005 [P] Create `convex/lib/slugs.ts`: `slugify(text)` (lowercase, ASCII, hyphenated, per Data Model Conventions §3) and `isValidSlug(slug)` (research.md §4)
- [ ] T006 [P] Create `convex/lib/ordering.ts` if it does not already exist from feature 002, with `nextSortOrder(ctx, table, scopeFilter?)` (one more than the current max `sortOrder`, optionally scoped — e.g. by `projectId` for `projectImages` — 0 if empty) and a neighbor-swap `moveEntry`/`moveScopedEntry` helper (no-op/clear rejection at either end) (research.md §6–7); if it already exists, extend it with a scoped variant for `projectImages` instead of duplicating
- [ ] T007 Add `projects`, `projectImages`, `projectCategories`, `projectTechnologies` table definitions to `convex/schema.ts` per data-model.md, importing `status`, `projectStage`, `projectImageKind` from `./lib/validators`: `projects` gets indexes `by_slug`, `by_status_sortOrder`, `by_status_categoryId` (no `searchText`/`search_text` — deferred to Milestone 13, research.md §11); `projectImages` gets `by_project_sortOrder`, `by_project_asset`, `by_assetId`; `projectCategories` and `projectTechnologies` get `by_slug` (depends on T003, T004)
- [ ] T008 [P] Implement `adminList` query (read-only) in `convex/projectCategories.ts`: `requireAdmin` first, returns all categories ordered by `sortOrder` then `_creationTime` (depends on T007)
- [ ] T009 [P] Implement `adminList` query (read-only) in `convex/projectTechnologies.ts`: `requireAdmin` first, returns all technologies ordered alphabetically by `name` (depends on T007)
- [ ] T010 [P] Create `components/markdown-content.tsx`: shared wrapper around `react-markdown` + `remark-gfm` with no raw-HTML plugin enabled, so embedded markup/script in `description`/`objectives`/`architecture` renders inert (FR-007); if feature 002 already created `components/portfolio/markdown-content.tsx`, consolidate onto one shared component instead of adding a second copy (research.md §3)
- [ ] T011 [P] Create `components/admin/status-badge.tsx` using the Design System §9.3 status colors and text labels (draft/review/published/archived) — status is never color-only; if feature 002 already created a per-module copy, consolidate onto this shared component instead of adding a third pattern (plan.md Constitution Check V)
- [ ] T012 [P] Create `components/admin/reorder-buttons.tsx`: move-up/move-down controls with 40px touch targets, disabled at the top/bottom of the list; same consolidation note as T011
- [ ] T013 [P] Create `lib/projects/sort.ts`: a pure comparator that orders published projects featured-first, then by `sortOrder`, then by `_creationTime` (FR-004)
- [ ] T014 [P] Add a "Projects" nav group (Projects, Categories, Technologies) to `components/admin/admin-sidebar.tsx`, linking to the `/admin/projects/*` routes added in later phases

**Checkpoint**: Foundation ready — schema, validators, slug/ordering helpers, markdown rendering, shared admin UI, and navigation all exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - Visitor browses the project list (Priority: P1) 🎯 MVP

**Goal**: A visitor opens `/projects` and sees every published project (title, summary, stage, category, technologies, featured indication, cover image), featured first then admin order; unpublished projects never appear.

**Independent Test**: Seed one `projectCategories` row and two to three `projects` rows directly (e.g. `ctx.db.insert` in a test, or the Convex dashboard) with a mix of statuses and `featured` values; open `/projects` as an anonymous visitor and confirm only published ones render, featured first.

### Tests for User Story 1

- [ ] T015 [P] [US1] Write `listPublished` tests in `tests/convex/projects.test.ts`: only `status === "published"` projects are returned; ordering is featured-first, then `sortOrder`, then `_creationTime`; cover image resolves to asset data (contracts/backend-functions.md #1)

### Implementation for User Story 1

- [ ] T016 [US1] Implement `listPublished` query (no filter args yet — filtering is added in US5) in `convex/projects.ts`: read `by_status_sortOrder` with `.eq("status", "published")`, resolve category name and cover asset URL/altText, apply the `lib/projects/sort.ts` comparator from T013, return only public fields (depends on T007, T013)
- [ ] T017 [P] [US1] Create `components/projects/stage-label.tsx`: renders `stage` (`planned`/`in-progress`/`released`/`archived`) as a plain text label, never color-only (FR-008)
- [ ] T018 [P] [US1] Create `components/projects/project-card.tsx`: title, summary, stage label (T017), category, technologies, featured indicator, cover image via `next/image` at original aspect ratio with no frame/border/shadow/colored overlay and a neutral placeholder when absent (Design System §8, FR-010), linking to the project's detail page
- [ ] T019 [US1] Create `components/projects/project-list.tsx`: renders `project-card` (T018) for each item, and a neutral "no projects published yet" empty state when the list is empty (FR-014) (depends on T018)
- [ ] T020 [US1] Create `app/projects/page.tsx` as a Server Component: a `'use cache'` function (no `searchParams` yet) calling `listPublished`, `cacheLife({ stale: 30, revalidate: 30, expire: 300 })` (research.md §2); `generateMetadata` built from static copy (depends on T016, T019)

**Checkpoint**: User Story 1 is fully functional and testable independently — `npm test` plus a manual check of `/projects` with a published and a draft project.

---

## Phase 4: User Story 2 - Visitor reads a project's detail page (Priority: P1)

**Goal**: A visitor opens a published project's detail page and sees every provided section (description, objectives, features, architecture, stage, release info, images, repo/live/documentation links); absent sections are omitted; non-published/unknown slugs all return the same "not found" result.

**Independent Test**: Publish a project with every optional field filled in and one with only required fields; open both detail addresses as an anonymous visitor and confirm full vs. minimal rendering; request a draft project's address and a made-up address and confirm identical "not found" behavior.

### Tests for User Story 2

- [ ] T021 [P] [US2] Write `getPublishedBySlug` tests in `tests/convex/projects.test.ts`: returns `null` identically for a draft, review, archived, deleted, and unknown slug; returns full public data (resolved category/technology names, ordered images with asset URL/altText/kind/caption, repo/live/documentation links) only when `status === "published"` (contracts/backend-functions.md #3, FR-005)

### Implementation for User Story 2

- [ ] T022 [US2] Implement `getPublishedBySlug` query in `convex/projects.ts`: read `by_slug`, return `null` unless `status === "published"`, resolve category/technology names and ordered `projectImages` with asset data (depends on T007)
- [ ] T023 [P] [US2] Create `components/projects/project-gallery.tsx`: screenshots and diagrams in admin-defined order, each with its optional caption below in `--muted-foreground`, original aspect ratio, no frame/border/shadow/colored overlay, and screenshots visually distinguishable from diagrams (Design System §8, FR-010)
- [ ] T024 [P] [US2] Create `components/projects/project-detail-sections.tsx`: renders `description`/`objectives`/`architecture` via `markdown-content.tsx` (T010), `features` as a list, `releaseInfo`, and `stage-label` (T017); each optional section/link (objectives, features, architecture, release info, repo/live/documentation links) is omitted entirely — no empty heading or placeholder — when not provided (FR-006)
- [ ] T025 [US2] Create `app/projects/[slug]/page.tsx` as a Server Component: a `'use cache'` function keyed on `slug` calling `getPublishedBySlug`, same `cacheLife` as T020 (research.md §2); call `notFound()` identically when the result is `null`; `generateMetadata` from the project's own fields (FR-016) (depends on T022, T023, T024)

**Checkpoint**: User Stories 1 and 2 are both independently functional — the full public read experience exists.

---

## Phase 5: User Story 3 - Admin creates, edits, and publishes projects (Priority: P1)

**Goal**: The signed-in admin creates a project, edits it, moves it through the draft → review → published → archived lifecycle, and removes it (archive if ever published, permanent delete with confirmation if a never-published draft); every save is audited.

**Independent Test**: Seed at least one `projectCategories` row directly (category *management* UI arrives in US6; `adminList` for the picker already exists from Foundational T008). Sign in as admin, create a project via `/admin/projects/new`, confirm it is a draft invisible to visitors, publish it, confirm it appears on `/projects`/`/projects/<slug>`, edit it, confirm the edit appears, archive it, confirm it disappears publicly but stays in `/admin/projects`.

### Tests for User Story 3

- [ ] T026 [P] [US3] Write admin CRUD/lifecycle tests for projects in `tests/convex/projects.test.ts`: `adminList`/`adminGet`/`adminCreate`/`adminUpdate`/`adminSetStatus`/`adminRemove` all reject signed-out and non-admin callers; `adminCreate` defaults to `status: "draft"`, `featured: false`, appends at the end of the order, and proposes/validates the slug; `adminCreate`/`adminUpdate` reject a missing required field (`title`, `summary`, `description`, `stage`, `categoryId`), an over-length field (per the T004 limits), a non-`https` `repoUrl`/`liveUrl`/`documentationUrl`, an unknown `categoryId` or `technologyIds` entry, more than 15 `technologyIds`, more than 20 `features`, and a duplicate `slug` — storing nothing; the first transition to `published` sets `publishedAt`, retained through a later `archive`; `adminRemove` archives a project that has ever been published and only hard-deletes (with `confirmDelete: true`) a draft that was never published (contracts/backend-functions.md #4–9)

### Implementation for User Story 3

- [ ] T027 [US3] Implement `adminList`, `adminGet`, `adminCreate`, `adminUpdate`, `adminSetStatus`, `adminRemove` in `convex/projects.ts`: `requireAdmin` first; validate with the T004 helpers; propose/validate slug via T005; `sortOrder = nextSortOrder(...)` from T006; audit actions `projects.create|update|setStatus|archive|delete` via `writeAudit` (depends on T004, T005, T006, T007, T008, T009)
- [ ] T028 [US3] Create `components/admin/projects/project-form.tsx`: all FR-018 fields; `description`/`objectives`/`architecture` as split-pane textarea + live preview (Design System §9.2) using `markdown-content.tsx` (T010); category `<select>` populated from `projectCategories.adminList` (T008); technology multi-select (≤15) populated from `projectTechnologies.adminList` (T009); editable slug field proposed from the title
- [ ] T029 [US3] Create `app/admin/projects/page.tsx`: lists every project regardless of status, using `status-badge.tsx` (T011) and a status filter; "Remove" action (archive if ever published, or a named confirmation dialog before permanent delete if a never-published draft, Design System §9.2); links to `new`/`[id]` (reorder and featured controls are added in US7) (depends on T011, T027)
- [ ] T030 [US3] Create `app/admin/projects/new/page.tsx`: create form via `project-form.tsx` (T028); starts as draft on save
- [ ] T031 [US3] Create `app/admin/projects/[id]/page.tsx`: edit form via `project-form.tsx` (T028), status control, and the same "Remove" action as T029 (image panel is added in US4)

**Checkpoint**: Full project authoring (create/edit/publish/archive/delete) works end to end, without images, filtering, reordering, featuring, or the dedicated category/technology admin pages.

---

## Phase 6: User Story 4 - Admin attaches, orders, and captions project images (Priority: P1)

**Goal**: From a project's edit page, the admin attaches images from the media library, marks each screenshot/diagram, captions, reorders, detaches, and chooses a cover; publishing is blocked while any attached image lacks alt text.

**Independent Test**: Seed two to three `mediaAssets` rows directly (`ctx.db.insert`, `state: "ready"`, one with `altText` unset) until Media Management's real browser exists (cross-feature dependency note above). Attach three to a project, mark one a diagram, reorder, set a cover, publish, and confirm `/projects/<slug>` shows them in order with captions and the cover appears on the `/projects` card.

### Tests for User Story 4

- [ ] T032 [P] [US4] Write image-management tests in `tests/convex/projects.test.ts`: `adminAttachImage`/`adminDetachImage`/`adminMoveImage`/`adminUpdateImage`/`adminSetCover`/`adminIsAssetReferenced` reject signed-out and non-admin callers; `adminAttachImage` rejects a 21st image (the documented ≤20 limit, T004), a duplicate `assetId` on the same project, and — on an already-published project — an asset with no `altText`; `adminSetStatus` to `"published"` is now also rejected, naming the offending images, when any currently attached image's asset lacks `altText` (completing the deferred case from T026); `adminDetachImage` clears `coverAssetId` and reports `coverCleared: true` when detaching the current cover; `adminSetCover` rejects an `assetId` not attached to the project; `adminIsAssetReferenced` is `true` only while at least one `projectImages` row references that asset (contracts/backend-functions.md #10–13)

### Implementation for User Story 4

- [ ] T033 [US4] Implement `adminAttachImage`, `adminDetachImage`, `adminMoveImage`, `adminUpdateImage`, `adminSetCover`, `adminIsAssetReferenced` in `convex/projects.ts`: enforce the ≤20-images-per-project cap and the `by_project_asset` duplicate check, scope reordering by `projectId` via T006, clear `coverAssetId` in the same mutation as a matching detach, audit actions `projectImages.attach|detach|move|update` and `projects.setCover` (depends on T027)
- [ ] T034 [US4] Update `adminSetStatus` (from T027) in `convex/projects.ts` to reject a transition to `"published"` when any attached image's referenced `mediaAssets.altText` is missing/blank, naming every offending image (FR-028) (depends on T033)
- [ ] T035 [US4] Create `components/admin/projects/image-picker.tsx`: lists existing media-library assets (via Media Management's read function once available — until then, a minimal internal read against `mediaAssets` for development), shows each asset's alt-text status, and provides attach/detach/reorder/caption/kind controls plus a "set as cover" control, reusing `components/admin/reorder-buttons.tsx` (T012) (depends on T012, T033)
- [ ] T036 [US4] Wire the image panel (T035) into `app/admin/projects/[id]/page.tsx` (depends on T031, T035)

**Checkpoint**: Full image management (P1) is complete; the public detail/list pages from US1/US2 now display real attached images and covers with no further code changes.

---

## Phase 7: User Story 5 - Visitor filters projects by category and technology (Priority: P2)

**Goal**: On `/projects`, a visitor narrows the list by category, by one or more technologies (match-any), or both together (AND across category, OR across technologies); filters are reflected in the URL and can be cleared.

**Independent Test**: Publish projects across two categories and several technologies; apply a category filter, then a technology filter, then two technologies together, then category + technology together; reload a filtered URL and confirm persistence; clear filters and confirm the full list returns.

### Tests for User Story 5

- [ ] T037 [P] [US5] Extend `tests/convex/projects.test.ts`: `listPublished` with `categorySlug` only, `technologySlugs` with one value, `technologySlugs` with multiple values (match-any — a project matches if it has at least one), `categorySlug` + `technologySlugs` together (AND across category, OR across technologies), and an unknown slug value behaving as "no match" (empty result), never an error; `listPublishedFilterOptions` only includes categories/technologies used by at least one published project (contracts/backend-functions.md #1–2, FR-012–013)

### Implementation for User Story 5

- [ ] T038 [US5] Update `listPublished` in `convex/projects.ts` (from T016) to accept optional `{ categorySlug?, technologySlugs?: string[] }`: narrow via `by_status_categoryId` when `categorySlug` is set, then apply match-any `technologyIds.includes(...)` filtering in code (research.md §5)
- [ ] T039 [US5] Implement `listPublishedFilterOptions` query in `convex/projects.ts`: computed from the full set of published projects only, categories in their own `sortOrder`, technologies alphabetical (FR-013) (depends on T007)
- [ ] T040 [P] [US5] Create `components/projects/project-filters.tsx`: a client island that reads/writes `?category=<slug>` and `?tech=<slug1,slug2>` in the URL, offering only the options from `listPublishedFilterOptions` (T039), with a control to clear all filters
- [ ] T041 [US5] Update `app/projects/page.tsx` (from T020): read `searchParams`, move the filtered-list fetch into a `'use cache: private'` function (the only directive allowed to read `searchParams`) with the same `cacheLife` and `cacheTag('projects-list')`, wrapped in `<Suspense>` so the static shell (filter chrome) still prerenders (research.md §2); render `project-filters.tsx` (T040) and a clear "no matching projects" message when a combination matches nothing (FR-014); an unrecognized filter value in the URL is ignored, falling back to the unfiltered list (depends on T038, T039, T040)

**Checkpoint**: Filtering is fully functional and persists through the URL.

---

## Phase 8: User Story 6 - Admin manages categories and technologies (Priority: P2)

**Goal**: The admin creates, renames, and reorders categories, and creates and renames technologies, from dedicated admin pages; a category or technology still referenced by any project (any status) cannot be deleted.

**Independent Test**: Create a category and a technology, assign them to a project, rename each and confirm the new name appears on public pages and filters, try to delete each while in use and confirm refusal, then delete an unused one and confirm it is gone.

### Tests for User Story 6

- [ ] T042 [P] [US6] Write admin CRUD tests in `tests/convex/projectCategories.test.ts` and `tests/convex/projectTechnologies.test.ts`: `admin*` functions reject signed-out and non-admin callers; `adminCreate`/`adminUpdate` reject a missing/duplicate `name` or `slug`; `adminRemove` is rejected while any project (any status) references the category/technology and succeeds once unused; `projectCategories.adminMove` swaps `sortOrder` with the correct neighbor (contracts/backend-functions.md, `projectCategories`/`projectTechnologies` sections)

### Implementation for User Story 6

- [ ] T043 [US6] Implement `adminCreate`, `adminUpdate`, `adminMove`, `adminRemove` in `convex/projectCategories.ts`: validate `name` (1–60 chars) and slug uniqueness via T005; `adminRemove` checks four `by_status_categoryId` point-lookups (one per status value) before allowing deletion (research.md §5); audit actions `projectCategories.create|update|move|delete` (depends on T008)
- [ ] T044 [US6] Implement `adminCreate`, `adminUpdate`, `adminRemove` in `convex/projectTechnologies.ts`: validate `name` (1–60 chars) and slug uniqueness via T005; `adminRemove` scans all projects in code for `technologyIds.includes(id)` before allowing deletion (research.md §5); audit actions `projectTechnologies.create|update|delete` (depends on T009)
- [ ] T045 [P] [US6] Create `components/admin/projects/category-technology-form.tsx`: shared create/rename form (name + optional slug override) reused by both the categories and technologies admin pages
- [ ] T046 [US6] Create `app/admin/projects/categories/page.tsx`: list/create/rename/reorder (via `components/admin/reorder-buttons.tsx`, T012) /delete categories; delete refused with an explanation naming why when in use (Design System §9.2 confirmation dialog) (depends on T043, T045, T011, T012)
- [ ] T047 [US6] Create `app/admin/projects/technologies/page.tsx`: list/create/rename/delete technologies (no reorder — always alphabetical); same in-use refusal behavior (depends on T044, T045, T011)

**Checkpoint**: Categories and technologies are fully manageable from the admin UI.

---

## Phase 9: User Story 7 - Admin orders and features projects (Priority: P2)

**Goal**: The admin moves a project up/down in the order and toggles its featured flag from the admin list; the public list reflects both immediately.

**Independent Test**: With four published projects, reorder two and feature one in `/admin/projects`, then confirm `/projects` shows the featured project first and the others in the new order, including after a reload.

### Tests for User Story 7

- [ ] T048 [P] [US7] Write `adminMove`/`adminSetFeatured` tests in `tests/convex/projects.test.ts`: swap `sortOrder` with the correct neighbor, no-op/clear rejection at either end of the list; `adminSetFeatured` persists and is reflected in `listPublished` ordering (via the T013 comparator) (contracts/backend-functions.md)

### Implementation for User Story 7

- [ ] T049 [US7] Implement `adminMove` and `adminSetFeatured` in `convex/projects.ts`: use the T006 ordering helper; audit actions `projects.move`/`projects.setFeatured` (depends on T027, T006)
- [ ] T050 [US7] Add reorder controls (`components/admin/reorder-buttons.tsx`, T012) and a featured toggle to `app/admin/projects/page.tsx` (from T029) (depends on T029, T049, T012)

**Checkpoint**: Admin-controlled ordering and featuring work end to end, reflected on the public list.

---

## Phase 10: User Story 8 - Every admin change is auditable (Priority: P2)

**Goal**: Every create, edit, reorder, feature toggle, status change, archive, delete, image attach/detach/reorder/caption/cover change, and category/technology create/rename/reorder/delete writes exactly one audit record; rejected actions write none; no record contains content bodies.

**Independent Test**: Perform one of each admin action across this module, then inspect `auditLogs` and confirm one record per action with correct actor/action/entity/changed-field names and no `description`/`objectives`/`architecture`/`caption` text.

### Tests for User Story 8

- [ ] T051 [P] [US8] Create `tests/convex/helpers/audit-assertions.ts`: `expectAuditRecord(t, { entityTable, entityId, action, changedFields })` and `expectNoNewAuditRecords(t, before)` shared helpers, reusable across `projects`/`projectImages`/`projectCategories`/`projectTechnologies` test files (reuse feature 002's version if it already exists instead of duplicating)
- [ ] T052 [US8] Extend `tests/convex/projects.test.ts`, `projectCategories.test.ts`, and `projectTechnologies.test.ts` using the T051 helpers: assert exactly one audit record per successful mutation from T027/T033/T034/T043/T044/T049 (and the documented two-record case for a detach that also clears the cover), zero new records after a rejected call, and that no record's `summary`/`changedFields` contains `description`/`objectives`/`architecture`/`caption` values (FR-036–037)

**Checkpoint**: Auditability is verified across every admin action in this module.

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Final checks that span every user story

- [ ] T053 [P] Accessibility pass across `components/projects/*` and `app/admin/projects/*`: one logical heading order, visible focus ring on every interactive element, color never the only signal for stage/status/featured indicators (SC-010)
- [ ] T054 [P] Responsive pass across `app/projects/`, `app/projects/[slug]/`, and `app/admin/projects/*`: no horizontal scroll at 320px width, 40px minimum touch targets maintained on reorder/remove/filter controls (SC-010)
- [ ] T055 Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build`; fix any failures
- [ ] T056 Execute the manual scenarios in `specs/003-project-showcase/quickstart.md` and record results

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **User Stories (Phase 3–10)**: All depend on Foundational completion.
  - US1 and US2 (Phases 3–4) both touch `convex/projects.ts` and will both be touched again by US5 (filtering) — build in order even though P1/P1/P2 priority alone wouldn't require it, to avoid conflicting edits to the same functions.
  - US3 (Phase 5) only needs the Foundational schema/validators/helpers and a seeded category; it is independent of US1/US2's public-facing work.
  - US4 (Phase 6) depends on US3's `convex/projects.ts` admin functions existing (T027) and is otherwise independent of US1/US2, though its result (real attached images) is what makes US1/US2's gallery/cover rendering show real data.
  - US5 (Phase 7) extends `convex/projects.ts`'s `listPublished` (US1) and `app/projects/page.tsx` (US1) — sequence after Phase 3.
  - US6 (Phase 8) only needs the Foundational `adminList` reads (T008/T009); independent of US1–US5.
  - US7 (Phase 9) extends `convex/projects.ts` (US3) and `app/admin/projects/page.tsx` (US3) — sequence after Phase 5.
  - US8 (Phase 10) depends on the admin mutations from US3/US4/US6/US7 existing (it audits them), so it naturally comes after those phases, though its test-helper task (T051) could be written earlier.
- **Polish (Phase 11)**: Depends on all desired user stories being complete.

### Within Each User Story

- Tests are written before/alongside their implementation tasks and should fail first.
- Queries/mutations before the pages that call them.
- Shared components (badges, reorder buttons, markdown wrapper, stage label) before the pages that use them.

### Parallel Opportunities

- Setup: T001, T002 (different files).
- Foundational: T003–T006 in parallel (independent files), then T007 (depends on T003/T004), then T008–T014 in parallel.
- Within Phase 3 (US1): T017, T018 can proceed once T013 exists; T015 (test file) in parallel with T016–T019 implementation work on different files.
- Within Phase 6 (US4): T032 (tests) in parallel with other stories' work on different files; T035 depends on T033.
- Within Phase 8 (US6): T042 (two test files) in parallel; T043/T044 (two Convex files) in parallel; T046/T047 (two page files) in parallel once T045 exists.
- Different user stories can be staffed in parallel by different contributors once Foundational is done, keeping in mind the shared-file notes above (US1/US2/US5 share `convex/projects.ts` and `app/projects/page.tsx`; US3/US4/US7 share `convex/projects.ts` and `app/admin/projects/page.tsx`).

---

## Parallel Example: User Story 6

```bash
# Launch both test files for User Story 6 together:
Task: "Write admin CRUD tests in tests/convex/projectCategories.test.ts"
Task: "Write admin CRUD tests in tests/convex/projectTechnologies.test.ts"

# Launch both Convex implementation files together:
Task: "Implement adminCreate/adminUpdate/adminMove/adminRemove in convex/projectCategories.ts"
Task: "Implement adminCreate/adminUpdate/adminRemove in convex/projectTechnologies.ts"

# Launch both admin pages together once category-technology-form.tsx exists:
Task: "Create app/admin/projects/categories/page.tsx"
Task: "Create app/admin/projects/technologies/page.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: seed a published project (with a directly-seeded category), confirm `/projects` renders it and a draft project does not
5. Demo if ready — note there is no detail page, admin editing, images, filtering, reordering, or category/technology management yet (those are later phases)

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. US1 (public project list) → test independently
3. US2 (public project detail) → full public read experience for a single project
4. US3 (admin create/edit/publish) → now the admin can actually author projects without the Convex dashboard — first fully end-to-end demoable slice
5. US4 (admin image management) → projects can carry real screenshots/diagrams and a cover
6. US5 (public filtering) → the list scales past a handful of projects
7. US6 (category/technology management) → the admin stops needing the Convex dashboard for taxonomy
8. US7 (admin ordering/featuring) → full curation control
9. US8 (audit verification) → confirms the cross-cutting requirement already built into US3/US4/US6/US7
10. Polish → accessibility, responsiveness, full test/build pass, quickstart sign-off

### Parallel Team Strategy

With multiple contributors, once Foundational is done:

- Developer A: US1 → US2 → US5 (public-facing, shares `app/projects/*` and `listPublished`)
- Developer B: US3 → US4 → US7 (admin project authoring, shares `convex/projects.ts` admin functions and `app/admin/projects/page.tsx`)
- Developer C: US6 (independent taxonomy management), then US8's test-helper work once the other developers' mutations land

---

## Notes

- [P] tasks touch different files with no dependency on an incomplete task.
- [Story] labels map each task to its user story for traceability; Setup, Foundational, and Polish tasks have none.
- `convex/projects.ts`, `app/projects/page.tsx`, and `app/admin/projects/page.tsx` are each touched by more than one phase — follow the phase order above to avoid conflicting edits even where stories are otherwise independent.
- Tasks touching `mediaAssets` (T003, T033–T036) depend on Media Management's eventual schema/admin UI landing; until then, tests and manual validation seed `mediaAssets` rows directly (see "Cross-feature dependency note" above).
- Commit after each task or logical group; stop at any checkpoint to validate a story independently.
