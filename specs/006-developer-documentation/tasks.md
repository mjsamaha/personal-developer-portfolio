# Tasks: Developer Documentation

**Input:** [Plan](./plan.md), [specification](./spec.md), [research](./research.md), [data model](./data-model.md), [backend contract](./contracts/backend-functions.md), [route contract](./contracts/routes.md), and [quickstart](./quickstart.md).

**Format:** IDs are in delivery order. `[USn]` names the story; `[P]` marks work that can run alongside the named example once its inputs are ready. Paths are relative to the repository root. Tests below implement the plan's verification strategy and the constitution's mandatory authorization and publication checks. Write the relevant failing cases before their implementation; validate with seeded development fixtures rather than depending on later admin screens.

## Phase 1: Setup

- [ ] T001 [P] Reconcile the Markdown dependencies in `package.json` and `package-lock.json` with research sections 2–5: use npm for react-markdown, remark-gfm, rehype-slug, unified, remark-parse, remark-rehype, hast-util-to-string, shiki, @shikijs/rehype and mermaid; reuse installed packages from earlier features. Do not introduce a second editor, theme provider or test runner.
- [ ] T002 [P] Extend `vitest.config.ts` to discover `tests/lib/**/*.test.ts` without losing the existing Convex test glob or edge runtime. Use per-file Node environments for Markdown tests.

## Phase 2: Foundation

- [ ] T003 [P] Define shared limits and input checks in `convex/lib/validators.ts`; reuse the four-state status validator. Space title: “Required, 1–160 chars”; optional description: “≤500 chars”; slugs: “1–96 chars, lowercase hyphenated ASCII”; page title: “1–160 chars; may be blank only while draft”; body: “≤100,000 chars; plain Markdown, never HTML; may be empty only while not published”. Mirror these limits in forms; enforce them in the backend.
- [ ] T004 [P] Reuse or supply `convex/lib/slugs.ts` and `convex/lib/ordering.ts` following the 003 contracts: propose editable slugs only at creation, append and swap neighbours in the correct scope, and use `_creationTime` to break ordering ties. Do not duplicate helpers already delivered.
- [ ] T005 Add the three tables and named indexes from `data-model.md` to `convex/schema.ts`; run Convex codegen. Spaces use global `sortOrder`; pages use `spaceId` (“Required; a page never changes space”), `parentId` (“Absent = top level; must belong to the same space; nesting depth ≤ 4”), and sibling `sortOrder`. Both use `status`, optional `publishedAt` (“Set on first transition to `published`, kept afterwards”) and epoch-ms `updatedAt` (“Set by every save”). Versions use required `pageId`, title/body snapshots, `savedBy` (verified Clerk subject), epoch-ms `savedAt`, and `version` (“Sequential per page starting at 1, no gaps; next = latest + 1 read in the same transaction”). Use `by_slug`, `by_status_sortOrder`, `by_space_slug`, `by_space_parent_sortOrder`, `by_status_spaceId`, and `by_page_version`. If 003 is absent, omit **only** the optional project field until T008; no stub table, string ID, search field or search index.

**Checkpoint:** Schema generates successfully against the actual development deployment. Every admin endpoint added below starts with `requireAdmin`; every successful mutation writes exactly one `writeAudit` entry in its transaction. Validate failures before persisting changes. Do not postpone either rule until US8.

## Phase 3: US1 — Browse documentation by project (P1, MVP)

**Goal:** A visitor can discover a space and follow a readable link into its published documentation.

**Independent test:** Seed published, hidden and empty spaces, mixed-status pages, and published/unpublished projects. Signed out, check grouping, both empty messages, outline order, working links, and identical not-found results. No hidden name or ID may appear in public data.

- [ ] T006 [P] [US1] Specify listing/detail/sitemap response projections, published/hidden/missing cases, empty states, and the general-group privacy rule in `tests/convex/documentationSpaces.test.ts`; add the full page-by-space status matrix and direct-link checks in `tests/convex/documentationPages.test.ts`.
- [ ] T007 [P] [US1] Implement ordered outline projection in `convex/lib/docsTree.ts` and verify it in `tests/lib/docsTree.test.ts`: accept structural inputs, lift visible children to their nearest visible ancestor or root, preserve branch order (including ties), and emit only slug, title and children. Never emit a private ancestor as a placeholder.
- [ ] T008 [US1] **Requires feature 003's real projects table.** Add optional `v.id("projects")` to `convex/schema.ts`; implement/reuse `getPublishedProjectTitle` and guarded `adminListOptions` in `convex/projects.ts`. Missing or unpublished projects must not contribute even an identifier to the public group. Regenerate types; unblock the grouping and picker integrations, not unrelated work.
- [ ] T009 [US1] Implement `listPublished`, `getPublishedBySlug`, and `listPublishedForSitemap` in `convex/documentationSpaces.ts` using T007–T008. Group by project identity internally (not by possibly duplicate titles), return only the contract fields, order by earliest space order, and put General last. A published space with zero published pages is still visible.
- [ ] T010 [US1] Implement `getPublished` and `listPublishedForSitemap` in `convex/documentationPages.ts`: require both statuses in the same read, project only the requested body plus safe outline, and return identical `null` for all inaccessible/missing detail cases. Bound indexed reads by **bytes** as well as row counts; do not collect 300 maximum-sized bodies in one transaction for navigation or collect the entire site for the sitemap.
- [ ] T011 [US1] Build the grouped listing, overview and linked basic server-rendered page in `components/docs/space-groups.tsx`, `app/docs/page.tsx`, `app/docs/[space]/page.tsx`, and `app/docs/[space]/[page]/page.tsx`. Include both empty states, published-only metadata, `notFound()`, and a Documentation entry in the existing public navigation if present. Use installed Next.js Cache Components guidance: cache reusable rendering, but check current visibility on a fresh request before serving cached content, metadata or navigation. Exercise unpublish after warming the routes.

## Phase 4: US2 — Navigate the hierarchy and page sections (P1)

**Goal:** Reach a nested page, then jump to a section without searching or scrolling through other pages.

**Independent test:** Open a nested URL; use the sidebar and TOC with keyboard only at desktop and 320 px. Test duplicate headings, skipped levels, a page without headings, and a published child whose parent is hidden.

- [ ] T012 [P] [US2] Cover repeated headings, fenced text that looks like a heading, skipped levels and pages without sections in `tests/lib/docsToc.test.ts`. Assert TOC targets exist in rendered headings, not just that two slug strings look alike.
- [ ] T013 [P] [US2] Build the nested `aria-current="page"` sidebar, active branch and keyboard-operable narrow-screen disclosure in `components/docs/docs-sidebar.tsx`. Consume only the public outline.
- [ ] T014 [US2] Implement heading IDs and TOC collection in `lib/docs/toc.ts` and `lib/markdown/plugins.ts` using the same GFM/rehype-slug rules; give all headings unique stable IDs, but list only h2–h4. Render plain anchor links with accessible labels and no empty TOC in `components/docs/table-of-contents.tsx`.
- [ ] T015 [US2] Integrate sidebar, article, actual heading IDs, and TOC into `app/docs/[space]/[page]/page.tsx` and `components/docs/page-article.tsx`. Keep the flat URL on reparent, visible focus on all controls, and active navigation distinguishable without color.

## Phase 5: US3 — Read Markdown, code and diagrams (P1)

**Goal:** Present technical content legibly in the shared dark theme, even if a single block cannot render.

**Independent test:** Open one fixture containing all supported Markdown, at least three highlighted languages, an unknown language, wide blocks and tables, and valid and invalid Mermaid. Disable scripting and confirm the text, code and diagram source remain readable.

- [ ] T016 [P] [US3] Add renderer cases in `tests/lib/markdown.test.ts` for supported GFM elements, inert markup, known/unknown languages and Mermaid fence recognition; prevent unsafe links, raw HTML execution and unintended image loading.
- [ ] T017 [P] [US3] Configure the fine-grained Shiki highlighter in `lib/markdown/shiki.ts`: one `github-dark-default` theme, JS regex engine, fixed languages from research section 3, and plain-text fallback. Keep highlighting out of the public browser bundle.
- [ ] T018 [P] [US3] Implement Mermaid fence conversion, CSS-token theme mapping and diagram island in `lib/markdown/rehype-mermaid.ts`, `lib/markdown/mermaid-theme.ts`, and `components/mermaid-diagram.tsx`: lazy-load only for diagrams, strict rendering, serialized renders, reserved space, readable source before hydration, accessible source disclosure, and per-block error notice/source fallback.
- [ ] T019 [US3] Compose the shared plugins and element map in `lib/markdown/plugins.ts` and `lib/markdown/elements.tsx`; wire `components/markdown-content.tsx` into `components/docs/page-article.tsx`. Preserve US2 IDs; render prose at 17–18 px/1.65 and about 68ch, local horizontal scrolling for code/tables, styled inline code and blockquotes. Reuse an existing canonical renderer and keep other consumers working.

## Phase 6: US4 — Manage spaces (P1)

**Goal:** The admin can create, group, order, publish or archive spaces without changing individual page statuses.

**Independent test:** Create two spaces, link/unlink a project, reorder them, publish then archive one with a published page, and republish. Verify the child's status is unchanged throughout and only an empty never-published draft can be permanently deleted.

- [ ] T020 [P] [US4] Extend `tests/convex/documentationSpaces.test.ts` for authorization of every space admin function, duplicate/invalid slugs, project assignment/clearing, ordering, publication timestamps, empty-only deletion and the 50-space limit.
- [ ] T021 [P] [US4] Reuse or implement shared text-labelled status badges and keyboard up/down controls in `components/admin/status-badge.tsx` and `components/admin/reorder-buttons.tsx`; expose disabled boundary states and 40 px action targets.
- [ ] T022 [US4] Implement `adminList/Get/Create/Update/Reorder/Remove` in `convex/documentationSpaces.ts`. “New spaces start as `draft`; at most 50 spaces.” Slug is “Required, unique across spaces (checked via `by_slug` in the same transaction)”; validate linked projects, unset optional values rather than storing null. Permit deletion only for a draft with no `publishedAt` and no pages. Never cascade status to pages. Audit the actual changed field names.
- [ ] T023 [US4] Build the space list/form/new/edit flow in `components/admin/docs/space-form.tsx`, `app/admin/docs/page.tsx`, `app/admin/docs/new/page.tsx`, and `app/admin/docs/[spaceId]/page.tsx`; link Documentation from `components/admin/admin-sidebar.tsx`. Include all-status project picker, readable validation, ordering, lifecycle badges, archive alternative and named delete confirmation under the noindex admin layout.

## Phase 7: US5 — Organize pages (P1)

**Goal:** Create and rearrange a valid four-level tree without changing existing page addresses.

**Independent test:** Seed one space and build a five-page tree; reorder siblings, move a subtree, and compare admin and public outlines. Reject self/descendant/cross-space moves, fifth-level placement and deleting a parent. Equal slugs across spaces are valid.

- [ ] T024 [P] [US5] Extend `tests/convex/documentationPages.test.ts` for admin denial, page limits, same-space uniqueness, cycle/subtree depth, stable URLs, sibling ordering and draft/leaf deletion. Verify rejected calls leave the tree untouched.
- [ ] T025 [P] [US5] Extend `convex/lib/docsTree.ts` with the all-status admin outline, ancestor/depth/subtree-height and valid-parent calculations. Enforce “A page cannot be its own ancestor” and “depth(target) + 1 + height(subtree) ≤ 4”, counting a root page as level one.
- [ ] T026 [US5] Add `adminListBySpace`, `adminGet`, `adminListParentOptions`, `adminCreate`, `adminMove`, `adminReorder`, `adminRemove` in `convex/documentationPages.ts`. Enforce “At most 300 pages per space”; slug “unique **within the space** (`by_space_slug`, same transaction)”. New pages are drafts; reparent within space, append at destination, retain descendants and stable slugs. Allow hard delete only of never-published draft leaves. Audit each change once.
- [ ] T027 [US5] Build page creation with parent preselection in `app/admin/docs/[spaceId]/pages/new/page.tsx` and `components/admin/docs/page-form-fields.tsx`. Add the all-status outline in `components/admin/docs/page-outline.tsx` to `app/admin/docs/[spaceId]/page.tsx`: labelled badges, edit/new-child links, non-drag ordering/move, named delete confirmation and actionable refusal.

## Phase 8: US6 — Preview and publish Markdown (P1)

**Goal:** Save drafts privately and publish exactly what the preview shows, without losing edits or publication history.

**Independent test:** Write a mixed-content page; compare preview and public rendering, reject an empty publish, update a published page, and archive it. Check the preview within one second, fresh published text within one minute and a snapshot on each qualifying save.

- [ ] T028 [P] [US6] Add the full transition/content-change matrix to `tests/lib/docsVersioning.test.ts` and save integration cases to `tests/convex/documentationPages.test.ts`: first/republication, changed published title/body, unchanged or metadata-only save, unpublish and failed validation. Assert history, audit and page commit or roll back together.
- [ ] T029 [P] [US6] Build `components/markdown-preview.tsx` with the same plugins, elements, language fallback and diagram island as public reading; use the client-compatible async runner and prevent stale renders replacing newer text.
- [ ] T030 [US6] Implement `shouldRecordVersion` in `convex/lib/docsVersioning.ts` and `adminUpdate` in `convex/documentationPages.ts`: validate the merged document; require nonblank title/body on publish. In one transaction set timestamps, save, append an immutable snapshot when entering published or changing published content, and audit once. Allocate next version from the latest indexed row; return `{ versionRecorded }`; never create a separate working copy.
- [ ] T031 [US6] Implement `components/admin/docs/page-editor.tsx` and `app/admin/docs/pages/[pageId]/page.tsx`: title/slug/status, parent controls, split textarea/live preview, keyboard Write/Preview tabs on small screens, debounce near 250 ms, dirty-navigation warning, live-save and published-slug-change warnings, and explicit save feedback. Route moves to US5's mutation; do not silently save drafts or publish on typing.

## Phase 9: US7 — View history and restore (P2)

**Goal:** Review past publications privately and restore one without changing the live page until Save.

**Independent test:** Make three publications; inspect version 1 as rendered and raw text, restore then discard, then restore and save. Verify content, metadata, numbering, audit provenance and denial to both anonymous and signed-in non-admin users.

- [ ] T032 [P] [US7] Cover version query authorization, newest-first projection without bodies, page-scoped lookup, no public exposure and restore provenance rejection in `tests/convex/documentationVersions.test.ts`.
- [ ] T033 [US7] Implement guarded, indexed `adminList` and `adminGet` in `convex/documentationVersions.ts`; paginate growing history, expose title/body only on single-version reads. In `convex/documentationPages.ts` validate optional `restoredFromVersion` belongs to this page on save and include its number in the existing audit summary. “All versions are kept”; no version update, delete, or restore mutation.
- [ ] T034 [P] [US7] Build numbered history list and rendered/raw viewer in `components/admin/docs/version-list.tsx`, `components/admin/docs/version-viewer.tsx`, `app/admin/docs/pages/[pageId]/history/page.tsx`, and `app/admin/docs/pages/[pageId]/history/[version]/page.tsx`. Use the shared renderer and authenticated data only; link directly to the editor with `?restore=<version>`.
- [ ] T035 [P] [US7] Wire history and `?restore=` into `components/admin/docs/page-editor.tsx` and `app/admin/docs/pages/[pageId]/page.tsx`. Load only title/body as dirty state, confirm before replacing existing unsaved edits, allow cancel/discard, and send provenance only on explicit save. Leave slug, status, parent and order unchanged.

## Phase 10: US8 — Audit every administrative change (P2)

**Goal:** Demonstrate complete, content-free audit coverage; do not wait until this phase to start writing audit records.

**Independent test:** Execute one successful and one rejected action of each kind; compare the stored changes, audit count, actor, entity, fields and version numbers. Viewing or loading a version without saving must create no change record.

- [ ] T036 [P] [US8] Verify all space create/update/status/reorder/remove success and refusal cases against `auditLogs` in `tests/convex/documentationSpaces.test.ts`; require exactly one `documentation.space.*` entry on change, none claiming rejected changes, and no description or content.
- [ ] T037 [P] [US8] Verify page create/update/publish/move/reorder/remove and save-after-restore in `tests/convex/documentationPages.test.ts`: one `documentation.page.*` record even when a snapshot is inserted or two neighbours are reordered; actor, entity ID, changed fields and version numbers but no bodies. Check version reads and discarded restores create no record.
- [ ] T038 [US8] Run both audit suites; reconcile every mutation in `convex/documentationSpaces.ts` and `convex/documentationPages.ts` with `convex/lib/audit.ts` and the data-model action table. Correct any missing/duplicate calls or content-bearing summaries at the originating transaction; do not add a second logger or audit viewer.

## Phase 11: Polish and cross-cutting validation

- [ ] T039 [P] Update `docs/Data Model and Schema Conventions.md` section 5.3 with the implemented space publication timestamp, status-first page index, version rule, and search deferral; update `docs/Design System.md` and `docs/Tech Stack.md` with the chosen code theme, Mermaid token mapping and actual renderer dependencies.
- [ ] T040 [P] Execute the 15 scenarios in `specs/006-developer-documentation/quickstart.md` on a development deployment. Measure SC-001–016, including 3 selections to a page, 3-second readable load, 5 pages created/published in under 10 minutes, 2 interactions to load history content plus 1 to save, AA contrast, 320 px layout and 65–72 character reading width. Repeat privacy checks after warming the cache and changing project/space/page status; inspect metadata, sitemap projections and responses, not just visible text.
- [ ] T041 Run the CI-equivalent commands from `package.json`: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build`. Verify new suites were actually discovered and run. Resolve feature-related failures and rerun affected quickstart scenarios before declaring the increment complete.

## Dependencies and execution order

| Story | Inputs needed for completion | Parallel example once inputs are ready |
|---|---|---|
| US1 | Foundation; real 003 projects for T008 and final grouping | T006 fixtures and T007 projection; T010 can proceed before T008. |
| US2 | US1 public page and outline | T012 anchor cases and T013 sidebar; T014 before T015. |
| US3 | US2 IDs/article for integration; renderer work can start after setup | T016 renderer cases, T017 highlighting and T018 diagrams; join at T019. |
| US4 | Foundation and T008 for the project picker; no visitor UI prerequisite | T020 backend cases and T021 shared controls. |
| US5 | T007 tree helpers and US4 space screen for integration | T024 mutation cases and T025 tree calculations. |
| US6 | US3 renderer, US5 page reads/fields; published visibility verified with US1 | T028 save cases and T029 preview. |
| US7 | US6 snapshots/editor | After T032–T033, T034 history screens and T035 editor restore work on distinct files. |
| US8 | Mutation coverage from US4–US7 | T036 space and T037 page audit suites; join at T038. |

Phase 1 → Phase 2 precedes story delivery. After foundation, the visitor and admin tracks can progress separately. Within a track, write contract cases first, then implement data operations before binding the UI. Serialize edits to shared schema, endpoint, renderer and test files even across tracks. Polish follows all eight story checkpoints.

## Implementation strategy

1. **MVP:** Deliver US1 with development fixtures. Stop when a signed-out visitor can discover a published space, see its ordered outline and open a page without learning anything about unpublished content. General-only browsing is useful to develop before 003, but it does not pass US1's project-grouping checkpoint.
2. **Reading and authoring:** Add navigation and rich reading (US2–US3) alongside the admin space/tree track (US4–US5). Join at the shared preview/publish workflow (US6).
3. **Recovery and release:** Expose the history already being captured (US7), prove audit completeness (US8), then run the cross-cutting checks. Search, visitor comments and rich-text editing remain outside this task list.
