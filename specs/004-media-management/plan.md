# Implementation Plan: Media Management

**Branch**: `004-media-management` | **Date**: 2026-11-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-media-management/spec.md`

## Summary

Add the shared media infrastructure (Milestone 06): one new Convex table `mediaAssets` (bytes only in Cloudflare R2, metadata only in Convex) plus the admin Media Library at `/admin/media`. Uploads are a three-step, admin-only flow: an admin-checked mutation creates a `pending` asset with a random UUID object key and returns a short-lived presigned PUT URL bound to that key and content type; the browser uploads straight to R2; a Node action then verifies the object (size, real type from magic bytes, dimensions, EXIF with GPS removed) and a mutation flips the asset to `ready` and writes the audit entry. Unverifiable or invalid uploads are deleted from R2 and from the table. A cron removes abandoned `pending` assets after 24 hours. Deletion is an action that re-checks usage, marks the asset `deleting` (which also blocks new attachments), removes the R2 object, and only then removes the record, so a storage failure never leaves an orphaned file without a record.

The feature also ships three shared, backend-only building blocks for later modules (no content-module UI): a **usage registry** (`convex/lib/mediaUsage.ts`, one provider entry per module, drives "used in" and delete protection), a **public-safe media resolver** (`convex/lib/mediaPublic.ts`: URL + dimensions + alt text only, `null` unless `ready`; there is deliberately no public Convex function that reads `mediaAssets`), and an admin **upload-or-choose** component (`components/admin/media/media-picker.tsx`). Separate dev/preview/prod buckets come for free from the existing one-Convex-deployment-per-environment rule: each deployment has its own `R2_*` variables, and a startup guard refuses to run if they are missing.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 22 LTS

**Primary Dependencies**: Next.js 16 (App Router, `cacheComponents: true`) + React 19 (existing); Convex (existing) plus the Convex R2 component `@convex-dev/r2` (Tech Stack's documented choice) used for bucket configuration and the pre-configured S3 client; `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` (already transitive dependencies of the component; added as direct dependencies because we presign and delete ourselves); `file-type` (magic-byte content sniffing), `image-size` (dimensions), `exifr` (EXIF parsing) used only inside the Node action; `@clerk/nextjs`, Tailwind, shadcn/ui, `lucide-react`, `next/image` (existing). New shadcn components to add: `alert-dialog` (delete confirmation per Design System §9.2), `badge`, `textarea`, `label`.

**Storage**: Convex database: 1 new table `mediaAssets` (+ the R2 component's own internal tables, which we do not use as a metadata source). Cloudflare R2: bytes only, one bucket per environment, served on a custom domain (not the signed S3 endpoint) so URLs are stable and CDN-cached.

**Testing**: Vitest + `convex-test` in `tests/convex/`: one file per story (`mediaUpload.test.ts`, `mediaLibrary.test.ts`, `mediaPublic.test.ts`, `mediaManage.test.ts`, `mediaCleanup.test.ts`: start-upload validation and authorization, mark-ready/reject transitions, list/search/filter, alt-text edit, delete state machine, cleanup selection, admin-only enforcement, public resolver returns `null` for non-ready) and `mediaFiles.test.ts` (pure helpers: allow-list, filename sanitizing, EXIF sanitizing/GPS stripping/size cap). Storage calls sit behind `convex/lib/r2.ts` so tests stub them; the Node action itself is exercised through the quickstart against a real dev bucket.

**Target Platform**: Vercel (Next.js), Convex Cloud, Cloudflare R2; modern browsers on phone, tablet, desktop

**Project Type**: Web application, single repository. Extends the Next.js + Convex skeleton from feature 001. First feature to add a Convex component, a Convex cron, a Node-runtime Convex file, and a shared admin client hook (`use-media-upload`).

**Performance Goals**: 5 MB photo ready in the library in under 15 s on broadband (SC-001); library browse/filter/search results in under 1 s at 1,000 assets (SC-005) using indexes and the search index only; abandoned pending uploads removed within 48 h (SC-008, hourly cron against a 24 h age).

**Constraints**: Backend is the security boundary (every `admin*` function and the confirm/delete actions authorize through `requireAdmin` first); allowed types JPEG/PNG/WebP/PDF; 20 MB max, enforced at presign (declared size), at HEAD, and again on the downloaded bytes; keys are `crypto.randomUUID()` + extension, never derived from input; presigned PUT is single key, content-type-bound, 5-minute expiry; EXIF stored with GPS/location removed and capped at 16 KB serialized; no public function reads `mediaAssets`; secrets only in Convex/Vercel env; every admin change audited; dark theme and existing admin shell only; no resizing/conversion pipeline.

**Scale/Scope**: One administrator; hundreds to low thousands of assets. Cumulative R2 storage stays inside the 10 GB free tier for a personal portfolio. 1 admin route (`/admin/media`) with a details panel, 1 shared picker component, 1 table, 3 Convex source files (`media.ts`, `mediaStorage.ts` Node actions, `crons.ts`) plus 4 shared lib files.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How the plan satisfies it |
|---|---|---|
| I. Backend is the security boundary | PASS | `adminStartUpload`, `adminList`, `adminGet`, `adminUpdateAltText`, `adminConfirmUpload`, `adminDelete` all call `requireAdmin` first. `requireAdmin` is widened to accept any context exposing `auth` so actions use the same single check (no second auth path). Internal mutations/actions are `internal*` and only reachable from those entry points or the cron. Every admin mutation calls `writeAudit` (names action, asset ID, changed field names; never bytes, URLs, or EXIF bodies) |
| II. Published means public | PASS | `media.ts` exports no public query. The only public path to a media URL is `getPublicMedia` in `convex/lib/mediaPublic.ts`, which content modules call from their own published-only public queries; it returns `null` for non-`ready` assets and a minimal shape (url, dimensions, alt, content type). Child-inherits-parent visibility stays each module's responsibility, exactly as Data Model §4 states |
| III. Media and secrets | PASS | Bytes only in R2; random UUID keys; upload URL only from the admin-checked mutation; raw EXIF stored admin-only with GPS removed (reconciles "no coordinates stored"); `.env.example` lists `R2_*` and media base URL names only; separate bucket per environment; no RAW; alt-text-before-publish enforced by modules using `findImagesMissingAltText` |
| IV. Typed end to end | PASS | Strict TS; all functions declare validators; `schema.ts` stays the source of truth with shared `mediaKind`/`mediaState` validators in `convex/lib/validators.ts`; `any` appears once (`exif` record values) with a comment; `searchText` built via the new shared `convex/lib/searchText.ts`; every list/filter query uses an index or the search index (no scan-and-filter); widen-only schema change (new table) |
| V. Minimal, modular, single repo | PASS | One Convex file per concern (`media.ts` data functions, `mediaStorage.ts` the only Node-runtime file); storage access isolated in `lib/r2.ts`; one registry for usages and one resolver for public media rather than per-module copies; admin UI under `components/admin/media/` and route group `app/admin/media/`. Adds only the dependencies that do something (sniffing, dimensions, EXIF) |
| VI. Frontend, design, accessibility | PASS | Admin UI uses existing shell, sidebar, `Sheet`, `Button`, `Input`, `Skeleton`; delete uses a confirmation dialog naming the file (Design System §9.2); admin pages are client-rendered and `noindex` (existing admin layout); missing alt text flagged with text (not color only); previews use `next/image` with the media hostname in `remotePatterns`; targets ≥ 44 px, keyboard operable |
| VII. Spec-driven and testing | PASS | Authorization, state transitions, delete protection, cleanup selection, and public-resolver rules get automated tests; acceptance scenarios map to quickstart scenarios |

No violations. No Complexity Tracking entries required. The one deliberate widening of a documented contract (a third `state` value `"deleting"`, see research.md §5) is recorded in `data-model.md` and requires a one-line update to Data Model Conventions §5.6.

**Post-design re-check (Phase 1)**: unchanged, all PASS. Design added no public Convex surface, no second auth path, and no second place that builds media URLs.

## Project Structure

### Documentation (this feature)

```text
specs/004-media-management/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── backend-functions.md
│   └── routes.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
app/
└── admin/
    └── media/
        └── page.tsx                      # library: grid, kind filter, search, upload, details panel (?asset=<id>)
components/
└── admin/
    ├── admin-sidebar.tsx                 # existing: add "Media" nav item
    └── media/
        ├── media-library.tsx             # toolbar (kind filter, search), grid, pagination, empty/no-results states
        ├── media-grid.tsx                # thumbnail/file-icon tiles, missing-alt indicator
        ├── media-uploader.tsx            # drop zone + file input, per-file progress/outcome, size guidance
        ├── media-details.tsx             # Sheet: preview, fields, EXIF, usages, alt-text form, delete
        ├── media-picker.tsx              # reusable upload-or-choose (kind-filterable) for later modules
        └── use-media-upload.ts           # client hook: validate -> start -> PUT (progress) -> confirm
convex/
├── convex.config.ts                      # NEW: app.use(r2)
├── crons.ts                              # NEW: hourly cleanup of abandoned pending/stuck deleting
├── schema.ts                             # + mediaAssets
├── media.ts                              # admin queries/mutations + internal mutations/queries
├── mediaStorage.ts                       # "use node": adminConfirmUpload, adminDelete, internal cleanup action
└── lib/
    ├── auth.ts                           # requireAdmin widened to Pick<QueryCtx, "auth">
    ├── validators.ts                     # + mediaKind, mediaState, limits (MAX_UPLOAD_BYTES, ...)
    ├── searchText.ts                     # NEW shared: buildSearchText(...parts)
    ├── r2.ts                             # NEW: R2 instance, bucket guard, presignPut, headObject, getObjectBytes, deleteObject
    ├── mediaFiles.ts                     # NEW pure: allow-list, extension map, sanitizeFilename, sanitizeExif
    ├── mediaPublic.ts                    # NEW: getPublicMedia, findImagesMissingAltText, requireReadyAsset, buildMediaUrl
    └── mediaUsage.ts                     # NEW: provider registry + getAssetUsages (empty until modules register)
tests/convex/
├── mediaFiles.test.ts
├── mediaUpload.test.ts
├── mediaLibrary.test.ts
├── mediaPublic.test.ts
├── mediaManage.test.ts
└── mediaCleanup.test.ts
.env.example                              # + R2_* names, R2_PUBLIC_BASE_URL, NEXT_PUBLIC_MEDIA_BASE_URL
next.config.ts                            # + images.remotePatterns for the media hostname
docs/Data Model and Schema Conventions.md # §5.6: add "deleting" state, searchText, by_state_kind (tasks.md item)
```

**Structure Decision**: Follows the repository's existing convention of one Convex file per table plus shared helpers under `convex/lib/`, and `app/admin/<module>/` + `components/admin/<module>/` for UI. `mediaStorage.ts` is split out because Convex requires Node-runtime files (`"use node"`) to contain only actions, and the upload verification libraries need Node. The picker is a component, not a route, because later modules embed it in their own forms.

## Complexity Tracking

No constitution violations to justify.
