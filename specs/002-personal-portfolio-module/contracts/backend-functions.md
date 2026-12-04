# Contract: Backend Functions

All functions declare argument validators (`v.*`). Admin functions call `requireAdmin` first (throws `Unauthenticated`/`Forbidden`, unchanged from feature 001). Errors use generic messages naming the offending field, never the submitted value.

## `convex/profile.ts`

| Function | Kind | Caller | Args | Returns | Behavior |
|---|---|---|---|---|---|
| `getPublished` | query | anyone | none | profile fields (no `status`/internal fields) or `null` | Reads `by_status_key`, constraining `status = "published"` and `key = "main"` in the index |
| `adminGet` | query | admin | none | full profile document or `null` (not yet created) | `requireAdmin` first; reads `by_key` |
| `adminSave` | mutation | admin | `{ displayName, headline, bio, location?, email?, links: ProfileLink[], status }` | updated document | `requireAdmin` first; validates required fields/lengths/URLs/email (research.md §9–10); creates on first call (`key: "main"`), updates thereafter; stamps `publishedAt` on first `published`; writes audit `profile.save` with changed field names |

## `convex/experiences.ts`, `education.ts`, `skills.ts`, `certifications.ts`

Each file exposes the same shape (fields differ per data-model.md):

| Function | Kind | Caller | Args | Returns | Behavior |
|---|---|---|---|---|---|
| `listPublished` | query | anyone | none | array, `status`-filtered, ordered by `sortOrder`/`_creationTime`, with internal fields (`status`) stripped | Reads `by_status_sortOrder` with `.eq("status", "published")` |
| `adminList` | query | admin | optional `{ status? }` filter | all or matching documents, ordered by `sortOrder`/`_creationTime` | `requireAdmin` first; use `by_status_sortOrder` when a status is supplied |
| `adminCreate` | mutation | admin | type-specific required/optional fields (no `status`, `sortOrder`) | new document | `requireAdmin`; validates fields; `status` forced to `"draft"`; `sortOrder = nextSortOrder(...)`; audit `<table>.create` |
| `adminUpdate` | mutation | admin | `{ id, ...partial fields }` | updated document | `requireAdmin`; validates changed fields; audit `<table>.update` with names of fields that changed |
| `adminSetStatus` | mutation | admin | `{ id, status }` | updated document | `requireAdmin`; stamps `publishedAt` on first transition to `published`; audit `<table>.setStatus` |
| `adminMove` | mutation | admin | `{ id, direction: "up" \| "down" }` | `{ ok: true }` | `requireAdmin`; uses `moveEntry` (research.md §7); rejects with a clear message if already first/last; audit `<table>.move` |
| `adminRemove` | mutation | admin | `{ id, confirmDelete?: boolean }` | `{ archived: true }` or `{ deleted: true }` | `requireAdmin` first. Only a current draft with no `publishedAt` can be hard-deleted, and only with confirmation (audit `<table>.delete`); reject without confirmation. Reject already archived records. All other removals archive (audit `<table>.archive`), regardless of `confirmDelete`. |

## Shared helpers (not callable from clients)

- `requireAdmin(ctx)` — unchanged from feature 001 (`convex/lib/auth.ts`).
- `writeAudit(ctx, entry)` — unchanged from feature 001 (`convex/lib/audit.ts`).
- `nextSortOrder(ctx, table)`, `moveEntry(ctx, table, id, direction)` — new, `convex/lib/ordering.ts` (research.md §7).
- Field-length/date/URL/email validation functions — new, `convex/lib/validators.ts` (research.md §9–10).

## Contract tests (one file per table under `tests/convex/`)

For `profile`:

1. `getPublished` returns `null` when no profile exists, and when status is draft/review/archived.
2. `getPublished` returns the profile only when `status === "published"`.
3. `adminGet`/`adminSave` reject signed-out and non-admin callers.
4. `adminSave` rejects missing `displayName`/`headline`/`bio`, over-length fields, non-`https` link URLs, and malformed email — storing nothing.
5. First `adminSave` creates the singleton; a second call updates the same document (never a second one).
6. First transition to `published` sets `publishedAt`; moving to `archived` afterward keeps it.
7. Every successful `adminSave` writes exactly one `profile.save` audit record with changed field names, never `bio`/`email` values.

For each of `experiences`, `education`, `skills`, `certifications` (repeat the pattern, substituting fields):

1. `listPublished` returns only `status === "published"` entries, ordered by `sortOrder` then `_creationTime`, and omits a skill's group heading entirely when it has no published member (covered in a `lib/portfolio/group-skills.test.ts` unit test, not a Convex test).
2. `adminList`/`adminCreate`/`adminUpdate`/`adminSetStatus`/`adminMove`/`adminRemove` all reject signed-out and non-admin callers.
3. `adminCreate` defaults to `status: "draft"` and appends at the end of the order.
4. `adminCreate`/`adminUpdate` reject an end date before a start date, an invalid calendar date, an over-length field, and (certifications only) a non-`https` `credentialUrl` — storing nothing.
5. `adminMove` swaps `sortOrder` with the correct neighbor and is a no-op/clear rejection at either end of the list.
6. `adminRemove` only hard-deletes a never-published draft with confirmation. A review record with no `publishedAt` and a formerly published record returned to draft are archived even with confirmation. An already archived record or an unconfirmed eligible draft is not changed. `adminSetStatus` preserves the first `publishedAt` through later transitions.
7. Every successful admin mutation writes exactly one audit record in the same transaction, with the verified `actorId`, action, entity table and ID, and changed field names. Check archive and hard-delete outcomes separately. Rejected calls change no content and write no change record.
