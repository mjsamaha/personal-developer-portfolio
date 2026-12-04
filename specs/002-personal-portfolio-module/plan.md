# Implementation Plan: Personal Portfolio Module

**Branch**: `002-personal-portfolio-module` | **Date**: 2026-11-15 | **Updated**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-personal-portfolio-module/spec.md`

## Summary

Add the Personal Portfolio content module (PF-01, PF-02, PF-04, PF-05): five Convex tables (`profile` singleton, `experiences`, `education`, `skills`, `certifications`) carrying the shared `draft → review → published → archived` lifecycle; a public home page that server-renders only published content; and admin pages under `/admin/portfolio/*` reusing the existing admin shell. Every successful admin mutation writes exactly one `auditLogs` record in the same transaction through `writeAudit`. Only a draft that has never been published can be permanently deleted, and only with confirmation. Resume/CV download (PF-03) and the profile photo remain excluded, including schema fields, admin controls, and public placeholders.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 22 LTS

**Primary Dependencies**: Next.js (App Router) + React (existing), Convex (existing), `@clerk/nextjs` (existing, reused only for the admin gate), Tailwind CSS + shadcn/ui (existing), `react-markdown` + `remark-gfm` (new, for bio/summary rendering), `lucide-react` (existing)

**Storage**: Convex database — 5 new tables (`profile`, `experiences`, `education`, `skills`, `certifications`); no R2/media use (photo and resume fields deferred, FR-031)

**Testing**: Vitest + `convex-test`, extending `tests/convex/`: public-query published-only tests, admin authorization tests (reusing `requireAdmin`), validation tests, audit tests — same pattern as `tests/convex/auth.test.ts` and `tests/convex/audit.test.ts`

**Target Platform**: Vercel (Next.js), Convex Cloud; modern browsers on phone, tablet, desktop

**Project Type**: Web application, single repository (extends the Next.js + Convex skeleton from feature 001)

**Performance Goals**: Published edits visible to fresh visitor requests within 1 minute; admin create-to-publish under 2 minutes (SC-003). Validate both on a production build.

**Constraints**: Backend is the security boundary (every admin function calls `requireAdmin` first); public queries are separate functions that constrain `status = "published"` in the `by_status_key` or `by_status_sortOrder` index. Keep `by_key` for the admin singleton lookup. Status-filtered admin lists use the status index. Dark theme only; admin not indexed; every successful admin mutation audited; no `any`/non-null assertions without justification.

**Scale/Scope**: One administrator, one profile record, a handful of entries per list table (tens, not thousands) — `.collect()` is appropriate per `docs/Data Model and Schema Conventions.md` §6; 1 public route, 1 admin route group with 4 list+form sections plus the profile editor, 5 Convex table files, 1 shared ordering helper

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How the plan satisfies it |
|---|---|---|
| I. Backend is the security boundary | PASS | Every `admin*` function in `convex/profile.ts`, `experiences.ts`, `education.ts`, `skills.ts`, `certifications.ts` calls `requireAdmin` first (reused from feature 001); the admin route group is UX-only; every admin mutation calls `writeAudit` |
| II. Published means public | PASS | All five public reads constrain `status = "published"` in status-leading indexes before projecting results; public and admin functions are separate. Hard deletion requires current draft status, no publication history, and explicit confirmation. No parent-child relations exist. |
| III. Media and secrets | PASS (not applicable) | No media in this feature; `photoAssetId`/`resumeAssetId` fields are intentionally omitted (FR-031) rather than added unused |
| IV. Typed end to end | PASS | Strict TS; every function declares `v.*` argument validators; `schema.ts` is the source of truth; shared `status`, `linkKind`, and date/length validation live in `convex/lib/validators.ts`; admin forms mirror backend validators |
| V. Minimal, modular, single repo | PASS | Dedicated `(portfolio)` route groups keep URLs unchanged and reuse both layouts; Convex uses one file per table and one shared ordering helper. No new service. |
| VI. Frontend, design, accessibility | PASS | Public Server Component revalidates visibility on each request via uncached Convex reads, with `generateMetadata`, a generated sitemap, and robots policy; admin pages remain client-rendered and inherit `noindex`. Existing design tokens, visible focus, and reduced-motion behavior are retained. |
| VII. Spec-driven and testing | PASS | Automated published-only, authorization, deletion, and audit tests; quickstart checks SEO and scope exclusions. Update project docs in the same implementation PR. |

**Post-design re-check (Phase 1)**: Pass for the revised design. The [data model](./data-model.md) and [backend contract](./contracts/backend-functions.md) agree on the status index and draft-only deletion; the [route contract](./contracts/routes.md) and [quickstart](./quickstart.md) specify SEO and media-exclusion checks. These are design gates, not implementation results.

**Implementation handoff**: Regenerate tasks to cover these changes. The implementation PR must update [schema conventions](../../docs/Data%20Model%20and%20Schema%20Conventions.md) with both profile indexes and distinguish shipped fields from future media attachments. Update the [deployment notes](../../docs/Tech%20Stack.md) and `.env.example` for the non-secret `SITE_URL` used by sitemap and robots.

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
├── (portfolio)/page.tsx           # replaces app/page.tsx; still serves /
├── sitemap.ts                     # generates /sitemap.xml
├── robots.ts                      # extends existing policy with sitemap URL
└── admin/
    └── (portfolio)/portfolio/     # still serves /admin/portfolio/*; inherits admin layout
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

**Structure Decision**: Replace `app/page.tsx` with `app/(portfolio)/page.tsx` instead of defining both routes. The parenthesized admin group sits under the existing `app/admin/layout.tsx` so navigation, auth UX, and `noindex` metadata are inherited. Keep the profile editor a singleton and the other four content types on the existing list → new → edit pattern.

## Complexity Tracking

No constitution violations to justify.
