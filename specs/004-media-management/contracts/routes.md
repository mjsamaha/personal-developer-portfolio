# Contract: Routes and UI (Media Management)

No public routes are added. The feature adds one admin route and one reusable component. The existing admin layout provides the shell, the Clerk/Convex providers, the access gate, and `noindex`.

## Admin route

| Route | Auth | Purpose |
|---|---|---|
| `/admin/media` | Admin only (UX via existing `AccessGate`; real enforcement is the backend) | Library: upload, browse, filter by kind, search, open details |

State lives in the URL so views are shareable and the back button works:

| Search param | Values | Meaning |
|---|---|---|
| `kind` | `image` \| `document` (absent = all) | Kind filter |
| `q` | text | Filename/alt-text search (debounced ~300 ms) |
| `asset` | asset ID | Opens the details panel for that asset |

Sidebar: add a "Media" item (icon `Images` from `lucide-react`) under the existing Dashboard item in `components/admin/admin-sidebar.tsx`; active when the path starts with `/admin/media`.

## Library page behavior

- **Toolbar**: "Upload" button (primary), kind filter (All / Images / Documents), search input with accessible label.
- **Upload area**: drag-and-drop zone plus file input (multiple). Helper text states allowed types (JPEG, PNG, WebP, PDF), the 20 MB limit, and the master guidance (web-quality, long edge about 3000 to 4000 px, no RAW). Client-side validation only shows early messages; the server revalidates. Each file row shows name, progress, and outcome (uploading, processing, done, or an error message naming the reason) with a retry action on failure. Successes stay; failures do not block other files.
- **Grid**: responsive tiles, newest first. Images use `next/image` at original aspect ratio in a neutral tile (no colored overlay); documents show a file icon, filename, and size. Images without alt text show a visible text badge "No alt text" (not color only). Tiles are buttons (≥ 44 px, keyboard focusable) that set `?asset=`.
- **States**: loading skeleton; empty ("No media yet. Upload your first file."); no results ("No matching media"); error with retry. More items load via a "Load more" button or scroll (`usePaginatedQuery`); filters and search persist while loading more.
- **Details panel** (`Sheet`, right side; full width on phones):
  - Preview (image at original aspect ratio, or document icon with "Open" link in a new tab).
  - Fields: original filename, kind, content type, size, dimensions (images), uploaded by, uploaded date, storage key.
  - Alt text (images): `Textarea` + Save; character counter to 500; "No alt text" flag when empty.
  - EXIF (images with data): read-only definition list with an "Admin only, never shown publicly" note.
  - "Used in": list of usages (content type, title, status label, link via `adminHref`), or "Not used anywhere".
  - Delete: destructive button; opens `AlertDialog` naming the file. Disabled with an explanatory message listing usages when the asset is in use. Failure states (`in_use`, `storage_unavailable`) are shown inline.
- All text uses design tokens from the shared dark theme; no new colors; focus rings visible; dialogs trap focus and restore it on close.

## Reusable component for later modules

`components/admin/media/media-picker.tsx`

| Prop | Type | Meaning |
|---|---|---|
| `kind?` | `"image" \| "document"` | Restrict browsing and uploading to one kind (resume = `document`) |
| `selectedId?` | `Id<"mediaAssets">` | Currently attached asset, highlighted |
| `onSelect` | `(asset: { _id: Id<"mediaAssets">; kind; url; altText?; width?; height?; originalFilename? }) => void` | Called with the chosen `ready` asset (also called after an upload there completes) |
| `trigger?` | `ReactNode` | Custom button; defaults to "Choose from library" |

Behavior: opens a `Sheet`; shows the same grid, search, and filter as the library plus the uploader; only `ready` assets are selectable; returns the asset's identity to the caller and closes. It never mutates content itself; attaching is the owning module's mutation (which must call `requireReadyAsset`). It reuses `use-media-upload.ts` so no module implements upload logic (FR-027).

## `use-media-upload` hook

`useMediaUpload({ kind? })` → `{ uploads: UploadState[], start(files: File[]), retry(id), clear(id) }` where `UploadState = { id, name, status: "queued" | "uploading" | "processing" | "done" | "error", progress: number, error?: string, assetId?: Id<"mediaAssets"> }`. Max 3 concurrent uploads. Calls `adminStartUpload`, performs XHR `PUT` with `Content-Type` set to the declared type, then `adminConfirmUpload`.

## Configuration touchpoints

- `next.config.ts`: `images.remotePatterns` includes the hostname of `NEXT_PUBLIC_MEDIA_BASE_URL` (HTTPS, no query).
- R2 bucket CORS (per environment): allow `PUT` and `GET` from that environment's site origin(s) with `Content-Type` allowed header.

## Accessibility

- Upload zone is a real `<input type="file" multiple>` with a visible label; drag-and-drop is an enhancement.
- Upload progress uses `role="progressbar"` with value; results and errors announced via an `aria-live="polite"` region.
- Grid tile accessible name includes filename, kind, and "No alt text" when applicable.
- Details panel and picker are `Sheet` dialogs with focus trap and Escape to close; delete uses `AlertDialog`.
- Layout verified at phone, tablet, and desktop widths.
