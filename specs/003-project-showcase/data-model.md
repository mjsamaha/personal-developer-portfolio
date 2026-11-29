# Data Model: Project Showcase

Follows `docs/Data Model and Schema Conventions.md`. Four tables: `projects` and `projectImages` carry (or inherit) the shared `status` lifecycle (`draft | review | published | archived`); `projectCategories` and `projectTechnologies` are unstatused reference tables, per §4's "Which tables carry `status`" table. Field length and URL/date rules are from [research.md](./research.md) §9–10.

## `projects`

| Field | Type | Notes |
|---|---|---|
| `slug` | string | Required, unique, 1–96 chars, lowercase hyphenated ASCII (research.md §4); proposed from `title` at creation, editable, never auto-changed later |
| `title` | string | Required, 1–160 chars |
| `summary` | string | Required, 1–300 chars |
| `description` | string (Markdown) | Required, 1–20,000 chars |
| `objectives` | optional string (Markdown) | ≤5,000 chars |
| `features` | array of string | ≤20 items; each 1–200 chars; order = array order |
| `architecture` | optional string (Markdown) | ≤10,000 chars |
| `repoUrl` | optional string | `https:` URL, ≤500 chars |
| `liveUrl` | optional string | `https:` URL, ≤500 chars |
| `documentationUrl` | optional string | `https:` URL, ≤500 chars; plain external link only — **not** a reference to a `documentationSpaces` record (clarification) |
| `stage` | `"planned" \| "in-progress" \| "released" \| "archived"` | Required; descriptive only, independent of `status` (research.md §8) |
| `releaseInfo` | optional string | ≤300 chars; free-text note (e.g. a version and date) |
| `categoryId` | `v.id("projectCategories")` | Required; exactly one category per project |
| `technologyIds` | array of `v.id("projectTechnologies")` | ≤15 items; each must reference an existing technology |
| `coverAssetId` | optional `v.id("mediaAssets")` | Must be one of this project's own attached `projectImages.assetId` values (FR-027); cleared automatically if that image is detached |
| `featured` | boolean | Default `false` |
| `sortOrder` | number | Admin-defined order; ties broken by `_creationTime` |
| `status` | shared `status` union | Controls public visibility |
| `publishedAt` | optional number (epoch ms) | Set on first transition to `published`; retained through `archived` |
| `updatedAt` | number (epoch ms) | Set by every save |

- Indexes: `by_slug` (public detail lookup + duplicate check), `by_status_sortOrder` (public list + admin reorder), `by_status_categoryId` (public category filter + the four-status "is this category in use" check, research.md §5).
- **No `searchText` field and no `search_text` index are added here** — deferred to the Search feature (Milestone 13), per research.md §11 and FR-038.
- Public list ordering: fetch via `by_status_sortOrder` with `.eq("status", "published")`, then apply the featured-first-then-`sortOrder`-then-`_creationTime` comparator (`lib/projects/sort.ts`) in code — featured ordering is a small, bounded, in-code concern per Data Model Conventions §6, not a new compound index.

## `projectImages`

| Field | Type | Notes |
|---|---|---|
| `projectId` | `v.id("projects")` | Required; the image exists only as part of its project |
| `assetId` | `v.id("mediaAssets")` | Required; must reference an existing, `ready` media asset |
| `kind` | `"screenshot" \| "diagram"` | Required |
| `caption` | optional string | ≤200 chars |
| `sortOrder` | number | Admin-defined order within the project; ties broken by `_creationTime` |

- No `status` field of its own — **visibility is entirely inherited from the parent `projects` document** (Data Model Conventions §4: "Project images... are only reachable through a published parent"). Public reads join through the owning project's `status`.
- Indexes:
  - `by_project_sortOrder` (`["projectId", "sortOrder"]`) — ordered display and the admin reorder lookup; also serves "all images for a project" for the ≤20 cap check.
  - `by_project_asset` (`["projectId", "assetId"]`) — rejects attaching the same image to the same project twice (FR-026).
  - `by_assetId` (`["assetId"]`) — single-field index letting any caller (ultimately Media Management's delete-safety check) ask "is this asset referenced by a project image" without scanning the table (research.md §6).
- Cap: a project MUST NOT have more than 20 attached `projectImages` rows (clarification); enforced in `adminAttachImage`.

## `projectCategories`

| Field | Type | Notes |
|---|---|---|
| `name` | string | Required, unique, 1–60 chars |
| `slug` | string | Required, unique, address-safe identifier |
| `sortOrder` | number | Admin-defined order; ties broken by `_creationTime` |

- Index: `by_slug`.
- No `status` field — reference table, publicly readable only through published projects that use it (Data Model Conventions §4).
- Deletable only when no project (in any status) references it via `categoryId` (FR-032; research.md §5).

## `projectTechnologies`

| Field | Type | Notes |
|---|---|---|
| `name` | string | Required, unique, 1–60 chars |
| `slug` | string | Required, unique, address-safe identifier |

- Index: `by_slug`.
- No `sortOrder` and no `status` — displayed alphabetically by `name` (FR-013); no admin-defined order, matching the catalog's documented shape exactly.
- Deletable only when no project (in any status) references it in `technologyIds` (FR-032; research.md §5).

## Shared validators (`convex/lib/validators.ts`)

Adds to the existing `status` union:

- `projectStage = v.union(v.literal("planned"), v.literal("in-progress"), v.literal("released"), v.literal("archived"))`
- `projectImageKind = v.union(v.literal("screenshot"), v.literal("diagram"))`
- Field-length, array-count, and `https:` URL checks are plain functions (Convex validators can't express length/regex) exported from `convex/lib/validators.ts` and called at the top of each `admin*Create`/`admin*Update` handler, throwing a field-named error on the first failing field, storing nothing.

## Shared slug helper (`convex/lib/slugs.ts`, new — research.md §4)

- `slugify(text)` → lowercase, hyphenated, ASCII.
- `isValidSlug(slug)` → the pattern `slugify` produces.
- Used by `projects.ts`, `projectCategories.ts`, `projectTechnologies.ts` for propose-on-create and format validation; each table's own `adminCreate`/`adminUpdate` still checks its own `by_slug` index inside the same mutation for the actual uniqueness guarantee (slugs are unique within each table, not globally).

## State transitions

`projects`:

```
draft ⇄ review ⇄ published ⇄ archived
```

- Any status may move to any other status directly (FR-019) — not a strict linear chain.
- First transition into `published` sets `publishedAt`; never cleared afterward, including when later moved to `archived`.
- Deletion (not a status transition) is only allowed from `draft` with `publishedAt` unset (FR-023); it also removes the project's `projectImages` rows (without touching the underlying `mediaAssets`). Otherwise "remove" means transitioning to `archived`.
- Publishing is additionally gated: every attached image's referenced `mediaAssets.altText` must be present (FR-028, research.md §7).

`projectImages`: no independent lifecycle — rows are created on attach and removed on detach or when their parent project is hard-deleted; they never carry their own `status`.

`projectCategories` / `projectTechnologies`: no lifecycle; rows exist until explicitly deleted, and deletion is refused while any project (any status) still references them (FR-032).

## Audit entries written by this feature

Every admin mutation calls the existing `writeAudit(ctx, { actorId, action, entityTable, entityId, summary?, changedFields? })` helper (`convex/lib/audit.ts`, unchanged) in the same transaction as the change:

| Action | `entityTable` | `changedFields` example |
|---|---|---|
| `projects.create` | `projects` | all fields provided at creation |
| `projects.update` | `projects` | names of fields that changed |
| `projects.setStatus` | `projects` | `["status"]` (plus `["status", "publishedAt"]` on first publish) |
| `projects.move` | `projects` | `["sortOrder"]` |
| `projects.setFeatured` | `projects` | `["featured"]` |
| `projects.archive` | `projects` | `["status"]` |
| `projects.delete` | `projects` | `["_deleted"]` |
| `projects.setCover` | `projects` | `["coverAssetId"]` |
| `projectImages.attach` | `projectImages` | `["projectId", "assetId", "kind"]` |
| `projectImages.detach` | `projectImages` | `["_deleted"]` (plus a separate `projects.setCover` entry if the cover was cleared as a side effect) |
| `projectImages.move` | `projectImages` | `["sortOrder"]` |
| `projectImages.update` | `projectImages` | names of changed fields (`kind`, `caption`) |
| `projectCategories.create` / `.update` / `.move` / `.delete` | `projectCategories` | names of changed fields, or `["_deleted"]` |
| `projectTechnologies.create` / `.update` / `.delete` | `projectTechnologies` | names of changed fields, or `["_deleted"]` |

No audit entry ever contains `description`, `objectives`, `architecture`, `caption`, or other content bodies — only field *names* (FR-036).
