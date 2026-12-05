# Contract: Backend Functions

Convex queries and mutations declare argument validators (`v.*`); HTTP handlers validate route parameters explicitly. Admin functions call `requireAdmin` first (throws `Unauthenticated`/`Forbidden`, unchanged from feature 001). Reuse field-named validation errors and mirror field validation in forms so multiple invalid fields can be shown together.

## `convex/projects.ts`

### Public

| Function | Kind | Caller | Args | Returns | Behavior |
|---|---|---|---|---|---|
| `listPublished` | query | anyone | optional `{ categorySlug?: string, technologySlugs?: string[] }` | `{ projects, options, activeFilters }`; cards include title, slug, summary, stage, category and technology names, featured flag, scoped cover URL, dimensions, and alt text when present | In one snapshot derive options from the indexed published set (categories by admin order, technologies alphabetically). Discard invalid/unavailable filter values individually and deduplicate technologies. Use `by_status_sortOrder` for no filters, `by_status_categoryId` for category-only, or indexed published membership by technology and optional category; union technology matches by project ID. Order featured-first, then `sortOrder`, then `_creationTime`. |
| `getPublishedBySlug` | query | anyone | `{ slug: string }` | full public project shape (FR-006), scoped cover and ordered gallery (URL, dimensions, alt text, kind, caption), external links, or `null` | Reads `by_status_slug` with both keys. Identical `null` for draft/review/archived/deleted/unknown slugs. No raw storage keys or signed URLs. |
| `listPublishedSlugs` | query | anyone | none | `{ slug, updatedAt }[]` | Projects only, read via `by_status_sortOrder` constrained to published; used by the generated sitemap. |

### Admin — projects

| Function | Kind | Args | Returns | Behavior |
|---|---|---|---|---|
| `adminList` | query | optional `{ status? }` | all projects (any status), ordered by `sortOrder`/`_creationTime`, with `featured`/`stage`/`status` labelled | `requireAdmin` first |
| `adminGet` | query | `{ id }` | full project document plus its `projectImages`, or `null` | `requireAdmin` first |
| `adminCreate` | mutation | title, summary, description, stage, categoryId, optional slug/objectives/features/architecture/repoUrl/liveUrl/documentationUrl/releaseInfo/technologyIds | new document | `requireAdmin`; validate fields and references, force draft/non-featured, propose/verify unique slug and append to order, create technology membership projection, audit `projects.create`. |
| `adminUpdate` | mutation | `{ id, ...partial fields }` | updated document | `requireAdmin`; validate changed fields and update any affected memberships transactionally; one `projects.update` audit entry. |
| `adminSetStatus` | mutation | `{ id, status }` | updated document | `requireAdmin`; reject publish if any attached asset is invalid or lacks non-blank alt text, naming the images; preserve the first `publishedAt`; synchronize membership status in the same transaction; audit `projects.setStatus`. |
| `adminMove` | mutation | `{ id, direction: "up" \| "down" }` | `{ ok: true }` | `requireAdmin`; swaps `sortOrder` with the ordered neighbor; no-op/clear rejection at either end; audit `projects.move` |
| `adminSetFeatured` | mutation | `{ id, featured: boolean }` | updated document | `requireAdmin`; audit `projects.setFeatured` |
| `adminSetCover` | mutation | `{ id, assetId: v.id("mediaAssets") \| null }` | updated document | `requireAdmin`; rejects if `assetId` is not one of the project's own attached `projectImages.assetId` values; audit `projects.setCover` |
| `adminRemove` | mutation | `{ id, confirmDelete?: boolean }` | `{ archived: true }` or `{ deleted: true }` | `requireAdmin`; ever-published projects are archived and membership status synchronized. Only never-published drafts with `confirmDelete: true` are hard-deleted, along with attachments and memberships but not assets. A never-published project in another status must be moved to draft before hard deletion. Audit archive or delete once. |

### Admin — project images (child of a project, no public surface of their own)

| Function | Kind | Args | Returns | Behavior |
|---|---|---|---|---|
| `adminAttachImage` | mutation | `{ projectId, assetId, kind, caption? }` | new `projectImages` document | `requireAdmin`; requires a ready image; rejects a duplicate attachment, a 21st image, or blank alt text when the parent is published; appends in project scope; audit `projectImages.attach`. |
| `adminDetachImage` | mutation | `{ projectImageId }` | `{ ok: true, coverCleared: boolean }` | `requireAdmin`; delete the attachment and clear/report the cover if it matched. Write exactly one `projectImages.detach` entry, including `coverAssetId` in changed field names when cleared. |
| `adminMoveImage` | mutation | `{ projectImageId, direction: "up" \| "down" }` | `{ ok: true }` | `requireAdmin`; swaps `sortOrder` with the ordered neighbor within the same `projectId`; audit `projectImages.move` |
| `adminUpdateImage` | mutation | `{ projectImageId, kind?, caption? }` | updated document | `requireAdmin`; audit `projectImages.update` with changed field names |

### Media Management integration (not public Convex functions)

- Register a project usage provider that reads `projectImages.by_assetId` and returns each usage's project ID, title, status, and admin route. Media Management invokes it inside its authorized usage reads and in the same write transaction as its delete eligibility and alt-text clearing checks. Deletion is blocked for any status; clearing alt text is blocked only while a published usage exists.
- The shared media HTTP handler invokes a typed internal resolver with `{ slug, attachmentId }`. Read the published parent via `by_status_slug`, verify attachment ownership, then resolve the ready asset and current non-blank alt text. Return storage details only within the backend, never to the caller. Follow the [media route contract](./routes.md).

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
| `adminRemove` | mutation | `{ id }` | `{ deleted: true }` | `requireAdmin`; rejects ("in use") if any row exists via `projectTechnologyMemberships.by_technologyId`, regardless of status; otherwise hard-deletes; audit `projectTechnologies.delete` |

Both taxonomy modules use `by_nameKey` and `by_slug` to check uniqueness in the same transaction as the write.

## Shared helpers (not callable from clients)

- `requireAdmin(ctx)` — unchanged from feature 001 (`convex/lib/auth.ts`).
- `writeAudit(ctx, entry)` — unchanged from feature 001 (`convex/lib/audit.ts`).
- `nextSortOrder(ctx, table, scopeArgs?)`, neighbor-swap move helper — same pattern feature 002 introduces in `convex/lib/ordering.ts`; this feature's `projectImages` reorder scopes the lookup by `projectId` in addition to the table.
- `slugify(text)`, `isValidSlug(slug)` — new, `convex/lib/slugs.ts` (research.md §4).
- Field-length/count/URL validation functions — new additions to `convex/lib/validators.ts` (research.md §9–10).

## Contract tests

### `tests/convex/projects.test.ts` (covers `projects` + child `projectImages` functions)

1. `listPublished` returns only published projects in the required order; test category, match-any, combined filters, overlapping technology matches without duplicate cards, mixed valid/invalid values, all invalid, and a valid combination with no matches.
2. Filter options include only categories and technologies used by published projects; the sitemap projection similarly excludes every non-published slug.
3. `getPublishedBySlug` returns `null` identically for a draft, review, archived, deleted, and unknown slug, and returns full data only when published; images and the cover resolve to asset data only when the project is published.
4. All `admin*` functions reject signed-out and non-admin callers.
5. `adminCreate` defaults to `status: "draft"`, `featured: false`, appends at the end of the order, and proposes/validates the slug.
6. `adminCreate`/`adminUpdate` reject missing or over-limit fields, non-`https` links, nonexistent taxonomy IDs, more than 20 features, and duplicate slugs without storing changes.
7. `adminSetStatus` to `"published"` is rejected (naming the images) when any attached image's asset lacks `altText`; succeeds and stamps `publishedAt` once, retained through a later `archive`.
8. `adminMove`/`adminSetFeatured` persist and are reflected in `listPublished` ordering.
9. `adminRemove` archives a project that has ever been published, and only hard-deletes (removing its `projectImages`) a draft that was never published, only with `confirmDelete: true`.
10. `adminAttachImage` rejects a 21st image, a duplicate `assetId` on the same project, and (on a published project) an asset with no `altText`.
11. `adminDetachImage` clears `coverAssetId` when detaching the cover image, and reports `coverCleared: true`.
12. `adminSetCover` rejects an `assetId` not attached to the project.
13. Exercise membership synchronization on category, technology, and status changes and on archive or hard delete. Test media-library usage reports, delete refusal until the last detach, and alt-text clearing refusal while a published usage exists.
14. Every successful admin change writes exactly one audit entry, including detach with cover clearing. Failures and denied operations write none.
15. Media HTTP tests cover published/unpublished, missing/malformed IDs, mismatched parent/attachment, a reused asset on two projects, detach, no-cache behavior, and storage failure without an R2 URL leak.

### `tests/convex/projectCategories.test.ts` / `tests/convex/projectTechnologies.test.ts`

1. `admin*` functions reject signed-out and non-admin callers.
2. `adminCreate`/`adminUpdate` reject a missing/duplicate name or slug.
3. `adminRemove` is rejected while any project (any status) references the category/technology, and succeeds once unused.
4. `projectCategories.adminMove` swaps `sortOrder` with the correct neighbor.
5. Every successful mutation writes exactly one audit record; a rejected one writes none.
