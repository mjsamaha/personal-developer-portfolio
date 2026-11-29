# Research: Photography Portfolio

## 1. Dependency sequencing with Media Management (Milestone 06)

- **Decision**: Design against the Media Management plan (`specs/004-media-management/`), which is the dependency, and reuse its shared building blocks instead of adding anything of our own:
  - `getPublicMedia` / `buildMediaUrl` (public-safe URL, dimensions, alt text only) for every public image.
  - `requireReadyAsset` and `findImagesMissingAltText` for the create and publish checks.
  - The usage registry (`convex/lib/mediaUsage.ts`): this feature registers one `Photograph` provider backed by `photographs.by_assetId`, so the library shows "used by photograph" and refuses to delete an image that backs one.
  - The `MediaPicker` upload-or-choose component for the admin create flow.
  - The existing `api.media.adminUpdateAltText` mutation for alt-text edits on the photograph edit page.
  Tasks that touch `mediaAssets` are blocked until Media Management ships; schema, validation, slugs, collections/species/tags/albums, and the public page shells can proceed first.
- **Rationale**: Spec Assumptions state Media Management is delivered first. Calling the one existing alt-text mutation from the photograph page satisfies "alt text editable on both screens, audited either way" with zero duplicated backend logic (constitution V: no second way to do something).
- **Alternatives**: A photography-specific alt-text mutation (rejected: duplicates validation and audit, and the two paths could drift); copying alt text onto `photographs` (rejected: goes stale; Data Model §5.6 makes `mediaAssets` the single source).

## 2. One image per photograph

- **Decision**: `photographs.assetId` is unique across the table, enforced in `adminCreate` through a new `by_assetId` index (a lookup that either finds the existing photograph, or not). The same index serves as the media usage provider's lookup. The asset is not changeable after creation; replacing the file means archiving/deleting the photograph and creating a new one.
- **Rationale**: Clarification 2026-11-16 (one photograph per image). Gives each photograph its own alt text, and gives "where is this used" an unambiguous single answer.
- **Alternatives**: Allowing `assetId` edits (rejected: re-running EXIF prefill, alt-text, and usage-release rules on every edit adds surface for little value at this scale).

## 3. Index design for ordering and filtering

- **Decision**: Data Model §5.5 lists `by_status_capturedAt`, `by_status_categoryId`, `by_status_speciesId`, `by_status_featured`. None of the last three can return photographs in capture-date order, which FR-007 requires. Extend them by appending `capturedAt`:

  | Index | Fields | Used by |
  |---|---|---|
  | `by_slug` | `slug` | Slug uniqueness, public detail lookup |
  | `by_assetId` | `assetId` | One-photograph-per-image check, media usage provider |
  | `by_status_capturedAt` | `status`, `capturedAt` | Unfiltered gallery listing, album and sitemap reads |
  | `by_status_categoryId_capturedAt` | `status`, `categoryId`, `capturedAt` | Collection filter, "is this collection in use" check |
  | `by_status_speciesId_capturedAt` | `status`, `speciesId`, `capturedAt` | Species filter, "is this species in use" check |
  | `by_status_featured_capturedAt` | `status`, `featured`, `capturedAt` | Featured section, non-featured grid, featured-limit count |

  All listings read these indexes with `.order("desc")`. In Convex an absent (`undefined`) optional value sorts before every number, so descending order places photographs without a capture date last, exactly as FR-007 requires. Convex appends `_creationTime` to every index, so ties break consistently without a stored tiebreaker.
- **Rationale**: Appending a trailing field to an existing documented index is a widening change (no backfill) and keeps every listing on an index with no in-code sorting (constitution IV). Data Model §5.5 must be updated in the same change (tasks.md item), as Media Management did for §5.6.
- **Alternatives**: Keep the documented indexes and sort in code (rejected: breaks `.paginate()` and violates "do not scan and filter in code"); add `sortOrder` to photographs (rejected: the data model deliberately has no manual photograph ordering).

## 4. Species and collection combined, and the "in use" checks

- **Decision**: A species-only or collection-only filter uses its dedicated index. The combined species + collection filter reads `by_status_speciesId_capturedAt` and applies `.filter(q => q.eq(q.field("categoryId"), id))`, which Convex evaluates while paginating. "Is this collection/species in use" runs one `.first()` lookup per `status` value (four lookups) on the same indexes. "Is this tag in use" cannot use an index (`tagIds` is an array), so it reads the photographs table once in the admin mutation (see §5 for the bound).
- **Rationale**: No extra combined index is needed because a species' published photographs are a very small set. Four point lookups per check is the pattern Project Showcase chose for categories.
- **Alternatives**: A combined `status/speciesId/categoryId/capturedAt` index (rejected: a "just in case" index for a case the small result set does not need); a usage counter field on reference rows (rejected: premature, and can drift).

## 5. Album membership via `albumIds` (no link table) and its bound

- **Decision**: Keep the documented design (Data Model §5.5, "no link table"). Convex filter expressions cannot test array membership, so the album page, album list, album deletion, and the tag in-use check read the (admin-curated, personal-scale) photographs set and test `albumIds.includes(...)` / `tagIds.includes(...)` in code:
  - Public album page: read published photographs once via `by_status_capturedAt` (newest first), keep those in the album (and, optionally, the chosen collection), then page with an `offset`/`limit` pair rather than a Convex cursor.
  - Public album list: one pass over published photographs builds a map of albumId → newest published photograph (and membership), from which each published album's cover and "has at least one published photograph" are decided (cover = chosen cover if it is itself a published photograph in the album, otherwise the newest).
  - Admin album deletion and tag in-use check: one pass over all photographs.
  - **Bound**: all of these are safe up to roughly 5,000 photographs (well inside Convex's per-function read limits for documents of ~1 KB). The photograph list reads 3 fields' worth of data per row; larger sites should introduce an `albumPhotos` link table. This is recorded as the documented revisit trigger, not built now.
- **Rationale**: Matches the data model's recorded recommendation (Key decision 2) and Project Showcase's precedent for ID arrays (research §5 there). The same in-code membership test is the only non-indexed filtering; the primary access (published status, capture order) is always index-driven.
- **Alternatives**: `albumPhotos` link table now (rejected for now: the data model's recommended default says no, and it would add manual-order semantics and a second source of truth the spec does not ask for); denormalized album counts (rejected: drift risk).

## 6. Gallery composition: featured section and the grid

- **Decision**: With no filter active, the page shows a **Featured** section (published, `featured = true`, via `by_status_featured_capturedAt`) followed by the rest of the gallery (`featured = false` on the same index, paginated). With a collection and/or species filter active, the page shows one flat grid of all matching published photographs (featured and not), with no featured section. At most 24 photographs can be featured in total (counted across statuses; `adminSetFeatured` rejects the 25th with a clear message), so the featured section is always a small, fully displayed set and no featured photograph can be cut off by the unfiltered grid excluding them.
- **Rationale**: FR-005 says the featured section comes "before the rest". Excluding featured photographs from the grid below avoids showing the same image twice; showing them in the flat filtered grid keeps filter results exact (SC-003). The limit is a documented value the spec deferred to planning.
- **Alternatives**: Duplicating featured photographs in the grid (rejected: repeats the same image back-to-back); no limit (rejected: an unbounded featured set breaks the invariant above).

## 7. Filter options

- **Decision**: `listPublishedFilterOptions` returns (a) every collection (sorted by `sortOrder`, in code over the tiny table) that has at least one published photograph, found with `by_status_categoryId_capturedAt` `.first()`, and (b) every species that has at least one published photograph, found with `by_status_speciesId_capturedAt` `.first()`, ordered by group then common name. Each option is `{ slug, name }` (species also `group?`).
- **Rationale**: FR-006 / FR-014 require that unpublished-only collections or species are never revealed. One indexed lookup per reference row is cheap (a handful of collections, tens to low hundreds of species).
- **Alternatives**: Deriving options by scanning published photographs (rejected: reads far more than the options need).

## 8. Curated display values and EXIF mapping

- **Decision**: `convex/lib/photoDisplay.ts` (pure, unit tested) turns the raw EXIF record on `mediaAssets.exif` into default curated values, used by `adminGetExifDefaults` when the create form opens and by the "reset to extracted" button on the edit form. Mapping (keys as written by exifr, then sanitized by Media Management):

  | Curated field | Source | Rule |
  |---|---|---|
  | `cameraModel` | `Model`, `Make` | Use `Model`; prefix the first word of `Make` unless `Model` already starts with it (case-insensitive), so "Canon EOS R5" stays "Canon EOS R5" and a bare "Z 9" from "NIKON CORPORATION" becomes "NIKON Z 9". Trim, ≤ 120 chars |
  | `lensModel` | `LensModel` | Trim, ≤ 120 chars; empty if absent |
  | `capturedAt` | `DateTimeOriginal`, else `CreateDate` | ISO string → epoch milliseconds, treating the clock reading as UTC (no timezone shifting) |
  | `exposure.focalLengthMm` | `FocalLength` | Positive number |
  | `exposure.aperture` | `FNumber` | Positive number |
  | `exposure.shutter` | `ExposureTime` | Positive number of **seconds** |
  | `exposure.iso` | `ISO` | Positive integer |

  Values that are absent, non-numeric, non-positive, or implausible are left unset with no error (FR-039, Edge Cases). `capturedAt` is stored as milliseconds and shown as a date only, formatted in UTC; EXIF carries no timezone, so UTC formatting guarantees the date the admin sees and the date visitors see cannot differ by browser or server time zone. The admin edits `capturedAt` with a date input (day precision); a changed date is stored as that day's UTC midnight, an unchanged value keeps its original timestamp so same-day ordering is preserved. `adminCreate`/`adminUpdate` reject a `capturedAt` more than 24 hours after "now" (FR validation: not in the future, allowing a time-zone margin).
- **Types**: Data Model §5.5 names `exposure.shutter` without a type. Decision: number of seconds, rendered "1/1000 s" for values under one second and "2 s" for one second or more by `lib/photography/format.ts` (the one place that formats exposure values for the UI). The admin form accepts `1/1000`, `0.5`, or `2s` and converts to seconds; anything else is a field-level error.
- **Rationale**: Corrected values are the only public values (FR-010, FR-040); the raw record is never copied or edited. UTC wall-clock avoids a class of "off by one day" bugs that appear when a naive EXIF time is interpreted in different zones.
- **Alternatives**: Storing the shutter as free text (rejected: cannot validate or sort, FR-038); storing `capturedAt` as an ISO string (rejected: Data Model indexes it for ordering, numbers sort and index natively).

## 9. Collections seed

- **Decision**: `photoCategories` holds exactly four rows after first use: Bird Photography, Wildlife, Nature, General Photography (slugs `bird-photography`, `wildlife`, `nature`, `general-photography`; sort order 1–4). Seeding is `adminEnsureSeeded`, an idempotent admin mutation called whenever the admin opens a screen that needs collections (the photograph form, and the collections page): it inserts any of the four whose slug is missing and writes one audit record only when it inserted something. Because Convex deployments are separate per environment, each (dev, preview, production) seeds itself the first time the admin uses the feature.
- **Rationale**: FR-042 requires the collections to be present "when the feature is first used", and the repository has no migration or seed runner to hook into. An idempotent admin mutation needs no new tooling and is trivially testable.
- **Alternatives**: A one-off `npx convex run` seed (rejected: easy to forget per environment, and public pages would depend on a manual operations step); lazily inserting inside a query (rejected: queries cannot write).

## 10. Responsive images and the gallery layout

- **Decision**: Every public image is rendered with `next/image` (existing Tech Stack requirement), using the width/height stored on the asset, an accurate `sizes` string per surface, and `className` that reserves the aspect ratio so nothing shifts:

  | Surface | `sizes` | Notes |
  |---|---|---|
  | Gallery tile | `(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw` | optimizer serves a small width variant, never the master |
  | Featured section | same as gallery, larger first tile gets `preload` | only the first one or two tiles on the page are `preload`/eager; the rest lazy |
  | Photograph page | `(min-width: 1280px) 960px, 100vw` | |
  | Viewer (fit view) | `100vw` | largest optimizer width the device supports |
  | Viewer (zoomed) | n/a | plain `<img>` of the master URL (`unoptimized`), requested only when the visitor zooms |

  The gallery uses a justified-rows layout built with CSS only (each tile sets `flex-grow` and `flex-basis` from its width/height ratio, plus an aspect-ratio box and a trailing flex filler so the final row is not stretched). It needs no client JavaScript or measuring pass, renders on the server, keeps capture-date order (unlike CSS columns, which reorder items), keeps original ratios, and has no layout shift. Placeholders are the tile's `--card` background behind the aspect-ratio box (no `blur` placeholder, which would introduce colored data URLs).
  `next.config.ts` receives the media hostname in `images.remotePatterns` from Media Management; this feature adds no config of its own.
- **Rationale**: `next/image` with `sizes` generates a width-appropriate `srcset`, so a phone never receives the 3000–4000 px master for the grid (FR-018, SC-004). Design System §8 asks for a justified or masonry grid with original ratios and neutral placeholders; the CSS technique meets that with the least moving parts.
- **Risk (accepted, documented)**: Each distinct (image, width) pair counts against Vercel Hobby's image-optimization quota. The accurate `sizes` strings above, lazy loading, and a bounded first page of 24 keep this modest. The Tech Stack already names the escape hatch (move resizing to Cloudflare's tooling in front of R2) and the Engineering Principles say not to build it until a quota is actually hit, so it is out of scope.
- **Alternatives**: Masonry with JavaScript measurement (rejected: layout shift and hydration cost); CSS columns (rejected: reading order runs down columns, not by date); a custom resize pipeline (rejected: out of scope per Engineering Principles §2).

## 11. Full-screen viewer

- **Decision**: One client component, `components/photography/viewer/photo-viewer.tsx`, built on a shadcn `dialog` component (added via the shadcn CLI, backed by `@base-ui/react`, already a dependency) for focus trapping, Escape handling, scroll lock, and correct dialog semantics. No gallery or zoom library is added. Behavior:
  - Opens from a gallery tile "view full screen" control or the photograph page image control; the viewer receives the ordered list of items currently loaded plus the starting index, so next/previous move through the set being browsed and only ever reach published photographs (the list comes from public queries). On a single photograph page the set has one item and previous/next are not rendered.
  - Fit view uses `next/image` at `sizes="100vw"`. A Zoom control (and double-click/tap) switches to the master URL at natural pixel size inside a scrollable container; drag/pointer-pan and arrow keys pan; Zoom again returns to fit. A photograph smaller than the viewport is never upscaled.
  - Navigation: previous/next buttons, left/right arrow keys, and a horizontal swipe (pointer events, ignored while zoomed). Escape and a Close button close it and focus returns to the element that opened it.
  - Styling: `--background` (or marginally darker) backdrop, neutral controls, the accent token only on the active control, title and caption available in muted text below the image area, never over it; transitions use `motion-safe:` utilities only.
- **Rationale**: Meets FR-022/FR-023 without a new dependency (constitution V). Loading the master only on zoom satisfies "high resolution only when the visitor asks", and the unoptimized master avoids spending optimizer quota on a one-off full-size view.
- **Alternatives**: `yet-another-react-lightbox` or similar (rejected: new dependency, own styling, harder to guarantee "no overlay/colored chrome"); native `<dialog>` (rejected: the repo's shadcn/base-ui dialog already gives consistent focus and a11y behavior).

## 12. Public rendering and progressive loading under Cache Components

- **Decision**: Same model as Project Showcase (`specs/003-project-showcase/research.md` §2), not the legacy `revalidate` export:
  - `/photography/photos/[slug]` and `/photography/albums/[slug]` (the latter reads a `collection` search param, so it follows the list rule) read data in functions marked `'use cache'` keyed by slug with `cacheLife({ stale: 30, revalidate: 30, expire: 300 })`.
  - `/photography` and `/photography/albums/[slug]` read `searchParams` (collection, species), so their data functions use `'use cache: private'` with the same `cacheLife` and `cacheTag("photography-gallery")`, with the filtered body behind `<Suspense>` so the static shell prerenders.
  - The server renders the first page (24 items) of any list. A small client island (`gallery-grid.tsx`) owns "Load more": it calls the public paginated query through the existing Convex client (`useConvex().query(...)`, one-shot, non-reactive) with the returned cursor (gallery) or `offset` (album), appends the results, and hands the full loaded list to the viewer. The button is a real `<button>` plus an `IntersectionObserver` trigger; without JavaScript the first page and every link still work (FR-025).
- **Rationale**: Published edits become visible within about a minute (SC-006) without an on-demand revalidation path, because admin writes go through the Convex client, not a Next.js action (identical to feature 003's rationale). Server-rendering the first page gives fast, crawlable content; client paging keeps the gallery usable as it grows (FR-017).
- **Alternatives**: `usePaginatedQuery` for the whole gallery (rejected: client-only rendering of the main content, no server HTML); `?page=` links as the only paging (rejected: breaks the viewer's loaded set and feels slow); infinite loading with no button (rejected: not keyboard/assistive-tech friendly).

## 13. Plain-text content, not Markdown

- **Decision**: Photograph descriptions, album descriptions, location labels, and captions are stored and rendered as plain text; line breaks are kept with `whitespace-pre-line`. No Markdown renderer is involved.
- **Rationale**: Data Model §5.5 does not mark photograph or album descriptions as Markdown (unlike projects, articles, documentation), the spec requires text to be inert (FR-012), and React's default text escaping gives that with no sanitizer.
- **Alternatives**: Markdown descriptions (rejected: not in the data model, extra dependency surface, no requirement).

## 14. Publish gating and lifecycle

- **Decision**: `adminSetStatus(..., "published")` for a photograph requires: non-empty title, an existing collection, an asset that `requireReadyAsset` accepts (ready, kind image), and alt text present (`findImagesMissingAltText([assetId])` empty). The rejection lists what is missing. Moving to `draft`, `review`, or `archived` is always allowed. The first transition to `published` stamps `publishedAt` and never clears it. Albums use the same lifecycle and require only a title. `adminRemove` archives anything with a `publishedAt` and permanently deletes (only with `confirmDelete`) a never-published draft; a deleted photograph clears any album cover that pointed to it and releases its asset by virtue of the usage provider reading the table.
- **Rationale**: FR-031 to FR-036, FR-047, and Data Model §4 (archive is the soft delete; hard delete drafts only).
- **Alternatives**: Blocking `review` the same way as `published` (rejected: "review" is a non-public label and the admin should be able to park incomplete work there).

## 15. Slugs, validators, and shared helpers

- **Decision**: Reuse `convex/lib/slugs.ts` (`slugify`, `isValidSlug`) and `convex/lib/ordering.ts` (append-at-end, swap-with-neighbour) and the shared `components/admin/status-badge.tsx` and `components/admin/reorder-buttons.tsx`, all introduced by features 002/003; whichever feature is implemented first adds them, and this feature must not add a second copy. Photograph, album, collection, species, and tag slugs follow the same rule as projects: proposed from the title/name with `slugify`, editable before first save, checked against the table's `by_slug` index in the same transaction, never changed automatically. Photograph and album slugs live in separate tables, so they may overlap; the public paths (`/photos/`, `/albums/`) keep them apart.
- **Rationale**: Constitution V/IV (one shared helper, slug uniqueness enforced in the mutation).
- **Alternatives**: Per-module slug helpers (rejected: second pattern).

## 16. Limits

| Field | Limit |
|---|---|
| `photographs.title` | 1–160 chars |
| `photographs.slug` | 1–96 chars, lowercase hyphenated ASCII |
| `photographs.description` | ≤ 2,000 chars (plain text) |
| `photographs.locationLabel` | ≤ 120 chars |
| `photographs.cameraModel` / `lensModel` | ≤ 120 chars each |
| `exposure.focalLengthMm` | > 0 and ≤ 3,000 |
| `exposure.aperture` | ≥ 0.5 and ≤ 128 |
| `exposure.shutter` | ≥ 0.000001 s and ≤ 3,600 s |
| `exposure.iso` | integer, ≥ 1 and ≤ 4,000,000 |
| `photographs.albumIds` | ≤ 20 |
| `photographs.tagIds` | ≤ 20 |
| featured photographs overall | ≤ 24 |
| `photoAlbums.title` | 1–160 chars |
| `photoAlbums.description` | ≤ 1,000 chars |
| `photoCategories.name`, `photoTags.name` | 1–60 chars (tags may be shorter in UI, same backend limit) |
| `species.commonName` | 1–100 chars |
| `species.scientificName` | ≤ 120 chars |
| `species.group` | ≤ 60 chars |
| gallery page size / album page size / admin list page size | 24 / 24 / 25 |

- **Rationale**: Bounds make FR-038 / SC-013 testable and keep documents small; values follow the precedent of features 002 and 003 and are enforced in mutations (Convex validators cannot express length/range) and mirrored in the admin form.

## 17. Sitemap and metadata

- **Decision**: Public pages use `generateMetadata` built only from published content (title, and a description from the photograph's or album's own text, or a neutral sentence when absent). Each of `photographs` and `photoAlbums` exposes a small public `listPublishedForSitemap` query (`{ slug, updatedAt }` for published rows). The site's sitemap file (Milestone 17: "generated sitemap and robots file") consumes them; this feature does not create `app/sitemap.ts` because no module has yet and the sitemap shape (one file, many modules) belongs to that milestone.
- **Rationale**: FR-026 asks that published photographs and albums be included in the generated list once it exists; providing the data source now keeps that a one-line addition later. This matches how feature 003 treated the sitemap.
- **Alternatives**: Creating `app/sitemap.ts` here with only photography entries (rejected: it would be rewritten by the module that owns it and by every module before it).

## 18. Admin editing experience

- **Decision**: `new` starts from the `MediaPicker` (upload or choose a ready image) and then shows the form pre-filled from `adminGetExifDefaults({ assetId })`; on save `adminCreate` receives the final curated values. The edit page shows a preview of the image, an alt-text field wired to `api.media.adminUpdateAltText` (blocking publish with a visible reason until filled), the curated fields with a "reset to extracted" action next to the extracted values, and selectors for collection, species, albums (including drafts), and tags. The image itself cannot be changed. A published photograph whose image later lost its alt text is flagged in the admin list with text ("Alt text missing").
- **Rationale**: Keeps the upload → describe → correct → publish flow on one page (spec User Stories 5 and 6) with only read access to Media Management beyond the one alt-text call.

## 19. Testing

- **Decision**: Extend Vitest + `convex-test`: `tests/convex/photographs.test.ts`, `photoAlbums.test.ts`, `photoCategories.test.ts`, `species.test.ts`, `photoTags.test.ts`; pure unit tests `tests/convex/photoDisplay.test.ts` (EXIF mapping and exposure validation) and `tests/lib/photographyFormat.test.ts` (formatting, shutter parsing). Cover: non-admin rejection for every `admin*` function; published-only public reads and identical `null` for draft/review/archived/deleted/unknown slugs; albums hidden when not published or empty; images never returned for unpublished photographs; alt-text and one-image-per-photograph rules; publish gating; in-use refusal for collection/species/tag; album cover clearing; featured limit; capture-date ordering with undated photographs last; filter options exclude unpublished-only species; no EXIF/GPS/uploader/filename in public shapes; audit records have no content bodies. Viewer and gallery layout get manual scenarios in `quickstart.md` (Playwright arrives at Milestone 14).
- **Rationale**: Constitution VII (authorization and published-only rules must be automated).

## 20. Deferred or out of scope

- **Species search text and search index**: not added now; introduced at Milestone 13 (Data Model §7), as feature 003 did for projects.
- **Tag filtering, photograph search, manual photograph ordering, album-specific ordering, RAW support, image resizing pipeline, social share images**: not built here (spec FR-053 to FR-055; share images belong to Milestone 17).
- **Package manager / tooling**: unchanged (npm; ESLint, Prettier check, `tsc --noEmit`, Vitest, `next build`). No new runtime dependency; one new shadcn component (`dialog`).
