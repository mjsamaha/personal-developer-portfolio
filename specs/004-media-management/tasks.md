---

description: "Task list for Media Management"
---

# Tasks: Media Management

**Input**: Design documents from `/specs/004-media-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md (all present)

**Tests**: Included. Constitution VII requires automated tests for authorization and published-only rules, and plan.md scopes a Vitest + `convex-test` suite for this feature.

**Organization**: Tasks are grouped by user story (from spec.md). Phases are ordered by priority, so the P1 stories (US1, US2, US4) come first, then the P2 stories (US3, US6), then P3 (US5). Story numbers match spec.md.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story the task belongs to (US1 to US6)
- Exact file paths are included in every description

## Path Conventions

Single Next.js + Convex repository (see plan.md Project Structure): `app/`, `components/`, `convex/`, `tests/` at the repository root. The repo's Next.js has breaking changes: before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (see `AGENTS.md`).

## Notes on testing storage

R2 calls are isolated in `convex/lib/r2.ts`. Convex tests that touch upload start or delete MUST mock that module with `vi.mock("../../convex/lib/r2", ...)` (returning a fake presigned URL and resolved delete/head results) so no network or credentials are needed. The `"use node"` actions are validated through quickstart.md against a real development bucket, not in unit tests.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencies, component install, configuration names

- [ ] T001 Install runtime dependencies with `npm install @convex-dev/r2 @aws-sdk/client-s3 @aws-sdk/s3-request-presigner file-type image-size exifr` and commit the resulting `package.json` and `package-lock.json` changes
- [ ] T002 Create `convex/convex.config.ts` that calls `defineApp()` then `app.use(r2)` with `import r2 from "@convex-dev/r2/convex.config.js"` (research.md §1), then run `npx convex dev --once` to confirm the component installs and `convex/_generated/` updates
- [ ] T003 [P] Add shadcn/ui components `alert-dialog`, `badge`, `textarea`, and `label` using the shadcn CLI (`npx shadcn@latest add alert-dialog badge textarea label`) into `components/ui/`, keeping the existing dark theme tokens
- [ ] T004 [P] Update `.env.example`: add Convex-side comment lines listing `R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE_URL` (set with `npx convex env set`, never in this file), and add `NEXT_PUBLIC_MEDIA_BASE_URL=` as a name-only variable; no values (FR-030)
- [ ] T005 [P] Update `next.config.ts`: add `images.remotePatterns` built from the hostname of `process.env.NEXT_PUBLIC_MEDIA_BASE_URL` (HTTPS, parsed with `new URL`; empty list when unset so the build still works without it), preserving existing `cacheComponents`, `partialPrefetching`, and `turbopack` settings

**Checkpoint**: Dependencies installed, component registered, configuration names documented.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, shared validators and pure helpers, widened auth, and the usage registry that every story relies on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 [P] Add shared validators to `convex/lib/validators.ts`: `mediaKind` = `v.union(v.literal("image"), v.literal("document"))` and `mediaState` = `v.union(v.literal("pending"), v.literal("ready"), v.literal("deleting"))` (data-model.md), leaving the existing `status` validator untouched
- [ ] T007 [P] Create `convex/lib/searchText.ts` exporting `buildSearchText(...parts: (string | undefined)[]): string` that drops undefined/blank parts, joins with a single space, and lowercases (shared helper required by constitution IV)
- [ ] T008 [P] Create `convex/lib/mediaFiles.ts` (pure, no Convex imports, usable by server and client) exporting: `allowedTypes` mapping `image/jpeg`→`{ ext: "jpg", kind: "image" }`, `image/png`→`png`/image, `image/webp`→`webp`/image, `application/pdf`→`pdf`/document; `kindForContentType(contentType)` returning the kind or `undefined`; `limits` with `MAX_UPLOAD_BYTES = 20 * 1024 * 1024` (20 971 520), `PENDING_MAX_AGE_MS = 24h`, `STUCK_DELETING_MS = 1h`, `CONFIRM_WINDOW_MS = 15 min`, `UPLOAD_URL_TTL_S = 300`, `EXIF_MAX_BYTES = 16 * 1024`, `ALT_TEXT_MAX = 500`, `FILENAME_MAX = 200`, `SEARCH_MAX = 200`; `sanitizeFilename(name)` returning base name only (strip path segments and control characters, collapse whitespace, truncate to 200 chars, `undefined` if empty); `sanitizeExif(raw: unknown)` that removes every key starting with `GPS`, drops binary/typed-array values, functions, and `undefined`, converts `Date` to ISO strings, drops keys that are empty or start with `$` or `_`, and returns `undefined` when the JSON-serialized result exceeds 16 KB or is empty (data-model.md validation rules)
- [ ] T009 [P] Write `tests/convex/mediaFiles.test.ts` covering `allowedTypes`/`kindForContentType` (rejects `image/svg+xml`, `image/gif`, `image/heic`, `application/x-msdownload`), `sanitizeFilename` (path segments `../../etc/passwd`, control characters, 300-char names), and `sanitizeExif` (removes `GPSLatitude`/`GPSInfo`, converts dates, drops `Uint8Array`, returns `undefined` over 16 KB, keeps normal fields like `Make`, `Model`, `ISO`)
- [ ] T010 Add the `mediaAssets` table to `convex/schema.ts` exactly per data-model.md: fields `key: v.string()`, `kind: mediaKind`, `contentType: v.string()`, `sizeBytes: v.number()`, `width: v.optional(v.number())`, `height: v.optional(v.number())`, `altText: v.optional(v.string())`, `exif: v.optional(v.record(v.string(), v.any()))` (with a comment explaining `v.any()` because EXIF value types vary by camera), `originalFilename: v.optional(v.string())`, `uploadedBy: v.string()`, `state: mediaState`, `deleteRequestedBy: v.optional(v.string())`, `searchText: v.string()`; indexes `by_key` (`key`), `by_state` (`state`), `by_state_kind` (`state`, `kind`); search index `search_text` on `searchText` with `filterFields: ["state", "kind"]`; keep `auditLogs` unchanged (depends on T006)
- [ ] T011 [P] Widen `requireAdmin` in `convex/lib/auth.ts` so its parameter type is `Pick<QueryCtx, "auth">` (actions can then call it with `ctx`), with no behavior change; confirm `tests/convex/auth.test.ts` still passes (research.md §13)
- [ ] T012 Create `convex/lib/mediaUsage.ts` exporting `MediaUsage` (`{ contentType: string; entityId: string; title: string; status?: string; adminHref?: string }`), `MediaUsageProvider` (`{ contentType: string; find(ctx: QueryCtx | MutationCtx, assetId: Id<"mediaAssets">): Promise<MediaUsage[]> }`), an exported `mediaUsageProviders: MediaUsageProvider[] = []` with a comment that each content module adds exactly one entry here and its asset-ID field MUST be indexed, and `getAssetUsages(ctx, assetId)` that runs every provider and concatenates results (research.md §6; FR-028)
- [ ] T013 Update `docs/Data Model and Schema Conventions.md` §5.6 `mediaAssets` row and rules: add `searchText`, `deleteRequestedBy?`, the third state `"deleting"`, indexes `by_state_kind` and search index `search_text`, and a note that GPS is excluded from stored `exif`; keep all other wording

**Checkpoint**: Schema pushes (`npx convex dev --once`), `npm test` passes for `mediaFiles.test.ts` and existing tests. User stories can begin.

---

## Phase 3: User Story 1 - Admin uploads an image or document (Priority: P1) 🎯 MVP

**Goal**: The admin can upload images and PDFs; each moves `pending` → `ready` after server verification; invalid files are refused and cleaned up.

**Independent Test**: Quickstart scenarios 1 to 3 (upload EXIF JPEG and PDF, reject bad files, refuse unauthorized callers).

### Tests for User Story 1

- [ ] T014 [P] [US1] Write `tests/convex/mediaUpload.test.ts` using `convex-test`, a mocked `convex/lib/r2` and an admin identity (`ADMIN_CLERK_USER_IDS`): `adminStartUpload` creates a `pending` row with `uploadedBy`, key matching `^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$` even for a hostile filename such as `../../evil.php`, and returns an upload URL; rejects `image/svg+xml`, `image/gif`, `image/heic`, `application/x-msdownload`, `sizeBytes` 0 and 20 971 521; unauthenticated and non-admin callers are rejected with no row created; `internal.media.markReady` moves `pending` → `ready`, sets verified `contentType`/`sizeBytes`/`width`/`height`/`exif`, writes exactly one `auditLogs` row `media.upload` with no EXIF body, and refuses a non-`pending` asset; `internal.media.discardPending` deletes only `pending` rows

### Implementation for User Story 1

- [ ] T015 [US1] Create `convex/lib/r2.ts`: `new R2(components.r2)` instance; `requireR2Config()` that throws an error naming each missing variable among `R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE_URL` (names only, never values) and is called before every storage operation; `presignPut(key, contentType)` using `getSignedUrl` with `PutObjectCommand({ Bucket, Key, ContentType })` and `expiresIn: 300`; `headObject(key)` returning `{ sizeBytes } | null`; `getObjectBytes(key)` returning `Uint8Array`; `deleteObject(key)` that treats a missing object as success; all through `r2.client` (research.md §1, §2, §4)
- [ ] T016 [US1] Create `convex/media.ts` with `adminStartUpload` mutation (`{ filename: v.string(), contentType: v.string(), sizeBytes: v.number() }`): `requireAdmin` first; reject types not in `allowedTypes` and `sizeBytes` ≤ 0 or > `MAX_UPLOAD_BYTES`; `key = crypto.randomUUID() + "." + ext` (regenerate once if `by_key` collides, then throw); sanitize filename via `sanitizeFilename`; insert `state: "pending"`, `kind`, `contentType`, `sizeBytes`, `originalFilename`, `uploadedBy`, `searchText: buildSearchText(originalFilename)`; return `{ assetId, uploadUrl, contentType }` from `presignPut`; no audit entry (contracts/backend-functions.md) (depends on T010, T011, T015)
- [ ] T017 [US1] In `convex/media.ts` add internal functions `getForConfirm` (query by ID), `markReady` (mutation: require `state === "pending"`; set verified `contentType`, `sizeBytes`, optional `width`/`height`/`exif` and recompute nothing else; set `state: "ready"`; `writeAudit` with `actorId`, action `media.upload`, `entityTable: "mediaAssets"`, `entityId`, `changedFields` listing only fields actually set) and `discardPending` (delete the row only when `state === "pending"`); all `internalQuery`/`internalMutation` with validators (depends on T016)
- [ ] T018 [US1] Create `convex/mediaStorage.ts` (first line `"use node"`, actions only) with `adminConfirmUpload` action (`{ assetId }`): `requireAdmin(ctx)`; load via `internal.media.getForConfirm`; require `uploadedBy` equals caller, `state === "pending"`, age < 15 minutes; `headObject` (missing → `object_missing`, size 0 → `empty_file`, > 20 971 520 → `too_large`); `getObjectBytes` and recheck byte length; sniff with `file-type` and require the result to equal the asset's `contentType` and be in `allowedTypes` (`unsupported_type`/`type_mismatch`); for images read dimensions with `image-size` (failure → `unreadable_image`, width/height must be positive integers) and parse EXIF with `exifr` (options skipping GPS, thumbnail, and maker notes) then `sanitizeExif`; on success call `internal.media.markReady` and return `{ ok: true, assetId }`; on any rejection after the object exists call `deleteObject`, `internal.media.discardPending`, and return `{ ok: false, code, message }` with the codes listed in contracts/backend-functions.md; authorization failures throw. First confirm `exifr` and `file-type` bundle in Convex's Node runtime with `npx convex dev --once` (if not, add them to `convex.json` `node.externalPackages`) (depends on T015, T017)
- [ ] T019 [P] [US1] Create `components/admin/media/use-media-upload.ts` (client hook): `useMediaUpload({ kind? })` returning `{ uploads, start(files), retry(id), clear(id) }` with `UploadState = { id, name, status: "queued" | "uploading" | "processing" | "done" | "error", progress, error?, assetId? }`; per file: client-side check against `allowedTypes` and `limits.MAX_UPLOAD_BYTES` (and `kind` when given) importing from `convex/lib/mediaFiles`, call `api.media.adminStartUpload`, `PUT` with `XMLHttpRequest` setting header `Content-Type` to the declared type and reporting progress, then call `api.mediaStorage.adminConfirmUpload` and map `{ ok: false }` to a user-facing error; max 3 concurrent; retries always start a fresh upload (contracts/routes.md)
- [ ] T020 [P] [US1] Create `components/admin/media/media-uploader.tsx`: visible-label `<input type="file" multiple>` plus a drag-and-drop zone, helper text (JPEG, PNG, WebP, PDF; 20 MB limit; "web-quality masters, long edge about 3000 to 4000 px; no RAW"), per-file rows with name, `role="progressbar"` progress, outcome text, retry on error, and an `aria-live="polite"` region; non-blocking note for images whose long edge is over 6000 px after upload; uses `use-media-upload.ts`, existing `Button`/`Skeleton` and design tokens only (depends on T019)
- [ ] T021 [US1] Create `app/admin/media/page.tsx` (client page under the existing admin layout) with a heading "Media" and the `MediaUploader`; and add a "Media" item with the `Images` icon from `lucide-react` to `components/admin/admin-sidebar.tsx`, active when the pathname starts with `/admin/media` (depends on T020)

**Checkpoint**: Quickstart scenarios 1 to 3 pass. Admin can upload; bad files are rejected and cleaned up. This is the MVP.

---

## Phase 4: User Story 2 - Admin browses and searches the media library (Priority: P1)

**Goal**: The admin can list ready assets newest first, filter by kind, search by filename or alt text, and open a details view.

**Independent Test**: Quickstart scenario 4.

### Tests for User Story 2

- [ ] T022 [P] [US2] Write `tests/convex/mediaLibrary.test.ts` (seed `mediaAssets` rows via `ctx.db.insert`; build `searchText` with `buildSearchText`): `adminList` returns only `ready` rows (never `pending`/`deleting`) newest first; `kind` filter returns only that kind; search finds an asset by a filename word and by an alt-text word and returns nothing for a nonsense term; blank search equals the unsearched list; pagination returns a `continueCursor`; `adminGet` returns `null` for non-`ready` and full details including `usages: []` for ready; unauthenticated and non-admin callers are rejected

### Implementation for User Story 2

- [ ] T023 [US2] Create `convex/lib/mediaPublic.ts` containing only `buildMediaUrl(key)` for now (joins `R2_PUBLIC_BASE_URL`, trailing slashes trimmed, with the key URI-encoded; throws a names-only error when the variable is unset) so the URL is built in exactly one place (research.md §10); US4 extends this file
- [ ] T024 [US2] In `convex/media.ts` add `adminList` query (`{ kind: v.optional(mediaKind), search: v.optional(v.string()), paginationOpts: paginationOptsValidator }`): `requireAdmin` first; trim `search` and cap at `SEARCH_MAX` (200) chars; non-blank search uses `withSearchIndex("search_text", ...)` with `.eq("state", "ready")` plus `.eq("kind", ...)` when given; otherwise `by_state_kind` or `by_state` with `.order("desc")`; paginate; map each row to `MediaListItem` (`_id`, `kind`, `contentType`, `originalFilename`, `altText`, `width`, `height`, `sizeBytes`, `url` from `buildMediaUrl`, `missingAlt` true for images with absent/blank alt text, `_creationTime`) returning only those fields (depends on T016, T023)
- [ ] T025 [US2] In `convex/media.ts` add `adminGet` query (`{ id: v.id("mediaAssets") }`): `requireAdmin` first; `null` unless `state === "ready"`; return `MediaDetails` = list item plus `exif`, `uploadedBy`, `key`, and `usages` from `getAssetUsages` (depends on T012, T024)
- [ ] T026 [P] [US2] Create `components/admin/media/media-grid.tsx`: responsive tiles; images via `next/image` with `sizes` and original aspect ratio in a neutral tile (no overlay, border-radius per Design System §6); documents show a file icon, filename, and size; images with `missingAlt` show a text badge "No alt text" (not color only); each tile is a `button` at least 44 px, accessible name includes filename, kind, and "No alt text" when applicable
- [ ] T027 [US2] Create `components/admin/media/media-library.tsx` exporting `MediaBrowser({ kind?, selectedId?, onOpen })`: toolbar with kind filter (All/Images/Documents) and a labeled search input debounced about 300 ms, `usePaginatedQuery(api.media.adminList, ...)` with "Load more", and loading skeleton, empty ("No media yet. Upload your first file."), no-results ("No matching media"), and error-with-retry states; filters and search persist while loading more (depends on T024, T026)
- [ ] T028 [P] [US2] Create `components/admin/media/media-details.tsx` as a right-side `Sheet` (full width on phones) driven by an `assetId` prop and `useQuery(api.media.adminGet)`: preview (image at original aspect ratio, or document icon with an "Open" link in a new tab), fields (original filename, kind, content type, size, dimensions, uploaded by, uploaded date, storage key), EXIF as a read-only list with a "Admin only, never shown publicly" note, a "Used in" list (content type, title, status label, `adminHref` link, or "Not used anywhere"), and the "No alt text" flag; read-only in this story (depends on T025)
- [ ] T029 [US2] Update `app/admin/media/page.tsx` to the full library: uploader plus `MediaBrowser`, with `kind`, `q`, and `asset` kept in URL search params (wrap `useSearchParams` consumers in `Suspense`) so views are shareable and back works; opening a tile sets `?asset=`, closing the `MediaDetails` sheet clears it (depends on T027, T028, T021)

**Checkpoint**: Quickstart scenario 4 passes; library is usable alongside upload.

---

## Phase 5: User Story 4 - Public pages see media only through published content (Priority: P1)

**Goal**: No public path reads media directly; the shared helpers let content modules return public-safe media only through published content and block publishing images without alt text.

**Independent Test**: Quickstart scenario 6 (unit tests for the helpers, plus the "no unauthenticated function" guard).

### Tests for User Story 4

- [ ] T030 [P] [US4] Write `tests/convex/mediaPublic.test.ts`: `getPublicMedia` returns `{ url, contentType, width, height, altText }` for a `ready` image and `null` for `pending`, `deleting`, and a missing ID; the result's keys never include `exif`, `uploadedBy`, `originalFilename`, `sizeBytes`, `state`, `searchText`, or `_id`; `requireReadyAsset` throws for `pending`/`deleting`/missing and for a wrong `kind`, passes for `ready`; `findImagesMissingAltText` returns image IDs with absent, empty, or whitespace-only alt text and ignores documents and images with alt text; a guard test that imports `convex/media` and `convex/mediaStorage` and asserts every export flagged `isPublic` has a name starting with `admin` (so no unauthenticated function can be added unnoticed)

### Implementation for User Story 4

- [ ] T031 [US4] Extend `convex/lib/mediaPublic.ts` with `getPublicMedia(ctx, assetId)` returning `PublicMedia` (`url`, `contentType`, optional `width`, `height`, `altText`) only when `state === "ready"` else `null`, with a doc comment that callers MUST already have confirmed the parent content is published; `requireReadyAsset(ctx, assetId, kind?)` returning the document or throwing; and `findImagesMissingAltText(ctx, assetIds)` returning IDs of `image` assets whose trimmed `altText` is absent or empty (FR-023 to FR-026; data-model.md "PublicMedia") (depends on T023)

**Checkpoint**: Public-safety helpers exist and are covered; modules can adopt them.

---

## Phase 6: User Story 3 - Admin edits alt text, sees usage, and deletes unused assets (Priority: P2)

**Goal**: Alt text editing, where-used listing, and safe two-phase deletion with audit entries.

**Independent Test**: Quickstart scenario 5 and 8.

### Tests for User Story 3

- [ ] T032 [P] [US3] Write `tests/convex/mediaManage.test.ts` (mock `convex/lib/r2`; register a temporary provider by pushing to `mediaUsageProviders` in `beforeEach` and removing it in `afterEach`): `adminUpdateAltText` accepts a valid value, trims, clears on empty, rejects text over 500 characters, rejects documents and non-`ready` assets, recomputes `searchText` so search finds the new text, writes one `media.updateAltText` audit row with `changedFields: ["altText"]`; `adminGet` lists provider usages including a draft one; `internal.media.beginDelete` refuses an in-use asset without changing state, and for an unused asset sets `state: "deleting"` and `deleteRequestedBy`, after which `adminList` omits it, `requireReadyAsset` throws, and `getPublicMedia` returns `null`; `internal.media.finishDelete` removes the row and writes one `media.delete` audit row attributed to `deleteRequestedBy`; non-admin callers are rejected for `adminUpdateAltText`

### Implementation for User Story 3

- [ ] T033 [US3] In `convex/media.ts` add `adminUpdateAltText` mutation (`{ id: v.id("mediaAssets"), altText: v.string() }`): `requireAdmin` first; asset must be `ready` and `kind === "image"`; trim; reject over `ALT_TEXT_MAX` (500) characters; empty string removes the field; recompute `searchText` with `buildSearchText(originalFilename, altText)`; `writeAudit` action `media.updateAltText`, `changedFields: ["altText"]`; return the updated `MediaDetails` (depends on T025)
- [ ] T034 [US3] In `convex/media.ts` add internal `beginDelete` mutation (`{ id, actorId }`): require `state === "ready"`; call `getAssetUsages` and, if any usage exists, return `{ ok: false, code: "in_use", usages }` without changing anything; otherwise set `state: "deleting"` and `deleteRequestedBy: actorId` in the same transaction and return `{ ok: true, key }`; and internal `finishDelete` mutation (`{ id }`): require `state === "deleting"`, delete the row, `writeAudit` action `media.delete` with `actorId = deleteRequestedBy`, `changedFields: []`, `summary` naming kind and content type only (no bytes, URLs, or EXIF) (depends on T012, T017)
- [ ] T035 [US3] In `convex/mediaStorage.ts` add `adminDelete` action (`{ assetId }`): `requireAdmin(ctx)`; call `internal.media.beginDelete` with the verified actor; return `{ ok: false, code: "in_use", usages }` if refused; call `deleteObject(key)` (missing is success); on failure return `{ ok: false, code: "storage_unavailable" }` leaving the asset `deleting`; on success call `internal.media.finishDelete` and return `{ ok: true }` (depends on T034)
- [ ] T036 [US3] Extend `components/admin/media/media-details.tsx`: alt-text `Textarea` with `Label`, 500-character counter, Save button calling `api.media.adminUpdateAltText`, success and error feedback; a destructive "Delete" button that opens an `AlertDialog` naming the file and calls `api.mediaStorage.adminDelete`; when `usages` is non-empty the button is disabled with an explanation listing the usages; show inline messages for `in_use` and `storage_unavailable`; close the sheet and clear `?asset=` after a successful delete (depends on T028, T033, T035)

**Checkpoint**: Quickstart scenarios 5 and 8 pass for alt text, usage listing, and delete protection.

---

## Phase 7: User Story 6 - Later content modules reuse upload and selection (Priority: P2)

**Goal**: A reusable `upload or choose` component and the documented registration path, so no module writes its own upload logic.

**Independent Test**: Quickstart scenario 9.

### Implementation for User Story 6

- [ ] T037 [US6] Create `components/admin/media/media-picker.tsx` per contracts/routes.md: props `kind?`, `selectedId?`, `onSelect(asset)`, `trigger?`; opens a `Sheet` containing `MediaBrowser` (selecting a tile returns `{ _id, kind, url, altText, width, height, originalFilename }` and closes) and a `MediaUploader` restricted to `kind`; a completed upload offers the new asset for selection; only `ready` assets are selectable; the picker never mutates content (depends on T020, T027)
- [ ] T038 [US6] Make `MediaBrowser` and `MediaUploader` accept the `kind` restriction cleanly (hide the kind filter when `kind` is fixed; reject other kinds in the uploader with a clear message) and verify with a temporary page `app/admin/media-picker-test/page.tsx` mounting `MediaPicker` for `kind="document"` then `kind="image"`, following quickstart scenario 9; delete the temporary page afterwards (depends on T037)
- [ ] T039 [P] [US6] Add a short "Using media from a content module" section to `specs/004-media-management/quickstart.md` listing the module checklist: embed `MediaPicker`; call `requireReadyAsset` in attach/set-cover mutations; call `findImagesMissingAltText` before publishing; return media only via `getPublicMedia` inside published-only queries; index the asset-ID field and add one `MediaUsageProvider` entry in `convex/lib/mediaUsage.ts`

**Checkpoint**: Later modules (features 002/003 and Photography) can consume media without new upload code.

---

## Phase 8: User Story 5 - Abandoned uploads are cleaned up (Priority: P3)

**Goal**: Hourly cleanup of abandoned `pending` assets and stuck `deleting` assets, without touching `ready` assets or recent uploads.

**Independent Test**: Quickstart scenario 7.

### Tests for User Story 5

- [ ] T040 [P] [US5] Write `tests/convex/mediaCleanup.test.ts` (mock `convex/lib/r2`; control time with `vi.useFakeTimers`/`vi.setSystemTime`): `internal.media.listStale` returns a `pending` row older than 24 hours and a `deleting` row older than 1 hour, and excludes a `pending` row 23 hours old, a `deleting` row 30 minutes old, and every `ready` row regardless of age; respects the batch limit of 100 and reports whether more remain; `discardPending` and `finishDelete` (as used by the cron) remove rows idempotently

### Implementation for User Story 5

- [ ] T041 [US5] In `convex/media.ts` add internal query `listStale` (`{ limit }`): `pending` rows via `by_state` with `_creationTime` older than `PENDING_MAX_AGE_MS`, and `deleting` rows via `by_state` with `_creationTime` older than `STUCK_DELETING_MS`; return `{ pending: {id, key}[], deleting: {id, key}[], hasMore: boolean }` bounded by `limit` (100); never returns `ready` rows (depends on T010)
- [ ] T042 [US5] In `convex/mediaStorage.ts` add `internalAction` `cleanupAbandoned`: read `internal.media.listStale`; for each pending item `deleteObject(key)` (missing is success) then `internal.media.discardPending`; for each stuck `deleting` item `deleteObject(key)` then `internal.media.finishDelete` (audited as the original admin); catch and `console.log` per-item failures without aborting the batch; no audit entry for pending cleanup; reschedule itself with `ctx.scheduler.runAfter(0, ...)` when `hasMore` (depends on T041, T034)
- [ ] T043 [US5] Create `convex/crons.ts` with `cronJobs()` registering `"cleanup abandoned media uploads"` hourly (`crons.hourly(..., { minuteUTC: 17 }, internal.mediaStorage.cleanupAbandoned)`) and `export default crons` (depends on T042)

**Checkpoint**: Quickstart scenario 7 passes; storage and table stay clean.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Verification and hardening across stories

- [ ] T044 Run `npm run format`, `npm run lint`, `npm run typecheck`, and `npm test`; fix every issue (strict TS: any `any` or non-null assertion carries an explanatory comment)
- [ ] T045 [P] Security pass: confirm no `R2_*` secret or value appears in the repo or client bundle (`git grep` for `R2_SECRET`, `R2_ACCESS` should only hit `.env.example` names and docs), no audit entry includes bytes/URLs/EXIF bodies, `convex/media.ts` and `convex/mediaStorage.ts` expose no unauthenticated function, and error messages never contain bucket names, endpoints, or credentials
- [ ] T046 [P] Accessibility and design pass on `/admin/media` at phone, tablet, and desktop widths: keyboard operation of upload, grid, details sheet, and delete dialog; visible focus rings; `aria-live` upload results; "No alt text" as text; dark theme tokens only; touch targets at least 44 px (Design System §9.2, §11)
- [ ] T047 Run all scenarios in `specs/004-media-management/quickstart.md` against a development R2 bucket (scenarios 1 to 11), including the wrong-`Content-Type` PUT returning 403 and the expired-URL check, and record any deviation as a fix or a documented follow-up
- [ ] T048 [P] Notify dependent specs: add a one-line note to `specs/003-project-showcase/research.md` §1 (and `specs/002-personal-portfolio-module` if it references the media dependency) that Media Management is delivered and which helpers to use (`MediaPicker`, `requireReadyAsset`, `findImagesMissingAltText`, `getPublicMedia`, `mediaUsageProviders`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies. T001 first; T002 after T001; T003, T004, T005 parallel.
- **Foundational (Phase 2)**: Depends on Setup (T002 for the component types). Blocks all stories.
  - T006, T007, T008, T011 parallel; T009 after T008; T010 after T006; T012 after T010; T013 any time after T010.
- **US1 (Phase 3, P1, MVP)**: Depends on Phase 2.
- **US2 (Phase 4, P1)**: Depends on Phase 2 and on US1 only for the page file (T029 extends T021); backend tasks T023 to T025 are independent of US1 UI.
- **US4 (Phase 5, P1)**: Depends on Phase 2 and T023 (the URL builder created in US2). Otherwise independent.
- **US3 (Phase 6, P2)**: Depends on US2 (`adminGet`, `media-details.tsx`) and US1 (`markReady`/`mediaStorage.ts`).
- **US6 (Phase 7, P2)**: Depends on US1 (`media-uploader.tsx`) and US2 (`MediaBrowser`).
- **US5 (Phase 8, P3)**: Depends on US3 (`finishDelete`) and US1 (`discardPending`).
- **Polish (Phase 9)**: Depends on all desired stories.

### Within Each Story

- Tests are written first and are expected to fail until the implementation tasks land.
- Backend (schema → internal functions → actions) before UI.
- Hooks and components before the page that assembles them.

### Parallel Opportunities

- Setup: T003, T004, T005.
- Foundational: T006, T007, T008, T011, then T009 with T010.
- US1: T014 (test) in parallel with T015; T019 and T020 in parallel with backend tasks T016 to T018 (client work depends only on the contract).
- US2: T022, T026, T028 in parallel with T023/T024.
- US4: T030 in parallel with T031 once T023 exists.
- After Phase 2, US1 backend and US4 can proceed in parallel; US2 UI can start once US1's page exists.

### Parallel Example: User Story 1

```text
# After Foundational is complete, launch together:
Task: "T014 Write tests/convex/mediaUpload.test.ts"
Task: "T015 Create convex/lib/r2.ts"
Task: "T019 Create components/admin/media/use-media-upload.ts"
Task: "T020 Create components/admin/media/media-uploader.tsx" (after T019)
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1).
3. **Stop and validate**: quickstart scenarios 1 to 3 against a development bucket.
4. Demo: the admin can upload and verify files. Without US2 the library cannot list them, so continue to US2 immediately; US1 + US2 is the minimum usable product.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → validate (uploads work).
3. US2 → validate (library browse/search) → usable library.
4. US4 → validate (public-safety helpers) → unblocks content modules' published-only queries.
5. US3 → validate (alt text, usage, delete).
6. US6 → validate (picker) → unblocks Project Showcase image picker and Portfolio resume/profile photo.
7. US5 → validate (cleanup).
8. Polish → run all quickstart scenarios.

### Notes

- [P] tasks = different files, no dependencies on incomplete tasks.
- Convex tasks that change `convex/schema.ts` are widening only (new table, new indexes).
- Commit after each task or logical group; never commit `.env.local` or real R2 values.
- Use the existing `writeAudit` helper for every audited action; do not write to `auditLogs` directly.
