# Data Model: Media Management

One new table, `mediaAssets`, in `convex/schema.ts`. Widening only (new table, new indexes); no backfill or tightening step is needed. The Convex R2 component adds its own internal tables under the `r2` component namespace; they are not part of this app's schema and are not used as a metadata source (research.md §1).

## `mediaAssets`

| Field | Type | Notes |
|---|---|---|
| `key` | `string` | Random R2 object key: `crypto.randomUUID()` + `.` + canonical extension (`jpg`, `png`, `webp`, `pdf`). Never derived from filename or any content text. Unique. |
| `kind` | `"image" \| "document"` | Derived from the content type at start-upload. |
| `contentType` | `string` | One of the allow-list values. Set from the declared type at start, then verified against file content at confirm (a mismatch rejects the upload). |
| `sizeBytes` | `number` | Declared at start; overwritten with the verified object size at confirm. ≤ 20 MiB. |
| `width?` | `number` | Images only; set at confirm. Positive integer. |
| `height?` | `number` | Images only; set at confirm. Positive integer. |
| `altText?` | `string` | Images only. Trimmed, ≤ 500 chars. May be absent or empty (flagged in the library). Required for public display, enforced by the module that publishes the content. |
| `exif?` | `record<string, any>` | Images only. Parsed EXIF as extracted, minus GPS/location keys, binary values removed, dates as ISO strings, omitted entirely if over 16 KB serialized. Admin-only; never in public responses. `v.any()` is used for the values because EXIF field types vary by camera (documented with a comment at the definition). |
| `originalFilename?` | `string` | Display only. Sanitized: base name only (no path segments), control characters removed, ≤ 200 chars. |
| `uploadedBy` | `string` | Clerk user ID from the verified token. |
| `state` | `"pending" \| "ready" \| "deleting"` | Technical upload state, intentionally not the content `status`. `deleting` is new in this feature (research.md §5). |
| `deleteRequestedBy?` | `string` | Clerk user ID of the admin who requested deletion; set only while `state === "deleting"` so the audit entry is attributed correctly even when the cron finishes a delete that storage failure interrupted. |
| `searchText` | `string` | Lowercased `originalFilename` + `altText`, built by the shared `buildSearchText` helper; recomputed whenever alt text changes. |

Indexes:

| Index | Fields | Used by |
|---|---|---|
| `by_key` | `key` | Existence/uniqueness check at start, key lookups in cleanup |
| `by_state` | `state` | Library listing (newest first via the implicit creation-time tiebreaker), cleanup scans |
| `by_state_kind` | `state`, `kind` | Library listing filtered by images/documents |
| `search_text` (search) | search field `searchText`; filter fields `state`, `kind` | Library search |

Not stored: image/file bytes, signed upload URLs, GPS coordinates, any credential.

## State transitions

```text
                 adminStartUpload
   (no row) ───────────────────────────▶ pending
                                            │   │
              confirm succeeds              │   │ confirm rejects (type/size/dimensions/missing object)
              (markReady + audit)           │   │ or cron: pending older than 24 h
                                            ▼   ▼
                                          ready   (row and R2 object deleted)
                                            │
                    adminDelete: usage re-checked, then marked deleting (same transaction)
                                            ▼
                                        deleting ──(R2 object removed)──▶ (row deleted, audit written)
                                            ▲
                      cron retries rows stuck in deleting > 1 h if storage was unreachable
```

Rules:

- Only `ready` assets are listed in the library, attachable to content (`requireReadyAsset`), or returned by `getPublicMedia`.
- `pending → ready` happens only inside the confirm path, by the same admin who started it, within 15 minutes of start, after server-side verification.
- `ready → deleting` is refused when `getAssetUsages` returns anything (including draft, review, and archived usages).
- Transitions never skip states; there is no `ready → pending`.

## Validation rules (from the spec)

- Allowed content types: `image/jpeg`, `image/png`, `image/webp`, `application/pdf` (FR-005). Everything else is rejected at start and at confirm.
- `sizeBytes` in `1 … 20 971 520` at start (declared) and at confirm (actual) (FR-006).
- Images must have readable positive-integer `width` and `height` at confirm (FR-008).
- `exif` never contains keys beginning with `GPS` and is under 16 KB serialized (FR-009; Edge Cases).
- `altText` only on images; ≤ 500 chars after trimming (FR-018).
- `originalFilename` is metadata only and is never used to build `key`, URLs, or storage paths (FR-003).

## Related shapes (not tables)

### `MediaUsage` (returned by the usage registry; computed, never stored)

| Field | Type | Notes |
|---|---|---|
| `contentType` | `string` | Human label of the owning content, e.g. `"Project"`, `"Profile"` |
| `entityId` | `string` | ID of the referencing record |
| `title` | `string` | Display title of the referencing record |
| `status?` | `string` | Content lifecycle status, shown so draft/archived usages are visible |
| `adminHref?` | `string` | Admin route to open the record |

### `PublicMedia` (returned by `getPublicMedia`; the only shape that may reach public pages)

| Field | Type | Notes |
|---|---|---|
| `url` | `string` | Custom-domain CDN URL built by `buildMediaUrl(key)` |
| `contentType` | `string` | |
| `width?`, `height?` | `number` | Images |
| `altText?` | `string` | Images |

Explicitly absent: `exif`, `uploadedBy`, `originalFilename`, `sizeBytes`, `state`, `searchText`, `_id`.

## Audit entries (existing `auditLogs` table, no schema change)

| Action | `entityTable` | `changedFields` | When |
|---|---|---|---|
| `media.upload` | `mediaAssets` | `["state", "width", "height", "exif", "sizeBytes"]` (fields actually set) | `markReady` succeeds |
| `media.updateAltText` | `mediaAssets` | `["altText"]` | Alt text saved |
| `media.delete` | `mediaAssets` | `[]` (record removed); `summary` names kind and content type, not the filename's contents beyond display name | Row removed after R2 object is gone |

The abandoned-upload cron is a system action and writes no audit entry (spec Assumptions). Audit entries never contain bytes, upload URLs, credentials, or EXIF bodies.

## Cross-feature references

Later content tables reference `mediaAssets` by ID (`profile.photoAssetId`, `profile.resumeAssetId`, `projects.coverAssetId`, `projectImages.assetId`, `articles.coverAssetId`, `photographs.assetId`, `siteSettings.defaultOgAssetId`). Each such field must be indexed by its owning module and surfaced through one `MediaUsageProvider` registered in `convex/lib/mediaUsage.ts`. This feature does not add any of those fields.
