# Quickstart: Validation Guide

## Prerequisites

- Feature 001 (Platform Foundation and Admin Sign-In) is set up: Clerk, Convex, `ADMIN_CLERK_USER_IDS`, admin shell (see [specs/001-platform-admin-signin/quickstart.md](../001-platform-admin-signin/quickstart.md)).
- **Media Management (Milestone 06) is implemented**: `mediaAssets`, the upload flow with EXIF extraction, `api.media.adminUpdateAltText`, the usage registry, `MediaPicker`, and the `images.remotePatterns` entry for the media host (research.md §1). Scenarios involving images cannot run until this exists.
- Node.js 22 LTS, npm, `.env.local` populated as in features 001/004. No new environment variables.
- Have a handful of real photographs ready: at least one with full camera EXIF (including capture date), one with no EXIF (for example an exported or screenshot-style JPEG), and a few of different aspect ratios (landscape, portrait, panorama). At least one should carry GPS EXIF to confirm it never surfaces.

## Run

```text
npm install
npx convex dev            # terminal 1: syncs schema and functions
npm run dev               # terminal 2: Next.js on localhost
```

The shadcn `dialog` component is added during implementation (`npx shadcn@latest add dialog`); no other dependency is installed.

## Automated checks

```text
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Expected: all pass. `tests/convex/{photographs,photoAlbums,photoCategories,species,photoTags,photoDisplay}.test.ts` and `tests/lib/photographyFormat.test.ts` cover the behaviors listed in [contracts/backend-functions.md](./contracts/backend-functions.md).

## Manual scenarios

Mapped to the user stories in [spec.md](./spec.md). Run as the admin first, then re-check public pages in a signed-out/private window.

1. **Collections (US8)**: open `/admin/photography/collections` → the four collections appear (Bird Photography, Wildlife, Nature, General Photography); reload → no duplicates. Rename one and rename it back; try deleting one (allowed only while unused).
2. **Reference data (US8)**: add two species (one with scientific name and group, one with only a common name), two tags, and one album (draft) at `/admin/photography/species|tags|albums`.
3. **Upload and prefill (US5, US6)**: `/admin/photography/new` → upload the photo with full EXIF → the form opens with camera, lens, capture date, and exposure pre-filled; the extracted values are shown read-only next to them; no location/coordinates field exists. Repeat with the no-EXIF photo → the curated fields are empty and the form still works.
4. **Correct values (US6)**: change the lens and the capture date, enter shutter as `1/500`, then use "reset to extracted" on one field → values revert only for that field. Save as draft.
5. **Alt text gate (US5)**: with no alt text set, try to publish → blocked with "Alt text is required" and status stays Draft. Enter alt text on the edit page → publish succeeds. Open Media library → the same alt text is shown; edit it there, return to the photograph → the new text shows (both screens, same value).
6. **Draft invisibility (US1, SC-005)**: before step 5's publish, the photograph is absent from `/photography`, filter options, its album, and `/photography/photos/<slug>` shows the same not-found page as a made-up slug.
7. **Photograph page (US2)**: after publishing, `/photography/photos/<slug>` shows the image at its original aspect ratio directly on the background (no border, shadow, or overlay), the title, description, species (common and scientific names), camera and lens, exposure line, capture date (date only), and the location label if entered. For the no-EXIF photograph, those rows are omitted without empty labels or placeholders.
8. **No coordinates (spec FR-027–FR-029)**: view source / network responses for the GPS-tagged photograph's page → no coordinates, raw EXIF block, file name, or uploader information appears anywhere.
9. **Gallery and featured (US1, US9)**: feature one photograph → `/photography` shows a Featured section first, then the remaining photographs newest-capture-date first; the undated photograph is last. Unfeature it → section disappears when none are featured. Try featuring beyond 24 (or confirm via the automated test) → clear message.
10. **Collection filter (US1)**: choose Bird Photography → only that collection's published photographs show as one flat grid; the URL contains `?collection=bird-photography`; reload and share the URL → same view; "Clear filters" resets. A collection with no published photographs is not offered.
11. **Species filter (US7)**: choose a species → only its photographs; combine with a collection → intersection; a species whose only photographs are drafts is not listed. An unknown value in the URL (`?species=nope`) shows the empty message, not an error.
12. **Albums (US3)**: assign the photograph to the draft album → album list does not show it; publish the album → it appears with a cover and count; `/photography/albums/<slug>` shows only published members; archive the photograph → it vanishes from the album and count; with zero published members the album disappears and its page is not found. Remove a photograph from an album that had it as cover → cover falls back to the newest member.
13. **Responsive images (US4, SC-004)**: in DevTools Network at a 375 px viewport with cache disabled, scroll the gallery → image requests are width-appropriate `/_next/image?...&w=` URLs, none is the full master. At 1440 px larger variants are requested. Throttle to Slow 4G → tiles hold their space (no layout shift) with a neutral placeholder.
14. **Viewer (US4)**: open a photograph full screen from the gallery, then the photograph page. Check: focus moves into the dialog and returns on close; Esc and Close work; Previous/Next and arrow keys move through the loaded set (absent on a single photograph page); swipe works on a touch device or emulation; Zoom requests the master image only then, shows true pixels with pan, and Zoom again returns to fit; a small image is never upscaled; with `prefers-reduced-motion` on, there are no animated transitions.
15. **Load more (US1)**: with more than 24 published photographs, "Load more" appends the next set without changing the filter, and the viewer's Next/Previous includes the appended photographs.
16. **Keyboard and screen reader (SC)**: tab through the gallery, filters, and viewer; every control has a visible focus ring and an accessible name; images announce their alt text.
17. **Delete protection (US5, Media link)**: in Media library, try deleting an image backing a photograph → refused and the photograph is named with a link; archive/delete the photograph (never-published draft only can be deleted) and the image becomes deletable.
18. **Duplicate image (Clarification 1)**: try creating a second photograph from an image already in use → rejected with a clear message.
19. **Slug and lifecycle (US5)**: create two photographs with the same title → second slug collision is rejected or must be edited; archive a published photograph → public page becomes not found; republish → keeps original `publishedAt`.
20. **Authorization (all admin stories)**: signed-out and non-admin sessions get redirected from `/admin/photography/*`, and direct calls to any `admin*` function (via the Convex dashboard as an unauthenticated client) are rejected.
21. **Audit (US10)**: in the audit log screen, each action above has an entry with the actor, action, entity, time, and changed field names only — no location text, descriptions, or EXIF values.
22. **Theme (Design System §8)**: all photography pages are dark; captions are muted text below the photographs; the only accent colors are links, focus, and the active filter; no photograph has a frame or colored overlay.

## Done when

All automated checks pass, scenarios 1–22 behave as described, and `docs/Data Model and Schema Conventions.md` §5.5 reflects the index changes in [data-model.md](./data-model.md).
