# Research: Media Management

## 1. How R2 is integrated (Convex R2 component vs. direct S3)

- **Decision**: Install `@convex-dev/r2` (Tech Stack's documented choice) and use it only for what it does well: reading the per-deployment `R2_*` configuration (`R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`) and exposing one configured S3 client (`r2.client`). Everything else (presigning, HEAD/GET of the uploaded object, delete) goes through that client in one wrapper, `convex/lib/r2.ts`. We do **not** use the component's `clientApi` (`generateUploadUrl`, `syncMetadata`, `deleteObject`) and do not rely on its internal metadata table.
- **Rationale**: The component's stock `clientApi.generateUploadUrl` takes no arguments, generates its own key, and can only be gated by a `checkUpload` callback; it cannot bind a URL to one pending asset, a content type, or a short expiry, and its `syncMetadata` would create a second metadata record that competes with `mediaAssets` (constitution V: no second way to do something). The component's documented "custom key" path (`r2.generateUploadUrl(key)`) still has a default expiry and no content-type binding. Presigning with our own `PutObjectCommand` gives FR-031 (single-purpose, time-limited) directly. The client and credentials handling remain the component's, so credentials live only in Convex env.
- **Alternatives**: Drop the component and build an S3 client by hand (rejected: Tech Stack names the component, and it already validates config and builds the R2-flavored client); use `clientApi` as-is with `checkUpload = requireAdmin` (rejected: unbound URL, random key chosen by the component, no pending record, duplicate metadata).

## 2. Upload flow and presigned URL hardening

- **Decision**: Three steps.
  1. `adminStartUpload({ filename, contentType, sizeBytes })` (mutation): `requireAdmin`; validate declared type against the allow-list and declared size ≤ 20 MB; key = `crypto.randomUUID()` + canonical extension for the type; insert `mediaAssets` row with `state: "pending"`; presign `PutObjectCommand({ Bucket, Key, ContentType })` with `expiresIn: 300`; return `{ assetId, uploadUrl, contentType }`.
  2. Browser `PUT`s the file to `uploadUrl` with the exact `Content-Type` header (XMLHttpRequest, for progress events).
  3. `adminConfirmUpload({ assetId })` (Node action): verifies the object and calls an internal mutation that sets `ready` or rejects (see §3).
- **Rationale**: The URL is only ever produced by an admin-checked mutation (spec FR-001, Engineering Principles §2.3). It authorizes exactly one key, one content type, for five minutes. A presigned PUT cannot enforce a size cap, so size is checked three times (declared, `HeadObject.ContentLength`, actual downloaded byte length). Declared values are never trusted for the stored record; the confirm step overwrites them with verified values.
- **Residual risk (accepted)**: Within the five-minute window the admin's own browser could re-PUT to the same key after confirm. Only the single admin holds the URL, and re-confirmation is not offered, so this is not exploitable by anyone else; documented rather than engineered around.
- **Alternatives**: Server-side proxy upload through a Convex action (rejected: 20 MB through an action doubles transfer and hits action limits); client-side verification only (rejected: violates "backend is the security boundary"); fixed-size POST policy (rejected: R2 does not support S3 POST policies the way S3 does).

## 3. Server-side verification, dimensions, and EXIF

- **Decision**: `adminConfirmUpload` is the only `"use node"` entry point. It: (a) requires admin identity and that `asset.uploadedBy` equals the caller; (b) requires `state === "pending"` and age under 15 minutes; (c) `HeadObject` (exists, `ContentLength` ≤ 20 MB, > 0); (d) `GetObject` into a `Uint8Array`; (e) sniffs the real type with `file-type` and requires it to equal the asset's declared (signed) `contentType` and be allow-listed; (f) for images, reads width/height with `image-size` (failure rejects the upload) and parses EXIF with `exifr` using options that skip GPS and thumbnail/maker-note blocks; (g) runs `sanitizeExif` (drops binary values, converts dates to ISO strings, removes any key starting with `GPS`, removes non-Convex-safe keys, and omits the field entirely if the serialized result would exceed 16 KB); (h) calls internal mutation `markReady` with verified values and writes the audit entry. Any failure after the object exists deletes the R2 object, deletes the pending row, and returns a typed error code the UI turns into a message.
- **Rationale**: Type is judged from content (spec edge case: renamed executable). Parsing in a Node action keeps these libraries out of the default runtime and out of the browser. EXIF is stored as extracted minus location, which satisfies the data model ("as extracted") and the constitution ("no precise coordinates stored") simultaneously. The 16 KB cap protects document size (Convex 1 MiB limit) from large embedded blocks; because it drops the whole field rather than truncating, stored EXIF is never partial or misleading.
- **Alternatives**: Extract EXIF/dimensions in the browser (rejected: trust boundary, and spec FR-008 says reject unreadable images); `sharp` for metadata (rejected: heavier native dependency for something `image-size` + `exifr` do; resizing is out of scope); trusting the declared `Content-Type` (rejected: spec FR-005).
- **Open verification item**: confirm `exifr` options and `file-type` ESM work inside Convex's Node bundler during the first implementation task; if a bundling issue appears, mark the package as an external package in `convex.json`.

## 4. Separate buckets for development, preview, and production

- **Decision**: No new mechanism. Each environment already has its own Convex deployment (constitution III), and `R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_PUBLIC_BASE_URL` are Convex environment variables, so separate deployments point at separate buckets with separate API tokens scoped to a single bucket. `lib/r2.ts` has `requireR2Config()` that throws a clear error naming the missing variable names (never values) before any signing or storage call; so a deployment with missing or blank config fails safely instead of falling back to another bucket. The preview Convex deployment is its own bucket (`...-preview`). The Next.js side needs only the public media hostname for `next/image`, supplied as `NEXT_PUBLIC_MEDIA_BASE_URL` per Vercel environment (Development, Preview, Production). `.env.example` lists all names, values omitted. Each bucket gets a CORS rule allowing `PUT` (`Content-Type` header) from that environment's site origins, and a custom domain (the R2 `r2.dev` URL is rate limited and not used outside local dev).
- **Rationale**: Reusing the Convex-deployment boundary means there is no code path that could select a bucket by flag; isolation is a deployment property. This answers the spec's deferred "how environments use separate buckets" question without added moving parts.
- **Alternatives**: One bucket with `dev/` and `prod/` prefixes (rejected: violates constitution III and shares credentials); a `MEDIA_ENV` switch in code (rejected: a second way to pick a bucket).

## 5. Asset state machine (`pending` → `ready`, plus `deleting`)

- **Decision**: Add a third state value, `"deleting"`, to the documented `pending | ready`. Transitions: `pending → ready` (confirm succeeds); `pending → (row deleted)` (confirm rejects, or cleanup); `ready → deleting → (row deleted)` (admin delete). Only `ready` assets appear in the library, can be attached, and are resolved publicly. `deleting` assets are hidden everywhere and finished by the delete action, or retried by the hourly cleanup if the delete action failed.
- **Rationale**: The spec requires that a storage failure during delete must not leave a stored file without a record, and that usage be re-checked at delete time so an in-use asset is never deleted. A two-phase delete needs a durable marker between "usage verified" and "file gone". Marking `deleting` in a single mutation (after re-checking usage in the same transaction) atomically blocks any new attachment (attach requires `ready`), closing the race; then the R2 object is removed; then the row is removed. If storage is unreachable the asset stays `deleting`, invisible, and is retried. It costs one literal in a union and one `by_state` lookup in the cron.
- **Alternatives**: Delete the row first, then the object from a scheduled action (rejected: a persistent storage failure orphans an object with no record, which the spec forbids); delete the object first, then the row (rejected: a failure or a racing attach leaves a `ready` row with no bytes, a broken image on a public page); keep two states and accept the race (rejected: "never deleted while in use" would be best-effort).

## 6. Where-used and delete protection: one registry

- **Decision**: `convex/lib/mediaUsage.ts` exports a typed `MediaUsageProvider` (`{ contentType, find(ctx, assetId) → MediaUsage[] }`) and a `mediaUsageProviders` array. `getAssetUsages` runs every registered provider and concatenates results; delete refuses when the combined list is non-empty. At this milestone the array is empty (no module tables reference assets yet). Each later module adds its provider as one array entry that performs an indexed lookup on its own table (for example Project Showcase's `projectImages.by_assetId` and `projects.by_coverAssetId`, which feature 003's plan already commits to).
- **Rationale**: Satisfies FR-019, FR-020, FR-028 with one mechanism and no denormalized copy that could drift (a separate `mediaUsages` table would need every module mutation to keep it in sync, duplicating the source of truth the foreign-key fields already are). Providers are plain functions invoked only by the media functions, so modules never reach into `mediaAssets` internals and media never reaches into module tables directly. Providers return each usage's content type, title, entity ID, and status (so the admin sees draft/archived usages, per the spec) plus an admin route to open it.
- **Alternatives**: `mediaUsages` link table (rejected above); each module exposing a public admin query the media UI calls client-side (rejected: client-side checks are not delete protection, and delete must be authoritative on the backend); scanning every table by asset ID in `media.ts` (rejected: couples media to every module and breaks as modules are added).
- **Note for module authors**: providers must use an index on the asset ID field. Any new module field that stores an asset ID must be indexed and registered in the same change.

## 7. Public delivery and the "published means public" rule

- **Decision**: `media.ts` exports no public (unauthenticated) function. A single helper, `getPublicMedia(ctx, assetId)` in `convex/lib/mediaPublic.ts`, returns `{ url, width?, height?, altText?, contentType }` for a `ready` asset and `null` otherwise. Content modules call it only from their own public queries, after those queries have already filtered on `status == "published"` for the parent. Companions: `findImagesMissingAltText(ctx, assetIds)` (module `adminSetStatus` uses it to refuse publishing) and `requireReadyAsset(ctx, assetId, kind?)` (module attach mutations use it, FR-026).
- **Rationale**: Visibility stays decided where the content's status lives (Data Model §4: "child records inherit visibility from their parent"), while the shape and URL construction are decided in exactly one place, so no module can accidentally return EXIF, uploader, filename, or key details (FR-024). The helper omits `originalFilename`, `exif`, `uploadedBy`, `sizeBytes`, and `key` (the URL embeds the key by necessity).
- **Alternatives**: A public `media.get(id)` query with usage checks (rejected: makes media enumerable by ID, violates FR-022); signed short-lived URLs for public pages (rejected: defeats CDN caching and `next/image` optimization, and the data model explicitly chooses unguessable keys on a custom domain).

## 8. Library listing, filtering, and search

- **Decision**: Add `searchText` (lowercased original filename + alt text, built by the new shared `buildSearchText`) to `mediaAssets`, a search index `search_text` (search field `searchText`, filter fields `state` and `kind`), and indexes `by_key`, `by_state`, `by_state_kind`. `adminList` takes `{ kind?, search?, paginationOpts }`: with a non-blank `search` it uses `withSearchIndex("search_text")` filtered to `state = "ready"` (and `kind` if given); otherwise it uses `by_state` or `by_state_kind` ordered descending by creation time. Results are paginated and return only the fields the grid needs (id, kind, content type, original filename, alt text presence/text, width/height, URL). `adminUpdateAltText` recomputes `searchText` in the same mutation.
- **Rationale**: Meets FR-014 to FR-016 and constitution IV (no scan-and-filter; search index for text). `by_state_kind` is a new index, i.e., widening, allowed under the schema-change rule. Search results come back in relevance order, not newest first; acceptable and standard for search.
- **Alternatives**: Client-side filtering of the full list (rejected: breaks at 1,000 assets and violates the indexing rule); separate search indexes per field (rejected: one combined field is enough).

## 9. Cleanup of abandoned uploads

- **Decision**: `convex/crons.ts` runs hourly an internal action that (a) reads up to 100 `pending` rows with `_creationTime` older than 24 hours via `by_state`, deletes each R2 object (missing is success) then the row; (b) retries `deleting` rows older than one hour the same way; (c) reschedules itself immediately if either batch was full. It never touches `ready` rows or younger `pending` rows, and writes no audit entry (system action, not an admin change; summary is logged to server logs).
- **Rationale**: Hourly against a 24-hour age yields removal within 25 hours of abandonment, comfortably inside the 48-hour success criterion. R2 delete is idempotent so a half-completed run is safe to repeat.
- **Alternatives**: R2 lifecycle rule for incomplete objects (rejected: only affects the objects, not the rows, and the row is the source of truth); cleanup at next library visit (rejected: nondeterministic).

## 10. Serving, previews, and `next/image`

- **Decision**: URLs are `R2_PUBLIC_BASE_URL + "/" + key` built only by `buildMediaUrl(key)` in `lib/mediaPublic.ts`. Admin previews and public images alike use these CDN URLs; `next.config.ts` adds `images.remotePatterns` for the hostname parsed from `NEXT_PUBLIC_MEDIA_BASE_URL`. Grid thumbnails use `next/image` with a small `sizes`; EXIF and details previews are shown in the Sheet. PDFs show a document icon, filename, and size; opening one uses the same URL in a new tab. No custom resizing pipeline (FR-032).
- **Rationale**: The component README explicitly recommends custom-domain CDN URLs (permanent, cached) over `getUrl` signed URLs (expire in 15 minutes, bypass the CDN cache) for public assets, and the data model already specifies a custom domain. Using one URL builder keeps a future move to Cloudflare Images/transform URLs (Tech Stack: "do not build until needed") a one-file change.
- **Alternatives**: Signed `getUrl` links in the admin (rejected: expire while the page stays open, and a second URL scheme to maintain).

## 11. Allowed types, size, and master guidance (values settled for the spec's deferred constraints)

- **Decision**: Allow-list in `convex/lib/mediaFiles.ts` (single source, imported by client and server):

  | Content type | Extension | Kind |
  |---|---|---|
  | `image/jpeg` | `jpg` | image |
  | `image/png` | `png` | image |
  | `image/webp` | `webp` | image |
  | `application/pdf` | `pdf` | document |

  `MAX_UPLOAD_BYTES = 20 * 1024 * 1024`; `PENDING_MAX_AGE_MS = 24h`; `UPLOAD_URL_TTL_S = 300`; `EXIF_MAX_BYTES = 16 * 1024`; `ALT_TEXT_MAX = 500`; `FILENAME_MAX = 200`. The uploader UI shows the master guidance ("web-quality masters, long edge about 3000 to 4000 px; no RAW") as helper text and, for an image whose measured long edge exceeds 6000 px, a non-blocking note after upload.
- **Rationale**: Matches spec defaults; SVG excluded (script-capable), GIF/HEIC/RAW excluded for simplicity. 20 MB comfortably exceeds a 4000 px JPEG master (typically 3 to 10 MB) while bounding action memory.
- **Alternatives**: Allow AVIF/GIF now (deferred, widening the list later is a one-line change with a matching extension entry).

## 12. Client upload experience

- **Decision**: `use-media-upload.ts` owns the sequence per file (client validation → `adminStartUpload` → XHR PUT with progress → `adminConfirmUpload`), exposes per-file `{ status, progress, error }`, runs at most 3 uploads concurrently, and never retries a failed PUT silently (the admin retries; each retry is a fresh start so keys are never reused). Client validation is UX only; the server revalidates everything. The same hook powers the library uploader and the shared picker.
- **Rationale**: One implementation of the upload sequence for the library and every later module (spec FR-027, SC-010). XHR (not `fetch`) is required for upload progress.
- **Alternatives**: `@convex-dev/r2/react` `useUploadFile` (rejected: tied to the unbound `generateUploadUrl`/`syncMetadata` API discussed in §1).

## 13. Authorization from actions

- **Decision**: Widen `requireAdmin`'s parameter type from `QueryCtx | MutationCtx` to `Pick<QueryCtx, "auth">` so queries, mutations, and actions share the one check. Internal mutations/queries used by actions take the verified `actorId` as an argument and are `internal*` (not callable from clients).
- **Rationale**: Constitution I mandates the shared check; actions cannot read the database but can read `ctx.auth`. No behavior change for existing callers.
- **Alternatives**: A second `requireAdminAction` helper (rejected: second way to do the same thing).

## 14. Dependency sequencing with later modules

- **Decision**: This feature ships no content-module UI and registers no usage providers. Features 002/003 (and later) depend on it: Project Showcase's image-picker, alt-text gating, cover selection, and `adminIsAssetReferenced` consume `media-picker.tsx`, `findImagesMissingAltText`, `requireReadyAsset`, `getPublicMedia`, and register one provider each. The profile photo and resume (PF-03) are added by the Portfolio follow-up using the same pieces.
- **Rationale**: Matches the roadmap order (Milestone 06 before 08/09) and the earlier specs' documented assumptions.
