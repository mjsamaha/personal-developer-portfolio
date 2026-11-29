# Contract: Routes

## Public routes (`app/photography/`)

Server Components using `'use cache'` / `'use cache: private'` + `cacheLife` (research §12). All read only published data through the public Convex functions in `backend-functions.md`.

| Route | Purpose | Search params | Rendering |
|---|---|---|---|
| `/photography` | Gallery: featured section, collection and species filters, grid | `collection`, `species` (single value each, combinable) | `'use cache: private'` body inside `<Suspense>` (reads `searchParams`); first 24 server-rendered; client "Load more" |
| `/photography/photos/[slug]` | Photograph page | – | `'use cache'` keyed by slug; unknown/non-published slug → `notFound()` |
| `/photography/albums` | Album list | – | `'use cache'` |
| `/photography/albums/[slug]` | Album page | `collection` | `'use cache: private'` + `<Suspense>`; non-published or empty album → `notFound()` |

Behavior contracts:
- Unfiltered gallery shows the **Featured** section, then all non-featured photographs; a filtered gallery shows one flat grid of all matches, no featured section.
- Filter controls are plain links (`?collection=…&species=…`) so state lives in the URL and works without JavaScript; the active filter and a "Clear filters" link are always visible; an empty result shows a short message, not an error.
- Filter options come from `listPublishedFilterOptions`; an unknown `collection`/`species` value renders the empty state (never an error and never a hint that unpublished content exists).
- A photograph page shows: image (original aspect ratio), title, species (common name, with scientific name in italics when present), description, camera and lens, exposure line (focal length, aperture, shutter, ISO — only values present), capture date, the location label when set, the collection (link to the gallery filtered by it), published albums (links), and tags (plain labels, not links). Each present item is omitted entirely when absent (no empty labels). Includes links back to the gallery (and to its collection filter).
- Album page shows title, description, and published member photographs (newest first) with collection filter links; list page shows each album's cover, title, and published photograph count.
- Every image is `next/image` with the stored width/height and the `sizes` strings in research §10; alt text is the asset's alt text.
- The viewer (client component) opens from any image; it receives the loaded ordered set and a start index (research §11).
- Metadata via `generateMetadata` from published content only; unknown slugs return `notFound()` metadata.
- Not-found, loading, and error boundaries use the existing site ones; no unpublished information in any message.

## Admin routes (`app/admin/photography/`)

Under the existing admin layout (sign-in gate, sidebar, `noindex`). Client-rendered with Convex hooks; UX gating only, the backend enforces authorization.

| Route | Purpose |
|---|---|
| `/admin/photography` | Photograph list: filter by status, collection, featured; status badges; "Alt text missing" flag; link to new |
| `/admin/photography/new` | Step 1 `MediaPicker` (upload or choose a ready image not already used); step 2 form pre-filled from `adminGetExifDefaults` |
| `/admin/photography/[id]` | Edit form: image preview, alt-text field (`api.media.adminUpdateAltText`), title, slug, description, collection, species, albums, tags, curated camera/lens/capture date/exposure with "reset to extracted", location label, featured, status control, remove (archive or delete with confirmation) |
| `/admin/photography/albums` | Album list with status, counts, reorder |
| `/admin/photography/albums/new`, `/albums/[id]` | Album form; member list (read-only; membership changes on the photograph form); cover selector from members; status; remove |
| `/admin/photography/collections` | Seed-on-open (`adminEnsureSeeded`), rename, add, reorder, remove (refused with reason when in use) |
| `/admin/photography/species` | List/search, add, edit, remove (refused when in use) |
| `/admin/photography/tags` | List, add, edit, remove (refused when in use) |

The admin sidebar (`components/admin/admin-sidebar.tsx`) gains a **Photography** entry with sub-links.

Behavior contracts:
- Publish attempts that fail show the specific missing items (e.g., "Alt text is required") next to the status control, and the failed action leaves status unchanged.
- Status is conveyed by text + color (Design System §9.3); destructive actions use the existing confirmation dialog (§9.2).
- Form errors are field-level and mirror backend validation (research §16); shutter input accepts `1/1000`, `0.5`, `2s`.
- The raw extracted EXIF values are shown read-only beside the curated fields and are never editable.

## Design and accessibility requirements (Design System §8, §11)

- Photos sit directly on `--background`; original aspect ratio; no borders, shadows, rounded frames, or colored overlays; neutral `--card` placeholder only.
- Captions and metadata are in `--muted-foreground` **below** images; never over them.
- Accent color is only for interactive states (links, focus, active filter).
- Gallery tiles are links with visible focus rings; the viewer is a dialog with focus trap, Escape/Close, focus return, visible Previous/Next/Zoom buttons with accessible names, and arrow-key support.
- Motion (viewer transitions, zoom) only under `motion-safe:`; no autoplay.
- Layout works from 320 px to ultrawide with no horizontal scroll and no layout shift while images load.
