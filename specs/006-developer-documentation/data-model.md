# Data Model: Developer Documentation

Follows `docs/Data Model and Schema Conventions.md` §5.3. Three tables: `documentationSpaces` and `documentationPages` carry the shared `status` lifecycle (`draft | review | published | archived`); `documentationVersions` has no `status` (admin-only, §4). All extend `convex/schema.ts`; `_id` and `_creationTime` are implicit. Limits are in [research.md](./research.md) §13. The `status` validator already lives in `convex/lib/validators.ts`.

## `documentationSpaces`

| Field | Type | Notes |
|---|---|---|
| `slug` | string | Required, unique across spaces (checked via `by_slug` in the same transaction), 1–96 chars, lowercase hyphenated ASCII; proposed from `title`, editable, never auto-changed |
| `title` | string | Required, 1–160 chars |
| `description` | optional string | ≤500 chars |
| `projectId` | optional `v.id("projects")` | Optional link to a Project Showcase project; used only to group spaces on the public listing |
| `sortOrder` | number | Admin order across all spaces; ties by `_creationTime` |
| `status` | shared `status` union | Master switch for public visibility of the space and all its pages |
| `publishedAt` | optional number (epoch ms) | Set on first transition to `published`, kept through `archived`; decides "never published" for deletion. **Added by this feature** (widening change; write back to Data Model §5.3) |
| `updatedAt` | number (epoch ms) | Set by every save |

- Indexes: `by_slug` (`["slug"]`: public lookup and duplicate check), `by_status_sortOrder` (`["status", "sortOrder"]`: public listing).
- Rules:
  - New spaces start as `draft`; at most 50 spaces.
  - Publicly visible only when `status === "published"`. A linked project that is missing or not published is treated as no project on the public listing (clarification); its name is never returned.
  - Moving a space out of `published` hides all its pages without touching their statuses (FR-027).
  - Hard delete only when `status === "draft"`, `publishedAt` is unset, and the space has no pages.

## `documentationPages`

| Field | Type | Notes |
|---|---|---|
| `spaceId` | `v.id("documentationSpaces")` | Required; a page never changes space |
| `parentId` | optional `v.id("documentationPages")` | Absent = top level; must belong to the same space; nesting depth ≤ 4 |
| `slug` | string | Required, unique **within the space** (`by_space_slug`, same transaction), 1–96 chars, lowercase hyphenated ASCII |
| `title` | string | 1–160 chars; may be blank only while draft |
| `body` | string (Markdown) | ≤100,000 chars; plain Markdown, never HTML; may be empty only while not published |
| `sortOrder` | number | Order among siblings (same `spaceId` and `parentId`); ties by `_creationTime` |
| `status` | shared `status` union | New pages start as `draft` |
| `publishedAt` | optional number (epoch ms) | Set on first transition to `published`, kept afterwards |
| `updatedAt` | number (epoch ms) | Set by every save |

- Indexes:
  - `by_space_slug` (`["spaceId", "slug"]`): public page lookup, duplicate check, and "space has pages" check.
  - `by_space_parent_sortOrder` (`["spaceId", "parentId", "sortOrder"]`): admin outline, sibling ordering/append, "has children", move validation. (From the catalog.)
  - `by_status_spaceId` (`["status", "spaceId"]`): public outline of one space's published pages. **Added by this feature** (Constitution II requires a `status`-first index on every content table; write back to Data Model §5.3).
- **No `searchText` field and no `search_text` index** are added; they arrive with Milestone 13 as a widening change (Data Model §7, §9), as in feature 003.
- Rules:
  - Public visibility requires the page **and** its space to be `published` (child inherits parent, Data Model §4). A published page under an unpublished parent page stays public and is shown under its nearest published ancestor (research §6).
  - Publishing requires non-empty `title` and `body`.
  - A page cannot be its own ancestor; moving to a new parent appends at the end of that parent's children; descendants move with it; `depth(target) + 1 + height(subtree) ≤ 4`.
  - At most 300 pages per space.
  - Hard delete only when `status === "draft"`, `publishedAt` is unset, and the page has no children. Anything else is archived.

## `documentationVersions`

Immutable; separate documents, never embedded (Data Model §10). Admin-only: no public function reads this table.

| Field | Type | Notes |
|---|---|---|
| `pageId` | `v.id("documentationPages")` | Required |
| `version` | number | Sequential per page starting at 1, no gaps; next = latest + 1 read in the same transaction |
| `title` | string | Snapshot of the page title at save |
| `body` | string (Markdown) | Snapshot of the page body at save |
| `savedBy` | string | Clerk user ID (token `subject`) of the admin |
| `savedAt` | number (epoch ms) | Set by the mutation |

- Index: `by_page_version` (`["pageId", "version"]`), read descending for history and for "latest".
- Rules: never updated, renumbered, or deleted by any function. All versions are kept.

## Relationships

```text
projects (003) 0..1 ──< documentationSpaces 1 ──< documentationPages >── 0..1 parent page (same space)
                                                      1
                                                      └──< documentationVersions
```

## State transitions

```text
Space/Page:  draft ⇄ review ⇄ published ⇄ archived     (any transition allowed)
             first -> published sets publishedAt

Version recorded (page only) when the saved status is published AND
  (previous status was not published  OR  title changed  OR  body changed)
Never recorded: leaving published; saving a non-published page;
                address/parent/position-only changes; unchanged re-save.
```

## Audit entries (`auditLogs`, field names only, via `writeAudit`)

| Action | Source |
|---|---|
| `documentation.space.create` / `.update` / `.reorder` / `.remove` | `documentationSpaces` admin mutations (status changes are `update` with `status` in `changedFields`) |
| `documentation.page.create` / `.update` / `.move` / `.reorder` / `.remove` | `documentationPages` admin mutations; `summary` is `recorded version N` and/or `content restored from version M`, never content |

`entityTable` is `documentationSpaces` or `documentationPages`. No record contains a body, version body, or description.

## Schema evolution

All additions are new tables or optional fields on new tables (widening only). Write back to `docs/Data Model and Schema Conventions.md` §5.3 during implementation: `documentationSpaces.publishedAt?`, the `by_status_spaceId` index on `documentationPages`, and the note that `searchText` is deferred.
