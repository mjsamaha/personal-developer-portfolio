# Quickstart: Validating Media Management

A run-and-verify guide. Contracts: [backend-functions.md](./contracts/backend-functions.md), [routes.md](./contracts/routes.md). Table shape: [data-model.md](./data-model.md).

## Prerequisites

- Features 001 (admin sign-in) in place: `npm install` done, Clerk and Convex dev deployment configured, your Clerk user ID in `ADMIN_CLERK_USER_IDS`.
- A **development-only** Cloudflare R2 bucket with:
  - an API token scoped to that bucket (Object Read & Write),
  - a custom domain (or, for local dev only, the `r2.dev` public URL) serving the bucket,
  - CORS allowing `PUT` and `GET` from `http://localhost:3000` with the `Content-Type` header.
- Sample files: a JPEG photo with EXIF (including GPS) over 1 MB, a PNG screenshot, a small PDF, a renamed `.exe` saved as `fake.jpg`, an SVG, a GIF, and a file over 20 MB.

## Setup

```powershell
npm install @convex-dev/r2 @aws-sdk/client-s3 @aws-sdk/s3-request-presigner file-type image-size exifr
npx convex env set R2_BUCKET <dev-bucket-name>
npx convex env set R2_ENDPOINT <account endpoint>
npx convex env set R2_ACCESS_KEY_ID <value>
npx convex env set R2_SECRET_ACCESS_KEY <value>
npx convex env set R2_PUBLIC_BASE_URL https://<dev-media-domain>
```

Add `NEXT_PUBLIC_MEDIA_BASE_URL=https://<dev-media-domain>` to `.env.local`. Names are listed (values blank) in `.env.example`; real values are never committed.

```powershell
npx convex dev      # terminal 1: pushes schema, component, functions, cron
npm run dev         # terminal 2: http://localhost:3000
```

## Automated checks

```powershell
npm run typecheck
npm run lint
npm test            # tests/convex/media*.test.ts
```

Expected: all pass, including admin-only enforcement, state transitions, delete protection, cleanup selection, EXIF/GPS sanitizing, and the public resolver returning `null` for non-`ready` assets.

## Manual scenarios

### 1. Upload an image and a document (User Story 1)

1. Sign in as the admin, open `/admin/media`.
2. Upload the EXIF JPEG and the PDF together.

Expected: each shows progress, then "done"; both appear in the grid as ready. Open the photo: dimensions shown, EXIF listed, **no GPS fields**. Open the PDF: no dimensions, EXIF, or alt text. In the Cloudflare dashboard, both objects exist with random UUID names (no original filenames), and Convex has no file bytes (Data → `mediaAssets` rows only).

### 2. Rejections

Try the renamed `.exe` (`fake.jpg`), the SVG, the GIF, and the over-20 MB file.

Expected: each is refused with a message naming the reason; none appears in the library; the Cloudflare bucket contains no leftover object for them; `mediaAssets` has no leftover row (for `fake.jpg` the upload may complete, then be rejected at confirm as a type mismatch and cleaned up).

### 3. Unauthorized access

In the Convex dashboard (or a script with no admin identity), call `media:adminStartUpload`, `media:adminList`, `mediaStorage:adminConfirmUpload`, `mediaStorage:adminDelete` unauthenticated and as a non-allow-listed user.

Expected: `Unauthenticated` / `Forbidden`, no rows or objects created. Also try `PUT` with a wrong `Content-Type` to a fresh upload URL: expected 403 from R2. Try the same URL after 5 minutes: expired.

### 4. Browse, filter, search (User Story 2)

1. Upload several files with distinctive names; set alt text on one image.
2. Filter to Documents, then Images; search for a filename word and an alt-text word; search nonsense.

Expected: newest first; filter and search results correct; "No matching media" for nonsense; clearing restores the list. Opening an asset (`?asset=`) shows all stored fields and the missing-alt flag where applicable.

### 5. Alt text, usage, delete (User Story 3)

1. Edit alt text on an image, save, search for a word from it.
2. With a test usage provider registered (the unit tests do this; for a manual run temporarily add a provider that reports one usage for a chosen asset), open that asset.
3. Try to delete the in-use asset, then delete an unused asset.

Expected: alt text saved and searchable; the usage is listed (including a draft one); in-use delete is refused naming the usage; unused delete asks for confirmation, then the asset disappears and the R2 object is gone. Simulate storage failure (invalid `R2_SECRET_ACCESS_KEY`) then delete: the asset becomes hidden (`deleting`), no audit entry; restoring the key and waiting for the hourly cron (or invoking `cleanupAbandoned` from the dashboard) finishes the delete.

### 6. Public visibility (User Story 4)

Run the unit tests for `getPublicMedia` and `requireReadyAsset`, then inspect that `convex/media.ts` and `convex/mediaStorage.ts` export no unauthenticated function.

Expected: `null` for `pending`/`deleting`/missing; the result has only `url`, `contentType`, `width`, `height`, `altText`.

### 7. Abandoned uploads (User Story 5)

1. Call `adminStartUpload` and never confirm (or close the tab mid-upload).
2. In the dashboard, backdate that row's `_creationTime` past 24 h in a test deployment, or run the unit test that covers the selection, then run `mediaStorage:cleanupAbandoned`.

Expected: the pending row and any partial object are removed; a recent pending row and all `ready` rows remain.

### 8. Audit log

After the scenarios above, check `auditLogs`.

Expected: entries `media.upload`, `media.updateAltText`, `media.delete` with the asset ID and changed field names only; no URLs, bytes, credentials, or EXIF bodies; none for the cron or for rejected uploads.

### 9. Reusable picker (User Story 6)

Mount `MediaPicker` on a temporary test page with `kind="document"`, then `kind="image"`.

Expected: only the requested kind is browsable/uploadable; selecting returns the asset; pending assets are never selectable. Remove the temporary page afterwards.

### 10. Environment isolation

Deploy to a Preview Convex deployment with its own bucket variables. Upload a file there.

Expected: the object appears only in the preview bucket; the dev and production buckets are unchanged. With `R2_BUCKET` unset on a deployment, `adminStartUpload` fails with a clear missing-configuration error (names only, no values).

### 11. Look and accessibility

Check `/admin/media` at phone, tablet, and desktop widths: dark theme only, existing shell and sidebar, visible focus rings, keyboard-operable grid/upload/dialogs, the delete dialog names the file, "No alt text" shown as text.
