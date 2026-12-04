# Data Model: Personal Portfolio Module

Follows `docs/Data Model and Schema Conventions.md`. Five tables, all under the shared `status` lifecycle (`draft | review | published | archived`) except where noted. Field length and date rules are from [research.md](./research.md) §9–10.

## `profile` (singleton)

| Field | Type | Notes |
|---|---|---|
| `key` | `v.literal("main")` | Always `"main"`; only one document ever exists |
| `displayName` | string | Required, 1–100 chars |
| `headline` | string | Required, 1–160 chars |
| `bio` | string (Markdown) | Required, 1–10,000 chars |
| `location` | optional string | ≤100 chars |
| `email` | optional string | Valid email shape (research.md §10); rendered with anti-scraping assembly, never as plain text in server-rendered HTML |
| `links` | array of `{ label: string, url: string, kind: "github" \| "linkedin" \| "website" \| "other" }` | Ordered list, order = array order; `label` 1–60 chars; `url` must be `https:` |
| `status` | shared `status` union | Controls whether the intro and contact sections are public |
| `publishedAt` | optional number (epoch ms) | Set on first transition to `published`; retained through `archived` |
| `updatedAt` | number (epoch ms) | Set by every save |

- Indexes: `by_status_key` (`["status", "key"]`) for the public lookup with `status = "published"` and `key = "main"`; `by_key` (`["key"]`) for the admin singleton lookup and upsert.
- Not deletable and not creatable twice (FR-014): `adminSave` upserts by `key: "main"` — creates the document on the first save, updates it on every later save.
- `photoAssetId` / `resumeAssetId` (present in `docs/Data Model and Schema Conventions.md` as eventual fields) are intentionally **not** added yet — they depend on Media Management and are out of scope (FR-031); adding them later is a pure schema widen, no redesign of this table.

## `experiences`

| Field | Type | Notes |
|---|---|---|
| `company` | string | Required, 1–160 chars |
| `title` | string | Required, 1–160 chars |
| `location` | optional string | ≤100 chars |
| `startDate` | string | Required; `YYYY-MM-DD` or `YYYY-MM` |
| `endDate` | optional string | Same format; absent = current/"Present"; if present, MUST NOT be before `startDate` |
| `summary` | string (Markdown) | Required, ≤5,000 chars |
| `sortOrder` | number | Admin-defined order; ties broken by `_creationTime` |
| `status` | shared `status` union | |
| `publishedAt` | optional number | Set on first publish |
| `updatedAt` | number | |

- Index: `by_status_sortOrder` (`["status", "sortOrder"]`) — serves both the public list (`.eq("status", "published")`) and the admin reorder lookup (admin reads the whole table, so `.collect()` without the index is also fine per scale notes, but the index keeps the public path indexed per constitution IV).
- Each entry is independent; entries are never grouped or nested, even when `company` repeats (clarification).

## `education`

| Field | Type | Notes |
|---|---|---|
| `institution` | string | Required, 1–160 chars |
| `credential` | string | Required, 1–160 chars |
| `field` | optional string | ≤160 chars |
| `startDate` | optional string | `YYYY-MM-DD` or `YYYY-MM` |
| `endDate` | optional string | Same format; MUST NOT be before `startDate` when both present |
| `summary` | optional string (Markdown) | ≤5,000 chars |
| `sortOrder` | number | |
| `status` | shared `status` union | |
| `publishedAt` | optional number | |
| `updatedAt` | number | |

- Index: `by_status_sortOrder`.

## `skills`

| Field | Type | Notes |
|---|---|---|
| `name` | string | Required, 1–100 chars |
| `group` | string | Required, 1–100 chars; free text (e.g. "Languages") |
| `sortOrder` | number | |
| `status` | shared `status` union | |
| `publishedAt` | optional number | |
| `updatedAt` | number | |

- Index: `by_status_sortOrder`.
- Grouping for display is computed, not stored (research.md §6): category key = `group.trim().toLowerCase()`; displayed label = the raw `group` of the first skill encountered for that key, in `sortOrder` order.

## `certifications`

| Field | Type | Notes |
|---|---|---|
| `name` | string | Required, 1–160 chars |
| `issuer` | string | Required, 1–160 chars |
| `issuedDate` | optional string | `YYYY-MM-DD` or `YYYY-MM` |
| `expiresDate` | optional string | Same format; MUST NOT be before `issuedDate` when both present |
| `credentialUrl` | optional string | Must be `https:` |
| `sortOrder` | number | |
| `status` | shared `status` union | |
| `publishedAt` | optional number | |
| `updatedAt` | number | |

- Index: `by_status_sortOrder`.
- "Expired" (display only, not stored): `expiresDate` is a valid calendar date strictly before today, computed at render/query time — never a stored boolean.

## Shared validators (`convex/lib/validators.ts`)

Adds to the existing `status` union:

- `linkKind = v.union(v.literal("github"), v.literal("linkedin"), v.literal("website"), v.literal("other"))`
- `profileLink = v.object({ label: v.string(), url: v.string(), kind: linkKind })`
- Field-length and date-format checks are plain functions (not Convex validators, since Convex validators can't express length/regex constraints) exported from `convex/lib/validators.ts` and called at the top of each `admin*Create`/`admin*Update`/`adminSave` handler, throwing a field-named error on the first failing field.

## Shared ordering helper (`convex/lib/ordering.ts`)

Used by `experiences.ts`, `education.ts`, `skills.ts`, `certifications.ts` (see research.md §7):

- `nextSortOrder(ctx, table)` → `number`: one more than the current max `sortOrder` in `table` (0 if empty).
- `moveEntry(ctx, table, id, direction)` → swaps `sortOrder` between `id` and its ordered neighbor; no-op (and a clear rejection) if there is no neighbor in that direction.

## State transitions

Identical for all five content types (shared `status` union):

```
draft ⇄ review ⇄ published ⇄ archived
```

- Any status may move to any other status directly (FR-013) — the lifecycle is not a strict linear chain.
- First transition into `published` sets `publishedAt`; it is never cleared afterward, including when later moved to `archived` (`docs/Data Model and Schema Conventions.md` §4).
- `profile` can reach any status but is never deleted (no transition removes the document).
- `experiences` / `education` / `skills` / `certifications`: deletion (not a status transition) is only allowed from `draft` with `publishedAt` unset and `confirmDelete === true` (FR-022). An eligible draft without confirmation is unchanged. Otherwise removal archives without deleting; an already archived entry is unchanged and removal is rejected.

## Audit entries written by this feature

Every admin mutation calls the existing `writeAudit(ctx, { actorId, action, entityTable, entityId, summary?, changedFields? })` helper (`convex/lib/audit.ts`, unchanged) in the same transaction as the change:

| Action | `entityTable` | `changedFields` example |
|---|---|---|
| `profile.save` (create or update) | `profile` | names of fields that changed this call |
| `<table>.create` | e.g. `experiences` | all fields provided at creation |
| `<table>.update` | e.g. `education` | names of fields that changed |
| `<table>.setStatus` | e.g. `skills` | `["status"]` (plus `["status", "publishedAt"]` on first publish) |
| `<table>.move` | e.g. `certifications` | `["sortOrder"]` |
| `<table>.archive` | e.g. `experiences` | `["status"]` |
| `<table>.delete` | e.g. `education` | `["_deleted"]` (record exists only as the audit trail once the document is gone) |

No audit entry ever contains `bio`, `summary`, `email`, or `credentialUrl` values — only field *names*.
