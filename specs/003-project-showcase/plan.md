# Implementation Plan: Project Showcase

**Branch**: `003-project-showcase` | **Date**: 2026-11-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-project-showcase/spec.md`

## Summary

Add the Project Showcase content module (PJ-01 to PJ-05): four new Convex tables (`projects`, `projectImages`, `projectCategories`, `projectTechnologies`) — the first three under the shared `draft → review → published → archived` lifecycle, the latter two as unstatused reference tables; two new public routes (`/projects` list with category/match-any-technology filters reflected in the URL, and `/projects/[slug]` detail) that render only published projects and their images, built on this project's new Cache Components model (`'use cache'` / `'use cache: private'` + `cacheLife`, not the older `export const revalidate`); and a new `/admin/projects/*` route group to create, edit, reorder, feature, and publish projects, manage categories and technologies, and attach/order/caption/cover images chosen from the (dependency) media library, with every admin mutation gated by `requireAdmin` and audited via `writeAudit`. This feature consumes Media Management (Milestone 06) for `mediaAssets`, alt text, and image bytes; it does not add upload capability, and it exposes its own indexed "is this asset referenced" check so Media Management's delete safeguard can include Project Showcase without either module reaching into the other's tables.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 22 LTS

**Primary Dependencies**: Next.js (App Router, `cacheComponents: true` + `partialPrefetching: true`) + React (existing), Convex (existing), `@clerk/nextjs` (existing, admin gate reuse only), Tailwind CSS + shadcn/ui (existing), `react-markdown` + `remark-gfm` (Tech Stack's documented choice for `description`/`objectives`/`architecture`; shared with feature 002 — see research.md §3), `next/image` (existing Tech Stack requirement, for cover/gallery images), `lucide-react` (existing)

**Storage**: Convex database — 4 new tables (`projects`, `projectImages`, `projectCategories`, `projectTechnologies`); `projectImages.assetId` and `projects.coverAssetId` reference the `mediaAssets` table owned by Media Management (not yet in `schema.ts`) — see research.md §1 for the sequencing implication

**Testing**: Vitest + `convex-test`, extending `tests/convex/`: `projects.test.ts` (covers `projects` + child `projectImages` functions), `projectCategories.test.ts`, `projectTechnologies.test.ts` — same pattern as `tests/convex/auth.test.ts`/`audit.test.ts`; plain unit tests for `convex/lib/slugs.ts` and `lib/projects/sort.ts`

**Target Platform**: Vercel (Next.js), Convex Cloud; modern browsers on phone, tablet, desktop

**Project Type**: Web application, single repository (extends the Next.js + Convex skeleton from feature 001). This is the first module whose public surface is naturally a dedicated list + detail pair rather than one stacked page, so it is also the first to introduce its own public route group (`app/projects/`)

**Performance Goals**: Published edits visible to visitors within about 1 minute (SC-004) via a short `cacheLife` on the public read functions; admin create-to-publish (including attaching images) under 10 minutes (SC-004, UX target, not a system constraint); list-to-detail reachable in 2 or fewer page views (SC-001)

**Constraints**: Backend is the security boundary (every `admin*` function calls `requireAdmin` first); public queries are separate functions that only ever read `by_status_sortOrder` / `by_status_categoryId` / `by_slug` filtered to `"published"`; `projectImages` and `coverAssetId` are only resolved to asset data for a published project (child inherits parent visibility, per Data Model Conventions §4); images per project capped at 20 (clarification); dark theme only; admin not indexed; every admin mutation audited; no `any`/non-null assertions without justification; no site-wide/project search built here (FR-038, deferred to Milestone 13)

**Scale/Scope**: One administrator, tens of projects (not thousands), up to 20 images per project, a handful of categories, a modest list of technologies — `.collect()` is appropriate per Data Model Conventions §6; 2 public routes (list, detail) plus filter UI, 1 admin route group with project list/new/edit plus categories and technologies management pages, 3 new Convex table files (`projects.ts` owns `projects` + child `projectImages`, `projectCategories.ts`, `projectTechnologies.ts`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How the plan satisfies it |
|---|---|---|
| I. Backend is the security boundary | PASS | Every `admin*` function in `convex/projects.ts`, `projectCategories.ts`, `projectTechnologies.ts` calls `requireAdmin` first (reused from feature 001); `/admin/projects/*` is UX-only; every admin mutation calls `writeAudit` |
| II. Published means public | PASS | Public functions (`listPublished`, `getPublishedBySlug`, `listPublishedFilterOptions`) are separate from admin functions and filter on `status == "published"`; `projectImages` and `coverAssetId` inherit the parent project's published status — no image URL is ever returned for a non-published project |
| III. Media and secrets | PASS | This feature never stores image bytes or issues uploads; it only references `mediaAssets` by ID. Alt text is enforced before publish/attach (FR-028). It adds `projectImages.by_assetId` so the asset-deletion safeguard (owned by Media Management) can check Project Showcase usage without Project Showcase depending on Media Management's internals, and vice versa |
| IV. Typed end to end | PASS | Strict TS; every function declares `v.*` validators; `schema.ts` stays the source of truth; shared `projectStage`, `projectImageKind` validators and length/URL checks live in `convex/lib/validators.ts`; slug helpers live in a new shared `convex/lib/slugs.ts` (first table to need slugs after feature 001/002, so this is the first module to add it, available to every later slugged table) |
| V. Minimal, modular, single repo | PASS | One Convex file per table/reference-table (existing convention); `projectImages` has no standalone public surface since it is only ever reached through its parent project. Status badge and reorder-button UI are generic across every content module (Design System §9.3), so this feature introduces them as shared `components/admin/status-badge.tsx` and `components/admin/reorder-buttons.tsx` rather than nesting a second copy under `components/admin/projects/` (constitution V: "MUST NOT introduce a second way to do something that already has a pattern") — if feature 002 ships first with its own per-module copies, implementation tasks should consolidate rather than add a third copy |
| VI. Frontend, design, accessibility | PASS | Public pages are Server Components using `'use cache'`/`'use cache: private'` (this project's actual caching model, not the legacy `export const revalidate`, per research.md §2); admin pages are client-rendered and `noindex`; screenshots/diagrams follow Design System §8 photography rules (no frames, borders, shadows beyond the documented minimum, or colored overlays; captions in `--muted-foreground`); status badges and destructive-action confirmation dialogs reuse §9.2–9.3 as-is |
| VII. Spec-driven and testing | PASS | Public published-only and admin authorization rules get automated tests; acceptance scenarios in spec.md map to quickstart.md scenarios |

No violations. No Complexity Tracking entries required.

**Post-design re-check (Phase 1)**: unchanged, all PASS — the data model and contracts below introduce no new table relationships, external services, or auth paths beyond what this table already covers. The one cross-module touchpoint (asset-usage checking for Media Management's delete safeguard) is implemented as an indexed read this module owns (`projectImages.by_assetId`), not a dependency this module takes on Media Management's internals.

## Project Structure

### Documentation (this feature)

```text
specs/003-project-showcase/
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
├── projects/
│   ├── page.tsx                      # list: reads category/technology searchParams, 'use cache: private'
│   └── [slug]/
│       └── page.tsx                  # detail: 'use cache' per slug, returns notFound() identically for
│                                      # unpublished/deleted/unknown slugs
└── admin/
    └── projects/
        ├── page.tsx                  # list (all statuses, status filter, reorder, feature toggle)
        ├── new/page.tsx
        ├── [id]/page.tsx             # edit form + image picker/reorder/caption/cover panel
        ├── categories/page.tsx       # create/rename/reorder/delete categories
        └── technologies/page.tsx     # create/rename/delete technologies
components/
├── projects/                         # public, server-rendered
│   ├── project-card.tsx
│   ├── project-list.tsx
│   ├── project-filters.tsx           # client island: updates URL search params
│   ├── project-gallery.tsx           # screenshots/diagrams per Design System §8
│   ├── stage-label.tsx               # text label for planned/in-progress/released/archived
│   └── markdown-content.tsx          # shared react-markdown wrapper (see research.md §3)
└── admin/
    ├── admin-sidebar.tsx              # existing file, add Projects/Categories/Technologies nav items
    ├── status-badge.tsx               # NEW shared (promoted out of any one module, see Constitution Check V)
    ├── reorder-buttons.tsx            # NEW shared
    └── projects/                      # admin-only, project-specific building blocks
        ├── project-form.tsx
        ├── image-picker.tsx           # attach from media library, mark kind, caption, reorder, set cover
        └── category-technology-form.tsx
convex/
├── schema.ts                          # + projects, projectImages, projectCategories, projectTechnologies
├── projects.ts                        # listPublished, getPublishedBySlug, listPublishedFilterOptions,
│                                       # admin* for projects, admin* for projectImages (attach/detach/move/
│                                       # updateCaption/setCover), adminIsAssetReferenced
├── projectCategories.ts                # adminList/Create/Update/Move/Remove
├── projectTechnologies.ts              # adminList/Create/Update/Remove
└── lib/
    ├── validators.ts                   # + projectStage, projectImageKind, field-length/URL checks
    ├── slugs.ts                        # NEW shared: slugify(text), isValidSlug(slug)
    └── audit.ts                        # unchanged, reused
lib/
└── projects/
    └── sort.ts                         # featured-first-then-sortOrder comparator (pure, unit-testable)
tests/convex/
├── projects.test.ts
├── projectCategories.test.ts
└── projectTechnologies.test.ts
```

**Structure Decision**: Project Showcase gets its own public route group, `app/projects/`, because its public surface is inherently a list page plus a per-item detail page — unlike feature 002's single stacked page, there is no simpler structure to default to here, and constitution V already calls for "each module MUST have its own Convex file(s) and Next.js route group." The admin side mirrors the established `app/admin/portfolio/` pattern from feature 002: `app/admin/projects/` with a list → new → edit flow for projects, plus two flat management pages for the reference tables. Convex keeps one file per table except `projectImages`, which has no functions of its own (every image operation is reached through its parent project in `convex/projects.ts`), consistent with Data Model Conventions §8 ("per-module query and mutation files own the access patterns for their tables") and avoiding a file with no independent read path.

## Complexity Tracking

No constitution violations to justify.
