---

description: "Task list template for feature implementation"
---

# Tasks: Personal Portfolio Module

**Input**: Design documents from `/specs/002-personal-portfolio-module/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md (all present)

**Tests**: Included — constitution VII requires automated tests for authorization and published-only rules, and plan.md/contracts/backend-functions.md explicitly scope a Vitest + `convex-test` suite for this feature.

**Organization**: Tasks are grouped by user story (from spec.md) to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US6)
- Exact file paths are included in every description

## Path Conventions

Single Next.js + Convex repository (see plan.md Project Structure): `app/`, `components/`, `convex/`, `lib/`, `tests/` at the repository root.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencies and tooling this feature needs before any table or page exists

- [ ] T001 Add `react-markdown` and `remark-gfm` to `package.json` dependencies and run `npm install` (research.md §3; Tech Stack's documented Markdown rendering choice)
- [ ] T002 [P] Update `vitest.config.ts` `test.include` to also run `tests/unit/**/*.test.ts` alongside the existing `tests/convex/**/*.test.ts`, so the new pure-function unit tests (T023, T024) execute in CI

**Checkpoint**: Tooling ready.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, shared validators, and shared helpers that every user story's functions and pages import

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 [P] Add to `convex/lib/validators.ts`: `linkKind` union (`"github" | "linkedin" | "website" | "other"`); `profileLink` object validator (`label` 1–60 chars, `url` must be `https:`, `kind` one of the four); field-length limit checks — `displayName` 1–100 chars, `headline` 1–160 chars, `bio` 1–10,000 chars, `location` ≤100 chars, `experiences.company`/`.title` 1–160 chars, `education.institution`/`.credential` 1–160 chars, `education.field` ≤160 chars, `experiences.summary`/`education.summary` ≤5,000 chars, `certifications.name`/`.issuer` 1–160 chars, `skills.name`/`.group` 1–100 chars; a calendar-date format check matching `YYYY-MM-DD` or `YYYY-MM`; an `https:`-only URL check; and an email-format check
- [ ] T004 Add `profile` (singleton, `key: "main"`), `experiences`, `education`, `skills`, `certifications` table definitions to `convex/schema.ts` with their fields (per data-model.md), importing `status`, `linkKind`, and `profileLink` from `./lib/validators`; add the `by_key` index on `profile` and `by_status_sortOrder` indexes on the other four tables (depends on T003)
- [ ] T005 [P] Create `convex/lib/ordering.ts` with `nextSortOrder(ctx, table)` (one more than the current max `sortOrder`, 0 if empty) and `moveEntry(ctx, table, id, direction: "up" | "down")` (swaps `sortOrder` with the ordered neighbor; no-op/clear rejection at either end) (research.md §7)
- [ ] T006 [P] Create `lib/portfolio/dates.ts`: format a calendar date for display ("12 Mar 2021" for `YYYY-MM-DD`, "Mar 2021" for `YYYY-MM`, "Present" when an experience end date is absent), and `compareCalendarDates(a, b)` that normalizes `YYYY-MM` to the 1st of the month so "end before start" can be detected consistently
- [ ] T007 [P] Create `lib/portfolio/group-skills.ts`: group published skills by `group.trim().toLowerCase()` as the key, in `sortOrder` order; display label = the raw `group` text of whichever skill in that key appears first in the array; a key with zero published skills never appears (FR-005, clarification)
- [ ] T008 [P] Create `components/portfolio/markdown-content.tsx`: shared wrapper around `react-markdown` + `remark-gfm` with no raw-HTML plugin enabled, so embedded markup/script in `bio`/`summary` fields renders inert (FR-006)
- [ ] T009 [P] Add a "Portfolio" nav group (Profile, Experience, Education, Skills, Certifications) to `components/admin/admin-sidebar.tsx`, linking to the `/admin/portfolio/*` routes added in later phases

**Checkpoint**: Foundation ready — schema, validators, ordering, date/grouping helpers, markdown rendering, and admin navigation all exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - Visitor reads the introduction and biography (Priority: P1) 🎯 MVP

**Goal**: A visitor opens `/` and sees the published display name, headline, biography, and location; unpublished profiles show a neutral empty state instead.

**Independent Test**: Seed a published `profile` document directly (e.g. via `ctx.db.insert` in a test, or the Convex dashboard), open `/` as an anonymous visitor, and confirm the content renders; set status back to draft and confirm it disappears.

### Tests for User Story 1

- [ ] T010 [P] [US1] Write `profile.getPublished` tests in `tests/convex/profile.test.ts`: returns `null` when no profile document exists; returns `null` when status is `draft`, `review`, or `archived`; returns the profile fields (and omits `status`) only when `status === "published"` (contracts/backend-functions.md #1–2)

### Implementation for User Story 1

- [ ] T011 [US1] Implement `getPublished` query in `convex/profile.ts`: read by the `by_key` index, return `null` unless `status === "published"` (depends on T004)
- [ ] T012 [US1] Implement `app/page.tsx` as a Server Component with `export const revalidate = 60`, calling `fetchQuery` (from `convex/nextjs`) for `profile.getPublished`
- [ ] T013 [US1] Create `components/portfolio/profile-intro.tsx`: render display name, headline, biography (via `markdown-content.tsx`), and location only if present; when the profile is `null`, the whole page shows a neutral "nothing published yet" state instead of an error (Edge Cases)
- [ ] T014 [US1] Wire `generateMetadata` in `app/page.tsx` to build the page title/description from the published profile (FR-011), with a neutral fallback when nothing is published

**Checkpoint**: User Story 1 is fully functional and testable independently — `npm test` plus a manual check of `/` with a published and a draft profile.

---

## Phase 4: User Story 2 - Admin manages the profile and publishes it without code changes (Priority: P1)

**Goal**: The signed-in admin edits the single profile record, moves it through the lifecycle, and sees changes reflected on `/` once published; every save is audited.

**Independent Test**: Sign in as admin, edit the profile via `/admin/portfolio/profile`, save as draft (public page unchanged), publish (public page updates), confirm one `auditLogs` record per save.

**Note**: This phase shares `convex/profile.ts` and `tests/convex/profile.test.ts` with Phase 3 (US1) — complete Phase 3 first even though both are P1, since they touch the same files.

### Tests for User Story 2

- [ ] T015 [P] [US2] Extend `tests/convex/profile.test.ts` with `adminGet`/`adminSave` tests: reject signed-out and non-admin callers; reject a save missing `displayName`, `headline`, or `bio`, an over-length field, a non-`https` link `url`, or a malformed `email` — storing nothing; the first `adminSave` creates the singleton and a second call updates the same document (never a second one); the first transition to `published` sets `publishedAt`, and moving to `archived` afterward keeps it; every successful save writes exactly one `profile.save` audit record naming only the changed fields (contracts/backend-functions.md #3–7)

### Implementation for User Story 2

- [ ] T016 [US2] Implement `adminGet` query and `adminSave` mutation in `convex/profile.ts`: `requireAdmin` first; validate required fields and lengths/links/email with the T003 helpers; upsert by `key: "main"` (create on first call, update thereafter); stamp `publishedAt` on first transition to `published`; call `writeAudit` with action `"profile.save"` and the names of changed fields
- [ ] T017 [US2] Create `app/admin/portfolio/profile/page.tsx`: blank, ready-to-fill form before the first save; status select (draft/review/published/archived); field-level error messages from validator rejections
- [ ] T018 [US2] Create `components/admin/portfolio/profile-link-fields.tsx`: add/edit/remove/reorder rows for the profile's ordered `links` list (label text field, `url` text field, `kind` select of the four fixed values)

**Checkpoint**: User Stories 1 AND 2 both work independently — profile display and profile editing are both functional.

---

## Phase 5: User Story 3 - Visitor sees experience, education, skills, and certifications (Priority: P1)

**Goal**: A visitor sees published experience, education, grouped skills, and certifications, in admin-defined order, with unpublished entries never shown.

**Independent Test**: Seed a mix of draft/review/published/archived entries in all four tables; confirm only published ones render, in order, with skills grouped under category headings.

### Tests for User Story 3

- [ ] T019 [P] [US3] Write `listPublished` tests for experiences in `tests/convex/experiences.test.ts`: only `status === "published"` entries returned, ordered by `sortOrder` then `_creationTime`
- [ ] T020 [P] [US3] Write `listPublished` tests for education in `tests/convex/education.test.ts` (same pattern)
- [ ] T021 [P] [US3] Write `listPublished` tests for skills in `tests/convex/skills.test.ts` (same pattern)
- [ ] T022 [P] [US3] Write `listPublished` tests for certifications in `tests/convex/certifications.test.ts` (same pattern)
- [ ] T023 [P] [US3] Write unit tests for `lib/portfolio/group-skills.ts` in `tests/unit/portfolio/group-skills.test.ts`: groups case/whitespace-insensitively, displays the first-entered casing, and a key with zero published skills never appears
- [ ] T024 [P] [US3] Write unit tests for `lib/portfolio/dates.ts` in `tests/unit/portfolio/dates.test.ts`: formats full and year-month dates, shows "Present" when the end date is absent, and `compareCalendarDates` correctly flags an end date before a start date

### Implementation for User Story 3

- [ ] T025 [P] [US3] Implement `listPublished` query in `convex/experiences.ts`: read `by_status_sortOrder` with `.eq("status", "published")`, ordered, with `status` omitted from the result (depends on T004)
- [ ] T026 [P] [US3] Implement `listPublished` query in `convex/education.ts` (same pattern)
- [ ] T027 [P] [US3] Implement `listPublished` query in `convex/skills.ts` (same pattern)
- [ ] T028 [P] [US3] Implement `listPublished` query in `convex/certifications.ts` (same pattern)
- [ ] T029 [P] [US3] Create `components/portfolio/experience-section.tsx`: company, title, location if present, date range via `lib/portfolio/dates.ts` ("Present" when no end date), summary via `markdown-content.tsx`; the whole section is omitted if there are no published entries
- [ ] T030 [P] [US3] Create `components/portfolio/education-section.tsx`: institution, credential, field/dates/summary only when present; omitted entirely if empty
- [ ] T031 [P] [US3] Create `components/portfolio/skills-section.tsx`: render groups from `lib/portfolio/group-skills.ts` under category headings; omitted entirely if empty
- [ ] T032 [P] [US3] Create `components/portfolio/certifications-section.tsx`: name, issuer, dates/verification link only when present; mark a certification expired when `expiresDate` is a valid date strictly before today (computed at render time, never stored); omitted entirely if empty
- [ ] T033 [US3] Wire the experience, education, skills, and certifications sections into `app/page.tsx`, in that order after the introduction (FR-001), each fetched via `fetchQuery` (depends on T012, T029–T032)

**Checkpoint**: User Stories 1, 2, and 3 are all independently functional — the full public read experience exists.

---

## Phase 6: User Story 4 - Admin creates, edits, orders, and publishes background entries (Priority: P2)

**Goal**: The admin manages experience, education, skills, and certifications from list/form pages: create, edit, change status, reorder, and remove (archive or, for never-published drafts, permanently delete).

**Independent Test**: Create one entry per type, reorder two entries in one section, publish, confirm public order matches; archive a published entry (disappears publicly, stays in admin); delete a never-published draft (gone entirely).

### Tests for User Story 4

- [ ] T034 [P] [US4] Write admin CRUD/reorder/remove tests for experiences in `tests/convex/experiences.test.ts`: `adminList`/`adminCreate`/`adminUpdate`/`adminSetStatus`/`adminMove`/`adminRemove` all reject signed-out and non-admin callers; `adminCreate` defaults to `status: "draft"` and appends at the end of the order; `adminCreate`/`adminUpdate` reject an end date before a start date, an invalid calendar date, and an over-length field — storing nothing; `adminMove` swaps `sortOrder` with the correct neighbor and is a no-op/clear rejection at either end; `adminRemove` archives an entry that has ever been published and only hard-deletes a never-published draft, and only with `confirmDelete: true`
- [ ] T035 [P] [US4] Write the same test set for education in `tests/convex/education.test.ts`
- [ ] T036 [P] [US4] Write the same test set for skills in `tests/convex/skills.test.ts`
- [ ] T037 [P] [US4] Write the same test set for certifications in `tests/convex/certifications.test.ts`, plus a rejected non-`https` `credentialUrl`

### Implementation for User Story 4

- [ ] T038 [P] [US4] Implement `adminList`, `adminCreate`, `adminUpdate`, `adminSetStatus`, `adminMove`, `adminRemove` in `convex/experiences.ts` (contracts/backend-functions.md): validate `company`/`title` 1–160 chars, `summary` ≤5,000 chars, `startDate` required, `endDate` (if present) not before `startDate`; use `nextSortOrder`/`moveEntry` from T005; audit actions `experiences.create|update|setStatus|move|archive|delete`
- [ ] T039 [P] [US4] Implement the same six functions in `convex/education.ts`: `institution`/`credential` 1–160 chars, `field` ≤160 chars, `summary` ≤5,000 chars, `endDate` (if present) not before `startDate`
- [ ] T040 [P] [US4] Implement the same six functions in `convex/skills.ts`: `name`/`group` 1–100 chars
- [ ] T041 [P] [US4] Implement the same six functions in `convex/certifications.ts`: `name`/`issuer` 1–160 chars, `credentialUrl` (if present) must be `https:`, `expiresDate` (if present) not before `issuedDate`
- [ ] T042 [P] [US4] Create `components/admin/portfolio/status-badge.tsx` using the Design System §9.3 status colors and text labels (draft/review/published/archived) — status is never color-only
- [ ] T043 [P] [US4] Create `components/admin/portfolio/reorder-buttons.tsx`: move-up/move-down controls with 40px touch targets, disabled at the top/bottom of the list
- [ ] T044 [US4] Create `app/admin/portfolio/experience/page.tsx` (list: all statuses, status filter, badges from T042, reorder from T043, links to `new`/`[id]`), `app/admin/portfolio/experience/new/page.tsx` (create form), and `app/admin/portfolio/experience/[id]/page.tsx` (edit form plus a "Remove" action: archive if ever published, or a named confirmation dialog before permanent delete if a never-published draft) (depends on T038, T042, T043)
- [ ] T045 [US4] Create the same three-page pattern under `app/admin/portfolio/education/` (depends on T039, T042, T043)
- [ ] T046 [US4] Create the same three-page pattern under `app/admin/portfolio/skills/` (depends on T040, T042, T043)
- [ ] T047 [US4] Create the same three-page pattern under `app/admin/portfolio/certifications/` (depends on T041, T042, T043)

**Checkpoint**: Full admin content management for all four list-type content types is functional.

---

## Phase 7: User Story 5 - Visitor finds contact details and external professional links (Priority: P2)

**Goal**: A visitor sees the public email (anti-scraping rendered) and labelled external links; the section is omitted when neither is present.

**Independent Test**: Add an email and three links (one per kind) to the profile, publish, confirm each displays and the links open safely; remove one link and confirm it disappears.

### Implementation for User Story 5

- [ ] T048 [US5] Create `components/portfolio/contact-email-link.tsx`: a client component (`"use client"`) that receives the email as a prop and assembles the `mailto:` href at render time, so the plain address is never present as crawlable text in the server-rendered HTML, while remaining a working link (research.md §5, clarification)
- [ ] T049 [US5] Create `components/portfolio/contact-section.tsx`: renders the email via T048 when present, and each `links` entry with its label and kind, using `rel="noopener noreferrer"` and `target="_blank"`; the whole section is omitted when there is no email and no links (FR-009, Edge Cases)
- [ ] T050 [US5] Wire `contact-section.tsx` into `app/page.tsx` as the last section (depends on T012)

**Checkpoint**: Contact details and external links are live on the public page.

---

## Phase 8: User Story 6 - Every admin change is auditable (Priority: P2)

**Goal**: Every create, edit, reorder, status change, archive, and delete across all five portfolio tables writes exactly one audit record; rejected actions write none; no record contains full content.

**Independent Test**: Perform one of each admin action across the five content types, then inspect `auditLogs` and confirm one record per action with correct actor/action/entity/changed-field names and no body text.

### Tests for User Story 6

- [ ] T051 [P] [US6] Create `tests/convex/helpers/audit-assertions.ts`: `expectAuditRecord(t, { entityTable, entityId, action, changedFields })` and `expectNoNewAuditRecords(t, before)` shared helpers, to avoid duplicating audit-checking logic across the five table test files
- [ ] T052 [US6] Extend `tests/convex/audit.test.ts` using the T051 helpers: for `profile`/`experiences`/`education`/`skills`/`certifications`, assert exactly one audit record per successful mutation (create/update/setStatus/move/archive/delete as applicable), zero new records after a rejected (validation or authorization) call, and that no record's `summary`/`changedFields` contains full `bio`/`summary`/`email`/`credentialUrl` values (FR-028, FR-029)

**Checkpoint**: Auditability is verified across every admin action in this module.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Final checks that span every user story

- [ ] T053 [P] Accessibility pass across `components/portfolio/*`: one logical heading order, visible focus ring on every interactive element (links, the email control), color never the only signal on the "expired" certification indicator (SC-008)
- [ ] T054 [P] Responsive pass across `app/page.tsx` and `app/admin/portfolio/*`: no horizontal scroll at 320px width, 40px minimum touch targets maintained on reorder/remove controls (SC-008)
- [ ] T055 Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build`; fix any failures
- [ ] T056 Execute the manual scenarios in `specs/002-personal-portfolio-module/quickstart.md` and record results

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **User Stories (Phase 3–8)**: All depend on Foundational completion.
  - US1 and US2 (Phases 3–4) both touch `convex/profile.ts`, `tests/convex/profile.test.ts`, and (from US3/US5 onward) `app/page.tsx` — do Phase 3 before Phase 4 even though both are P1, since they share files.
  - US3 (Phase 5) is independent of US2 but its `app/page.tsx` integration (T033) comes after US1's (T012) for the same reason.
  - US4 (Phase 6) is independent of US1–US3's public-facing work; it only needs the Foundational schema/helpers.
  - US5 (Phase 7) adds to the same `app/page.tsx` touched by US1/US3 — sequence after Phase 5 to avoid merge conflicts, even though the feature itself (contact display) has no functional dependency on experience/education/skills/certifications.
  - US6 (Phase 8) depends on the admin mutations from US2 and US4 existing (it audits them), so it naturally comes after those phases, though its own test-helper task (T051) could be written earlier.
- **Polish (Phase 9)**: Depends on all desired user stories being complete.

### Within Each User Story

- Tests are written before/alongside their implementation tasks and should fail first.
- Queries/mutations before the pages that call them.
- Shared components (badges, reorder buttons, markdown wrapper) before the pages that use them.

### Parallel Opportunities

- Setup: T001, T002 (different files).
- Foundational: T003 first (schema depends on it), then T004; T005–T009 are all independent files and can run in parallel with each other and after T003.
- Within Phase 5 (US3): T019–T024 (all test files) in parallel; T025–T028 (four query files) in parallel; T029–T032 (four component files) in parallel.
- Within Phase 6 (US4): T034–T037 (four test files) in parallel; T038–T041 (four Convex files) in parallel; T042–T043 (two component files) in parallel.
- Different user stories can be staffed in parallel by different contributors once Foundational is done, keeping in mind the shared-file notes above.

---

## Parallel Example: User Story 3

```bash
# Launch all tests for User Story 3 together:
Task: "Write listPublished tests for experiences in tests/convex/experiences.test.ts"
Task: "Write listPublished tests for education in tests/convex/education.test.ts"
Task: "Write listPublished tests for skills in tests/convex/skills.test.ts"
Task: "Write listPublished tests for certifications in tests/convex/certifications.test.ts"
Task: "Write unit tests for lib/portfolio/group-skills.ts in tests/unit/portfolio/group-skills.test.ts"
Task: "Write unit tests for lib/portfolio/dates.ts in tests/unit/portfolio/dates.test.ts"

# Launch all four listPublished query implementations together:
Task: "Implement listPublished query in convex/experiences.ts"
Task: "Implement listPublished query in convex/education.ts"
Task: "Implement listPublished query in convex/skills.ts"
Task: "Implement listPublished query in convex/certifications.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: seed a published profile, confirm `/` renders it and a draft profile shows the empty state
5. Demo if ready — note the admin can't yet edit the profile through the UI (that's Phase 4)

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. US1 (public profile display) → test independently
3. US2 (admin profile editing) → now the admin can actually publish without the Convex dashboard — first fully end-to-end demoable slice
4. US3 (public background content) → full public read experience
5. US4 (admin background management) → full content management
6. US5 (contact details) → complete the public page
7. US6 (audit verification) → confirms the cross-cutting requirement already built into US2/US4
8. Polish → accessibility, responsiveness, full test/build pass, quickstart sign-off

### Parallel Team Strategy

With multiple contributors, once Foundational is done:

- Developer A: US1 → US3 (public-facing, shares `app/page.tsx`)
- Developer B: US2 → US4 (admin-facing, independent Convex files per table)
- Developer C: US5 once US3's `app/page.tsx` wiring lands, then US6's test helpers

---

## Notes

- [P] tasks touch different files with no dependency on an incomplete task.
- [Story] labels map each task to its user story for traceability; Setup, Foundational, and Polish tasks have none.
- `convex/profile.ts`, `tests/convex/profile.test.ts`, and `app/page.tsx` are each touched by more than one phase — follow the phase order above to avoid conflicting edits even where stories are otherwise independent.
- Commit after each task or logical group; stop at any checkpoint to validate a story independently.
