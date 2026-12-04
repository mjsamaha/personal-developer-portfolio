# Contract: Convex Backend Functions

All `admin*` functions call `requireAdmin(ctx)` first (feature 001) and every mutation calls `writeAudit` (action names in `data-model.md`). Public functions are separate, take no auth, and never read non-published data. "Not found" is always one identical result (`null`), indistinguishable between unknown, draft, review, archived, deleted, and "space not published". All arguments use `v.*` validators; limits are in `research.md` §13; rejection throws before any write (so a rejected call stores nothing and audits nothing).

Shared public shapes:

```ts
type OutlineNode = { slug: string; title: string; children: OutlineNode[] };

type PublicSpaceCard = { slug: string; title: string; description?: string };
type PublicSpaceGroup = {
  project: { title: string } | null;   // null = general group; only published projects ever named
  spaces: PublicSpaceCard[];
};
type PublicSpace = PublicSpaceCard & { outline: OutlineNode[] };
type PublicPage = {
  space: { slug: string; title: string };
  page: { slug: string; title: string; body: string; updatedAt: number; publishedAt?: number };
  outline: OutlineNode[];             // published pages only, per research §6
};
```

No public shape contains an `_id`, `status`, `projectId`, `parentId`, draft/review/archived record, version data, or `savedBy`.

## `convex/documentationSpaces.ts`

### Public

| Function | Args | Returns | Behavior |
|---|---|---|---|
| `listPublished` | – | `PublicSpaceGroup[]` | Reads `by_status_sortOrder` with `status="published"`; resolves each `projectId` through `getPublishedProjectTitle` (title only if the project exists and is published, else the space joins the general group); groups ordered by the lowest space `sortOrder` in the group, general group last; hides empty groups |
| `getPublishedBySlug` | `slug` | `PublicSpace \| null` | `by_slug`, requires `status==="published"`; outline built from `by_status_spaceId` (`status="published"`, `spaceId`) via `convex/lib/docsTree.ts` |
| `listPublishedForSitemap` | – | `{ slug, updatedAt }[]` | Published spaces |

### Admin

| Function | Args | Behavior |
|---|---|---|
| `adminList` | – | All spaces (≤50) in `sortOrder`, each with status, project title (or `null`), page count |
| `adminGet` | `id` | Space record plus linked project summary (title, status) |
| `adminCreate` | `title`, `slug?`, `description?`, `projectId?` | Validates limits; slug via `slugify` if omitted, rejected if duplicate (`by_slug`, same transaction) or invalid; starts as `draft`; appended via `ordering.ts`; enforces the 50-space cap; `projectId` must exist |
| `adminUpdate` | `id`, `title?`, `slug?`, `description?`, `projectId?` (nullable to clear), `status?` | Partial update; same validation; sets `updatedAt`; first `published` sets `publishedAt`; one audit record |
| `adminReorder` | `id`, `direction: "up" \| "down"` | Swap with neighbour via `ordering.ts` |
| `adminRemove` | `id` | Refuses unless `status==="draft"`, `publishedAt` unset, and no pages (`by_space_slug` with the `spaceId`); error text says to archive instead |

## `convex/documentationPages.ts`

### Public

| Function | Args | Returns | Behavior |
|---|---|---|---|
| `getPublished` | `spaceSlug`, `pageSlug` | `PublicPage \| null` | Resolves the space by `by_slug`, requires `published`; resolves the page by `by_space_slug`, requires `published`; builds the outline from `by_status_spaceId`; any miss returns `null` |
| `listPublishedForSitemap` | – | `{ spaceSlug, pageSlug, updatedAt }[]` | Published pages whose space is published |

### Admin

| Function | Args | Behavior |
|---|---|---|
| `adminListBySpace` | `spaceId` | Every page of the space, all statuses, as a flat depth-first list `{ id, parentId?, slug, title, status, depth, hasChildren, updatedAt }` via `docsTree.ts` (admin outline) |
| `adminGet` | `id` | Full page (`body`, status, `publishedAt`), its space (id, slug, title, status), breadcrumb of ancestors, and `latestVersion` number or `null` |
| `adminListParentOptions` | `spaceId`, `excludeId?` | Pages valid as a parent (excludes the page and its descendants and any page already at depth 4) for the parent selector |
| `adminCreate` | `spaceId`, `parentId?`, `title`, `slug?`, `body?` | Validates limits; parent must be in the same space and leave depth ≤ 4; slug unique within the space (`by_space_slug`, same transaction); starts as `draft`; appended at the end of its siblings; enforces 300 pages per space |
| `adminUpdate` | `id`, `title?`, `body?`, `slug?`, `status?`, `restoredFromVersion?` | Partial update, one transaction: applies limits and slug rules; publishing requires non-empty title and body; sets `updatedAt` and, on first `published`, `publishedAt`; calls `shouldRecordVersion(prev, next)` and, when true, inserts the next `documentationVersions` row (`savedBy` = actor). `restoredFromVersion`, if present, must be an existing version of this page and is recorded only in the audit summary. Returns `{ versionRecorded: number \| null }`. Exactly one audit record |
| `adminMove` | `id`, `parentId: Id \| null` | Rejects: target not in the same space, target is the page or a descendant, depth overflow (`depth(target)+1+height(subtree) > 4`). Appends at the end of the new parent's children; descendants unchanged |
| `adminReorder` | `id`, `direction` | Swap with neighbour among the same `(spaceId, parentId)` via `ordering.ts` |
| `adminRemove` | `id` | Refuses unless `status==="draft"`, `publishedAt` unset, and no children (`by_space_parent_sortOrder`); error text says to archive instead |

## `convex/documentationVersions.ts` (admin only; no public function exists)

| Function | Args | Behavior |
|---|---|---|
| `adminList` | `pageId` | Versions newest first (`by_page_version` descending): `{ version, title, savedBy, savedAt }`, no bodies |
| `adminGet` | `pageId`, `version` | One version `{ version, title, body, savedBy, savedAt }`; used by the viewer and by the editor's `?restore=` load |

Versions are written only by `documentationPages.adminUpdate`. No function updates or deletes a version, and there is no restore mutation (restore is load-into-editor then `adminUpdate`, research §8).

## Shared helpers

- `convex/lib/docsTree.ts` (pure): `buildPublicOutline(publishedPages, loadParent)`, `buildAdminOutline(pages)`, `pageDepth`, `subtreeHeight`, `isDescendant`; constant `MAX_PAGE_DEPTH = 4`.
- `convex/lib/docsVersioning.ts` (pure): `shouldRecordVersion(prev, next)`.
- `convex/lib/validators.ts`: adds `DOC_LIMITS` (title 160, slug 96, description 500, body 100,000, spaces 50, pages per space 300) and length checks.
- `convex/lib/slugs.ts`, `convex/lib/ordering.ts`, `convex/lib/audit.ts`, `convex/lib/auth.ts`: reused unchanged.
- `convex/projects.ts` (Project Showcase): `getPublishedProjectTitle(ctx, id)` and `adminListOptions` — added there if absent, never read from this module's tables.

## Authorization and security mapping (tests)

| Rule | Test |
|---|---|
| Every `admin*` function (spaces, pages, versions) rejects unauthenticated and non-allow-listed identities | `documentationSpaces/Pages/Versions.test.ts`, table-driven over all admin functions |
| Public functions return only published pages in published spaces; draft/review/archived/unpublished-space/unknown all return the same `null` | `documentationPages.test.ts`, `documentationSpaces.test.ts` |
| A published page under an unpublished parent is returned and placed under the nearest published ancestor; the unpublished parent's title never appears | `docsTree` unit test + `documentationPages.test.ts` |
| Unpublished project's title never returned by `listPublished` | `documentationSpaces.test.ts` |
| Slug duplicates rejected (global for spaces, per space for pages) | `documentationSpaces/Pages.test.ts` |
| Hierarchy: cycle rejected, depth cap, cross-space parent rejected, descendants move with page | `documentationPages.test.ts` |
| Version rules (first publish, re-publish with change, restored content on published; never otherwise); numbering gapless | `docsVersioning` unit test + `documentationPages.test.ts` |
| Deletion rules (draft + never published + empty only) | spaces/pages tests |
| Audit: one record per successful action, no bodies/descriptions, none on rejection | all three test files |
