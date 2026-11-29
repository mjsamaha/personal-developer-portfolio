# Data Model: Photography Portfolio

Source of truth for names is `docs/Data Model and Schema Conventions.md` §5.5 (photography) and §5.6 (`mediaAssets`). This document records the concrete shapes, the index changes, and the rules this feature adds. All tables extend `convex/schema.ts`; `_id` and `_creationTime` are implicit. Shared validators (`status`) already live in `convex/lib/validators.ts`.

## Entities

### `photoCategories` (collections)

Reference table, no `status`. Seeded with four rows (research §9).

| Field | Type | Notes |
|---|---|---|
| `name` | `string` | 1–60 chars, unique by slug |
| `slug` | `string` | `by_slug` |
| `sortOrder` | `number` | Display order of collections (seed: 1–4) |

Indexes: `by_slug (slug)`, `by_sortOrder (sortOrder)`.
Rules: names/slugs editable by the admin; **cannot be deleted while any photograph (any status) uses it** (four `.first()` lookups on `photographs.by_status_categoryId_capturedAt`); the four seeded collections are not special-cased, they simply start in use only once photographs exist.

### `photoTags`

Reference table, no `status`.

| Field | Type | Notes |
|---|---|---|
| `name` | `string` | 1–60 chars |
| `slug` | `string` | `by_slug` |

Indexes: `by_slug (slug)`.
Rules: delete refused while any photograph's `tagIds` contains it (research §5 scan). Tags are shown on a published photograph's page as plain text labels (spec FR-009); there is no public tag page, link, or filter (spec FR-053).

### `species`

Reference table, no `status`.

| Field | Type | Notes |
|---|---|---|
| `commonName` | `string` | 1–100 chars |
| `scientificName` | `string?` | ≤ 120 chars, optional |
| `slug` | `string` | `by_slug` |
| `group` | `string?` | ≤ 60 chars (e.g. "Raptors"); optional |

Indexes: `by_slug (slug)`, `by_commonName (commonName)` (admin list and filter-option ordering).
Deferred: `searchText` and `search_species` search index (Data Model §5.5 / §7) arrive with Milestone 13; adding an optional field and a search index later is a widening change (research §20).
Rules: delete refused while any photograph (any status) references it.

### `photoAlbums`

Has `status` (`draft | review | published | archived`).

| Field | Type | Notes |
|---|---|---|
| `slug` | `string` | `by_slug` |
| `title` | `string` | 1–160 chars |
| `description` | `string?` | ≤ 1,000 chars, plain text |
| `coverPhotographId` | `Id<"photographs">?` | Admin-chosen cover; must belong to the album when set |
| `sortOrder` | `number` | Position among albums |
| `status` | `status` | |
| `publishedAt` | `number?` | Stamped on first publish, never cleared |
| `updatedAt` | `number` | |

Indexes: `by_slug (slug)`, `by_status_sortOrder (status, sortOrder)`.
Rules:
- Published albums show only **published** member photographs; an album with zero published photographs is hidden publicly (spec FR-014/FR-020).
- Public cover = `coverPhotographId` if it is a published member, otherwise the newest published member (research §5).
- Deleting an album (never-published draft only, `confirmDelete`) removes the album id from every photograph's `albumIds`; archiving does not touch memberships.
- `coverPhotographId` is cleared when that photograph is removed from the album or permanently deleted.

### `photographs`

Has `status`.

| Field | Type | Notes |
|---|---|---|
| `slug` | `string` | `by_slug` |
| `title` | `string` | 1–160 chars |
| `description` | `string?` | ≤ 2,000 chars, plain text |
| `assetId` | `Id<"mediaAssets">` | Unique across photographs; immutable after create |
| `categoryId` | `Id<"photoCategories">` | Required |
| `albumIds` | `Id<"photoAlbums">[]` | ≤ 20, no duplicates; may include draft/archived albums |
| `speciesId` | `Id<"species">?` | Optional |
| `tagIds` | `Id<"photoTags">[]` | ≤ 20, no duplicates |
| `capturedAt` | `number?` | Epoch ms; wall-clock read as UTC; not > now + 24 h |
| `cameraModel` | `string?` | ≤ 120 chars; curated display value |
| `lensModel` | `string?` | ≤ 120 chars; curated display value |
| `exposure` | `{ focalLengthMm?: number, aperture?: number, shutter?: number, iso?: number }?` | Curated; shutter in seconds; ranges in research §16 |
| `locationLabel` | `string?` | ≤ 120 chars, free text. **No coordinates field exists** |
| `featured` | `boolean` | At most 24 featured photographs overall |
| `status` | `status` | |
| `publishedAt` | `number?` | Stamped on first publish, never cleared |
| `updatedAt` | `number` | |

Indexes (changes from Data Model §5.5 marked ▲; research §3):

| Index | Fields | Notes |
|---|---|---|
| `by_slug` | `slug` | |
| `by_assetId` | `assetId` | ▲ new |
| `by_status_capturedAt` | `status`, `capturedAt` | |
| `by_status_categoryId_capturedAt` | `status`, `categoryId`, `capturedAt` | ▲ widened from `by_status_categoryId` |
| `by_status_speciesId_capturedAt` | `status`, `speciesId`, `capturedAt` | ▲ widened from `by_status_speciesId` |
| `by_status_featured_capturedAt` | `status`, `featured`, `capturedAt` | ▲ widened from `by_status_featured` |

### Relationship to `mediaAssets` (read-only here)

`mediaAssets` is owned by Media Management. This feature reads `state`, `kind`, `width`, `height`, `altText`, `exif` (admin-only EXIF prefill) and builds public URLs via `getPublicMedia`/`buildMediaUrl`. It never writes `mediaAssets` except through `api.media.adminUpdateAltText`. The raw `exif` is never copied onto `photographs` or returned by any public function.

## Relationships

```text
photoCategories 1 ──< photographs >── 0..1 species
photographs  >──< photoAlbums   (photographs.albumIds[], no link table)
photographs  >──< photoTags     (photographs.tagIds[], no link table)
photographs  1 ──1 mediaAssets  (assetId, unique)
photoAlbums  0..1 ──> photographs  (coverPhotographId)
```

## Visibility rules

| Surface | Rule |
|---|---|
| Photograph | Public only when `status = "published"`; every public photograph query reads a `status`-prefixed index with `"published"` |
| Image bytes/URL | Returned only inside a published photograph's response; never for draft/review/archived |
| Album | Public only when `status = "published"` **and** it has ≥ 1 published photograph; its photograph list contains only published photographs |
| Collection / species | Never exposed alone; appear in public responses/filter options only through a published photograph |
| Tags | Only as name labels on a published photograph's page; never as a list, page, or filter |
| Albums on a photograph | Only published albums (slug, title) appear on a published photograph's page |
| EXIF raw record, uploader, filename, storage key | Never public |

## State transitions

`photographs` and `photoAlbums` use `draft → review → published → archived`, with the same transitions as other modules (any status can move to any other via `adminSetStatus`; Data Model §4). Additional rules:

| Transition | Photograph | Album |
|---|---|---|
| → `published` (first time) | Title present; collection exists; asset `ready` and kind image; alt text present on the asset. Stamps `publishedAt` | Title present. Stamps `publishedAt` |
| → `published` (again) | Same checks; `publishedAt` unchanged | Same |
| → `draft` / `review` / `archived` | Always allowed | Always allowed |
| Delete | Only if `publishedAt` is unset and `confirmDelete`; also clears album covers pointing at it | Only if `publishedAt` is unset and `confirmDelete`; removes id from photographs' `albumIds` |

## Validation summary

Enforced in mutations (and mirrored in forms): lengths and ranges from research §16; slug format and per-table uniqueness via `by_slug` in the same transaction; `assetId` unique via `by_assetId`; `capturedAt` not more than 24 h in the future; `albumIds`/`tagIds` de-duplicated, existent, ≤ 20 each; `speciesId`/`categoryId` existent; `exposure` values within range and finite; featured ≤ 24; asset must be `ready` image when creating.

## Audit entries (`auditLogs`, field names only, via `writeAudit`)

| Action | Written by |
|---|---|
| `photography.photograph.create` / `.update` / `.setStatus` / `.setFeatured` / `.remove` | `photographs` admin mutations |
| `photography.album.create` / `.update` / `.setStatus` / `.reorder` / `.remove` | `photoAlbums` admin mutations |
| `photography.category.seed` / `.create` / `.update` / `.reorder` / `.remove` | `photoCategories` admin mutations |
| `photography.species.create` / `.update` / `.remove` | `species` admin mutations |
| `photography.tag.create` / `.update` / `.remove` | `photoTags` admin mutations |

`details` carry the entity id, changed field names, and (for status changes) from/to status — never titles' or descriptions' full bodies beyond what existing modules record, and never EXIF or location text.

## Documentation updates required

1. `docs/Data Model and Schema Conventions.md` §5.5: replace the three `by_status_*` indexes with the widened versions, add `by_assetId`, `photoCategories.by_slug/by_sortOrder`, `species.by_slug/by_commonName`, `photoTags.by_slug`; state `exposure.shutter` is seconds and `capturedAt` is a UTC-read epoch; note `species.searchText` is deferred to Milestone 13.
## Migration notes

All five tables are new (widening, no backfill). The widened photograph indexes are created with the table, so no reindex of existing data is involved.
