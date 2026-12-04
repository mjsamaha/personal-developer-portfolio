# Tasks: Personal Portfolio Module

Inputs: [spec](./spec.md), [plan](./plan.md), [data model](./data-model.md), [research](./research.md), [backend contract](./contracts/backend-functions.md), [route contract](./contracts/routes.md), [validation guide](./quickstart.md), and [constitution](../../.specify/memory/constitution.md). Scope follows the [product requirements](../../docs/Product%20Requirements.md): PF-01, PF-02, PF-04 and PF-05. PF-03 and the profile photo are deferred.

## Format and path conventions

Paths are relative to the repository root. `[P]` indicates work that can run alongside the named peers below once prerequisites are complete. `[USn]` identifies the story. Tests are included for the published-only, authorization, audit, ordering, and validation rules in the contracts. Use a test Convex deployment or fixtures, never production content.

## Phase 1: Setup

- [X] T001 [P] Add `react-markdown` and `remark-gfm` with npm, updating `package.json` and `package-lock.json`; use these for the plain Markdown fields in this module.
- [X] T002 [P] Extend test discovery in `vitest.config.ts` to run `tests/unit/**/*.test.ts` as well as the existing Convex suites.

## Phase 2: Foundation (blocks all stories)

- [X] T003 [P] Extend `convex/lib/validators.ts` with the ordered profile-link shape (`label` 1–60 chars, `url` must be `https:`, `kind` one of `"github" | "linkedin" | "website" | "other"`), shared field-length, valid email shape, secure URL and real calendar date checks. Accept `YYYY-MM-DD` or `YYYY-MM`; compare year-month as the first day for range validation. Use field-named errors; validate merged values on partial updates.
- [X] T004 [P] Add the shared safe renderer in `components/portfolio/markdown-content.tsx`: use the setup dependencies without raw HTML execution; apply the no-referrer rule to external Markdown links too.
- [X] T005 Extend `convex/schema.ts` using T003 and the five field tables in [data-model.md](./data-model.md). Use `v.optional` for optional fields, not null; shared `draft | review | published | archived`, `updatedAt` in epoch ms and optional `publishedAt` on all five; numeric `sortOrder` on the four lists. Profile has literal `key: "main"`, `by_key` for admin, and `by_status_key` on `["status","key"]` for public reads; every list has `by_status_sortOrder` on `["status","sortOrder"]`. Omit `photoAssetId`, `resumeAssetId`, and all media scaffolding. Refresh Convex generated types via normal codegen.

## Phase 3: US1 — Visitor reads introduction and biography (P1, PF-01)

**Goal and independent test:** With only a seeded profile, an anonymous request to `/` shows the published biography and metadata. Switching the record to any non-public status removes both from the next fresh response; with nothing published the page is neutral.

- [X] T006 [P] [US1] Write `tests/convex/profile.test.ts` cases for missing singleton, draft, review, archived and published states. Assert null or the public projection as appropriate; no internal fields or status in published responses.
- [X] T007 [P] [US1] Build `components/portfolio/profile-intro.tsx` to render display name, headline, Markdown biography and optional location; return no intro when absent, without suppressing independent sections.
- [X] T008 [US1] Implement `getPublished` in `convex/profile.ts` with explicit argument validators and `by_status_key` constrained to `status = "published"` and `key = "main"` **in the index**; return only public fields. Do not fetch through `by_key` then test status.
- [X] T009 [US1] Replace `app/page.tsx` with `app/(portfolio)/page.tsx` (one route for `/`). Use request-time `fetchQuery` in the Server Component and `generateMetadata`; no shared stale page or content cache. Render T007, neutral metadata without a published profile, and the neutral page state only if there are no published sections.

## Phase 4: US2 — Admin edits and publishes the profile (P1, PF-05)

**Goal and independent test:** Edit a blank profile in admin, save, publish, and edit again. There is still one record; the public view matches its status, rejects unauthorized admin access, and each save has one audit record.

- [X] T010 [P] [US2] Extend `tests/convex/profile.test.ts` for signed-out and non-admin rejection of both admin functions, invalid fields storing nothing, singleton upsert, first publication timestamp retained on archive/republish and one fields-only `profile.save` audit per success.
- [X] T011 [P] [US2] Build `components/admin/portfolio/profile-link-fields.tsx` for adding, editing, removing and reordering labelled link rows in array order with the four fixed kinds.
- [X] T012 [US2] Implement `adminGet` and `adminSave` in `convex/profile.ts`: `requireAdmin` first, admin singleton lookup/upsert by `by_key`, no delete. Require `displayName` 1–100 chars, `headline` 1–160 chars, Markdown `bio` 1–10,000 chars; optional `location` ≤100 chars, optional valid `email`, ordered valid links. Stamp `updatedAt` on save and `publishedAt` on first publish only. Call shared `writeAudit` in the same mutation with verified actor, entity ID and changed field names, never values.
- [X] T013 [US2] Create `app/admin/(portfolio)/portfolio/profile/page.tsx` using T011–T012: blank initial form, edit all fields, local Markdown preview, four status choices and field-level errors. Keep unsaved input visible on rejected saves including expired sessions; inherit admin layout and `noindex`.
- [X] T014 [US2] Add Profile under Portfolio in `components/admin/admin-sidebar.tsx`, linking to `/admin/portfolio/profile`; leave list-section links until their routes exist.

## Phase 5: US3 — Visitor reads professional background (P1, PF-02)

**Goal and independent test:** Seed mixed-status records for all four types, including ties and an unpublished profile. Only published sections render, in stable order, with no draft-only category heading or empty section.

- [X] T015 [P] [US3] Write mixed-status public projection and `sortOrder`, then `_creationTime`, ordering cases for each list query in `tests/convex/experiences.test.ts`, `tests/convex/education.test.ts`, `tests/convex/skills.test.ts`, and `tests/convex/certifications.test.ts`.
- [X] T016 [P] [US3] Cover valid full and year-month dates, absent end date, and expired/no-expiry cases in `tests/unit/portfolio/dates.test.ts`; implement `lib/portfolio/dates.ts` to format dates and mark expiry strictly before today without storing a flag.
- [X] T017 [P] [US3] Cover normalized category names, reordering and absence of unpublished-only groups in `tests/unit/portfolio/group-skills.test.ts`; implement `lib/portfolio/group-skills.ts` over published inputs only. Group by trimmed lowercase name, order groups by first member in admin order, and preserve the first-entered published member's casing independently of subsequent reordering (FR-005).
- [X] T018 [US3] Implement `listPublished` in `convex/experiences.ts`, `convex/education.ts`, `convex/skills.ts`, and `convex/certifications.ts`: separate public functions, explicit arg validators, `by_status_sortOrder` with `.eq("status", "published")`, no scan/post-filter, stable creation-time ties and page-specific projections. Provide the grouping helper the ordering information it needs without exposing admin fields.
- [X] T019 [P] [US3] Build `components/portfolio/experience-section.tsx` and `components/portfolio/education-section.tsx`: independent roles (including repeated employers), readable date ranges, "Present" for an open role, Markdown summaries, no absent optional labels or empty sections.
- [X] T020 [P] [US3] Build `components/portfolio/skills-section.tsx` and `components/portfolio/certifications-section.tsx`: normalized groups via T017; render only present credential fields, safe verification links without referrer and a text expiry indicator via T016. Omit empty sections.
- [X] T021 [US3] Integrate the four public reads and sections in `app/(portfolio)/page.tsx` after the intro in contract order. Test the mixed case: no published profile plus a published background entry shows that entry, not the page-wide empty state.

## Phase 6: US4 — Admin manages background entries (P2, PF-05)

**Goal and independent test:** For each type, create, filter, edit, publish, reorder and remove records via admin. Public order follows saved order. An eligible confirmed draft disappears; other removable entries are archived and restorable.

- [ ] T022 [P] [US4] Extend `tests/convex/experiences.test.ts` and `tests/convex/education.test.ts` using the [backend contract](./contracts/backend-functions.md): both unauthorized identities denied for all six admin functions, validation rollback, draft-at-end defaults, indexed status-filter results, publication timestamp retention, tie-safe reordering and boundary rejection. Test removal of unconfirmed/confirmed draft, never-published review, already archived, and formerly published returned-to-draft entries.
- [ ] T023 [P] [US4] Apply the same admin contract matrix in `tests/convex/skills.test.ts` and `tests/convex/certifications.test.ts`; include moves within a normalized category with intervening other categories, rejected invalid credential URLs and reversed expiry ranges.
- [ ] T024 [P] [US4] Build `convex/lib/ordering.ts` to append at max order + 1 (0 if empty) and move within the applicable section/category in a single mutation using creation-time tie breaking. Equal numeric positions must still permit a real move; reject moves without a neighbor before writing. Do not silently swap equal values.
- [ ] T025 [P] [US4] Build labelled status badges in `components/admin/portfolio/status-badge.tsx` and accessible up/down controls in `components/admin/portfolio/reorder-buttons.tsx`; use documented tokens, 40px targets and disabled controls at applicable group boundaries.

**Shared contract for T026–T029:** Implement `adminList`, `adminCreate`, `adminUpdate`, `adminSetStatus`, `adminMove`, and `adminRemove` in each named file. Declare arg validators and call `requireAdmin` first. Use the status-leading index for filtered lists; otherwise list all statuses in admin order. Create drafts last, set `updatedAt` on changes, and set `publishedAt` on first publish without ever clearing it. Hard-delete **only** a current draft without `publishedAt` and with `confirmDelete === true`; reject unconfirmed eligible drafts and already archived records. All other removals archive even if confirmation was supplied. Every successful mutation calls shared `writeAudit` exactly once in the same transaction, using the verified actor, action (`create`, `update`, `setStatus`, `move`, `archive` or `delete` prefixed by table), target ID, and changed field names only. A multi-row move is one action; rejections change nothing. Do not introduce a second authorization or audit mechanism.

- [ ] T026 [P] [US4] Implement the shared admin contract in `convex/experiences.ts` using T003/T024. Require `company`, `title` 1–160 chars, `summary` Markdown required, ≤5,000 chars, `startDate` required; `location` optional, ≤100 chars; `endDate` optional, MUST NOT be before `startDate`.
- [ ] T027 [P] [US4] Implement the shared admin contract in `convex/education.ts`: `institution`, `credential` required, 1–160 chars; optional `field` ≤160 chars; optional Markdown `summary` ≤5,000 chars; optional `startDate` and `endDate` in calendar format, end MUST NOT be before start when both present.
- [ ] T028 [P] [US4] Implement the shared admin contract in `convex/skills.ts`: `name`, `group` required, 1–100 chars; group is free text. Apply T024 within the normalized category for skill moves; allow editing or introducing a category without a category table.
- [ ] T029 [P] [US4] Implement the shared admin contract in `convex/certifications.ts`: `name`, `issuer` required, 1–160 chars; optional `issuedDate` and `expiresDate` in calendar format, expiry MUST NOT be before issue when both present; optional `credentialUrl` must be `https:`.

**Admin page pattern for T030–T033:** Implement `page.tsx`, `new/page.tsx` and `[id]/page.tsx` relative to the named list directory. Reuse T025. Show all statuses, labelled filter, reorder controls, create/edit form with field-level errors, four status choices, and archive versus named-item confirmed delete. Hide Remove on archived entries. Use admin-only reads for edit data; do not make unpublished previews publicly reachable.

- [ ] T030 [P] [US4] Implement the admin page pattern starting at `app/admin/(portfolio)/portfolio/experience/page.tsx` using T026.
- [ ] T031 [P] [US4] Implement the admin page pattern starting at `app/admin/(portfolio)/portfolio/education/page.tsx` using T027.
- [ ] T032 [P] [US4] Implement the admin page pattern starting at `app/admin/(portfolio)/portfolio/skills/page.tsx` using T028, with free-text category editing and category-scoped moves.
- [ ] T033 [P] [US4] Implement the admin page pattern starting at `app/admin/(portfolio)/portfolio/certifications/page.tsx` using T029.
- [ ] T034 [US4] Add all four list destinations to the existing Portfolio group in `components/admin/admin-sidebar.tsx`; verify all five admin links preserve `/admin/portfolio/*` URLs and inherited access/indexing behavior.

## Phase 7: US5 — Visitor finds contact details (P2, PF-04)

**Goal and independent test:** Seed a published profile with email and ordered links; verify working actions and source obfuscation. Removing all contact details or unpublishing the profile removes the section.

- [X] T035 [US5] Implement `components/portfolio/contact-email-link.tsx` as an accessible email action: receive non-plaintext parts, assemble the working `mailto:` in the browser after hydration, and avoid a complete address in server-rendered markup or serialized props. This is light obfuscation, not access control.
- [X] T036 [US5] Build `components/portfolio/contact-section.tsx` as a server component. Pass only split parts to T035, never the full profile to a client component. Render labelled links with kind in saved order using `target="_blank"` and `rel="noopener noreferrer"`; omit the section when empty.
- [X] T037 [US5] Append the contact section to `app/(portfolio)/page.tsx` using the published profile only. Verify raw response source (including hydration data) lacks the complete email, the hydrated action works by keyboard, and unpublished contact details never appear.

## Phase 8: US6 — Every admin change is auditable (P2, cross-cutting)

**Goal and independent test:** Exercise every write for each applicable type. For each success find one matching record by the verified actor; for each rejected call find no content or audit change.

- [ ] T038 [US6] Add reusable assertions in `tests/convex/helpers/audit-assertions.ts` for exactly one new record with verified `actorId`, action, entity table and ID, and changed field names; also assert zero new records for rejected mutations.
- [ ] T039 [US6] Exercise `profile.save` plus each applicable create/update/setStatus/move/archive/delete action across all four list types in `tests/convex/audit.test.ts` using T038. Check one record for swaps, distinct archive/delete outcomes, zero on validation/auth/boundary rejection and no full bio, summary, email, credential URL or other field values in log payloads.

## Phase 9: Polish and delivery gates

- [ ] T040 [P] Provide a single validated non-secret `SITE_URL` origin for both metadata routes in `lib/site-url.ts`; allow HTTP localhost for local verification and require HTTPS on deployments. Report invalid/missing configuration explicitly. Add its name only to `.env.example`.
- [ ] T041 [P] Update `docs/Data Model and Schema Conventions.md` in the implementation PR: document both profile indexes and their public/admin roles, list status indexes, retained publication timestamps, and distinguish shipped profile fields from future media attachments.
- [ ] T042 [P] Document local and deployed `SITE_URL` configuration and the generated sitemap/robots behavior in `docs/Tech Stack.md` in the same implementation PR (no secrets or hard-coded production origin).
- [ ] T043 Generate `app/sitemap.ts` from T040 listing only the absolute public home URL; extend `app/robots.ts` to advertise the same origin's sitemap, allow `/`, and preserve the `/admin` exclusion. Verify inherited admin `noindex, nofollow` separately from crawl rules.
- [ ] T044 Run the accessibility review in `specs/002-personal-portfolio-module/quickstart.md`: heading order, keyboard navigation/visible focus, WCAG AA contrast, reduced motion, non-color status/expiry signals, no horizontal overflow at 320px and 40px touch targets. Fix failures in the affected components.
- [ ] T045 Run the project gates from `package.json`: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build`. Fix failures introduced by the feature.
- [ ] T046 Execute and record the production-build scenarios in `specs/002-personal-portfolio-module/quickstart.md`: verify all five status-index predicates as well as response behavior; time create-to-publish (<2 minutes) and edit-to-visible (≤1 minute); check fresh responses/metadata after withdrawal, sitemap/robots/admin noindex, and all six story criteria. Confirm FR-031: no media fields, uploads, downloads, admin controls, or public photo/CV placeholders.

## Dependencies and parallel examples

Setup → Foundation → story work. US1 → US2 (shared profile code/tests); US1 → US3 (home integration); US3 → US4 (shared list query/test files). US2 and US3 can run together. US5 needs the published profile from US1, not the admin editor: run its components alongside US3/US4 but integrate T037 after T021 to serialize edits to the home page. US6 verification needs US2 + US4 mutations. Polish sign-off follows all six stories.

| Story | Safe parallel example or sequencing constraint |
|---|---|
| US1 | T006 and T007 touch separate test/UI files; integrate the query and intro in T009. |
| US2 | T010 and T011 are independent; implement T012 after its tests and wire T013 after both. |
| US3 | T015–T017 are separate test/helper streams. After the query and helpers, T019 and T020 build distinct sections. |
| US4 | T022–T025 have disjoint files. After these, T026–T029 can run by table; then T030–T033 by route. |
| US5 | T035 → T036 → T037 within the story; T035 is independent of US4. |
| US6 | T038 can run alongside admin implementation; T039 follows T038 and the actual mutations. |

## Implementation strategy

**MVP:** Setup + foundation + US1. Seed one profile to demonstrate the anonymous published-only home page and metadata; US2 makes that slice editable without developer tools. Add US3 and US4 for the visitor background and content-management flows, US5 for contact, then US6's audit verification and the delivery gates. Auditing itself is part of every write from the start, not a feature postponed until US6.
