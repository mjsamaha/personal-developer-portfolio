---

description: "Task list for the Photography Portfolio feature"
---

# Tasks: Photography Portfolio

**Input**: Design documents from `/specs/005-photography-portfolio/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md (all present)

**Tests**: Included. Constitution VII requires automated tests for authorization and published-only rules, and plan.md / contracts/backend-functions.md scope a Vitest + `convex-test` suite for this feature. The viewer and gallery layout are verified by the manual scenarios in quickstart.md.

**Organization**: Tasks are grouped by user story (from spec.md) so each story can be implemented and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: Which user story the task belongs to (US1 to US10)
- Exact file paths are given in every task

## Path Conventions

Single Next.js + Convex repository (see plan.md Project Structure): `app/`, `components/`, `convex/`, `lib/`, `tests/` at the repository root. "research §N", "data-model" and "contracts" refer to the files in this feature folder.

## Cross-feature dependency note

This feature depends on **Media Management (Milestone 06, `specs/004-media-management/`)** for `mediaAssets`, `convex/lib/mediaPublic.ts` (`getPublicMedia`, `requireReadyAsset`, `findImagesMissingAltText`), `convex/lib/mediaUsage.ts` (the `mediaUsageProviders` registry), `api.media.adminUpdateAltText`, `components/admin/media/media-picker.tsx`, and the `images.remotePatterns` entry in `next.config.ts` (research §1). Convex tests seed `mediaAssets` rows directly with `ctx.db.insert`, so the backend can be built and tested before the media UI is exercised end to end. T001 confirms what exists before any other task starts. Features 002 and 003 may or may not be implemented first: every shared helper below says "create if absent, reuse if present" so there is never a second copy.

---

## Phase 1: Setup

**Purpose**: Confirm the dependency and make the test runner pick up the new unit tests

- [ ] T001 Confirm Media Management is present, and record any gap in a comment at the top of `convex/photographs.ts` once that file exists: `mediaAssets` in `convex/schema.ts`; `getPublicMedia`, `buildMediaUrl`, `requireReadyAsset`, `findImagesMissingAltText` in `convex/lib/mediaPublic.ts`; `mediaUsageProviders` in `convex/lib/mediaUsage.ts`; `adminUpdateAltText` in `convex/media.ts`; `components/admin/media/media-picker.tsx`; the media host in `images.remotePatterns` of `next.config.ts`. If any is missing, finish `specs/004-media-management` for it first. Do not re-implement any of them here (FR-055)
- [ ] T002 [P] Update `vitest.config.ts` `test.include` so it also covers `tests/lib/**/*.test.ts` (keep `tests/convex/**/*.test.ts`; if feature 003 already added `tests/unit/**/*.test.ts`, keep that entry too) so the pure unit tests in this feature run in CI

**Checkpoint**: Dependency confirmed, test runner ready.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, validators, pure helpers, shared admin UI, and the read-only lists that every story imports

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 [P] Add to `convex/lib/validators.ts` (create the exports next to the existing `status` union): an `exposure` validator `v.object({ focalLengthMm: v.optional(v.number()), aperture: v.optional(v.number()), shutter: v.optional(v.number()), iso: v.optional(v.number()) })`, and a `PHOTO_LIMITS` constant holding research §16 verbatim: `photographs.title` 1–160 chars; `photographs.slug` 1–96 chars, lowercase hyphenated ASCII; `photographs.description` ≤ 2,000 chars (plain text); `photographs.locationLabel` ≤ 120 chars; `photographs.cameraModel` / `lensModel` ≤ 120 chars each; `exposure.focalLengthMm` > 0 and ≤ 3,000; `exposure.aperture` ≥ 0.5 and ≤ 128; `exposure.shutter` ≥ 0.000001 s and ≤ 3,600 s; `exposure.iso` integer, ≥ 1 and ≤ 4,000,000; `photographs.albumIds` ≤ 20; `photographs.tagIds` ≤ 20; featured photographs overall ≤ 24; `photoAlbums.title` 1–160 chars; `photoAlbums.description` ≤ 1,000 chars; `photoCategories.name` and `photoTags.name` 1–60 chars; `species.commonName` 1–100 chars; `species.scientificName` ≤ 120 chars; `species.group` ≤ 60 chars; page sizes gallery 24 / album 24 / admin list 25. Add small `assertLength(label, value, min, max)` style helpers that throw a field-named error if a similar helper is not already present
- [ ] T004 [P] Create `convex/lib/slugs.ts` if it does not exist (reuse it if feature 002/003 added it): `slugify(text)` (lowercase, ASCII, hyphenated, per Data Model Conventions §3) and `isValidSlug(slug)` (lowercase hyphenated ASCII, 1–96 chars) (research §15)
- [ ] T005 [P] Create `convex/lib/ordering.ts` if it does not exist (reuse it if present): `nextSortOrder(ctx, table)` (one more than the current max `sortOrder`, 1 when empty) and a neighbour-swap `moveEntry` helper that is a clean no-op at either end (research §15)
- [ ] T006 Add the five tables to `convex/schema.ts` per data-model.md, importing `status` and `exposure` from `./lib/validators`. `photoCategories` { `name`, `slug`, `sortOrder` } with indexes `by_slug (slug)`, `by_sortOrder (sortOrder)`. `photoTags` { `name`, `slug` } with `by_slug`. `species` { `commonName`, `scientificName?`, `slug`, `group?` } with `by_slug`, `by_commonName (commonName)`; do NOT add `searchText` or a search index (deferred to Milestone 13, research §20). `photoAlbums` { `slug`, `title`, `description?`, `coverPhotographId?: v.id("photographs")`, `sortOrder`, `status`, `publishedAt?`, `updatedAt` } with `by_slug`, `by_status_sortOrder (status, sortOrder)`. `photographs` { `slug`, `title`, `description?`, `assetId: v.id("mediaAssets")`, `categoryId: v.id("photoCategories")`, `albumIds: v.array(v.id("photoAlbums"))`, `speciesId?: v.id("species")`, `tagIds: v.array(v.id("photoTags"))`, `capturedAt?: v.number()`, `cameraModel?`, `lensModel?`, `exposure?`, `locationLabel?`, `featured: v.boolean()`, `status`, `publishedAt?`, `updatedAt` } with indexes `by_slug (slug)`, `by_assetId (assetId)`, `by_status_capturedAt (status, capturedAt)`, `by_status_categoryId_capturedAt (status, categoryId, capturedAt)`, `by_status_speciesId_capturedAt (status, speciesId, capturedAt)`, `by_status_featured_capturedAt (status, featured, capturedAt)`. There MUST be no latitude, longitude, coordinates, or raw EXIF field on any table (FR-011, FR-041) (depends on T003)
- [ ] T007 [P] Create `convex/lib/photoDisplay.ts` (pure, no Convex imports) per research §8 and contracts: `deriveCuratedDefaults(exif)` mapping `Model`/`Make` (use `Model`; prefix the first word of `Make` unless `Model` already starts with it, case-insensitive; trim; ≤ 120 chars), `LensModel` (trim, ≤ 120), `DateTimeOriginal` else `CreateDate` (ISO string → epoch ms, clock reading treated as UTC), `FocalLength`, `FNumber`, `ExposureTime` (positive seconds), `ISO` (positive integer); absent, non-numeric, non-positive, or out-of-range values are omitted without throwing. `validateExposure(exposure)` returns a list of `{ field, message }` using the T003 ranges (finite numbers only). `isCapturedAtAllowed(ms, now)` returns `ms <= now + 24 * 60 * 60 * 1000`
- [ ] T008 [P] Write `tests/convex/photoDisplay.test.ts`: "Canon EOS R5" stays unchanged with Make "Canon"; Model "Z 9" with Make "NIKON CORPORATION" becomes "NIKON Z 9"; capture date falls back from `DateTimeOriginal` to `CreateDate` and is read as UTC; zero, negative, NaN, string, and out-of-range values are omitted; an empty or `undefined` EXIF object yields `{}` and never throws; `validateExposure` rejects each out-of-range bound from T003 and accepts the boundary values; `isCapturedAtAllowed` accepts now + 24 h and rejects now + 24 h + 1 ms
- [ ] T009 [P] Create `lib/photography/format.ts`: `formatShutter(seconds)` ("1/1000 s" for values under one second as `1/round(1/s)`, "2 s" for one second or more, trimming trailing zeros), `parseShutter(input)` (accepts `1/1000`, `0.5`, `2s`, `2 s`; returns seconds or `null`; rejects zero, negatives, and anything else), `formatExposureLine(exposure)` (only present values, in the order "600 mm · f/2.8 · 1/1000 s · ISO 400"; returns `null` when none are present), `formatCapturedDate(ms)` (UTC, date only, `Intl.DateTimeFormat` with `timeZone: "UTC"`) (research §8)
- [ ] T010 [P] Write `tests/lib/photographyFormat.test.ts`: shutter formatting and parsing round-trips including `1/1000`, `0.5`, `2s`, `1/0` (rejected), `abc` (rejected); exposure line with all, some, and no values; capture date renders the same calendar day for an instant at 23:30 UTC regardless of the process time zone
- [ ] T011 [P] Create `lib/photography/layout.ts` with `justifiedTileStyle(width, height, rowHeightPx)` returning `{ flexGrow, flexBasis, aspectRatio }` computed from the stored width/height (research §10), and write `tests/lib/photographyLayout.test.ts` covering landscape, portrait, panorama, and a very small image (basis never larger than the image's own width, so it is not stretched)
- [ ] T012 [P] Create `components/admin/status-badge.tsx` using Design System §9.3 status colours with text labels (draft, review, published, archived), never colour alone; if feature 002/003 already created it, reuse it and do not add a copy
- [ ] T013 [P] Create `components/admin/reorder-buttons.tsx` (move up / move down, 40px touch targets, disabled at the ends); same "reuse if present" rule as T012
- [ ] T014 [P] Add shared test helpers in `tests/convex/helpers/photography.ts` mirroring how `tests/convex/auth.test.ts` builds `convexTest` and admin/non-admin identities: `seedAsset(t, { kind?, state?, altText?, width?, height?, exif? })`, `seedCollections(t)`, `seedPhoto(t, overrides)` (inserts a `photographs` row directly with sensible defaults), `seedSpecies`, `seedTag`, `seedAlbum`, and `listAudit(t)`
- [ ] T015 [P] Add the shadcn `dialog` component with `npx shadcn@latest add dialog` (creates `components/ui/dialog.tsx`); confirm it is built on `@base-ui/react` per `components.json` and add nothing else. It is used by the viewer (US4) and by destructive-action confirmations in admin (Design System §9.2)
- [ ] T016 Create `convex/photoCategories.ts` with the two functions every story needs: `adminList` (`requireAdmin` first; all collections ordered by `sortOrder` then `_creationTime`, each with an `inUse` flag from four `.first()` lookups, one per status, on `photographs.by_status_categoryId_capturedAt`) and `adminEnsureSeeded` (`requireAdmin` first; idempotent; inserts any missing of Bird Photography `bird-photography` / Wildlife `wildlife` / Nature `nature` / General Photography `general-photography` with `sortOrder` 1–4, matched by `by_slug`; writes one `photography.category.seed` audit entry via `writeAudit` ONLY when it inserted at least one row) (research §9; FR-042) (depends on T006)
- [ ] T017 [P] Create read-only admin lists: `adminList` in `convex/species.ts` (`requireAdmin` first; ordered by `commonName` via `by_commonName`; optional `query` filtered in code by case-insensitive `includes` on common/scientific name; each row with an `inUse` flag from four `.first()` lookups on `photographs.by_status_speciesId_capturedAt`), `adminList` in `convex/photoTags.ts` (`requireAdmin` first; all tags by name; `inUse` flag from one pass over `photographs` testing `tagIds.includes`), and `adminList` in `convex/photoAlbums.ts` (`requireAdmin` first; optional `status`; all albums by `sortOrder`, each with member counts total and published from one pass over `photographs` testing `albumIds.includes`; research §5) (depends on T006)
- [ ] T018 [P] Add a "Photography" nav group (Photographs, Albums, Collections, Species, Tags) to `components/admin/admin-sidebar.tsx`, linking to the `/admin/photography/*` routes created in later phases

**Checkpoint**: Schema, validators, pure helpers, shared admin UI, seeding, and reference lists exist. User story work can begin.

---

## Phase 3: User Story 1 - Visitor browses the gallery by collection and sees featured work (Priority: P1) 🎯 MVP

**Goal**: A visitor opens `/photography` and sees published photographs (featured section first, then the rest newest capture date first), filtered by collection through the URL, at original aspect ratio, with loading placeholders and progressive loading. Unpublished photographs never appear.

**Independent Test**: Seed collections, published photographs across the four collections (two featured, one without a capture date), and one draft, review, and archived photograph. Open `/photography` signed out: only published photographs appear, featured first, undated last. Choose each collection: only its published photographs show; clear the choice to return.

### Tests for User Story 1

- [ ] T019 [P] [US1] Write public-gallery tests in `tests/convex/photographs.test.ts`: `listPublished` returns only `status === "published"`; order is `capturedAt` descending with undated last and a stable `_creationTime` tie-break; `collection` slug filter returns only that collection; an unknown collection slug returns an empty page (not an error); `excludeFeatured` returns only `featured === false`; `listFeatured` returns only published featured photographs in the same order and never a draft/review/archived one; `listPublishedFilterOptions` returns only collections with at least one published photograph, ordered by `sortOrder`; no returned object contains `assetId`, `status`, `tagIds`, `albumIds`, `exif`, `uploadedBy`, `originalFilename`, or `key`; an unpublished photograph's image URL never appears in any result (contracts/backend-functions.md `photographs.ts` Public; FR-002, FR-007, FR-010)

### Implementation for User Story 1

- [ ] T020 [US1] In `convex/photographs.ts` create the `PublicPhotoCard` mapper (exported plain helper, e.g. `toPublicPhotoCard(ctx, doc)`, used by photoAlbums later) that builds `{ slug, title, image: { url, width, height, alt }, featured, collection: { slug, name }, species?, capturedAt? }` through `getPublicMedia` (only after the parent is confirmed published); skip any photograph whose asset is not usable or has no width/height. Then implement `listPublished` (`paginationOpts`, `collection?`, `species?`, `excludeFeatured?`): resolve a collection slug via `photoCategories.by_slug`; read `by_status_capturedAt` with `.eq("status","published")`, or `by_status_categoryId_capturedAt` when a collection is given, or `by_status_featured_capturedAt` with `featured=false` when `excludeFeatured` and no filter; always `.order("desc")` and `.paginate(paginationOpts)`. Add the `species` argument now but implement its behaviour in US7 (depends on T006, T001)
- [ ] T021 [US1] Implement `listFeatured` in `convex/photographs.ts`: `by_status_featured_capturedAt` with `status="published"`, `featured=true`, `.order("desc")`, `.take(24)`, mapped with the T020 helper (depends on T020)
- [ ] T022 [US1] Implement `listPublishedFilterOptions` in `convex/photographs.ts` returning `{ collections, species }`: collections read in `sortOrder` via `photoCategories.by_sortOrder`, keeping those where `by_status_categoryId_capturedAt` has a published `.first()`; return `species: []` for now (filled in by US7) (research §7; FR-006) (depends on T020)
- [ ] T023 [P] [US1] Create `components/photography/photo-tile.tsx`: a link to `/photography/photos/[slug]` containing a `next/image` using the stored `width`/`height` and `sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"`, `alt` from the image alt text, an aspect-ratio box with a neutral `bg-card` placeholder (no blur placeholder, no colour), no border, shadow, rounded frame beyond 2px, or overlay, title in `text-muted-foreground` text-sm below the image; accept `preload` (for the first one or two tiles only) and an optional `onOpenViewer` prop (wired in US4); research §10; FR-004, FR-019, FR-020
- [ ] T024 [P] [US1] Create `components/photography/gallery-filters.tsx`: link-based filter bar with a `basePath` prop (so album pages reuse it), a "Collection" group of links built from filter options in admin-defined order, the active collection marked with `aria-current` and a text indicator, and a "Clear filters" link; it preserves other active query params when building links; species control is added in US7 (FR-006, FR-014)
- [ ] T025 [P] [US1] Create `components/photography/featured-section.tsx`: renders nothing when the list is empty, otherwise a heading "Featured" and a justified row of `photo-tile`s using `lib/photography/layout.ts`; the featured label is text, not colour (FR-005)
- [ ] T026 [US1] Create `components/photography/gallery-grid.tsx` (`"use client"`): receives the initial server-rendered items and a `loader` description (`{ kind: "cursor", args }` for the gallery or `{ kind: "offset", ... }` for albums, used in US3); renders justified rows with `lib/photography/layout.ts` (flex-grow/flex-basis from width/height plus a trailing filler so the last row is not stretched); "Load more" is a real `<button>` plus an `IntersectionObserver` trigger that calls `useConvex().query(api.photographs.listPublished, …)` one-shot with the returned cursor and appends results; sets `preload` only on the first one or two tiles (research §10, §12; FR-017) (depends on T023)
- [ ] T027 [US1] Create `app/photography/page.tsx` (Server Component): parse `searchParams` `collection` (single value; an unknown or invalid value is ignored and the unfiltered gallery shown); read data in a function marked `'use cache: private'` with `cacheLife({ stale: 30, revalidate: 30, expire: 300 })` and `cacheTag("photography-gallery")`, body inside `<Suspense>` so the shell prerenders (research §12); unfiltered: `listFeatured` → `FeaturedSection`, then `listPublished` with `excludeFeatured: true` (first 24); filtered: one flat grid from `listPublished` with the collection (no featured section); `GalleryFilters`; neutral "No photographs published yet" empty state and a "no matching photographs" state with a Clear filters link; `generateMetadata` from static copy (FR-016, FR-026) (depends on T021, T022, T024, T025, T026)

**Checkpoint**: User Story 1 works on its own: `npm test` plus a manual check of `/photography`.

---

## Phase 4: User Story 2 - Visitor opens a photograph page (Priority: P1)

**Goal**: A visitor opens `/photography/photos/[slug]` and sees the image, title, description, species, camera, lens, exposure, capture date, location label, collection, published albums, and tags, with absent items omitted. Unpublished and unknown addresses all return the same "not found".

**Independent Test**: Publish one fully populated photograph and one with only required fields. Open both addresses signed out and confirm full vs minimal rendering. Open a draft photograph's address, an archived one's, and a made-up address: identical not-found.

### Tests for User Story 2

- [ ] T028 [P] [US2] Add `getPublishedBySlug` and `listPublishedForSitemap` tests to `tests/convex/photographs.test.ts`: returns `null` identically for draft, review, archived, deleted, and unknown slugs; returns the full `PublicPhoto` (image, collection, species with common and scientific name, curated camera/lens/exposure/capture date, location label, published albums only, tag names) for a published photograph; a published photograph whose asset is not `ready` returns `null`; absent optional values are absent from the result (no empty strings); the result has none of the keys `assetId`, `status`, `tagIds`, `albumIds`, `exif`, `uploadedBy`, `originalFilename`, `key`; draft/review/archived albums assigned to the photograph are not in `albums`; text containing `<script>` is returned verbatim as text; `listPublishedForSitemap` returns only published `{ slug, updatedAt }` (FR-002, FR-008, FR-009, FR-010, FR-012)

### Implementation for User Story 2

- [ ] T029 [US2] Implement `getPublishedBySlug` in `convex/photographs.ts`: read `by_slug`, return `null` unless `status === "published"`; resolve the asset through `getPublicMedia` (`null` if unusable), the collection, the species, each `albumIds` entry via `ctx.db.get` keeping only `status === "published"` albums (`{ slug, title }`), and each `tagIds` entry as `{ name }`; return the `PublicPhoto` shape from contracts (depends on T020)
- [ ] T030 [US2] Implement `listPublishedForSitemap` in `convex/photographs.ts` (`by_status_capturedAt`, published only, returns `{ slug, updatedAt }`); do NOT create `app/sitemap.ts` (Milestone 17 owns it, research §17) (depends on T006)
- [ ] T031 [P] [US2] Create `components/photography/photo-details.tsx`: title, description (`whitespace-pre-line`, plain text, never markup), then a metadata list that omits any absent item entirely (no empty heading, dash, or placeholder): species (common name, scientific name in italics when present, linking to `/photography?species=<slug>`), camera, lens, `formatExposureLine`, `formatCapturedDate`, location label as text only, collection (link to `/photography?collection=<slug>`), published albums (links to `/photography/albums/<slug>`), and tags as plain labels; all in `text-muted-foreground` small type below the image (FR-009, FR-012, FR-015, FR-020)
- [ ] T032 [US2] Create `app/photography/photos/[slug]/page.tsx`: a `'use cache'` data function keyed by slug with `cacheLife({ stale: 30, revalidate: 30, expire: 300 })` and `cacheTag("photography-gallery")`; call `notFound()` on `null` so unknown and unpublished slugs behave identically; `next/image` with `sizes="(min-width: 1280px) 960px, 100vw"`, stored width/height, original aspect ratio, directly on the background; `PhotoDetails` below; a link back to the gallery; `generateMetadata` from the published title and description (or a neutral sentence), never from unpublished data (FR-008, FR-021, FR-026) (depends on T029, T031)
- [ ] T033 [US2] Link gallery tiles to the photograph page and verify `components/photography/photo-tile.tsx` (T023) uses `/photography/photos/${slug}`; verify the empty-description and no-species cases render cleanly by seeding both and loading both pages (manual check, quickstart scenario 7)

**Checkpoint**: Stories 1 and 2 both work: gallery to photograph page, published only.

---

## Phase 5: User Story 3 - Visitor browses albums (Priority: P1)

**Goal**: A visitor sees every published album (with at least one published photograph) with cover, title, description, and opens an album to see only its published photographs, newest capture date first, narrowable by collection.

**Independent Test**: Publish two albums (one mixing published and unpublished photographs) and keep one in draft. Confirm only published, non-empty albums are listed, each album page shows only its published photographs in capture order, and the draft album's address is not found.

### Tests for User Story 3

- [ ] T034 [P] [US3] Write public tests in `tests/convex/photoAlbums.test.ts`: `listPublished` returns only published albums with at least one published photograph, in `sortOrder`; `photoCount` counts published members only and an unpublished member never changes it; cover is `coverPhotographId` when that photograph is published and a member, otherwise the newest published member; `getPublishedBySlug` returns `null` identically for draft, review, archived, empty, and unknown albums; it returns only published member photographs newest capture date first, honours `collection`, `offset`, and `limit` (≤ 24), reports `total` and `hasMore`, and never returns a draft photograph or its image; an album whose photographs are archived disappears; `listPublishedForSitemap` returns only published non-empty albums (FR-003, FR-013)

### Implementation for User Story 3

- [ ] T035 [US3] Implement `listPublished` in `convex/photoAlbums.ts` per research §5: read published albums with `by_status_sortOrder`, read published photographs once via `by_status_capturedAt` (descending), build albumId → { newest published photograph, count } in code with `albumIds.includes`, drop albums with count 0, apply the cover rule, and map the cover with `toPublicPhotoCard` from `convex/photographs.ts` (depends on T020, T006)
- [ ] T036 [US3] Implement `getPublishedBySlug` in `convex/photoAlbums.ts` (`slug`, `collection?`, `offset`, `limit` capped at 24): `by_slug`, `null` unless `status === "published"`; read published photographs via `by_status_capturedAt` descending, keep those whose `albumIds` includes the album (and whose `categoryId` matches the resolved collection when given), return `null` when there are zero members, slice `offset`/`limit`, return `{ slug, title, description?, photos, total, hasMore }` (depends on T035)
- [ ] T037 [US3] Implement `listPublishedForSitemap` in `convex/photoAlbums.ts` (published, non-empty albums, `{ slug, updatedAt }`) (depends on T035)
- [ ] T038 [P] [US3] Create `components/photography/album-card.tsx`: cover via `next/image` at its original aspect ratio with the same `sizes` and neutral placeholder rules as `photo-tile`, title, description, and published photograph count in muted text below; link to `/photography/albums/<slug>`
- [ ] T039 [US3] Create `app/photography/albums/page.tsx` (`'use cache'`, `cacheLife({ stale: 30, revalidate: 30, expire: 300 })`, `cacheTag("photography-gallery")`): list of `AlbumCard`s in admin order, neutral "No albums published yet" empty state, static `generateMetadata` (FR-013, FR-016) (depends on T035, T038)
- [ ] T040 [US3] Create `app/photography/albums/[slug]/page.tsx` (`'use cache: private'` + `<Suspense>` because it reads `searchParams.collection`): `notFound()` on `null`; title, description, `GalleryFilters` with `basePath` set to the album page and collections limited to those present in the album, and `GalleryGrid` using the offset loader (extend `components/photography/gallery-grid.tsx` from T026 to support `{ kind: "offset" }` by calling `api.photoAlbums.getPublishedBySlug` one-shot with the next `offset`); `generateMetadata` from the published album (FR-013) (depends on T036, T039)
- [ ] T041 [US3] Add an "Albums" link to `app/photography/page.tsx` (near the filters) pointing to `/photography/albums` (depends on T027)

**Checkpoint**: Stories 1 to 3 work: gallery, photograph page, and albums.

---

## Phase 6: User Story 4 - Visitor views photographs responsively and at high resolution (Priority: P1)

**Goal**: Images load at sizes suited to the screen, with no layout shift, and a full-screen viewer shows the high-resolution image with zoom, pan, next/previous, close, keyboard, swipe, and reduced-motion support.

**Independent Test**: Load the gallery at 375 px and 1440 px wide and confirm `/_next/image` requests are width-appropriate and never the master. Open the viewer; confirm the master is requested only on Zoom; operate every control by keyboard.

### Tests for User Story 4

- [ ] T042 [P] [US4] Create `lib/photography/viewer.ts` (pure helpers: `clampPan(offset, content, viewport)`, `nextIndex(current, length, direction)` returning `null` at the ends, `isSwipe(dx, dy, thresholdPx)` ignoring mostly-vertical gestures, `fitScale(imageSize, viewport)` that never exceeds 1 so a small image is not upscaled) and write `tests/lib/photographyViewer.test.ts` covering each, including a small image and a single-item set (no navigation)

### Implementation for User Story 4

- [ ] T043 [US4] Create `components/photography/viewer/photo-viewer.tsx` (`"use client"`) on `components/ui/dialog.tsx` (T015): props `items` (ordered loaded set of `{ slug, title, image }` plus optional caption fields) and `startIndex`; fit view uses `next/image` with `sizes="100vw"`; a Zoom button and double-click/tap switch to a plain `<img>` of the master URL (`unoptimized`, requested only at that moment) at natural pixel size in a scrollable container with pointer drag and arrow-key panning; Zoom again returns to fit; Previous/Next buttons, Left/Right arrow keys, and horizontal swipe (ignored while zoomed) move through `items`; hidden when `items.length === 1`; Escape and a Close button close it and focus returns to the opener (dialog default); controls neutral with the accent colour only on the active control, each with an accessible name; backdrop `bg-background` (or marginally darker), no frame, border, shadow, or colour overlay on the photograph; title and caption in `text-muted-foreground` below the image area, never over it; transitions only with `motion-safe:` utilities (research §11; FR-022, FR-023, FR-019) (depends on T015, T042)
- [ ] T044 [US4] Wire the viewer: add a "View full screen" icon-button (accessible name "View full screen: <title>") to `components/photography/photo-tile.tsx` calling `onOpenViewer`; hold viewer state in `components/photography/gallery-grid.tsx` passing the currently loaded items so Next/Previous include items appended by "Load more"; create `components/photography/photo-hero.tsx` (`"use client"`) for the photograph page image with a full-screen control and a one-item viewer set, and use it in `app/photography/photos/[slug]/page.tsx`; include the featured section's tiles in the same set order (depends on T043, T026, T032)
- [ ] T045 [US4] Responsive image audit: confirm in `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md` the Next 16 attribute for above-the-fold images (`preload` rather than the deprecated `priority`) and use it for the first one or two tiles and the photograph page image only; confirm `images.remotePatterns` in `next.config.ts` covers the media host; confirm no photography component uses `unoptimized` except the zoom `<img>` in T043; confirm every image container reserves its aspect ratio (no layout shift) (research §10; FR-018, SC-004)

**Checkpoint**: Public experience complete for the P1 visitor stories; verify quickstart scenarios 13 and 14.

---

## Phase 7: User Story 5 - Admin uploads, describes, and publishes a photograph (Priority: P1)

**Goal**: The admin creates a photograph from an uploaded or chosen image, describes and classifies it, edits alt text on the edit page, and moves it through draft → review → published → archived, with publish blocked until alt text exists. Admin access is enforced by the backend.

**Independent Test**: Sign in as admin, create a photograph from an image, fill in details, confirm it is a draft invisible publicly. Try to publish without alt text (refused); add alt text; publish; confirm it appears publicly. Edit it, archive it, and delete a never-published draft after confirmation.

### Tests for User Story 5

- [ ] T046 [P] [US5] Write admin tests in `tests/convex/photographs.test.ts`: every `admin*` function rejects unauthenticated and non-admin callers; `adminCreate` rejects missing title / collection / asset with a message per field, titles over 160 chars, descriptions over 2,000, location labels over 120, camera/lens over 120, more than 20 `albumIds` or `tagIds`, duplicate or non-existent album/tag/species/collection ids, a taken slug (message names it), an asset that is `pending`, `deleting`, a document, or missing, an asset already used by another photograph (message names that photograph), and a `capturedAt` more than 24 h in the future, and each rejection stores nothing; a valid create starts `draft`, `featured: false`, with no `publishedAt`; `adminUpdate` never changes `assetId` and does not change the slug when the title changes; `adminSetStatus("published")` is refused with a message naming each missing item (title, collection, ready asset, alt text) and leaves status unchanged, succeeds once alt text is set through `api.media.adminUpdateAltText`, stamps `publishedAt` once and keeps it after archive and republish; moving to draft/review/archived is always allowed; published edits are visible to `getPublishedBySlug` immediately; `adminRemove` archives anything with `publishedAt`, and deletes a never-published draft only with `confirmDelete: true` (without the flag it refuses) while leaving the `mediaAssets` row untouched and releasing the asset (`by_assetId` no longer finds it); the `Photograph` media usage provider reports the usage with `adminHref` `/admin/photography/<id>` for any status and stops reporting after delete; `adminList` filters by status and collection and flags `missingAltText` (FR-028 to FR-038, FR-048)

### Implementation for User Story 5

- [ ] T047 [US5] In `convex/photographs.ts` add the shared admin validation used by create and update: `validatePhotoInput(ctx, input)` enforcing the T003 `PHOTO_LIMITS`, slug via `isValidSlug` and `by_slug` uniqueness in the same transaction (excluding the document itself on update), referenced collection / species / album / tag ids exist, `albumIds` and `tagIds` de-duplicated and ≤ 20, `validateExposure` and `isCapturedAtAllowed` from `convex/lib/photoDisplay.ts`, and `assertFeaturedLimit(ctx, excludingId?)` that counts featured photographs across all four statuses with `by_status_featured_capturedAt` (`featured=true`, `.take(25)`) and rejects when 24 already exist; errors name the field (FR-038) (depends on T006, T007)
- [ ] T048 [US5] Implement `adminCreate` in `convex/photographs.ts` per contracts: `requireAdmin` first; `requireReadyAsset(ctx, assetId, "image")`; reject when `by_assetId` already finds a photograph, naming it; propose the slug with `slugify(title)` when `slug` is omitted; `validatePhotoInput`; insert as `draft`, `featured` default false, `albumIds`/`tagIds` default `[]`, `updatedAt: Date.now()`; `writeAudit` action `photography.photograph.create` with the new id and the names of fields set (never description, location text, or EXIF values) (depends on T047)
- [ ] T049 [US5] Implement `adminUpdate` in `convex/photographs.ts`: `requireAdmin` first; partial update of every editable field except `assetId` and never regenerating the slug from the title; same validation; set `updatedAt`; when `albumIds` changes, clear `coverPhotographId` on each album the photograph left and include `coverCleared: true` in the result so the UI can tell the admin; `writeAudit` `photography.photograph.update` with `changedFields` names only (depends on T047)
- [ ] T050 [US5] Implement `adminSetStatus` in `convex/photographs.ts`: `requireAdmin` first; for `"published"` require non-empty title, an existing collection, `requireReadyAsset(ctx, assetId, "image")`, and `findImagesMissingAltText(ctx, [assetId])` empty, throwing one error that lists every missing item; stamp `publishedAt` only if unset and never clear it; other targets always allowed; set `updatedAt`; `writeAudit` `photography.photograph.setStatus` with from/to status (FR-033, FR-034) (depends on T047)
- [ ] T051 [US5] Implement `adminRemove` in `convex/photographs.ts`: `requireAdmin` first; if `publishedAt` is set, set `status: "archived"`; otherwise require `confirmDelete === true`, clear `coverPhotographId` on any album pointing at it, and delete the document (never the `mediaAssets` row); `writeAudit` `photography.photograph.remove` (FR-036) (depends on T047)
- [ ] T052 [US5] Implement `adminList` and `adminGet` in `convex/photographs.ts`: `adminList` (`requireAdmin` first; `paginationOpts`, optional `status`, `categoryId`, `featured`; reads `by_status_categoryId_capturedAt` when both status and collection are given, otherwise `by_status_capturedAt` or the table with `.order("desc")` and `.paginate`; each row: id, title, slug, status, collection name, `featured`, thumbnail URL from the asset, `missingAltText` computed with `findImagesMissingAltText`); `adminGet` (`requireAdmin` first; full record, asset summary with url/width/height/altText, resolved collection/species/album/tag ids) (depends on T006)
- [ ] T053 [US5] Register the `Photograph` provider by adding exactly one entry to `mediaUsageProviders` in `convex/lib/mediaUsage.ts`: `{ contentType: "Photograph", find(ctx, assetId) }` reading `photographs.by_assetId` and returning `{ entityId, title, status, adminHref: "/admin/photography/<id>" }` for every photograph status (FR-048; research §1)
- [ ] T054 [P] [US5] Create `components/admin/photography/photo-status-controls.tsx`: status select plus a Publish action calling `adminSetStatus`; shows the backend's list of missing items next to the control (including "Alt text is required") and leaves the displayed status unchanged on failure; uses `components/admin/status-badge.tsx` (T012)
- [ ] T055 [US5] Create `components/admin/photography/photo-form.tsx` (`"use client"`, shared by new and edit): fields title, slug (proposed with `slugify` from the title until the admin edits it, then fixed), description (plain text), collection (calls `api.photoCategories.adminEnsureSeeded` on mount when the list is empty), optional species, albums (multi-select including draft albums), tags (multi-select), location label with helper text advising a general label and never exact positions for sensitive wildlife, camera and lens text inputs, a date input for capture date; field-level error messages mirroring backend limits from `PHOTO_LIMITS`; keeps the user's input when a save fails (including an unauthorized save) (FR-038; spec Edge Cases) (depends on T016, T017)
- [ ] T056 [US5] Create `app/admin/photography/new/page.tsx` (client): step 1 embeds `components/admin/media/media-picker.tsx` with `kind="image"`; step 2 shows `PhotoForm`; submits `api.photographs.adminCreate`; on success routes to `/admin/photography/[id]`; shows the backend message naming the existing photograph when the image is already used (depends on T048, T055)
- [ ] T057 [US5] Create `app/admin/photography/[id]/page.tsx` (client): image preview, alt-text field and Save wired to `api.media.adminUpdateAltText` (reuse the exact validation and 500-char limit from Media Management; no new backend function), `PhotoForm` in edit mode (no image replacement), `PhotoStatusControls`, and a Remove action using `components/ui/dialog.tsx` confirmation ("Archive" for ever-published, "Delete permanently" only for never-published drafts, with the explicit confirmation required by FR-036) (depends on T049, T050, T051, T052, T054, T055)
- [ ] T058 [US5] Create `app/admin/photography/page.tsx` (client, `usePaginatedQuery(api.photographs.adminList, …, { initialNumItems: 25 })`): table/list with thumbnail, title, `StatusBadge`, collection, "Featured" text label when featured, and an "Alt text missing" text flag; status and collection filters; "Load more"; link to `/admin/photography/new` (FR-037) (depends on T052, T012)

**Checkpoint**: The admin can author and publish; stories 1 to 5 work together end to end.

---

## Phase 8: User Story 6 - Admin reviews and corrects extracted camera data (Priority: P1)

**Goal**: Creating a photograph pre-fills camera, lens, capture date, and exposure from the image's EXIF; the admin corrects or clears them; visitors see only the corrected values; raw EXIF stays untouched and admin-only; no coordinates exist anywhere.

**Independent Test**: Create photographs from an image with EXIF and one without. First is pre-filled, second empty with no error. Change lens, capture date, and aperture, publish, and confirm the public page shows the corrected values while the media library's raw EXIF is unchanged.

### Tests for User Story 6

- [ ] T059 [P] [US6] Add tests to `tests/convex/photographs.test.ts`: `adminGetExifDefaults` returns curated defaults for an asset whose `exif` has Make/Model/LensModel/DateTimeOriginal/FocalLength/FNumber/ExposureTime/ISO; returns `{}` for an asset with no `exif` and for malformed values without throwing; rejects non-ready and non-image assets and non-admin callers; saving corrected values via `adminUpdate` changes the public result but the `mediaAssets.exif` document is deep-equal before and after; `adminUpdate` rejects an aperture ≤ 0, focal length ≤ 0, ISO ≤ 0, a shutter that is not a positive number, and a future `capturedAt`, storing nothing; an asset whose `exif` contained GPS-like keys still yields a photograph with no coordinate fields, and the public shape has no `exif` or location other than `locationLabel`; a location label that looks like coordinates is stored and returned as plain text only (FR-039 to FR-041, SC-008, SC-009)

### Implementation for User Story 6

- [ ] T060 [US6] Implement `adminGetExifDefaults({ assetId })` in `convex/photographs.ts`: `requireAdmin` first; `requireReadyAsset(ctx, assetId, "image")`; return `deriveCuratedDefaults(asset.exif)` from `convex/lib/photoDisplay.ts`; extend `adminGet` (T052) with `extractedDefaults` computed the same way from the photograph's asset, for the reset action; neither returns the raw EXIF object (depends on T007, T052)
- [ ] T061 [P] [US6] Create `components/admin/photography/exposure-fields.tsx`: curated camera, lens, capture date (date input, day precision: a changed date is stored as that day's UTC midnight, an unchanged value keeps its original timestamp), focal length, aperture, shutter (text input using `parseShutter` accepting `1/1000`, `0.5`, `2s`, with a field error otherwise) and ISO; each field shows its extracted value read-only beside it with a "Reset to extracted" action that reverts that field only; extracted values are never editable (research §8, §18; FR-040)
- [ ] T062 [US6] Integrate: in `components/admin/photography/photo-form.tsx` (T055) include `ExposureFields`; in `app/admin/photography/new/page.tsx` (T056) call `api.photographs.adminGetExifDefaults` after the image is chosen and pre-fill, leaving unusable values empty with no error; in `app/admin/photography/[id]/page.tsx` (T057) pass `extractedDefaults` for reset; confirm no coordinate or map input exists in the form (FR-011) (depends on T060, T061)

**Checkpoint**: Camera data prefill and correction work; quickstart scenarios 3 and 4.

---

## Phase 9: User Story 7 - Visitor filters photographs by species (Priority: P2)

**Goal**: A visitor narrows the gallery to one species (alone or combined with a collection), reflected in the URL; only species on published photographs are offered.

**Independent Test**: Publish photographs of three species plus some with no species, and an unpublished photograph of a fourth species. Apply a species filter, then species plus collection; results match exactly, persist on reload, and the fourth species is not offered.

### Tests for User Story 7

- [ ] T063 [P] [US7] Add tests to `tests/convex/photographs.test.ts`: `listPublished` with `species` returns only published photographs of that species in capture order; `species` plus `collection` returns exactly the intersection; an unknown species slug returns an empty page; photographs without a species never match; `listPublishedFilterOptions().species` contains only species with at least one published photograph, ordered by `group` then `commonName`, and omits a species used only by draft/review/archived photographs or by none, and returns `{ slug, commonName, group? }` only (FR-014, SC-003)

### Implementation for User Story 7

- [ ] T064 [US7] Implement the `species` behaviour in `listPublished` (`convex/photographs.ts`): resolve the slug via `species.by_slug`; read `by_status_speciesId_capturedAt` with `.eq("status","published").eq("speciesId", id)` descending; when a `collection` is also given, apply `.filter((q) => q.eq(q.field("categoryId"), categoryId))` before `.paginate` (research §4) (depends on T020)
- [ ] T065 [US7] Fill `species` in `listPublishedFilterOptions` (`convex/photographs.ts`): iterate `species` via `by_commonName`, keep those where `by_status_speciesId_capturedAt` has a published `.first()`, sort by `group` (undefined last) then `commonName`, return `{ slug, commonName, group? }` (research §7) (depends on T022)
- [ ] T066 [US7] Add the species control to `components/photography/gallery-filters.tsx`: link list labelled with the common name (and group when present), single selection, combinable with the collection in the URL (`?collection=…&species=…`), active species marked with `aria-current` and a text indicator, an `aria-live="polite"` status line announcing the active filters and the number of photographs currently loaded ("24 or more" when another page exists), and a Clear filters link
- [ ] T067 [US7] Update `app/photography/page.tsx` (T027): parse `species` (single value; unknown ignored), pass it to `listPublished`, render a flat grid (no featured section) when any filter is active, show the "no matching photographs" state with a Clear filters link; the species name on the photograph page already links here (T031) (depends on T064, T065, T066)

**Checkpoint**: Species filtering works on its own; quickstart scenario 11.

---

## Phase 10: User Story 8 - Admin manages collections, albums, species, and tags (Priority: P2)

**Goal**: The admin maintains collections (seeded four), albums (with covers and lifecycle), species, and tags; in-use items cannot be deleted; renames show everywhere.

**Independent Test**: Confirm the four collections exist. Create a species, tag, and album, assign them to a photograph, rename each, confirm public pages show the new names, try to delete in-use ones (refused), delete an unused species, and publish and archive the album.

### Tests for User Story 8

- [ ] T068 [P] [US8] Write `tests/convex/photoCategories.test.ts`: all functions reject non-admin callers; `adminEnsureSeeded` creates the four collections in order, is idempotent, and writes exactly one `photography.category.seed` audit row only on the first call that inserted; create rejects a duplicate name/slug; rename updates what `getPublishedBySlug` returns for photographs using it; `adminReorder` swaps neighbours and is a no-op at the ends; `adminRemove` refuses when a photograph of any status uses it (message says why) and deletes an unused collection only with confirmation (FR-042, FR-044, FR-045)
- [ ] T069 [P] [US8] Write `tests/convex/species.test.ts` and `tests/convex/photoTags.test.ts`: non-admin rejection; create with only a common name, and with scientific name and group; limits enforced (commonName 1–100, scientificName ≤ 120, group ≤ 60, tag name 1–60); duplicate slug rejected; slug generated from the name; rename reflected in public photograph results; `adminRemove` refused when any photograph of any status references it (tags: via `tagIds`), allowed when unused with confirmation (FR-043, FR-044)
- [ ] T070 [P] [US8] Add admin tests to `tests/convex/photoAlbums.test.ts`: non-admin rejection; `adminCreate` requires a title (1–160), description ≤ 1,000, proposes and enforces a unique slug, starts `draft`, placed last via `nextSortOrder`; `coverPhotographId` must belong to the album (a non-member is rejected); removing a photograph from the album through `photographs.adminUpdate` clears the cover and reports `coverCleared`; `adminSetStatus("published")` needs a title and stamps `publishedAt` once; `adminReorder` swaps neighbours with a stable tie-break; `adminRemove` archives an ever-published album and deletes a never-published draft only with `confirmDelete`, stripping its id from every photograph's `albumIds` without deleting any photograph; a draft album can be assigned to a photograph and stays invisible publicly; archiving an album leaves its photographs visible in the gallery (FR-046, FR-047)

### Implementation for User Story 8

- [ ] T071 [US8] Complete `convex/photoCategories.ts`: `adminCreate` / `adminUpdate` (`name` 1–60 chars, `slug?` via `slugify` and `by_slug` uniqueness, `sortOrder` via `nextSortOrder` on create), `adminReorder` (via `moveEntry`), `adminRemove` (`requireAdmin` first; refuse with "In use by N photographs" style message when the T016 in-use lookup finds any; require `confirmDelete`); each mutation calls `writeAudit` with `photography.category.create` / `.update` / `.reorder` / `.remove` and field names only (depends on T016, T005, T004)
- [ ] T072 [P] [US8] Complete `convex/species.ts`: `adminCreate` / `adminUpdate` (`commonName` 1–100, `scientificName?` ≤ 120, `group?` ≤ 60, `slug?` via `slugify` and `by_slug`), `adminRemove` (refuse when in use, require `confirmDelete`); `writeAudit` `photography.species.create` / `.update` / `.remove`; `requireAdmin` first in each (depends on T017, T004)
- [ ] T073 [P] [US8] Complete `convex/photoTags.ts`: `adminCreate` / `adminUpdate` (`name` 1–60, `slug?` via `slugify` and `by_slug`), `adminRemove` (refuse while any photograph's `tagIds` contains it, require `confirmDelete`); `writeAudit` `photography.tag.create` / `.update` / `.remove`; `requireAdmin` first in each (depends on T017, T004)
- [ ] T074 [US8] Complete `convex/photoAlbums.ts` admin functions: `adminGet` (record plus all member photographs across statuses with status), `adminCreate` / `adminUpdate` (`title` 1–160, `description?` ≤ 1,000 plain text, `slug?` via `slugify` and `by_slug`, `coverPhotographId?` must be a member, i.e. its `albumIds` includes the album), `adminSetStatus` (title required to publish; stamp `publishedAt` once), `adminReorder` (via `moveEntry`), `adminRemove` (archive when `publishedAt` is set; else require `confirmDelete`, strip the album id from every photograph's `albumIds` in one pass, delete the album); `writeAudit` `photography.album.create` / `.update` / `.setStatus` / `.reorder` / `.remove`; `requireAdmin` first in each (depends on T017, T005, T004)
- [ ] T075 [P] [US8] Create `components/admin/photography/reference-list.tsx`: shared client component for collections, species, and tags (list, inline add and rename form, delete with `components/ui/dialog.tsx` confirmation, "in use" explanation shown when the backend refuses, optional reorder via `components/admin/reorder-buttons.tsx`); configured by props so there is one implementation, not three
- [ ] T076 [P] [US8] Create `app/admin/photography/collections/page.tsx`: calls `adminEnsureSeeded` on open, then `ReferenceList` with reorder; create `app/admin/photography/species/page.tsx` (fields common name, scientific name, group; search box using `adminList({ query })`); create `app/admin/photography/tags/page.tsx` (depends on T071, T072, T073, T075)
- [ ] T077 [P] [US8] Create `components/admin/photography/album-form.tsx` (title, slug proposed from title and then editable, description, cover select limited to the album's member photographs, status control with `StatusBadge`, member list read-only with a note that membership is changed on each photograph) and the pages `app/admin/photography/albums/page.tsx` (list with status, counts, reorder), `app/admin/photography/albums/new/page.tsx`, `app/admin/photography/albums/[id]/page.tsx` (including remove with confirmation); show a notice when the backend reports `coverCleared` (depends on T074, T012, T013)

**Checkpoint**: All classification data is manageable; quickstart scenarios 1, 2, and 12.

---

## Phase 11: User Story 9 - Admin features photographs (Priority: P2)

**Goal**: The admin toggles featured from the list or the edit page and the public featured section follows.

**Independent Test**: Feature two published photographs and one draft; the public featured section shows only the two published. Unfeature one; it leaves the featured section but stays in the gallery.

### Tests for User Story 9

- [ ] T078 [P] [US9] Add tests to `tests/convex/photographs.test.ts`: `adminSetFeatured` toggles and is audited with `photography.photograph.setFeatured`; non-admin rejected; a draft, review, or archived featured photograph never appears in `listFeatured` or the gallery; the 25th featured photograph (counting all statuses) is rejected with a clear message and nothing changes, while unfeaturing then featuring another succeeds; `adminCreate` and `adminUpdate` with `featured: true` also respect the limit; featured order is newest capture date first with undated last; with no featured published photograph `listFeatured` returns `[]` (FR-005, research §6)

### Implementation for User Story 9

- [ ] T079 [US9] Implement `adminSetFeatured({ id, featured })` in `convex/photographs.ts`: `requireAdmin` first; use `assertFeaturedLimit(ctx, id)` from T047 only when turning featured on; set `updatedAt`; `writeAudit` `photography.photograph.setFeatured` (depends on T047)
- [ ] T080 [P] [US9] Add a featured toggle (checkbox or switch with a text label "Featured") to the rows in `app/admin/photography/page.tsx` (T058) and to `components/admin/photography/photo-form.tsx` (T055) / the edit page, calling `adminSetFeatured`, and showing the limit message when the backend rejects it (FR-037) (depends on T079)

**Checkpoint**: Featured curation works; quickstart scenario 9.

---

## Phase 12: User Story 10 - Every admin change is auditable (Priority: P2)

**Goal**: Each successful admin action writes exactly one audit record with action, entity, actor, and changed field names only; rejected actions write none.

**Independent Test**: Run one of each admin action, then inspect `auditLogs`: one record per action, correct names, no content bodies.

### Tests for User Story 10

- [ ] T081 [P] [US10] Write `tests/convex/photographyAudit.test.ts` using `listAudit` from T014: for each action name in data-model.md "Audit entries" (`photography.photograph.create|update|setStatus|setFeatured|remove`, `photography.album.create|update|setStatus|reorder|remove`, `photography.category.seed|create|update|reorder|remove`, `photography.species.create|update|remove`, `photography.tag.create|update|remove`) perform the action once as admin and assert exactly one new `auditLogs` row with the right action, entity type and id, actor, and `changedFields`/details containing field names only; seed a photograph with a description, location label (e.g. "Near 48.8584, 2.2945"), album description, and EXIF values and assert none of that text appears anywhere in any audit row (stringify and search); rejected actions (validation failure, publish without alt text, in-use deletion, unauthorized) leave no new audit row and no content change; an alt-text edit through `api.media.adminUpdateAltText` for a photograph's image writes the Media Management `media.updateAltText` row (FR-051, FR-052, SC-011)

### Implementation for User Story 10

- [ ] T082 [US10] Audit sweep: read every `admin*` mutation in `convex/photographs.ts`, `convex/photoAlbums.ts`, `convex/photoCategories.ts`, `convex/species.ts`, `convex/photoTags.ts` and confirm each (a) calls `requireAdmin` first, (b) calls `writeAudit` exactly once on success, after validation, with the action names in data-model.md, and (c) passes only entity ids, from/to status, and `changedFields` names; fix any gap; no new files (depends on T048, T049, T050, T051, T071, T072, T073, T074, T079)

**Checkpoint**: Every admin change is traceable; quickstart scenario 21.

---

## Phase 13: Polish & Cross-Cutting Concerns

**Purpose**: Documentation, guard tests, and end-to-end validation

- [ ] T083 [P] Update `docs/Data Model and Schema Conventions.md` §5.5 per data-model.md "Documentation updates required": replace `by_status_categoryId`, `by_status_speciesId`, `by_status_featured` with the three widened `..._capturedAt` indexes, add `by_assetId`, `photoCategories.by_slug` / `by_sortOrder`, `species.by_slug` / `by_commonName`, `photoTags.by_slug`; state `exposure.shutter` is seconds and `capturedAt` is an epoch read as UTC; note `species.searchText` is deferred to Milestone 13
- [ ] T084 [P] Add the guard test `tests/convex/photographyGuards.test.ts`: import the five modules and assert every exported public Convex function name either starts with `admin` (and rejects a non-admin caller) or is in an explicit allowlist (`listPublished`, `listFeatured`, `getPublishedBySlug`, `listPublishedFilterOptions`, `listPublishedForSitemap`); and assert the five table definitions in `convex/schema.ts` contain no field named like `latitude`, `longitude`, `lat`, `lng`, `coordinates`, `gps`, or `exif` (SC-012, FR-011)
- [ ] T085 [P] Confirm `components/photography/*` and the three public route folders contain no `border`, `shadow`, `ring` (other than focus rings), `rounded-` greater than 2px on photographs, `blur` placeholder, blue/accent background, or overlay element over an image, and that every caption is below its image in `text-muted-foreground` (Design System §8; FR-019, FR-020, SC-015); fix any violation
- [ ] T086 Accessibility pass on `/photography`, `/photography/photos/[slug]`, `/photography/albums`, `/photography/albums/[slug]`, and the viewer: keyboard-only use, visible focus, accessible names on every control, alt text present on every image, text contrast AA, 320 px width without horizontal scroll, `prefers-reduced-motion` honoured (FR-022, FR-024, SC-014)
- [ ] T087 Confirm `/admin/photography/*` pages are covered by the existing admin `noindex` metadata and that `robots.ts` still disallows `/admin` (FR-027); add nothing if already true
- [ ] T088 Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build`; fix failures (run `npx prettier --write` only on files this feature touched)
- [ ] T089 Run every scenario in `specs/005-photography-portfolio/quickstart.md` (1 to 22) with real photographs and record any deviation; scenarios 13 and 14 (responsive images and viewer) and 22 (design rules) must be checked in a browser

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: depends on Setup; blocks every user story
- **User Stories (Phases 3 to 12)**: all depend on Foundational; see below for the few cross-story touchpoints
- **Polish (Phase 13)**: depends on the stories being complete

### User Story Dependencies

- **US1 (P1)**: after Foundational; no other story required (MVP)
- **US2 (P1)**: after Foundational; reuses `toPublicPhotoCard` from US1 (T020) and `photo-tile` links
- **US3 (P1)**: after US1 (reuses `toPublicPhotoCard`, `GalleryGrid`, `GalleryFilters`)
- **US4 (P1)**: after US1 and US2 (wires the viewer into the tile, grid, and photograph page)
- **US5 (P1)**: after Foundational; independent of the public stories on the backend, but its admin UI needs `MediaPicker` from Media Management (T001)
- **US6 (P1)**: after US5 (extends the form, create page, `adminGet`)
- **US7 (P2)**: after US1 (extends `listPublished`, `listPublishedFilterOptions`, filters, gallery page)
- **US8 (P2)**: after Foundational; album cover-clearing on `adminUpdate` is already in US5 (T049); admin pages can start once US5's form exists for the album-assignment selectors
- **US9 (P2)**: after US5 (extends the list page and form)
- **US10 (P2)**: after all mutations exist (T082 depends on them); tests T081 can be written earlier and fail until the mutations land

### Within Each Story

- Tests are written first and should fail before the implementation
- Convex functions before the components and pages that call them
- Backend `requireAdmin` and audit calls are part of the function task, not a later add-on

### Parallel Opportunities

- Phase 2: T003, T004, T005, T007, T008, T009, T010, T011, T012, T013, T014, T015, T018 are independent files; T006 follows T003; T016 and T017 follow T006
- US1: T023, T024, T025 in parallel after T019 is written; T020 to T022 are sequential in one file
- US2 and US5 backend work can run in parallel by two developers (different function groups), as can US8 reference modules T072 and T073
- Test-writing tasks T034, T046, T059, T063, T068, T069, T070, T078, T081 are in different files from their implementations and can be done up front

---

## Parallel Example: Foundational pure helpers

```text
Task: "Create convex/lib/photoDisplay.ts"          (T007)
Task: "Create lib/photography/format.ts"           (T009)
Task: "Create lib/photography/layout.ts"           (T011)
Task: "Create components/admin/status-badge.tsx"   (T012)
Task: "Add shadcn dialog component"                (T015)
```

## Parallel Example: User Story 1 UI

```text
Task: "Create components/photography/photo-tile.tsx"        (T023)
Task: "Create components/photography/gallery-filters.tsx"   (T024)
Task: "Create components/photography/featured-section.tsx"  (T025)
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Phase 1 and Phase 2
2. Complete Phase 3 (US1)
3. Stop and validate: seed published photographs and check `/photography` signed out; run `npm test`
4. Note that real content needs US5 (admin authoring); until then data is seeded in tests or through the Convex dashboard

### Recommended delivery order

1. Setup and Foundational
2. US1 → US2 (browse and open) → US3 (albums) → US4 (responsive and viewer): the public experience
3. US5 → US6: admin authoring and EXIF correction. Ship US5 early if content is needed before the public viewer is polished; the two groups are independent after Foundational
4. US7 (species filter), US8 (management screens), US9 (featured), US10 (audit sweep)
5. Polish and the full quickstart run

### Parallel team strategy

After Foundational: Developer A takes US1 → US2 → US3 → US4 (public); Developer B takes US5 → US6 → US8 (admin); US7, US9, and US10 follow once their parent stories land.

---

## Notes

- [P] tasks touch different files and have no unfinished dependencies
- The `[Story]` label ties each task to the spec for traceability
- Do not add dependencies: the only new package-level addition is the shadcn `dialog` component (T015)
- Never copy raw EXIF or coordinates onto a photograph, a public response, or an audit entry
- Commit after each task or logical group; keep `.specify/feature.json` pointing at `specs/005-photography-portfolio`
