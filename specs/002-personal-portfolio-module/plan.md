# Implementation Plan: Personal Portfolio Module

**Branch**: `002-personal-portfolio-module` | **Date**: 2026-11-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-personal-portfolio-module/spec.md`

## Summary

Add the Personal Portfolio content module (PF-01, PF-02, PF-04, PF-05): five Convex tables (`profile` singleton, `experiences`, `education`, `skills`, `certifications`) carrying the shared `draft → review → published → archived` lifecycle; a public home page that server-renders only published content (introduction/bio, experience, education, skills grouped by category, certifications, contact details with external links); and an `/admin/portfolio/*` route group reusing the existing admin shell to create, edit, reorder, publish, archive, and (for never-published drafts) delete each item, with every admin mutation writing to the existing `auditLogs` table through the shared `writeAudit` helper. Resume/CV download (PF-03) and the profile photo are explicitly excluded pending Media Management.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 22 LTS

**Primary Dependencies**: Next.js (App Router) + React (existing), Convex (existing), `@clerk/nextjs` (existing, reused only for the admin gate), Tailwind CSS + shadcn/ui (existing), `react-markdown` + `remark-gfm` (new, for bio/summary rendering), `lucide-react` (existing)

**Storage**: Convex database — 5 new tables (`profile`, `experiences`, `education`, `skills`, `certifications`); no R2/media use (photo and resume fields deferred, FR-031)

**Testing**: Vitest + `convex-test`, extending `tests/convex/`: public-query published-only tests, admin authorization tests (reusing `requireAdmin`), validation tests, audit tests — same pattern as `tests/convex/auth.test.ts` and `tests/convex/audit.test.ts`

**Target Platform**: Vercel (Next.js), Convex Cloud; modern browsers on phone, tablet, desktop

**Project Type**: Web application, single repository (extends the Next.js + Convex skeleton from feature 001)

**Performance Goals**: Published edits visible to visitors within about 1 minute (SC-003) via time-based revalidation; admin create-to-publish under 2 minutes (SC-003, UX target, not a system constraint)

**Constraints**: Backend is the security boundary (every admin function calls `requireAdmin` first); public queries are separate functions that only ever read the `by_status_sortOrder` / `by_key` indexes filtered to `"published"`; dark theme only; admin not indexed; every admin mutation audited; no `any`/non-null assertions without justification

**Scale/Scope**: One administrator, one profile record, a handful of entries per list table (tens, not thousands) — `.collect()` is appropriate per `docs/Data Model and Schema Conventions.md` §6; 1 public route, 1 admin route group with 4 list+form sections plus the profile editor, 5 Convex table files, 1 shared ordering helper

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How the plan satisfies it |
|---|---|---|
| I. Backend is the security boundary | PASS | Every `admin*` function in `convex/profile.ts`, `experiences.ts`, `education.ts`, `skills.ts`, `certifications.ts` calls `requireAdmin` first (reused from feature 001); the admin route group is UX-only; every admin mutation calls `writeAudit` |
| II. Published means public | PASS | Public functions (`getPublished`, `listPublished`) are separate from admin functions, filter on the `by_status_sortOrder`/`by_key` index with `status == "published"`; no child-record visibility concerns (these 5 tables have no parent/child relations to each other) |
| III. Media and secrets | PASS (not applicable) | No media in this feature; `photoAssetId`/`resumeAssetId` fields are intentionally omitted (FR-031) rather than added unused |
| IV. Typed end to end | PASS | Strict TS; every function declares `v.*` argument validators; `schema.ts` is the source of truth; shared `status`, `linkKind`, and date/length validation live in `convex/lib/validators.ts`; admin forms mirror backend validators |
| V. Minimal, modular, single repo | PASS | One Convex file per table (existing per-module convention); one shared `convex/lib/ordering.ts` helper reused by all four list tables instead of four copies; `react-markdown` is the one new dependency, already the project's documented choice (Tech Stack) |
| VI. Frontend, design, accessibility | PASS | Public page is a Server Component; admin pages are client-rendered and `noindex`; Design System tokens and status badge colors (§9.3) reused as-is; focus ring, reduced motion, 40px touch targets carried over from the existing shell |
| VII. Spec-driven and testing | PASS | Public published-only and admin authorization rules get automated tests (constitution VII); acceptance scenarios in spec.md map to quickstart.md scenarios |

No violations. No Complexity Tracking entries required.

**Post-design re-check (Phase 1)**: unchanged, all PASS — the data model and contracts below introduce no new table relationships, external services, or auth paths beyond what this table already covers.

## Project Structure

### Documentation (this feature)

```text
specs/002-personal-portfolio-module/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── backend-functions.md
│   └── routes.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── page.tsx                      # replaces the "coming soon" placeholder with the real
│                                  # portfolio page (server-rendered sections, revalidate = 60)
└── admin/
    └── portfolio/
        ├── profile/page.tsx              # profile editor (singleton, no list)
        ├── experience/
        │   ├── page.tsx                  # list (all statuses, filter, reorder)
        │   ├── new/page.tsx
        │   └── [id]/page.tsx
        ├── education/ (same 3-page pattern)
        ├── skills/ (same 3-page pattern)
        └── certifications/ (same 3-page pattern)
components/
├── portfolio/                    # public, server-rendered
│   ├── profile-intro.tsx
│   ├── experience-section.tsx
│   ├── education-section.tsx
│   ├── skills-section.tsx
│   ├── certifications-section.tsx
│   ├── contact-section.tsx       # includes the obfuscated-email client island
│   └── markdown-content.tsx      # shared react-markdown wrapper
└── admin/
    ├── admin-sidebar.tsx          # existing file, add the 5 new nav items
    └── portfolio/                 # admin-only building blocks
        ├── status-badge.tsx
        ├── reorder-buttons.tsx
        └── entry-form-fields.tsx  # shared date/URL/length field helpers
convex/
├── schema.ts                      # + profile, experiences, education, skills, certifications
├── profile.ts                     # getPublished, adminGet, adminSave
├── experiences.ts                 # listPublished, admin* (create/update/setStatus/move/remove)
├── education.ts                   # same shape as experiences.ts
├── skills.ts                      # same shape as experiences.ts
├── certifications.ts              # same shape as experiences.ts
└── lib/
    ├── validators.ts               # + linkKind, profileLink, field-length limits
    └── ordering.ts                 # shared sortOrder helpers (append-at-end, swap-with-neighbor)
lib/
└── portfolio/
    ├── dates.ts                    # format + validate calendar dates ("Mar 2021", "Present", …)
    └── group-skills.ts             # normalize + group published skills by category
tests/convex/
├── profile.test.ts
├── experiences.test.ts
├── education.test.ts
├── skills.test.ts
└── certifications.test.ts
```

**Structure Decision**: The public side ships as one route (`app/page.tsx`, replacing the current placeholder) with the sections from FR-001 stacked on a single page — there is no other public content module live yet, so introducing a dedicated route group for this module alone would add structure the site doesn't need (constitution V). The admin side gets its own route group, `app/admin/portfolio/`, matching the "each module gets its own route group" rule; the profile editor has no list view (singleton), the other four content types share the same list → new → edit page pattern. Convex keeps one file per table at the existing flat `convex/*.ts` level (matching `docs/Data Model and Schema Conventions.md` §8), with cross-table reordering logic factored into one shared `convex/lib/ordering.ts` helper instead of being duplicated four times.

## Complexity Tracking

No constitution violations to justify.
