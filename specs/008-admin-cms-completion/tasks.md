---
description: "Implementation tasks for Administration and CMS Completion (Milestone 12)"
---

# Tasks: Administration and CMS Completion

**Input:** [Plan](plan.md), [specification](spec.md), [research](research.md), [data model](data-model.md), [backend contracts](contracts/backend-functions.md), [route contracts](contracts/routes.md), and [validation quickstart](quickstart.md).

**Format:** IDs are in delivery order; `[P]` identifies disjoint work that can run together once its prerequisites are met. `[USn]` refers to the original story number, not its delivery position. Paths are relative to the repository root.

**Tests:** SC-003 and SC-006–008 and the constitution require executable checks. Write the specified contract cases before their implementations, observe the relevant missing behavior, then run them against real handlers. Browser and timing checks use the quickstart; do not install a new test framework.

## Phase 1: Setup

- [ ] T001 [P] Inventory the delivered workflow tables, authoritative write paths (including reorder and deletion), editor/create routes, and feature 004 media helpers against `convex/schema.ts` and `specs/008-admin-cms-completion/quickstart.md`. Record the actual rollout prerequisites in the quickstart. Do not register absent modules or count them as empty; defer media-dependent delivery until 004 exists.
- [ ] T002 [P] Verify the existing `package.json` test/typecheck/build commands, `tests/convex/auth.test.ts` identity patterns, and the installed `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md` and Cache Components guide before writing route code. Use Node 22+, existing tooling, and isolated development credentials.

## Phase 2: Foundation

- [ ] T003 Confirm `convex/lib/auth.ts`, `convex/lib/audit.ts`, and `app/admin/layout.tsx` provide the shared verified admin boundary, transactional audit helper and noindex shell. Use these contracts for every story: no new role, auth store, or portal layout; no admin endpoint ships without direct denial coverage.

**Checkpoint:** Source/route ownership and the security boundary are known. US3 can proceed even without upstream content modules. Schema additions belong to their consuming stories; serialize edits to the shared schema.

## Phase 3: US1 – Dashboard and count drill-down (P1, MVP)

**Goal:** Replace the placeholder with accurate counts and working links, including when a delivered module is empty. The small scoped list here is the first slice of the Publishing route, not a second list implementation.

**Independent test:** Seed known source statuses across delivered modules, change one through its editor, then compare every dashboard cell to the source records and the exact items reachable from that cell. An absent profile has a setup link, an unfinished backfill is not zero, and an unauthorized caller receives no counts or rows.

- [ ] T004 [P] [US1] Write dashboard and scoped-list contract cases in `tests/convex/cms.test.ts`: all status buckets and totals, exact type/module drill-down, absent versus empty versus unready sources, no audit writes on reads, and both unauthorized identities.
- [ ] T005 [P] [US1] Define the typed delivered-source registry in `convex/lib/cmsSources.ts`: map profile, experiences, education, certifications, skills, projects, documentation spaces/pages, articles, photographs/albums **when delivered** to their module, title, trusted create/editor routes and applicable parent. Exclude media, settings, audit entries, taxonomy and inherited attachments. Share this registry between both views.
- [ ] T006 [US1] Add `cmsContentSummaries` and `cmsContentCounts` to `convex/schema.ts` using `convex/lib/validators.ts` for `draft`, `review`, `published`, `archived`. Follow the [data model](data-model.md): `contentType`, `module`, `sourceId`, `title`, `status`, `updatedAt`, “optional typed `parentId`”; “Exactly one admin-only row per existing eligible item”; “four nonnegative integer counts” and “unique per type by `by_contentType`.” Add all four specified summary indexes. Never store body, private media details, or public visibility on this row.
- [ ] T007 [US1] Implement idempotent old-to-new summary synchronization in `convex/lib/cmsSync.ts`: enforce uniqueness by source type/ID, adjust only affected buckets, preserve readiness, handle deletes/replays and use `Untitled` for display only. In `tests/convex/cms.test.ts` cover retries, status changes, title-only updates, and repeated deletion.
- [ ] T008 [US1] Integrate `convex/lib/cmsSync.ts` into every delivered source mutation identified by T001 (including portfolio, projects, documentation, articles and photography where present). Synchronize in the source transaction for create, edit, publish, archive, move, reorder and permitted delete when summary fields change. Exercise actual source writes in `tests/convex/cms.test.ts`; preserve module-specific publishing rules and existing audit behavior.
- [ ] T009 [US1] Implement bounded internal-only backfill in `convex/cmsBackfill.ts` using the same sync helper, source-native cursors and resumable per-type progress. Enforce “`ready` is false or absent until historical items for the type are accounted for.” Test replay, concurrent change/delete, interrupted batches and empty-table completion in `tests/convex/cms.test.ts`. Deploy additive schema and live write hooks before historical traversal.
- [ ] T010 [US1] Implement `adminDashboard` and the scoped drill-down slice of `adminPublishing` in `convex/cms.ts`: `requireAdmin` first, validated inputs, per-type readiness, counts and trusted links; no source-table scans. For a count link query the corresponding status/module or status/type index, newest updated first, start at 25 rows with server-side bounds, and explicitly reject an unready scope.
- [ ] T011 [US1] Build the scoped result list in `app/admin/publishing/page.tsx` and replace `app/admin/page.tsx` with per-module/per-type buckets, totals, quick links, and create/setup actions. Nonzero count links must open the correct list and its real editors; include continuation, initialization, loading, empty and error states. Use text labels and keyboard-operable links under the existing admin shell.

**Checkpoint:** Phase 3 is demonstrable on its own with working count links. Do not call it validated against three modules before those modules exist.

## Phase 4: US2 – Cross-module Publishing view (P1)

**Goal:** Identify Review items or inspect any saved status without visiting each module. Editing remains in the source editor.

**Independent test:** Find all 10 Review items across three modules in under 30 seconds; change filters, page through ties, open an editor and return with the same filters. A Published documentation page below an unpublished space stays in Published and shows “Not live” until the space becomes Published.

- [ ] T012 [US2] Extend `tests/convex/cms.test.ts` with all-module and scoped queries, exact saved status with equal update times across pages, invalid mutually exclusive scopes, unready scopes, unchanged counts as parent visibility changes, and no audit side effects.
- [ ] T013 [US2] Complete `adminPublishing` in `convex/cms.ts` for all/type/module scopes using the matching index, native continuation and bounded reads. Return name or `Untitled`, module/type, saved status, last update and trusted editor link. Apply the source module's current parent-visibility rules to only the result page; return a reason when Published is not live, without rewriting child rows.
- [ ] T014 [US2] Complete filter controls and rows in `app/admin/publishing/page.tsx`: Review/all by default, four statuses, optional module **or** type, filters in the URL (not cursors), reset invalid filters and restart invalid cursor sequences. Preserve filters on editor return; show explicit “Not live” reasons, no-results and retry states. Do not add status mutations or bulk actions.
- [ ] T015 [US2] Add the Publishing entry to `components/admin/admin-sidebar.tsx` and run the [Publishing scenario](quickstart.md) in `specs/008-admin-cms-completion/quickstart.md`; verify all matching rows are reachable, including after a source edit.

## Phase 5: US3 – Read-only audit history (P1)

**Goal:** Answer who changed what and when using historical fields alone.

**Independent test:** Filter known records using all six supported combinations, load older entries during an append, and verify ordering and exact membership. Deleted/unknown entities remain readable. Even the admin cannot edit, delete, or clear history.

- [ ] T016 [P] [US3] Write `tests/convex/auditLog.test.ts` cases for six exact filter shapes, historical unknown strings, rejection of ID without type, paging with an interleaved append, denial for signed-out/non-admin identities and no logs from reads. Add an automated guard against exposed update/delete/clear operations on `auditLogs` (SC-007).
- [ ] T017 [P] [US3] Widen `convex/schema.ts` with `by_entityTable`, `by_action`, `by_entityTable_action`, and `by_entityTable_entityId_action`; retain `by_entity` and creation-time order. Preserve `actorId`, `action`, `entityTable`, `entityId`, “optional `summary`, optional `changedFields`, and Convex `_creationTime`.” Do not migrate or rewrite historical entries.
- [ ] T018 [US3] Implement `adminList` in `convex/auditLog.ts`: authorize first, accept opaque exact strings, choose the equality index for none/type/type+ID/action/type+action/type+ID+action, then paginate descending with server-side bounds. Return only recorded details and continuation, without current-entity lookups, full-table scans or mutation exports.
- [ ] T019 [US3] Build `app/admin/audit-log/page.tsx` with URL-backed filters, reset, newest-first records and “load older” using native reactive page ranges. No editor links or current-state labels. Keep filters while paging, restart on filter changes, distinguish invalid, empty, loading and error states. Link from `components/admin/admin-sidebar.tsx` after the route is available.

## Phase 6: US5 – Backend access enforcement (P1)

**Goal:** Verify authorization across all admin surfaces, not just hidden controls. Each story implements its own guards; this phase owns the cross-feature checks, including settings as soon as it lands.

**Independent test:** Call each delivered admin function directly as admin, non-admin and signed-out. Only the admin receives private results or can write. The public settings function is the sole public settings read and reveals only allowed values.

- [ ] T020 [P] [US5] Build the direct-call authorization matrix in `tests/convex/cmsAccess.test.ts` using foundation identities and the [backend contracts](contracts/backend-functions.md). Cover dashboard, Publishing and audit now; extend with settings get/save and public projection when T028–T029 land. Check denial before resource lookup, no private payloads, and no changes or audit entries after denied writes.
- [ ] T021 [P] [US5] Exercise authenticated, signed-out and non-admin navigation against `app/admin/layout.tsx` and `proxy.ts` using `specs/008-admin-cms-completion/quickstart.md`; include bookmarked filtered URLs, expiration, robots metadata, and direct backend denial independent of redirects. Repeat for Settings after US4; correct any missing guard at the responsible entry point, not just in the UI.

## Phase 7: US4 – Site settings and public navigation (P2)

**Goal:** Publish validated branding, navigation and an explicitly selected social image without exposing unrelated media.

**Independent test:** Save changed branding, reorder the menu, select a previously private ready image with alt text, and verify one sanitized audit entry and public changes within 60 seconds. Invalid saves change nothing; loss of image eligibility suppresses only that default. Pages retain their own metadata overrides.

- [ ] T022 [P] [US4] Write settings contract tests in `tests/convex/siteSettings.test.ts`: authorized/denied reads and saves, first/changed/no-op/failed saves, atomic audit field names, later whole-form save wins, acknowledgments, in-use deletion protection, status-first public projection, unavailable image and absence versus read failure. Include an asset used only by unpublished content; selecting it must not expose that content.
- [ ] T023 [P] [US4] Write pure validation and metadata cases in `tests/lib/siteSettings.test.ts` for trimmed boundaries, absent optional text, empty list, URL normalization and duplicates, preserved query/fragment distinctions, separate description/image overrides and neutral missing/private-page metadata.
- [ ] T024 [US4] Once 004 is delivered, define the singleton in `convex/schema.ts`: `key: "site"`, shared `status`, `siteTitle`, “optional `tagline`, optional `defaultDescription`, optional `defaultOgAssetId: Id<"mediaAssets">`, ordered `navigation`, and `updatedAt`.” Add `by_key`, `by_status_key`, and `by_defaultOgAssetId`; “Built-in defaults are not stored.”
- [ ] T025 [US4] Implement shared pure normalization/validation in `lib/site/settings.ts`: “Title is 1–80 characters, tagline up to 160, description up to 300, and navigation up to 12 entries with 1–40-character labels. Blank optional text is absent.” Trim fields; persist `{ label, href, sortOrder }`, contiguous order on save. Allow a deliberately empty list.
- [ ] T026 [US4] Complete destination validation in `lib/site/settings.ts`: “Accept a root-relative path that stays on the site's origin or an absolute HTTPS URL with a host; reject scheme-relative paths, credentials, backslashes, embedded control characters, and other schemes. Compare parsed, normalized destinations for duplicates; keep query and fragment distinctions.” Do not check whether the destination exists. Supply field/link-specific errors.
- [ ] T027 [US4] Register an indexed site-settings reference with feature 004's usage providers in `convex/lib/mediaUsage.ts` (use the actual registry location verified in T001). Report the selected image as in-use, refuse its deletion even during competing saves, and remove only this reference on clear/replace. Reuse shared media checks; do not add a public asset-by-ID function.
- [ ] T028 [US4] Implement `adminGet` and `adminSave` in `convex/siteSettings.ts`. Run `requireAdmin` first; report bad selected-image eligibility to admin. Validate full replacements atomically: “A new image association requires an explicit publish acknowledgment plus a ready image with nonblank alt text.” Require empty-menu acknowledgment where applicable. Enforce singleton uniqueness and only unset→Published or Published→Published saves; no-op writes nothing. In the save transaction call `writeAudit` once for a real change with verified actor, `siteSettings.update`, entity/ID and changed names only.
- [ ] T029 [US4] Implement separate no-argument `getPublic` in `convex/siteSettings.ts`: select `key: "site"` through `by_status_key` constrained to Published, then resolve only that record's ready image with alt text through the shared public media helper. Return only public settings and minimal safe image fields. Preserve empty navigation; omit an unusable image without discarding other fields; use built-in defaults only for absent published settings, not for load failures.
- [ ] T030 [US4] Build `app/admin/settings/page.tsx` and `components/admin/site-settings-form.tsx` with media picker, accessible add/edit/remove/reorder controls, named removal confirmation, public-image and empty-menu warnings, field errors and committed-state feedback. Guard dirty navigation, handle session expiration and preserve input on failed saves. Add Settings to `components/admin/admin-sidebar.tsx`.
- [ ] T031 [US4] Integrate `app/(public)/layout.tsx` and `components/site/site-header.tsx` into delivered public routes without changing URLs or duplicating the root route. Use a request-time public settings read under a neutral shell; show title, tagline and ordered responsive links with safe, accessible external link behavior. Keep empty menus intentional, and leave sign-in, admin and not-found behavior unchanged.
- [ ] T032 [US4] Implement request-scoped metadata composition in `lib/site/metadata.ts` and the delivered public `generateMetadata` call sites under `app/(public)/layout.tsx`. Prefer page title/description/image independently over defaults, preserve canonical/robots fields, avoid persistent settings-derived preview URLs and suppress previews for missing/private pages. Run T020–T021 on all settings operations and verify browser plus preview-crawler responses per quickstart.

## Phase 8: Polish and cross-cutting validation

- [ ] T033 [P] Update `docs/Data Model and Schema Conventions.md` for the published settings boundary, admin read models, six indexed audit filter shapes, and widen/backfill rollout. Document module registration and the internal-only backfill invocation in `specs/008-admin-cms-completion/quickstart.md`; do not present future modules as delivered.
- [ ] T034 Run the workflows in `specs/008-admin-cms-completion/quickstart.md` on isolated dev/preview data: reconcile source and summary totals by bounded batches, verify all statuses and links, check keyboard focus, 40 px actions, text badges, narrow layouts, retry/empty states, and noindex. Check freshness within 60 seconds and end-to-end settings edit in under 2 minutes. Record observed results; never seed production.
- [ ] T035 Measure SC-001–005 as specified in `specs/008-admin-cms-completion/quickstart.md`: 5,000 workflow items, 10,000 audit rows, five fresh production-mode visits per dashboard and audit filter shape including rare matches. Record actual complete-result times (each at most 2 seconds), exact counts/results, and identification of 10 Review items across three modules in under 30 seconds. Resolve missed thresholds before sign-off.
- [ ] T036 Run focused tests including `tests/convex/cmsAccess.test.ts` and all files in the quickstart, then existing CI checks in `package.json` (lint, format check, typecheck, full tests and production build). Confirm no runtime dependency or public write/admin-data surface was added unintentionally.

## Dependencies and execution order

```text
Setup T001–T002 -> Foundation T003
Foundation + delivered content -> US1 (dashboard + scoped list) -> US2 (all-module workflow)
Foundation -> US3 (audit; no content or media dependency)
Foundation -> US5 (matrix/harness); execute cases as individual endpoints land
Foundation + Media Management 004 -> US4 (settings/public rendering)
US1 + US2 + US3 + US4 -> finish US5 matrix -> final validation
```

Within US1, schema and registry precede sync; wire live writes before starting backfill; verify readiness before exposing results. Within US4, T024–T027 precede the save/public projection, and a working public read precedes layout integration. US4 does not depend on the audit **viewer**; it depends on foundation audit **recording**. Serialize edits to `convex/schema.ts`, `convex/cms.ts`, the sidebar, shared tests, and quickstart when working across phases.

## Parallel examples

| Story | Independent work once prerequisites are ready |
|---|---|
| US1 | T004 dashboard contract cases alongside T005 adapter mapping. |
| US2 | T012 workflow tests alongside T016 audit tests; do not edit the US1 test file concurrently with US1. |
| US3 | T016 historical/immutability tests alongside T017 additive indexes. |
| US5 | T020 direct backend denial matrix alongside T021 route/session checks for delivered pages. |
| US4 | T022 Convex behavior tests alongside T023 pure validation/metadata tests. |

## Implementation strategy

Ship **US1 first**, including the scoped drill-down and backend denial checks; do not ship links to a future route. Add US2 without duplicating that list. US3 can ship independently once audit indexing and access checks pass. Finish settings after 004 and re-run the complete US5 matrix. If upstream modules are still missing, validate only the delivered subset and report the remaining cross-module or media acceptance runs as blocked, not passed.
