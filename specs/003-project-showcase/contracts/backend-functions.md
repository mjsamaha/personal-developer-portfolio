# Contract: Backend Functions

All functions declare argument validators (`v.*`). Admin functions call `requireAdmin` first (throws `Unauthenticated`/`Forbidden`, unchanged from feature 001). Errors use generic messages naming the offending field, never the submitted value.

## `convex/projects.ts`

### Public

| Function | Kind | Caller | Args | Returns | Behavior |
|---|---|---|---|---|---|
| `listPublished` | query | anyone | optional `{ categorySlug?: string, technologySlugs?: string[] }` | array of published projects (title, slug, summary, stage, category name, technology names, featured, cover image URL/altText), featured-first then order | Reads `by_status_sortOrder` (`.eq("status","published")`) or, when `categorySlug` is set, `by_status_categoryId`; applies match-any `technologySlugs` filtering in code (research.md §5); unknown category/technology slugs behave as "no match" (empty result), not an error |
| `listPublishedFilterOptions` | query | anyone | none | `{ categories: {slug,name}[], technologies: {slug,name}[] }` | Computed from the full set of published projects only — never includes a category/technology that is unused by any published project (FR-013); categories in their own `sortOrder`, technologies alphabetical |
| `getPublishedBySlug` | query | anyone | `{ slug: string }` | full public project shape (all FR-006 fields, resolved category/technology names, ordered images with asset URL/altText/kind/caption, repo/live/documentation links) or `null` | Reads `by_slug`; returns `null` unless `status === "published"` — identical `null` for draft/review/archived/deleted/unknown slug (FR-005) |

### Admin — projects

| Function | Kind | Args | Returns | Behavior |
|---|---|---|---|---|
| `adminList` | query | optional `{ status? }` | all projects (any status), ordered by `sortOrder`/`_creationTime`, with `featured`/`stage`/`status` labelled | `requireAdmin` first |
| `adminGet` | query | `{ id }` | full project document plus its `projectImages`, or `null` | `requireAdmin` first |
| `adminCreate` | mutation | title, summary, description, stage, categoryId, optional slug/objectives/features/architecture/repoUrl/liveUrl/documentationUrl/releaseInfo/technologyIds | new document | `requireAdmin`; validates required fields/lengths/URLs/stage/category existence/technology existence; `status` forced to `"draft"`, `featured: false`; `slug` proposed via `slugify(title)` if omitted, checked against `by_slug`; `sortOrder = nextSortOrder(...)`; audit `projects.create` |
| `adminUpdate` | mutation | `{ id, ...partial fields }` | updated document | `requireAdmin`; validates changed fields (including slug uniqueness if changed, category/technology existence); audit `projects.update` with names of fields that changed |
| `adminSetStatus` | mutation | `{ id, status }` | updated document | `requireAdmin`; if moving to `"published"`, rejects (naming the images) if any attached image's asset lacks `altText` (FR-028); stamps `publishedAt` on first transition to `published`; audit `projects.setStatus` |
| `adminMove` | mutation | `{ id, direction: "up" \| "down" }` | `{ ok: true }` | `requireAdmin`; swaps `sortOrder` with the ordered neighbor; no-op/clear rejection at either end; audit `projects.move` |
| `adminSetFeatured` | mutation | `{ id, featured: boolean }` | updated document | `requireAdmin`; audit `projects.setFeatured` |
| `adminSetCover` | mutation | `{ id, assetId: v.id("mediaAssets") \| null }` | updated document | `requireAdmin`; rejects if `assetId` is not one of the project's own attached `projectImages.assetId` values; audit `projects.setCover` |
| `adminRemove` | mutation | `{ id, confirmDelete?: boolean }` | `{ archived: true }` or `{ deleted: true }` | `requireAdmin`; if `publishedAt` set → archives (audit `projects.archive`); else requires `confirmDelete === true` → hard deletes the project and its `projectImages` rows (not the underlying `mediaAssets`), audit `projects.delete`; otherwise throws asking for confirmation |

### Admin — project images (child of a project, no public surface of their own)

| Function | Kind | Args | Returns | Behavior |
|---|---|---|---|---|
| `adminAttachImage` | mutation | `{ projectId, assetId, kind, caption? }` | new `projectImages` document | `requireAdmin`; rejects if already 20 images attached, if `assetId` already attached to this project (`by_project_asset`), or (when the project is published) if the asset has no `altText`; `sortOrder = nextSortOrder(...)` scoped to `projectId`; audit `projectImages.attach` |
| `adminDetachImage` | mutation | `{ projectImageId }` | `{ ok: true, coverCleared: boolean }` | `requireAdmin`; deletes the row; if its `assetId` equalled the project's `coverAssetId`, clears `coverAssetId` in the same mutation and reports it; audit `projectImages.detach` (plus `projects.setCover` if cleared) |
| `adminMoveImage` | mutation | `{ projectImageId, direction: "up" \| "down" }` | `{ ok: true }` | `requireAdmin`; swaps `sortOrder` with the ordered neighbor within the same `projectId`; audit `projectImages.move` |
| `adminUpdateImage` | mutation | `{ projectImageId, kind?, caption? }` | updated document | `requireAdmin`; audit `projectImages.update` with changed field names |
| `adminIsAssetReferenced` | query | `{ assetId }` | `boolean` | `requireAdmin`; single indexed lookup on `by_assetId`; the integration point Media Management's delete-safety check calls (research.md §6) |

## `convex/projectCategories.ts`

| Function | Kind | Args | Returns | Behavior |
|---|---|---|---|---|
| `adminList` | query | none | all categories, ordered by `sortOrder` | `requireAdmin` |
| `adminCreate` | mutation | `{ name, slug? }` | new document | `requireAdmin`; validates name length/uniqueness; slug proposed via `slugify(name)` if omitted, checked for uniqueness; `sortOrder = nextSortOrder(...)`; audit `projectCategories.create` |
| `adminUpdate` | mutation | `{ id, name?, slug? }` | updated document | `requireAdmin`; validates changed fields; audit `projectCategories.update` |
| `adminMove` | mutation | `{ id, direction }` | `{ ok: true }` | `requireAdmin`; swaps `sortOrder` with the ordered neighbor; audit `projectCategories.move` |
| `adminRemove` | mutation | `{ id }` | `{ deleted: true }` | `requireAdmin`; rejects ("in use") if any project (any status) has this `categoryId`, checked via four `by_status_categoryId` point-lookups (research.md §5); otherwise hard-deletes; audit `projectCategories.delete` |

## `convex/projectTechnologies.ts`

| Function | Kind | Args | Returns | Behavior |
|---|---|---|---|---|
| `adminList` | query | none | all technologies, alphabetical by `name` | `requireAdmin` |
| `adminCreate` | mutation | `{ name, slug? }` | new document | `requireAdmin`; validates name length/uniqueness; slug proposed via `slugify(name)` if omitted, checked for uniqueness; audit `projectTechnologies.create` |
| `adminUpdate` | mutation | `{ id, name?, slug? }` | updated document | `requireAdmin`; validates changed fields; audit `projectTechnologies.update` |
| `adminRemove` | mutation | `{ id }` | `{ deleted: true }` | `requireAdmin`; rejects ("in use") if any project (any status) includes this id in `technologyIds`, checked by scanning all projects in code (research.md §5); otherwise hard-deletes; audit `projectTechnologies.delete` |

## Shared helpers (not callable from clients)

- `requireAdmin(ctx)` — unchanged from feature 001 (`convex/lib/auth.ts`).
- `writeAudit(ctx, entry)` — unchanged from feature 001 (`convex/lib/audit.ts`).
- `nextSortOrder(ctx, table, scopeArgs?)`, neighbor-swap move helper — same pattern feature 002 introduces in `convex/lib/ordering.ts`; this feature's `projectImages` reorder scopes the lookup by `projectId` in addition to the table.
- `slugify(text)`, `isValidSlug(slug)` — new, `convex/lib/slugs.ts` (research.md §4).
- Field-length/count/URL validation functions — new additions to `convex/lib/validators.ts` (research.md §9–10).

## Contract tests

### `tests/convex/projects.test.ts` (covers `projects` + child `projectImages` functions)

1. `listPublished` returns only `status === "published"` projects, featured-first then `sortOrder`/`_creationTime`; a `categorySlug` or `technologySlugs` filter (including both together) narrows correctly; an unknown slug yields an empty result, not an error.
2. `listPublishedFilterOptions` only includes categories/technologies used by at least one published project.
3. `getPublishedBySlug` returns `null` identically for a draft, review, archived, deleted, and unknown slug, and returns full data only when published; images and the cover resolve to asset data only when the project is published.
4. All `admin*` functions reject signed-out and non-admin callers.
5. `adminCreate` defaults to `status: "draft"`, `featured: false`, appends at the end of the order, and proposes/validates the slug.
6. `adminCreate`/`adminUpdate` reject a missing required field, an over-length field, a non-`https` link, an unknown `categoryId`/`technologyIds` entry, more than 15 technologies, more than 20 features, and a duplicate slug — storing nothing.
7. `adminSetStatus` to `"published"` is rejected (naming the images) when any attached image's asset lacks `altText`; succeeds and stamps `publishedAt` once, retained through a later `archive`.
8. `adminMove`/`adminSetFeatured` persist and are reflected in `listPublished` ordering.
9. `adminRemove` archives a project that has ever been published, and only hard-deletes (removing its `projectImages`) a draft that was never published, only with `confirmDelete: true`.
10. `adminAttachImage` rejects a 21st image, a duplicate `assetId` on the same project, and (on a published project) an asset with no `altText`.
11. `adminDetachImage` clears `coverAssetId` when detaching the cover image, and reports `coverCleared: true`.
12. `adminSetCover` rejects an `assetId` not attached to the project.
13. `adminIsAssetReferenced` returns `true` only while at least one `projectImages` row references that asset.
14. Every successful admin mutation writes exactly one audit record with the correct action name and changed field names (or two records for the documented detach+clear-cover case); a failed (validation or auth) call writes none.

### `tests/convex/projectCategories.test.ts` / `tests/convex/projectTechnologies.test.ts`

1. `admin*` functions reject signed-out and non-admin callers.
2. `adminCreate`/`adminUpdate` reject a missing/duplicate name or slug.
3. `adminRemove` is rejected while any project (any status) references the category/technology, and succeeds once unused.
4. `projectCategories.adminMove` swaps `sortOrder` with the correct neighbor.
5. Every successful mutation writes exactly one audit record; a rejected one writes none.
