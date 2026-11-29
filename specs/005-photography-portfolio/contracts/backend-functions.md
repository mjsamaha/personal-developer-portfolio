# Contract: Convex Backend Functions

All `admin*` functions call `requireAdmin(ctx)` first (feature 001) and every mutation calls `writeAudit` (action names in `data-model.md`). Public functions are separate, take no auth, and never read non-published data. "Not found" is always one identical result (`null` / empty), indistinguishable between unknown, draft, review, archived, and deleted. All arguments use `v.*` validators; limits are in `research.md` §16.

Shared public shapes:

```ts
type PublicPhoto = {
  slug: string; title: string; description?: string;
  image: { url: string; width: number; height: number; alt: string };
  collection: { slug: string; name: string };
  species?: { slug: string; commonName: string; scientificName?: string };
  capturedAt?: number; cameraModel?: string; lensModel?: string;
  exposure?: { focalLengthMm?: number; aperture?: number; shutter?: number; iso?: number };
  locationLabel?: string; featured: boolean;
  albums: { slug: string; title: string }[];   // published albums only
  tags: { name: string }[];                    // plain labels, no links
};
type PublicPhotoCard = Pick<PublicPhoto, "slug" | "title" | "image" | "featured" | "collection" | "species" | "capturedAt">;
```

No public shape contains `assetId`, `status`, `tagIds`, `albumIds` (ids), draft/review/archived album data, raw EXIF, uploader, filename, or storage key. `PublicPhotoCard` carries no `albums` or `tags`.

## `convex/photographs.ts`

### Public

| Function | Args | Returns | Behavior |
|---|---|---|---|
| `listPublished` | `paginationOpts`, `collection?: slug`, `species?: slug`, `excludeFeatured?: boolean` | Paginated `PublicPhotoCard` | Reads the matching `status="published"` index (research §3/§4) descending; unknown filter slug → empty page; undated last; `excludeFeatured` (valid only with no filters) reads `by_status_featured_capturedAt` with `featured=false` |
| `listFeatured` | – | `PublicPhotoCard[]` (≤ 24) | `by_status_featured_capturedAt`, `featured=true`, published |
| `getPublishedBySlug` | `slug` | `PublicPhoto \| null` | `by_slug`, then requires `status==="published"`; resolves the asset through `getPublicMedia`, returns `null` if the asset is not usable |
| `listPublishedFilterOptions` | – | `{ collections: {slug,name}[]; species: {slug,commonName,group?}[] }` | Only collections/species with ≥ 1 published photograph (research §7) |
| `listPublishedForSitemap` | – | `{ slug, updatedAt }[]` | Published only |

### Admin

| Function | Args | Behavior |
|---|---|---|
| `adminList` | `paginationOpts`, `status?`, `categoryId?`, `featured?` | All statuses; each row includes status, collection name, thumbnail URL, `missingAltText` flag |
| `adminGet` | `id` | Full record incl. curated values, asset summary (url, dimensions, alt text), and the extracted EXIF values for the "reset to extracted" UI |
| `adminGetExifDefaults` | `assetId` | Curated defaults from `convex/lib/photoDisplay.ts` over `mediaAssets.exif` (research §8); rejects non-ready or non-image assets |
| `adminCreate` | `assetId`, `title`, `slug?`, `categoryId`, `description?`, `speciesId?`, `albumIds?`, `tagIds?`, `capturedAt?`, `cameraModel?`, `lensModel?`, `exposure?`, `locationLabel?`, `featured?` | Validates everything; asset must be a ready image and unused (`by_assetId`); slug via `by_slug`; starts as `draft`; featured limit enforced |
| `adminUpdate` | `id`, same editable fields (never `assetId`) | Partial update, same validation, sets `updatedAt`; when `albumIds` changes, clears `coverPhotographId` on albums the photograph left |
| `adminSetFeatured` | `id`, `featured` | Rejects the 25th featured photograph |
| `adminSetStatus` | `id`, `status` | Publish gating per `data-model.md`; the rejection lists what is missing (title, collection, asset, alt text) |
| `adminRemove` | `id`, `confirmDelete?` | Archive when `publishedAt` is set; delete only when never published and `confirmDelete`; clears album covers pointing at it |

Alt text is edited with the existing `api.media.adminUpdateAltText`; this module adds no alt-text function.

Registered with `convex/lib/mediaUsage.ts`: provider `{ contentType: "Photograph", find(assetId) }` using `by_assetId`, returning `{ id, title, status, adminHref: "/admin/photography/<id>" }`.

## `convex/photoAlbums.ts`

Album membership is owned by the photograph (`albumIds`); albums have no function that edits membership.

### Public

| Function | Args | Returns | Behavior |
|---|---|---|---|
| `listPublished` | – | `{ slug, title, description?, cover: PublicPhoto["image"] \| null, photoCount }[]` | Published albums with ≥ 1 published photograph, via `by_status_sortOrder`; cover rule in `data-model.md`; `photoCount` counts published members |
| `getPublishedBySlug` | `slug`, `collection?: slug`, `offset`, `limit ≤ 24` | `{ slug, title, description?, photos: PublicPhotoCard[], total, hasMore } \| null` | `null` if not published or without a published member; members newest first; optional collection filter |
| `listPublishedForSitemap` | – | `{ slug, updatedAt }[]` | Published, non-empty albums |

### Admin

| Function | Args | Behavior |
|---|---|---|
| `adminList` | `status?` | All albums with status and member counts (all / published) |
| `adminGet` | `id` | Record plus member photographs (all statuses) with status badges |
| `adminCreate` / `adminUpdate` | `title`, `slug?`, `description?`, `coverPhotographId?` | Cover must be a member of the album; slug via `by_slug` |
| `adminSetStatus` | `id`, `status` | Title required to publish; stamps `publishedAt` once |
| `adminReorder` | `id`, `direction` | Swap with neighbour via shared `ordering.ts` |
| `adminRemove` | `id`, `confirmDelete?` | Archive when published before; delete never-published with `confirmDelete`, stripping the id from every `albumIds` |

## `convex/photoCategories.ts`

Admin only (collections are public only through photographs).

| Function | Args | Behavior |
|---|---|---|
| `adminEnsureSeeded` | – | Idempotent; inserts missing seeded collections; audits only if it inserted |
| `adminList` | – | All collections with in-use flag |
| `adminCreate` / `adminUpdate` | `name`, `slug?` | Slug via `by_slug` |
| `adminReorder` | `id`, `direction` | Shared ordering helper |
| `adminRemove` | `id` | Refused with a clear message when any photograph uses it |

## `convex/species.ts`

| Function | Args | Behavior |
|---|---|---|
| `adminList` | `query?: string` | Ordered by `commonName` (in-code `includes` filter, personal-scale list), with in-use flag |
| `adminCreate` / `adminUpdate` | `commonName`, `scientificName?`, `group?`, `slug?` | Slug via `by_slug` |
| `adminRemove` | `id` | Refused when in use |

Species data is public only embedded in published photographs and the filter options.

## `convex/photoTags.ts`

| Function | Args | Behavior |
|---|---|---|
| `adminList` | – | All tags with in-use flag |
| `adminCreate` / `adminUpdate` | `name`, `slug?` | Slug via `by_slug` |
| `adminRemove` | `id` | Refused when any photograph's `tagIds` contains it |

## `convex/lib/photoDisplay.ts` (pure, unit-tested)

| Function | Behavior |
|---|---|
| `deriveCuratedDefaults(exif)` | Maps raw EXIF to curated values per `research.md` §8; never throws; omits unusable values |
| `validateExposure(exposure)` | Returns field errors for ranges and finiteness |
| `isCapturedAtAllowed(ms, now)` | `ms <= now + 24h` |

`lib/photography/format.ts` (UI side): `formatShutter`, `parseShutter`, `formatExposureLine`, `formatCapturedDate` (UTC, date only).

## Behaviors mapped to automated tests

| Behavior | Test file |
|---|---|
| Every `admin*` function rejects unauthenticated and non-admin callers | each module test |
| Public queries return only published photographs; identical `null` for non-published/unknown | `photographs.test.ts` |
| No `assetId`, status, EXIF, uploader, filename in public shapes | `photographs.test.ts` |
| Publish requires alt text, ready asset, title, collection; `publishedAt` stamped once | `photographs.test.ts` |
| One photograph per asset; asset immutable | `photographs.test.ts` |
| Capture-date order with undated last; collection, species, combined filters | `photographs.test.ts` |
| Filter options exclude unpublished-only species and collections | `photographs.test.ts` |
| Featured limit and featured/non-featured split | `photographs.test.ts` |
| Album visibility (unpublished, empty), published-only members, cover fallback and clearing | `photoAlbums.test.ts` |
| Delete rules (draft only; archive when published before) and album-membership cleanup | `photographs.test.ts`, `photoAlbums.test.ts` |
| In-use refusal for collection, species, tag | respective tests |
| Seed is idempotent and audits only when it inserts | `photoCategories.test.ts` |
| Audit written for every admin mutation, without content bodies | each module test |
| EXIF mapping and exposure validation | `photoDisplay.test.ts` |
| Shutter parse/format | `photographyFormat.test.ts` |
