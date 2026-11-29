# Implementation Plan: Photography Portfolio

**Branch**: `005-photography-portfolio` | **Date**: 2026-11-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-photography-portfolio/spec.md`

## Summary

Add the Photography Portfolio content module (PH-01 to PH-06): five new Convex tables (`photographs`, `photoAlbums`, `photoCategories`, `photoTags`, `species`) — `photographs` and `photoAlbums` under the shared `draft → review → published → archived` lifecycle, the other three as unstatused reference tables; a public route group `/photography` (gallery with a featured section and collection/species filters reflected in the URL, photograph page, album list, album page) that renders only published photographs through `next/image` with accurate `sizes`, plus a full-screen viewer (focus-trapped dialog, previous/next, fit ↔ true-pixel zoom on the master image); and an admin route group `/admin/photography/*` to upload (via Media Management's picker), describe, correct EXIF-derived camera/lens/date/exposure values, assign collection/albums/species/tags/featured, and publish photographs, and to manage albums, collections, species, and tags. Every admin function is gated by `requireAdmin`, every mutation is audited via `writeAudit`, alt text is required before publish (edited through the existing Media Management mutation), location is a free-text label only (no coordinates), and public queries are separate functions on `status`-prefixed indexes. This feature consumes Media Management (Milestone 06) and registers a `Photograph` provider with its media-usage registry so an image backing a photograph cannot be deleted. No new runtime dependency is added; one shadcn `dialog` component is.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 22 LTS

**Primary Dependencies**: Next.js 16 (App Router, `cacheComponents: true`, `partialPrefetching: true`) + React 19, Convex, `@clerk/nextjs` (admin gate reuse only), Tailwind CSS + shadcn/ui (new `dialog` component on the existing `@base-ui/react`), `next/image`, `lucide-react`. No gallery/lightbox, EXIF, or image-processing library (EXIF is extracted by Media Management)

**Storage**: Convex database — 5 new tables; `photographs.assetId` references Media Management's `mediaAssets` (not yet in `schema.ts`, see research.md §1); image bytes stay in R2, delivered through `next/image`

**Testing**: Vitest + `convex-test` extending `tests/convex/`: `photographs`, `photoAlbums`, `photoCategories`, `species`, `photoTags`, `photoDisplay` tests; `tests/lib/photographyFormat.test.ts`; manual quickstart scenarios for gallery layout and the viewer (Playwright arrives at Milestone 14)

**Target Platform**: Vercel (Next.js), Convex Cloud; phone, tablet, desktop, ultrawide, modern browsers

**Project Type**: Web application, single repository; second module with its own public route group (after `app/projects/`)

**Performance Goals**: Responsive gallery images request width-appropriate variants only (SC-004), master image only on zoom; no layout shift while loading; first page (24) server-rendered; published edits visible within about 1 minute (SC-006) via short `cacheLife`; admin upload-to-publish under 5 minutes (UX target)

**Constraints**: Backend is the security boundary (`requireAdmin` first in every `admin*`); public reads only via `status="published"` indexes; unpublished photographs never expose image URLs, metadata, or existence (identical not-found); raw EXIF, GPS, uploader, filename never public; location free-text only with no coordinate field; one photograph per image; alt text required to publish; dark theme only; Design System §8 photography rules (no borders, shadows, colored overlays; captions muted, below); admin not indexed; every admin mutation audited; no `any`/non-null assertions without justification; search beyond species filtering and RAW support out of scope

**Scale/Scope**: One administrator, hundreds to a few thousand photographs, tens of albums, 4+ collections, tens to low hundreds of species. 4 public routes, 1 admin route group (8 screens), 5 Convex module files, 1 pure helper (`photoDisplay.ts`), 1 viewer component

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How the plan satisfies it |
|---|---|---|
| I. Backend is the security boundary | PASS | Every `admin*` function in the five modules calls `requireAdmin` first; `/admin/photography/*` is UX-only; every mutation calls `writeAudit`; admin-only data (raw EXIF summary, drafts, tags, asset ids) is only returned by `admin*` functions |
| II. Published means public | PASS | Separate public functions read `status`-prefixed indexes with `"published"`; image URLs resolve only for published photographs (`getPublicMedia`); albums expose only published members and are hidden when unpublished or empty; collections/species appear only through published photographs; draft/review/archived/unknown slugs return one identical not-found |
| III. Media and secrets | PASS | Photography never stores bytes or issues uploads; it references `mediaAssets`, requires alt text before publish, stores no coordinates and never returns raw EXIF; `by_assetId` plus the usage-registry provider let Media Management refuse to delete a used image; no secrets or new env vars |
| IV. Typed end to end | PASS | Strict TS; `v.*` validators on every function; `schema.ts` is the source of truth; every filtering/ordering query has an index (research §3); slugs checked via `by_slug` in the same transaction; `capturedAt`/`shutter` units documented; schema change is widening only |
| V. Minimal, modular, single repo | PASS (one justified entry) | One Convex file per table; `photoDisplay.ts` pure helper; reuse `slugs.ts`, `ordering.ts`, `status-badge`, `reorder-buttons`, `MediaPicker`, `adminUpdateAltText`, and the usage registry rather than copies; no new runtime dependency; viewer built on the existing base-ui dialog. Array-membership scans are the one deliberate exception (Complexity Tracking) |
| VI. Frontend, design, accessibility | PASS | Server Components with `'use cache'` / `'use cache: private'` + `<Suspense>` for `searchParams`; `next/image` with `sizes` and reserved aspect ratio; Design System §8 rules enforced (research §10); viewer is a focus-trapped dialog with keyboard support and `motion-safe` motion; admin is client-rendered and `noindex` |
| VII. Spec-driven and testing | PASS | Authorization, published-only, alt-text gating, one-image rule, in-use refusals, ordering, and audit content are automated (contracts/backend-functions.md mapping); acceptance scenarios map to quickstart scenarios 1–22 |

**Post-design re-check (Phase 1)**: all PASS. The design adds no table relationship, service, auth path, or dependency beyond those above; index changes (data-model.md) are widening refinements of Data Model §5.5 that must be written back to that doc as part of implementation. The only deviation from "index every filter" is array membership (`albumIds`, `tagIds`), recorded below.

## Project Structure

### Documentation (this feature)

```text
specs/005-photography-portfolio/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── backend-functions.md
│   └── routes.md
├── checklists/
│   └── requirements.md
├── spec.md
└── tasks.md              # created later by /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── photography/
│   ├── page.tsx                         # gallery: featured + filters + grid
│   ├── photos/[slug]/page.tsx           # photograph page
│   └── albums/
│       ├── page.tsx                     # album list
│       └── [slug]/page.tsx              # album page
└── admin/
    └── photography/
        ├── page.tsx                     # photograph list
        ├── new/page.tsx                 # picker + prefilled form
        ├── [id]/page.tsx                # edit
        ├── albums/{page.tsx,new/page.tsx,[id]/page.tsx}
        ├── collections/page.tsx
        ├── species/page.tsx
        └── tags/page.tsx

components/
├── photography/
│   ├── gallery-grid.tsx                 # client island: justified rows, load more, opens viewer
│   ├── photo-tile.tsx                   # next/image tile (aspect-ratio box, neutral placeholder)
│   ├── featured-section.tsx
│   ├── gallery-filters.tsx              # link-based collection/species filters
│   ├── photo-details.tsx                # metadata list, omits absent values
│   └── viewer/photo-viewer.tsx          # dialog, navigation, fit/zoom
├── admin/
│   └── photography/
│       ├── photo-form.tsx               # shared create/edit form
│       ├── exposure-fields.tsx          # curated fields + extracted values + reset
│       ├── album-form.tsx
│       ├── reference-list.tsx           # shared UI for collections/species/tags
│       └── photo-status-controls.tsx
└── ui/dialog.tsx                        # added via shadcn CLI

convex/
├── photographs.ts
├── photoAlbums.ts
├── photoCategories.ts
├── species.ts
├── photoTags.ts
├── schema.ts                            # + five tables, indexes per data-model.md
└── lib/
    ├── photoDisplay.ts                  # EXIF → curated defaults, exposure validation
    ├── validators.ts                    # + exposure validator, limits
    ├── slugs.ts                         # shared (reuse; add if not yet present)
    ├── ordering.ts                      # shared (reuse; add if not yet present)
    └── mediaUsage.ts                    # register `Photograph` provider (owned by Media Management)

lib/
└── photography/
    ├── format.ts                        # formatShutter, parseShutter, formatExposureLine, formatCapturedDate
    └── layout.ts                        # flex-grow/basis values from width/height

tests/
├── convex/{photographs,photoAlbums,photoCategories,species,photoTags,photoDisplay}.test.ts
└── lib/photographyFormat.test.ts

docs/
└── Data Model and Schema Conventions.md # §5.5 index and typing updates
```

Also touched: `components/admin/admin-sidebar.tsx` (Photography entry), `components/admin/{status-badge,reorder-buttons}.tsx` (shared, reuse if present).

**Structure Decision**: Public pages live in their own route group (`app/photography/`) so slugs for photographs and albums never collide, with `/photos/` and `/albums/` segments. Admin mirrors the established `app/admin/<module>/` pattern. Convex keeps one file per table at the flat `convex/*.ts` level; the single piece of non-trivial pure logic (EXIF mapping) goes to `convex/lib/photoDisplay.ts` so it is unit-testable and reusable from both the query and the form's reset action. Client code is limited to the gallery island, the viewer, and admin forms; everything else is server-rendered.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Album membership, album deletion cleanup, and the tag in-use check read photographs and filter by `albumIds`/`tagIds` in code instead of an index (deviation from "index every filter query", constitution IV) | Data Model §5.5 stores membership as ID arrays; Convex cannot index array membership, and the spec has no manual ordering that justifies a link table | An `albumPhotos` link table adds a second source of truth and sync rules for a personal-scale site. Bounded at roughly 5,000 photographs (research §5); revisit trigger documented there. The primary access (published status, capture-date order) stays fully index-driven |
