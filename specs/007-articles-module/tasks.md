---
description: "Implementation tasks for Milestone 11: Articles"
---

# Tasks: Articles Module

**Input:** [Specification](spec.md), [plan](plan.md), [research](research.md), [data model](data-model.md), [backend contract](contracts/backend-functions.md), [route contract](contracts/routes.md), and [quickstart](quickstart.md).

Paths are relative to the repository root. `[P]` marks work that can run alongside the work identified in the parallel examples **after** its inputs exist. `[USn]` refers to the numbered story in the spec. Use existing equivalent shared files if an upstream milestone has landed under a different name. The constitution requires automated authorization and published-only checks; use the existing Vitest/convex-test runner and the plan's targeted behavior checks, not a new test framework.

## Phase 1: Setup

- [ ] T001 Verify the [004 backend contract](../004-media-management/contracts/backend-functions.md) against `convex/schema.ts`, `convex/lib/mediaPublic.ts`, `convex/lib/mediaUsage.ts`, and the shared admin picker. Record missing upstream dependencies in the implementation handoff and block their consumers until 004 is available; do not introduce dummy media IDs, a public media resolver, or a second uploader.
- [ ] T002 Reconcile `package.json`, `package-lock.json`, and `lib/markdown/plugins.ts` with the shared renderer described in `specs/006-developer-documentation/research.md`; reuse installed Markdown/GFM/Shiki packages and theme, adding only missing agreed dependencies via npm. Read the installed Next Cache Components, request-time rendering, and metadata guides under `node_modules/next/dist/docs/01-app/` before writing route code.
- [ ] T003 [P] Extend `vitest.config.ts` discovery to include `tests/lib/**/*.test.ts` alongside the existing Convex tests if not already configured; preserve the current environment for backend tests.

## Phase 2: Foundational prerequisites

- [ ] T004 Add the additive `articles`, `articleCategories`, `tags`, `articleTags`, and `articleEmbeddedImages` tables and **all named indexes** from `specs/007-articles-module/data-model.md` to `convex/schema.ts`, reusing the shared status validator. Preserve “optional `categoryId → articleCategories`, unique `tagIds → tags`, optional `coverAssetId → mediaAssets`”, “server-owned `readingTimeMinutes`”, and “optional first `publishedAt`”. Generate Convex types normally; no search field, new audit table, or backfill.
- [ ] T005 [P] Implement/reuse pure field validators in `lib/articles/validation.ts`: “a lowercase hyphenated ASCII address name, unique within each table”; “120-character title, 80-character slug/name, 300-character excerpt, and 100,000-character body” per research. Keep excerpt plain text and body plain Markdown; expose the same limits to the editor. Enforce uniqueness transactionally at each create/rename call site, not in this pure helper.
- [ ] T006 Add reusable test fixtures to `tests/convex/articleFixtures.ts` for verified admin, signed-in non-admin and anonymous callers; seed each status, taxonomy, ready library images, and stable publication times directly into an isolated test DB. Seed tag/embed projections and counts consistently so visitor stories can be verified before admin UI exists.

**Checkpoint:** Typed schema, shared media/Markdown prerequisites, and isolated fixtures are available. No public/admin article endpoint is needed to prepare fixtures.

## Phase 3: US1 - Browse and open a published article (P1, MVP)

**Goal:** A visitor can reach a published article from the newest-first listing and read its content, date, and estimate. **Independent test:** With 31 published records and records in all private statuses, traverse four pages without gaps, open a card in one selection, and compare private slugs and sitemap output with a missing slug.

- [ ] T007 [P] [US1] Write published-only list/detail/sitemap checks in `tests/convex/articlesPublic.test.ts`: card vs. detail shape, four ten-item-or-smaller pages with no gaps or repeats, stable same-date ordering, empty catalog, and identical private/missing detail results.
- [ ] T008 [P] [US1] Implement the reusable public article card in `components/articles/article-card.tsx` with title, excerpt, category, formatted publication date, whole minutes, optional dimensioned cover and ordinary detail link; use the shared dark theme and accessible focus styles.
- [ ] T009 [US1] Implement `listPublished`, `getPublishedBySlug`, and `listPublishedForSitemap` in `convex/articles.ts`. Page by published status/date, look up detail by status/slug, and return lean contract projections. Resolve covers through shared media only after confirming publication; omit unready images or covers without library alt text. Sitemap yields only slug and update date.
- [ ] T010 [US1] Build `app/(articles)/articles/page.tsx` and `app/(articles)/articles/[slug]/page.tsx`: request-time Convex reads under a content-neutral shell, current list and cursor links, full readable body, category/tags and metadata. Use one request-scoped detail read for metadata and page; generic not-found/noindex for private or missing. Use distinct loading, empty, invalid-cursor recovery, and load-error states; do not persist or prefetch content-bearing responses.
- [ ] T011 [US1] Wire `/articles` into the public navigation owned by `app/layout.tsx` or its existing navigation component. Connect the published-only feed to `app/sitemap.ts` **if the sitewide owner exists**; otherwise leave the paginated contribution in `convex/articles.ts` for that owner. Validate the first public request after fixture unpublication with `specs/007-articles-module/quickstart.md` scenario 3 for the implemented views.

## Phase 4: US2 - Read technical Markdown and embedded images (P1)

**Goal:** Public content is readable and safe; the same article rendering rules can later serve private preview. **Independent test:** Open a seeded reference article with all supported Markdown, three code languages and two library images; verify image placement and alt precedence, plain-code fallback, inert markup, and no external image requests.

- [ ] T012 [P] [US2] Implement syntax-tree-based extraction for inline and reference-style images in `lib/markdown/article-images.ts`; recognize the shared reserved library reference (otherwise `/_media/<assetId>`), distinguish code samples from embeds, preserve per-occurrence alt/title, and report invalid references without fetching them.
- [ ] T013 [P] [US2] Configure article rendering in `lib/markdown/plugins.ts` and `components/articles/article-body.tsx` on the shared GFM/Shiki pipeline: headings, lists, emphasis, links, blockquotes, inline/fenced code, tables, one dark theme, unknown/no language as plain code, no diagram execution, inert HTML and safe links. Images render **only** from a supplied resolved mapping; use Markdown alt then library alt, captions, reserved dimensions, and safe text fallback.
- [ ] T014 [US2] Integrate the parser and renderer in `convex/articles.ts` and `app/(articles)/articles/[slug]/page.tsx`. Resolve distinct ready image IDs from the published article only, suppress invalid or now-inaccessible images without suppressing the article, and pass approved display data to the body renderer. Do not expose private media details, resolve arbitrary IDs for callers, or delegate public body rendering to browser JavaScript.
- [ ] T015 [US2] Apply the shared reading styles in `components/articles/article-body.tsx` using `app/globals.css` only for missing shared rules; verify 65–72-character reading width on large screens, local scrolling for long code/tables, readable text without scripting and no image/highlight layout shift per `specs/007-articles-module/quickstart.md` scenario 4.

## Phase 5: US3 - Write, preview, publish and archive (P1)

**Goal:** The admin can author and publish without editing code or entering reading time. **Independent test:** With a seeded category and two media assets, save an incomplete draft, use the private preview, publish, edit, archive, and republish. Check first publication date, visibility, accurate estimate, media usage, rejection rollback and denied non-admin access.

- [ ] T016 [P] [US3] Write lifecycle and authorization checks in `tests/convex/articleWrites.test.ts` for admin get/create/update/status, incomplete drafts, invalid Published saves preserving old values and usage, valid Markdown alt overrides, private media previews, direct status moves, immutable first publication, projection/count updates, and denial for both unauthorized identities.
- [ ] T017 [P] [US3] Implement reading-time calculation in `lib/markdown/article-reading-time.ts`; exercise it in `tests/lib/articleReadingTime.test.ts` at 0, 200 and 201 words. Count whitespace-separated rendered body tokens including code; exclude markup, destinations, and image descriptions/captions. Round up at 200 words/minute, minimum one. Reuse for the live preview and every body save.
- [ ] T018 [US3] Implement transactional association reconciliation in `convex/lib/articleAssociations.ts`: “Reject unknown category/tag IDs; deduplicate tag associations.” Diff category/tag usage counts, tag rows (including status/category/date changes), and the “Unique pair `articleId`, `assetId` for each resolved embedded image, even if embedded multiple times”. Accept unresolved embeds as Markdown only in drafts; remove obsolete associations on save/deletion.
- [ ] T019 [US3] Register Articles in `convex/lib/mediaUsage.ts`, querying `articles.by_coverAssetId` and `articleEmbeddedImages.by_assetId`; report one usage per article with title, status and admin URL even for archived/private uses. Verify deletion protection for an asset used as both cover and embed, and release after its final reference is removed, in `tests/convex/articleMediaUsage.test.ts`.
- [ ] T020 [US3] Implement `adminGet`, `adminCreate`, `adminUpdate`, `adminSetStatus` in `convex/articles.ts` and authorized existing-term selection (`adminList`) in `convex/articleTaxonomy.ts`. Call `requireAdmin` first. “Drafts can omit category and have blank excerpt or body; create with a title and a unique editable address.” Propose a slug, enforce uniqueness, and accept no client reading time, publication timestamp or embed projection.
- [ ] T021 [US3] Complete the write transaction in `convex/articles.ts`: “Every transition between Draft, Review, Published and Archived is allowed”; “moves to Published and edits that keep Published require nonblank title, excerpt, body, exactly one category, and valid images with the applicable alt text. The cover is optional.” Set `publishedAt` once on first publish. Validate current ready image state, calculate reading time, update associations and write one field-name-only `writeAudit` entry per effective change atomically. Refuse invalid input without modifying the live record.
- [ ] T022 [US3] Build `components/admin/articles/article-editor.tsx` and wire `app/admin/articles/new/page.tsx` and `app/admin/articles/[id]/page.tsx`. Provide title, editable slug, excerpt, category, tags, featured, plain Markdown, shared cover/insert-image picker, status controls, and read-only estimate. Share US2 rendering with private authorized media mappings; flag invalid/missing alt, debounce preview to ≤1 second, use split/keyboard-switchable layout, and warn on dirty navigation, changing a published address, or saving live edits. Surface validation and save failures.

## Phase 6: US4 - Filter by category and tag (P2)

**Goal:** Visitors can share and reopen the same filtered list. **Independent test:** Seed two categories, overlapping tags and a private-only term. Verify all four filter shapes, paging, empty/recovery states, stable copied addresses, and no unpublished options.

- [ ] T023 [P] [US4] Write published filter and facet cases in `tests/convex/articleFilters.test.ts`: all combinations, unknown/unused terms, exact intersection across pages, no private-only labels or counts, and projection visibility immediately after archive.
- [ ] T024 [P] [US4] Build keyboard-accessible URL-based controls in `components/articles/article-filters.tsx`; support one category and one tag, active labels, reset cursor on filter changes, retain filters when paging, clear filters and recover from obsolete links.
- [ ] T025 [US4] Implement `listPublishedOptions` in `convex/articleTaxonomy.ts` and extend `listPublished` in `convex/articles.ts` to resolve term slugs, select the correct status-first index for each filter combination, paginate before hydration, recheck parent publication, and return no matches for unknown terms. Page taxonomy ranges with published-use probes; combine pages sorted by category position or tag name.
- [ ] T026 [US4] Integrate controls, facet data, shareable URLs and matching-only empty states in `app/(articles)/articles/page.tsx`; make category/tag labels on entries and detail link to the corresponding filtered list in `components/articles/article-card.tsx` and `app/(articles)/articles/[slug]/page.tsx`.

## Phase 7: US5 - Discover featured and related articles (P2)

**Goal:** Highlight up to three published featured items and offer up to three genuinely related reads. **Independent test:** Compare filtered and unfiltered pages; include a multi-tag match older than one candidate page, ties, only-category matches, the current article and private items. Verify exact order and empty-block omission.

- [ ] T027 [P] [US5] Write exact-ranking and public eligibility cases in `tests/convex/articleDiscovery.test.ts`: featured limit/order, source exclusion, unpublished source/candidates, tied scores/dates, duplicate matches and an older high-score article past the first tag batch.
- [ ] T028 [P] [US5] Implement pure accumulation/ranking in `lib/articles/related.ts`: deduplicate by article, score one per distinct shared tag plus one for shared category, order by score then first publication newest, creation time newest, then ID deterministically. Never store related results.
- [ ] T029 [US5] Add `listFeatured`, `listRelatedCategoryCandidates`, `listRelatedTagCandidates` and `hydrateRelatedPublished` in `convex/articles.ts` per contract. Query newest three published featured, newest four published category candidates, and bounded paginated matches for each source tag. Authorize public ranges by the currently published source and recheck source, candidate status, relation and distinctness on final hydration.
- [ ] T030 [US5] Wire `app/(articles)/articles/page.tsx` and `app/(articles)/articles/[slug]/page.tsx` to fresh discovery reads. Skip featured reads for active filters; keep matching featured cards in normal pagination. Exhaust tag match ranges before ranking, hydrate in bounded batches until up to three eligible cards are found, and omit empty blocks. Verify first-request removal on warm discovery views.

## Phase 8: US6 - Manage articles, taxonomy and featured status (P2)

**Goal:** Manage all statuses, organize terms, and safely remove only unused terms or eligible drafts. **Independent test:** Filter the admin list, toggle featured, rename/reorder terms, create a tag inline, refuse deletion with exact usage count, and delete an unused term and a never-published draft after confirmation.

- [ ] T031 [P] [US6] Add `tests/convex/articleManagement.test.ts` checks for authorization on all remaining admin operations, all list filter combinations, unique taxonomy slugs, all-status usage counts/refusals, draft-only deletion, and cleanup of projections, media use and counts.
- [ ] T032 [P] [US6] Implement guarded taxonomy create/rename/delete and category reorder in `convex/articleTaxonomy.ts`. Validate names/addresses against shared limits; rename updates filter address. Confirm `usageCount` is zero transactionally before delete; on refusal return the exact count. Keep tags alphabetic and emit exactly one sanitized audit for each effective change (including a reorder).
- [ ] T033 [P] [US6] Implement guarded `adminList`, `adminSetFeatured` and `adminDelete` in `convex/articles.ts` using indexed pagination for optional status/category/featured combinations. “Refuse hard deletion unless current status is Draft and `publishedAt` is absent.” On delete reconcile all associations and counts; audit each effective toggle/delete in the same mutation.
- [ ] T034 [US6] Build `app/admin/articles/page.tsx` and link it from `components/admin/admin-sidebar.tsx`. Show all statuses, text badges, category, last update and featured indicator, status/category/featured filters, new/edit and taxonomy links. Add feature toggle, named delete confirmation and archive alternative to `components/admin/articles/article-editor.tsx`.
- [ ] T035 [US6] Implement category/tag management in `app/admin/articles/taxonomy/page.tsx` and inline tag creation in `components/admin/articles/article-editor.tsx` using the same mutations. Provide keyboard-operable category ordering, clear in-use counts, named confirmation on permitted deletion, and refresh selections/labels after changes.

## Phase 9: US7 - Verify every admin change is auditable (P2)

**Goal:** Prove audit completeness across the two mutation owners; earlier stories already write records. **Independent test:** Run a sequence of article and taxonomy changes, rejected actions and no-ops; compare each operation to the audit log and verify that neither bodies nor excerpts are stored.

- [ ] T036 [P] [US7] Verify article create/edit, status transitions, feature toggles and permitted deletion against `convex/lib/audit.ts` in `tests/convex/articleAudit.test.ts`. Assert one verified actor/action/entity/changed-fields record per effective mutation (including a combined edit/publish), none for refusal/no-op, and no content, excerpts or media URLs. Check rollback on a rejected live edit.
- [ ] T037 [P] [US7] Verify term creation (including the inline-tag operation), rename, category reorder, permitted deletion, refused in-use deletion and unauthorized actions in `tests/convex/articleTaxonomyAudit.test.ts`. Assert the same cardinality and field-name-only policy; run these checks with T036 and correct any deviations at the mutation owner, not by adding a second logging path.

## Phase 10: Polish and cross-cutting validation

- [ ] T038 [P] Update `docs/Data Model and Schema Conventions.md` section 5.4 with implemented tables/indexes, optional draft category, first-publication rule, usage counts, projection synchronization and computed ranking; preserve the Milestone 13 search boundary.
- [ ] T039 Run `specs/007-articles-module/quickstart.md` scenarios 1–5 using isolated services. Measure ≤1 s preview, <10 min publishing, ≤3 s article usability, ≤60 s live edits, 320 px layout, keyboard/focus and WCAG AA contrast. In production mode **and a preview deployment**, warm HTML, navigation/RSC, metadata, lists/facets, featured, related, sitemap contribution and media references; the first request after unpublishing must omit private content without clearing caches. Record measured results or environment blockers; do not mark deployment checks passed without evidence.
- [ ] T040 Run the repository gates in `package.json` (`npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build`) and confirm the new suites are actually discovered. Fix article-related failures and rerun affected checks; do not add a new browser automation framework.

## Dependencies and execution order

| Story or phase | Prerequisite for completion |
|---|---|
| Setup → Foundation | 004 must supply the actual media schema/helpers before typed media associations or their consumers ship. T005 can proceed independently of schema work; T006 needs T004. |
| US1 | Foundation; use seeded articles rather than waiting on US3. T010 needs T008–T009. |
| US2 | Foundation for shared media; integration T014 needs US1 detail and T012–T013. |
| US3 | Foundation, US2 parser/renderer for validation and preview. T018 precedes T019/T021; T020–T021 are one write-path increment, not separately releasable. T022 follows working backend writes and private reads. Seed terms until US6. |
| US4 | US1 list/detail, plus fixtures or US3 projection writes. T026 needs T024–T025. |
| US5 | US1 projections/cards and US4 filter integration for final behavior. Ranking and candidate reads can start before filter UI is integrated. |
| US6 | US3 editor, authorized term reads and association helpers. US4/US5 are not prerequisites for admin management. |
| US7 | US3 and US6 mutation owners. Article audit verification may start as soon as US3 writes exist; full coverage needs US6. |
| Polish | Complete US1–US7 before the end-to-end and deployment gates. |

### Parallel examples by story

- **US1:** T007 fixtures-based contract checks and T008 card UI, then T009 query integration.
- **US2:** T012 parser and T013 renderer can proceed against the agreed media-reference/mapping contract.
- **US3:** T016 lifecycle checks and T017 body-word analysis; join before publication/preview integration.
- **US4:** T023 filter tests and T024 URL controls; both use the established backend/route contracts.
- **US5:** T027 discovery cases and T028 ranking logic; join with T029 before rendering.
- **US6:** T031 management checks, T032 taxonomy mutations, and T033 article operations touch separate files.
- **US7:** T036 article audit cases and T037 taxonomy audit cases can run independently. Serialize fixes to any shared mutation file.

## Implementation strategy

1. **MVP:** Deliver setup, foundation and US1. Demonstrate four-page published-only browsing and private-slug handling using fixtures. This is a read-only milestone, not a complete publishing workflow.
2. **Author-to-reader release:** Add US2 and US3. Prove the same article renders in private preview and public reading, and validate publish → archive → direct republish with audit and media protection intact.
3. **Discovery and management:** Integrate US4–US5 and US6; they can be staffed separately after their prerequisites. Coordinate shared edits to `convex/articles.ts` and the article routes rather than merging competing implementations.
4. **Release gate:** Complete US7 evidence and the final quickstart/CI gates. Search, visitor comments, rich text, and unrelated infrastructure remain out of scope.
