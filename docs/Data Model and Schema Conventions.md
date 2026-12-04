# Data Model and Schema Conventions (Convex)

Personal Developer Portfolio · input for `/speckit.plan`

---

## 1. Principles that shape the schema

These come from _Engineering Principles_ and are restated here because they drive concrete schema rules.

- **Published means public.** Every content table has a `status` field and an index that starts with `status`. Public queries use that index.
- **No joins.** Relationships are stored as document IDs (`v.id("table")`). Many-to-many uses ID arrays when the set is small and bounded, or a link table when it needs its own ordering or fields.
- **Indexes for every filter.** No filtering whole tables in code.
- **Bytes in R2, metadata in Convex.** Nothing in Convex stores image or file bytes.
- **Minimal.** No table, index, or field exists "just in case". Add it at the milestone that needs it.

## 2. Naming conventions

|Thing|Convention|Example|
|---|---|---|
|Tables|camelCase, plural|`articles`, `photoAlbums`|
|Fields|camelCase|`publishedAt`, `coverAssetId`|
|ID fields|end in `Id` (single) or `Ids` (array)|`categoryId`, `tagIds`|
|Regular indexes|`by_` + fields joined by `_`|`by_status_publishedAt`|
|Search indexes|`search_` + purpose|`search_text`|
|Booleans|positive, no `is` prefix needed|`featured`|

Convex rules to respect: table and index names must be valid identifiers and cannot start with an underscore.

## 3. Field conventions

- **System fields.** Every document has `_id` and `_creationTime` (set by Convex). Do not duplicate them as `id` or `createdAt`.
- **`updatedAt`** (epoch milliseconds, `v.number()`): set by the mutation on every content edit.
- **`publishedAt`** (optional epoch ms): set when status first becomes `published`. Used for public ordering.
- **Timestamps vs. calendar dates.** Moments in time (published, captured, saved) are epoch ms numbers. Calendar dates with no time zone (job start, graduation, certificate issued) are ISO strings `YYYY-MM-DD`, or `YYYY-MM` when the day is unknown.
- **Slugs.** Lowercase, hyphenated, ASCII. Convex does not enforce uniqueness, so the create and update mutations MUST check the `by_slug` index inside the same transaction and reject duplicates.
- **Optional vs. null.** Use `v.optional(...)`. Do not store `null` to mean "not set".
- **Markdown fields** (`body`, `bio`, `summary`) are plain Markdown strings. Never store HTML. A single document is limited to 1 MiB, which is ample for text.
- **Manual ordering** uses a `sortOrder` number. Ties break by `_creationTime`.
- **Money, secrets, and credentials** are never stored in content tables.
- **Actor identity.** Where a record needs "who", store the Clerk user ID (the token `subject`) as a string. There is no users table.
- **Shared validators** live in one place (for example `convex/lib/validators.ts`) and are imported by the schema and by function args, so the schema stays the single source of truth.

## 4. Status lifecycle

```ts
// convex/lib/validators.ts
import { v } from "convex/values";

export const status = v.union(
  v.literal("draft"),
  v.literal("review"),
  v.literal("published"),
  v.literal("archived"),
);
```

Rules:

- Content is public only when `status === "published"`.
- **Archived is the soft delete.** Prefer archiving. Hard delete is allowed for drafts only.
- **Child records inherit visibility from their parent.** A public query for a documentation page MUST also confirm its space is published. Project images, album membership, and similar records are only reachable through a published parent.
- **Editing published content edits it live** at launch (no separate draft copy). To hide something, set it back to `draft` or `archived`. Documentation pages are the exception, since they keep versions (section 7).
- `published` first-time transition sets `publishedAt`. Moving to `archived` keeps it.

### Which tables carry `status`

|Has `status` (content)|No `status` (reference / system)|
|---|---|
|`profile`, `experiences`, `education`, `certifications`, `skills`|`projectCategories`, `projectTechnologies`|
|`projects`, `projectImages` (via parent)|`articleCategories`, `tags`|
|`documentationSpaces`, `documentationPages`|`photoCategories`, `photoTags`, `species`|
|`articles`|`documentationVersions` (admin-only)|
|`photographs`, `photoAlbums`|`siteSettings`, `auditLogs` (admin-only)|
|`mediaAssets` (own values, see 5.7)||

Reference tables (categories, tags, species) hold non-sensitive labels and are readable by public queries. Public pages list only the items reachable from published content.

## 5. Table catalog

`?` means optional. All tables also have `_id` and `_creationTime`. "PRD" lists the stories each table serves.

### 5.1 Portfolio

|Table|Fields|Indexes|PRD|
|---|---|---|---|
|`profile` (singleton)|`key: "main"`, `displayName`, `headline`, `bio` (md), `location?`, `email?`, `links: {label, url, kind}[]`, `photoAssetId?`, `resumeAssetId?`, `status`, `updatedAt`|`by_key`|PF-01, 03, 04, 05|
|`experiences`|`company`, `title`, `location?`, `startDate`, `endDate?`, `summary` (md), `sortOrder`, `status`, `updatedAt`|`by_status_sortOrder`|PF-02, 05|
|`education`|`institution`, `credential`, `field?`, `startDate?`, `endDate?`, `summary?`, `sortOrder`, `status`, `updatedAt`|`by_status_sortOrder`|PF-02, 05|
|`certifications`|`name`, `issuer`, `issuedDate?`, `expiresDate?`, `credentialUrl?`, `sortOrder`, `status`, `updatedAt`|`by_status_sortOrder`|PF-02, 05|
|`skills`|`name`, `group` (string, e.g. "Languages"), `sortOrder`, `status`, `updatedAt`|`by_status_sortOrder`|PF-02, 05|

### 5.2 Projects

|Table|Fields|Indexes|PRD|
|---|---|---|---|
|`projects`|`slug`, `title`, `summary`, `description` (md), `objectives?` (md), `features: string[]`, `architecture?` (md), `repoUrl?`, `liveUrl?`, `stage` (`"planned" \| "in-progress" \| "released" \| "archived"`), `releaseInfo?`, `categoryId`, `technologyIds: Id[]`, `coverAssetId?`, `featured`, `sortOrder`, `status`, `publishedAt?`, `updatedAt`, `searchText`|`by_slug`, `by_status_sortOrder`, `by_status_categoryId`; search `search_text` (filter `status`)|PJ-01 to 05|
|`projectImages`|`projectId`, `assetId`, `kind` (`"screenshot" \| "diagram"`), `caption?`, `sortOrder`|`by_project_sortOrder`|PJ-03|
|`projectCategories`|`name`, `slug`, `sortOrder`|`by_slug`|PJ-04|
|`projectTechnologies`|`name`, `slug`|`by_slug`|PJ-02, 04|

`stage` is the project's development status. It is deliberately not named `status` so it never gets confused with the publishing lifecycle. Filtering by technology filters the (small) set of published projects in code, since an ID array cannot be indexed.

### 5.3 Documentation

|Table|Fields|Indexes|PRD|
|---|---|---|---|
|`documentationSpaces`|`slug`, `title`, `description?`, `projectId?`, `sortOrder`, `status`, `updatedAt`|`by_slug`, `by_status_sortOrder`|DOC-01|
|`documentationPages`|`spaceId`, `parentId?` (page), `slug`, `title`, `body` (md), `sortOrder`, `status`, `publishedAt?`, `updatedAt`, `searchText`|`by_space_slug`, `by_space_parent_sortOrder`; search `search_text` (filters `status`, `spaceId`)|DOC-02 to 05|
|`documentationVersions`|`pageId`, `version` (number), `title`, `body`, `savedBy` (Clerk ID), `savedAt`|`by_page_version`|DOC-06|

Slugs are unique **within a space**. URLs are flat per space (`/docs/<space>/<page-slug>`), and `parentId` controls navigation hierarchy only. This avoids path-uniqueness checks across a tree.

### 5.4 Articles

|Table|Fields|Indexes|PRD|
|---|---|---|---|
|`articles`|`slug`, `title`, `excerpt`, `body` (md), `categoryId`, `tagIds: Id[]`, `coverAssetId?`, `featured`, `readingTimeMinutes`, `status`, `publishedAt?`, `updatedAt`, `searchText`|`by_slug`, `by_status_publishedAt`, `by_status_categoryId`, `by_status_featured`; search `search_text` (filter `status`)|ART-01 to 05|
|`articleCategories`|`name`, `slug`, `sortOrder`|`by_slug`|ART-03|
|`tags`|`name`, `slug`|`by_slug`|ART-03|

`readingTimeMinutes` is computed by the mutation from `body`, never typed by hand. "Related articles" are computed at query time from shared category and tags. There is no stored table for them.

### 5.5 Photography

|Table|Fields|Indexes|PRD|
|---|---|---|---|
|`photographs`|`slug`, `title`, `description?`, `assetId`, `categoryId`, `albumIds: Id[]`, `speciesId?`, `tagIds: Id[]`, `capturedAt?`, `cameraModel?`, `lensModel?`, `exposure?` (`{focalLengthMm?, aperture?, shutter?, iso?}`), `locationLabel?`, `featured`, `status`, `publishedAt?`, `updatedAt`|`by_slug`, `by_status_capturedAt`, `by_status_categoryId`, `by_status_speciesId`, `by_status_featured`|PH-01 to 06|
|`photoAlbums`|`slug`, `title`, `description?`, `coverPhotographId?`, `sortOrder`, `status`, `updatedAt`|`by_slug`, `by_status_sortOrder`|PH-01|
|`photoCategories`|`name`, `slug`, `sortOrder`|`by_slug`|PH-01|
|`photoTags`|`name`, `slug`|`by_slug`|PH-04|
|`species`|`commonName`, `scientificName?`, `slug`, `group?` (e.g. "Raptors"), `searchText`|`by_slug`; search `search_text`|PH-02, 04|

Notes:

- `photoCategories` is seeded with the four collections: Bird Photography, Wildlife, Nature, General Photography.
- Albums list their photos through `photographs.albumIds` (no link table). Photos in an album order by `capturedAt` descending.
- **Location** is stored as a free-text `locationLabel` only (for example "Credit River, ON"). No coordinates are stored at launch, which avoids exposing sensitive wildlife locations by accident.
- The photo's public values (`cameraModel`, `lensModel`, `capturedAt`, `exposure`) are the curated, editable ones. The raw extracted EXIF lives on `mediaAssets.exif` (section 5.6).

### 5.6 Media

|Table|Fields|Indexes|PRD|
|---|---|---|---|
|`mediaAssets`|`key` (random R2 object key), `kind` (`"image" \| "document"`), `contentType`, `sizeBytes`, `width?`, `height?`, `altText?`, `exif?` (object, as extracted), `originalFilename?`, `uploadedBy` (Clerk ID), `state` (`"pending" \| "ready"`)|`by_key`, `by_state`|PH-03, 05, 06; ADM-04; PF-03|

Rules:

- `key` is random (for example UUID v4) plus a file extension. Never derive it from a filename or title.
- A record is created as `pending` when the signed upload URL is issued, and set to `ready` once the upload is confirmed. A scheduled cleanup (only when needed) deletes `pending` records and objects older than a set age.
- `altText` is required before an image can be shown on a public page (enforced when publishing the content that references it).
- An asset is **public only through published content that references it.** The bucket is served on a custom domain, so random keys, not secrecy of the bucket, protect unpublished media. Public queries never return an asset URL for content that is not published.
- `exif` is stored exactly as extracted and is never rendered publicly. Public display uses the curated fields on `photographs`.
- `mediaAssets.state` is a technical state and is intentionally not the content `status`.

### 5.7 Administration

|Table|Fields|Indexes|PRD|
|---|---|---|---|
|`siteSettings` (singleton)|`key: "site"`, `siteTitle`, `tagline?`, `navigation: {label, href, sortOrder}[]`, `defaultDescription?`, `defaultOgAssetId?`, `updatedAt`|`by_key`|ADM-05; X-01|
|`auditLogs`|`actorId` (Clerk ID), `action` (e.g. `"article.publish"`), `entityTable`, `entityId` (string), `summary?`, `changedFields?: string[]`|`by_entity` (`entityTable`, `entityId`)|ADM-06|

Audit rules:

- Written by the shared audit helper from inside every admin mutation, in the same transaction as the change.
- Log **what** changed (action, entity, field names), never full bodies, tokens, or credentials.
- `auditLogs` is append-only. There is no update or delete function. Time comes from `_creationTime`.
- Browsing the log newest-first uses the built-in creation-time ordering.

### 5.8 Analytics (later)

`pageViews`, `contentViews`, and `searchEvents` are deferred to Milestone 16 and are **not** designed here. The analytics provider decision comes first.

## 6. Indexes

- Name them `by_<field1>_<field2>`. Convex adds `_creationTime` as the final tiebreaker of every index.
- **An index on `[a, b]` already serves queries on `a` alone.** Do not also create `by_a`.
- Public list indexes start with `status` and end with the ordering field: `by_status_publishedAt`, `by_status_sortOrder`.
- Slug indexes (`by_slug`) serve public detail pages and duplicate checks.
- Add an index when a query needs it, not in advance. Limits to stay inside: 32 indexes per table, 16 fields per index, index names up to 64 characters.
- Use `.paginate()` for any list that can grow (articles, photographs, documentation pages). `.collect()` is only for small, bounded tables (skills, categories, tags, navigation).

Public list pattern:

```ts
// published articles, newest first
ctx.db
  .query("articles")
  .withIndex("by_status_publishedAt", (q) => q.eq("status", "published"))
  .order("desc")
  .paginate(paginationOpts);
```

Public detail pattern (returns `null` for anything not published):

```ts
const article = await ctx.db
  .query("articles")
  .withIndex("by_slug", (q) => q.eq("slug", slug))
  .unique();
if (!article || article.status !== "published") return null;
```

## 7. Full-text search

- Search indexes exist on `articles`, `documentationPages`, `projects`, and `species` (Milestone 13).
- A search index takes exactly **one** string `searchField`, so each searchable table keeps a denormalized `searchText` field (title + summary/excerpt + plain-text body, or names for species). One shared helper builds it, and the create and update mutations call it every time. Never hand-write it.
- Name the index `search_text`. Use `filterFields` for what public search must narrow on: `status` for all content tables, plus `spaceId` for documentation pages.
- Public search queries ALWAYS add `.eq("status", "published")`.
- Search results are ordered by relevance only. Ordering by date requires a separate query, not search.
- Keep the number of search indexes per table small (the limits page lists 4 per table).

## 8. Schema layout in the repo

- At launch a single `convex/schema.ts` defines all tables. Split it into per-module table files only when it becomes hard to read.
- Validators shared across tables (`status`, link shapes, `exposure`) live in `convex/lib/validators.ts`.
- Per-module query and mutation files (`convex/projects.ts`, `convex/articles.ts`, `convex/photos.ts`, and so on) own the access patterns for their tables.
- Function naming keeps public and admin separate: `listPublished`, `getPublishedBySlug` for public reads, and `adminList`, `adminGet`, `adminCreate`, `adminUpdate`, `adminSetStatus` for admin. Every `admin*` function calls `requireAdmin` first and every admin mutation calls the audit helper.

## 9. Schema evolution: widen, backfill, tighten

Convex rejects a schema that existing data doesn't match, so changes happen in steps:

1. **Widen.** Make the new field `v.optional(...)` (or add the new union member) and deploy.
2. **Backfill.** Run a one-off internal mutation that fills the field for existing documents, in batches. A migration helper (for example Convex's migrations component) is a candidate; decide when the first migration is needed.
3. **Tighten.** Make the field required and deploy.

Rules:

- Never combine widen and tighten in one deploy.
- Renames are add new field, backfill, switch code, remove old field.
- Every migration is a committed, reviewed function that is safe to run twice.
- Test migrations against the development deployment before production.

## 10. Convex limits that affect design

Verified against the Convex limits documentation in November 2026. Re-check the live limits page, as figures change and some third-party summaries list lower numbers.

|Limit|Value|Design impact|
|---|---|---|
|Document size|1 MiB|Fine for Markdown. Keep `documentationVersions` as separate documents, never embedded arrays.|
|Indexes per table|32|Plenty if indexes follow section 6.|
|Fields per index|16|Not a concern.|
|Search indexes per table|4, one search field each, up to 16 filter fields|One `searchText` field per searchable table.|
|Search results|Up to 1,024 per query|Fine for a personal site.|
|Per-function data read and documents scanned|Capped per query or mutation; data filtered out still counts|Use indexes, paginate, never scan and filter in code.|
|Database bandwidth|Metered on documents read, including filtered-out ones|Index every filter. Return only what a page needs.|

## 11. Decisions that need your confirmation

1. **Drop `photoMetadata`.** The overview lists a `photoMetadata` table and also says `mediaAssets` holds EXIF data. I removed the table and split the roles: raw EXIF on `mediaAssets.exif`, curated display values on `photographs`. _Recommended; say if you want the table back._
2. **Albums use `albumIds` on photographs** instead of a link table, so photos in an album order by capture date and cannot be hand-ordered. A link table (`albumPhotos` with `sortOrder`) is the alternative if you want manual album ordering.
3. **Editing published content edits it live** (no draft-of-published). Only documentation pages keep versions.
4. **Documentation URLs are flat per space**, with hierarchy used for navigation only.
5. **Location is a text label only**, with no coordinates stored.
6. **Reference tables** (categories, tags, species) are publicly readable and carry no `status`.
7. **Documentation version retention.** Keep every version, or only the latest N? (Default: keep all until storage matters.)
8. **`Review` status.** Stored as a value, but with no special behavior at launch (same open question as in the PRD).