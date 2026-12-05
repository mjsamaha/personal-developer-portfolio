# Implementation Plan: Project Showcase

**Branch**: `003-project-showcase` | **Updated**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-project-showcase/spec.md`

## Summary

Add two public routes for browsing and reading published projects and an admin route group for authoring, curation, taxonomy, and images. Only `projects` has an independent publishing lifecycle. `projectImages` inherits visibility, categories and technologies are reference tables, and `projectTechnologyMemberships` is a transactional lookup projection. Public reads, metadata, sitemap, and image delivery check current publication state on each new request. Reuse Media Management for assets, the picker, and private delivery; reuse the shared admin and audit infrastructure. The admin form previews Markdown fields only, not a complete draft page.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 22 LTS

**Primary Dependencies**: Next.js (App Router, `cacheComponents: true` + `partialPrefetching: true`) + React (existing), Convex (existing), `@clerk/nextjs` (existing, admin gate reuse only), Tailwind CSS + shadcn/ui (existing), `react-markdown` + `remark-gfm` (Tech Stack's documented choice for `description`/`objectives`/`architecture`; shared with feature 002 — see research.md §3), `next/image` (existing Tech Stack requirement, for cover/gallery images), `lucide-react` (existing)

**Storage**: Convex stores four feature tables plus an indexed technology membership projection. Media Management owns `mediaAssets` and the private Cloudflare R2 bucket; Project Showcase neither stores bytes in Convex nor adds upload capability. See [data model](./data-model.md) and [media dependency](./research.md#14-private-image-delivery-and-revocation).

**Testing**: Vitest + `convex-test` for the three feature modules and Media Management integration, plus production-build HTTP/browser checks for revocation and measured acceptance checks in [quickstart.md](./quickstart.md).

**Target Platform**: Vercel (Next.js), Convex Cloud; modern browsers on phone, tablet, desktop

**Project Type**: Web application, single repository (extends the Next.js + Convex skeleton from feature 001). This is the first module whose public surface is naturally a dedicated list + detail pair rather than one stacked page, so it is also the first to introduce its own public route group (`app/projects/`)

**Performance Goals**: Published edits visible within 60 seconds; admin create-to-publish including image attachment under 10 minutes; list-to-detail in two page views and category plus one technology in at most two interactions. An unpublish must affect any subsequent network request after commit, without a 60-second grace period.

**Constraints**: `requireAdmin` first on every admin backend operation; one audit record per successful change and none on rejection; status-prefixed indexes on public read paths; no direct R2 URL or cached optimizer URL for project images; 20 images per project; published usages protect alt text from being cleared; invalid filters are ignored individually. Existing dark theme, typed validators, no indexing of admin pages, and no search or documentation spaces in scope.

**Scale/Scope**: One administrator, tens of projects, up to 20 images per project. Bounded collections over indexed published results are appropriate for display and distinct facet projection, not for technology membership filtering. No arbitrary project-technology count cap is specified.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How the plan satisfies it |
|---|---|---|
| I. Backend is the security boundary | PASS | Every `admin*` function in `convex/projects.ts`, `projectCategories.ts`, `projectTechnologies.ts` calls `requireAdmin` first (reused from feature 001); `/admin/projects/*` is UX-only; every admin mutation calls `writeAudit` |
| II. Published means public | PASS by design | Separate public/admin functions; status-first lookups for project reads; request-time checks for content, metadata, sitemap, and project media. Child records have no independent publication state. |
| III. Media and secrets | PASS by design; deployment prerequisite | R2 remains the only byte store. Media Management must remove the public-origin bypass and supply shared private delivery. Publication, attachment, and Media Management alt-text edits enforce FR-028. |
| IV. Typed end to end | PASS | Validated functions and shared field checks; slug and taxonomy-name uniqueness checked through indexes in the write transaction. Technology filters and deletion use indexed membership, not project scans. Any pre-existing data follows widen, backfill, verify, then tighten in separate deployments. |
| V. Minimal, modular, single repo | PASS | One Convex file per table/reference-table (existing convention); `projectImages` has no standalone public surface since it is only ever reached through its parent project. Status badge and reorder-button UI are generic across every content module (Design System §9.3), so this feature introduces them as shared `components/admin/status-badge.tsx` and `components/admin/reorder-buttons.tsx` rather than nesting a second copy under `components/admin/projects/` (constitution V: "MUST NOT introduce a second way to do something that already has a pattern") — if feature 002 ships first with its own per-module copies, implementation tasks should consolidate rather than add a third copy |
| VI. Frontend, design, accessibility | PASS | Server Components keep Cache Components enabled but project data is request-time. Generated sitemap and robots, admin `noindex`, `next/image` without the optimizer for revocable assets, and WCAG AA/design checks are included. |
| VII. Spec-driven and testing | PASS | Automate anonymous/non-admin denial for every admin operation, including reorder and feature; automate published-only projections and direct image revocation. Update project-facing docs and the relevant schema/architecture decisions under `docs/` in the implementation PR; run CI and preview checks. |

No violations. No Complexity Tracking entries required.

**Post-design re-check (Phase 1)**: No exception requested. The required Media Management contract change is a blocking dependency, not permission to ship a public-origin fallback. For feature-only tables verify the deployment is empty before creating the final schema; if data already exists, widen/backfill and verify membership before enabling indexed reads.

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
├── sitemap.ts                        # generated from a fresh published-slug query
├── projects/
│   ├── page.tsx                      # request-time published list and searchParams
│   └── [slug]/
│       └── page.tsx                  # request-time detail/metadata; same unpublished/deleted/unknown result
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
│   └── project-detail-sections.tsx
└── admin/
    ├── admin-sidebar.tsx              # existing file, add Projects/Categories/Technologies nav items
    ├── status-badge.tsx               # NEW shared (promoted out of any one module, see Constitution Check V)
    ├── reorder-buttons.tsx            # NEW shared
    └── projects/                      # admin-only, project-specific building blocks
        ├── project-form.tsx
        ├── image-picker.tsx           # attach from media library, mark kind, caption, reorder, set cover
        └── category-technology-form.tsx
convex/
├── schema.ts                          # + projects, images, taxonomy and technology memberships
├── projects.ts                        # listPublished (including options), getPublishedBySlug, listPublishedSlugs,
│                                       # admin* for projects, admin* for projectImages (attach/detach/move/
│                                       # update/setCover), and the project media usage/visibility provider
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

Reuse the existing Portfolio Markdown renderer, status badge, ordering helpers, and reorder controls by moving shared UI to the appropriate common location if needed; do not create copies. The Media Management module owns the shared delivery and registry plumbing described in the [route contract](./contracts/routes.md); this feature owns its project-specific scope resolver and usage provider.

## Complexity Tracking

No constitution violations to justify.
