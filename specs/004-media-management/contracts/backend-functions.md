# Contract: Backend Functions (Media Management)

Convex functions in `convex/media.ts` (default runtime) and `convex/mediaStorage.ts` (`"use node"`, actions only). Every public function below is **admin-only**: it calls `requireAdmin` first and throws `Unauthenticated` / `Forbidden` otherwise. There is **no** public (unauthenticated) function in either file; the public path to media is the shared helper in the second section, called by content modules from their own published-only queries.

## Admin functions

### `convex/media.ts`

| Function | Type | Args | Returns | Behavior |
|---|---|---|---|---|
| `adminStartUpload` | mutation | `{ filename: string, contentType: string, sizeBytes: number }` | `{ assetId: Id<"mediaAssets">, uploadUrl: string, contentType: string }` | `requireAdmin`; rejects a `contentType` not on the allow-list, `sizeBytes` ≤ 0 or > 20 MiB; sanitizes `filename`; `key = randomUUID + "." + ext`; checks `by_key` for collision (regenerates once, then throws); inserts `state: "pending"`, `uploadedBy`, `searchText`; presigns a `PutObject` bound to bucket, key, and content type for 300 s; **no audit entry** (nothing is changed for the library until confirm) |
| `adminList` | query | `{ kind?: "image" \| "document", search?: string, paginationOpts }` | paginated `MediaListItem[]` | `requireAdmin`; blank `search` → `by_state` / `by_state_kind` newest first; non-blank → search index on `searchText` filtered to `state="ready"` (+ `kind`); returns only `ready` assets; trims and length-limits `search` |
| `adminGet` | query | `{ id: Id<"mediaAssets"> }` | `MediaDetails \| null` | `requireAdmin`; returns `null` unless `state === "ready"`; includes all stored fields, `url`, and `usages` from `getAssetUsages` |
| `adminUpdateAltText` | mutation | `{ id, altText: string }` | updated `MediaDetails` | `requireAdmin`; asset must be `ready` and `kind === "image"`; trims; ≤ 500 chars; empty clears the field; recomputes `searchText`; audit `media.updateAltText` (`changedFields: ["altText"]`) |

`MediaListItem`: `{ _id, kind, contentType, originalFilename?, altText?, width?, height?, sizeBytes, url, missingAlt: boolean, _creationTime }`.

`MediaDetails`: `MediaListItem` plus `{ exif?, uploadedBy, key, usages: MediaUsage[] }`. (`key` is admin-only here.)

### `convex/mediaStorage.ts` (Node actions)

| Function | Type | Args | Returns | Behavior |
|---|---|---|---|---|
| `adminConfirmUpload` | action | `{ assetId }` | `{ ok: true, assetId } \| { ok: false, code, message }` | Authorizes through `requireAdmin` (via `ctx.auth`). Loads the asset (internal query); requires `uploadedBy` = caller, `state = "pending"`, age < 15 min. `HeadObject` then `GetObject`; checks size, sniffs type, reads dimensions (images), parses and sanitizes EXIF; calls `internal.media.markReady` (writes audit `media.upload`). On any rejection: deletes the R2 object, calls `internal.media.discardPending`, returns the error code. Auth failures throw; validation failures return `{ ok: false }` |
| `adminDelete` | action | `{ assetId }` | `{ ok: true } \| { ok: false, code: "in_use", usages: MediaUsage[] } \| { ok: false, code: "storage_unavailable" }` | `requireAdmin`; calls `internal.media.beginDelete` (re-checks `getAssetUsages` and `state === "ready"`, sets `deleting`); if in use returns `in_use` with usages and changes nothing; deletes the R2 object (missing = success); calls `internal.media.finishDelete` (removes row, writes audit `media.delete`). If storage fails the asset stays `deleting` (hidden) and the cron retries |

Rejection codes for `adminConfirmUpload`: `not_pending`, `forbidden_owner`, `expired`, `object_missing`, `too_large`, `empty_file`, `unsupported_type`, `type_mismatch`, `unreadable_image`. Messages are user-facing, name the reason, and contain no storage details.

### Internal (not callable from clients)

| Function | Type | Purpose |
|---|---|---|
| `internal.media.getForConfirm` | query | Load an asset by ID for the action |
| `internal.media.markReady` | mutation | `pending → ready`; set verified `contentType`, `sizeBytes`, `width`, `height`, `exif`; write audit `media.upload` with `actorId` |
| `internal.media.discardPending` | mutation | Delete a `pending` row (rejection path and cron) |
| `internal.media.beginDelete` | mutation | Usage re-check + `ready → deleting` in one transaction; records `deleteRequestedBy` |
| `internal.media.finishDelete` | mutation | Remove a `deleting` row; write audit `media.delete` attributed to `deleteRequestedBy` (also used by the cron when finishing an interrupted delete) |
| `internal.mediaStorage.cleanupAbandoned` | action | Cron target: batch-delete `pending` > 24 h and stuck `deleting` > 1 h (object, then row); reschedules itself if a batch was full; no audit |

## Shared helpers for content modules (`convex/lib/`)

| Helper | Signature | Behavior |
|---|---|---|
| `getPublicMedia` (`mediaPublic.ts`) | `(ctx: QueryCtx, assetId: Id<"mediaAssets">) => Promise<PublicMedia \| null>` | Returns the minimal public shape for a `ready` asset, `null` otherwise (missing, `pending`, `deleting`). **Caller must already have confirmed the parent content is published.** Never returns EXIF, uploader, filename, size, key fields |
| `buildMediaUrl` (`mediaPublic.ts`) | `(key: string) => string` | The single place media URLs are built (`R2_PUBLIC_BASE_URL` + encoded key) |
| `requireReadyAsset` (`mediaPublic.ts`) | `(ctx, assetId, kind?) => Promise<Doc<"mediaAssets">>` | Throws unless the asset exists, is `ready`, and (if given) matches `kind`. For module attach/set-cover mutations (FR-026) |
| `findImagesMissingAltText` (`mediaPublic.ts`) | `(ctx, assetIds: Id<"mediaAssets">[]) => Promise<Id<"mediaAssets">[]>` | IDs of `image` assets with absent/blank alt text. Module `adminSetStatus` calls this and refuses to publish naming them (FR-025) |
| `mediaUsageProviders` / `getAssetUsages` (`mediaUsage.ts`) | `MediaUsageProvider = { contentType: string, find(ctx, assetId): Promise<MediaUsage[]> }`; `getAssetUsages(ctx, assetId): Promise<MediaUsage[]>` | Registry for where-used and delete protection (FR-019, FR-020, FR-028). Providers do indexed lookups on their own tables |
| `buildSearchText` (`searchText.ts`) | `(...parts: (string \| undefined)[]) => string` | Shared searchable-text builder |
| `allowedTypes`, `limits`, `sanitizeFilename`, `sanitizeExif`, `kindForContentType` (`mediaFiles.ts`) | pure | Single source for allow-list and limits, imported by server and client |

## Cron

| Name | Schedule | Target |
|---|---|---|
| `cleanup abandoned media uploads` | hourly | `internal.mediaStorage.cleanupAbandoned` |

## Environment variables (names only)

| Where | Names |
|---|---|
| Convex (per deployment) | `R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE_URL` (existing: `ADMIN_CLERK_USER_IDS`, `CLERK_JWT_ISSUER_DOMAIN`) |
| Vercel / `.env.local` | `NEXT_PUBLIC_MEDIA_BASE_URL` (public hostname for `next/image`; no secret) |

`R2_*` credentials exist only as Convex environment variables and must never appear in `.env.example` values, the repo, or client code. R2 API tokens are scoped to a single bucket with Object Read & Write.

## Behaviors that must hold (map to tests)

1. Every `admin*` function and every action rejects unauthenticated and non-admin callers without side effects (SC-003).
2. `adminStartUpload` rejects disallowed types (SVG, GIF, HEIC, RAW, executables), `sizeBytes` ≤ 0, and > 20 MiB; generates a key matching `^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$` regardless of filename content (FR-003, FR-005, FR-006).
3. `adminList` returns only `ready` assets (never `pending` or `deleting`), newest first, filtered by `kind`, and finds assets by filename or alt text (FR-014 to FR-016).
4. `markReady` only transitions `pending → ready`, only for the uploading admin, and writes exactly one audit entry.
5. `adminUpdateAltText` rejects non-images and over-length text, accepts empty (clears), updates `searchText`, writes an audit entry.
6. `beginDelete` refuses an asset with any registered usage (including draft/archived) and does not change state; with no usage it sets `deleting`, after which `requireReadyAsset` and `getPublicMedia` refuse/return `null` (FR-020, FR-026).
7. `finishDelete` removes the row and writes `media.delete`; a failed storage delete leaves the row in `deleting` and no audit entry.
8. `cleanupAbandoned` selection removes only `pending` older than 24 h and `deleting` older than 1 h; never a `ready` row or a younger `pending` row (FR-013).
9. `getPublicMedia` returns `null` for `pending`/`deleting`/missing assets and its result never contains `exif`, `uploadedBy`, `originalFilename`, `sizeBytes` (FR-023, FR-024).
10. `sanitizeExif` removes every key starting with `GPS`, drops binary values, and returns `undefined` when over 16 KB (FR-009).
11. Audit entries for media never include bytes, URLs, credentials, or EXIF bodies (FR-029).
