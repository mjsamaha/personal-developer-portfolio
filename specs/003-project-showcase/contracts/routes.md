# Contract: Routes

| Route | Access | Rendering | Behavior |
|---|---|---|---|
| `/projects` | public | request-time Server Component; static shell may prerender | Lists published projects, featured first then admin order. Filter controls update `?category=` and `?tech=` (comma-separated, match-any). Apply valid selections and ignore invalid values individually; show the unfiltered list only if none remain. Distinguish no published projects from valid filters yielding no matches. |
| `/projects/[slug]` | public | request-time Server Component and metadata | Full project detail (FR-006); omit absent optional content. Identical `notFound()` for draft, review, archived, deleted, and unknown slugs; no project-specific metadata for any of those outcomes. |
| `/sitemap.xml` | public | request-time generated sitemap | Contains the public projects landing page and only currently published project detail URLs, with their canonical site origin; no admin or media URLs. Expose the sitemap in the existing robots configuration. |
| `/media/projects/<slug>/<attachmentId>` on the Convex site origin | public for published attachments only | shared Media Management HTTP delivery | Validate the path, confirm the current published parent and attachment, and stream the ready image from private R2. Missing, invalid, detached or unpublished scopes give the same 404. No redirects to R2 or raw keys. |
| `/admin/projects` | administrator | client | List of all projects regardless of status; status/stage/featured labelled; status filter; move up/down controls; featured toggle; links to `/new`, `/[id]`, `/categories`, `/technologies` |
| `/admin/projects/new` | administrator | client | Create form; starts as draft on save; slug proposed from title, editable |
| `/admin/projects/[id]` | administrator | client | Edit form (all FR-018 fields) plus the image panel: attach from the media library (`components/admin/projects/image-picker.tsx`), mark screenshot/diagram, caption, reorder, detach, choose cover; "Remove" action that archives (if ever published) or asks for confirmation before permanently deleting (if a never-published draft) |
| `/admin/projects/categories` | administrator | client | List/create/rename/reorder/delete categories; delete is refused (with explanation) while any project references the category |
| `/admin/projects/technologies` | administrator | client | List/create/rename/delete technologies (no reorder — always shown alphabetically); delete is refused while any project references the technology |

All `/admin/projects/*` routes inherit `noindex, nofollow` and the authentication gate from the existing `app/admin/layout.tsx` (feature 001) and are matched by the existing `proxy.ts` `/admin(.*)` matcher — no new middleware required beyond adding navigation entries to `components/admin/admin-sidebar.tsx`.

## Public page requirements

- **List (`/projects`)**: each card shows title, summary, stage (text label), category, a few technologies, featured indicator, and cover image (original aspect ratio, no frame/border/shadow/overlay, neutral placeholder if absent — Design System §8). Filter controls use the published-only options returned by `listPublished`. A valid filter combination matching nothing shows a clear message with a way to clear filters.
- **Detail (`/projects/[slug]`)**: title, summary, rendered `description`; `objectives`/`features`/`architecture overview`/`releaseInfo` each under their own heading, omitted entirely when absent; stage as a text label, clearly separate from (and never a substitute for) the publishing status visitors never see; screenshots and diagrams in admin-defined order with captions below in `--muted-foreground`, screenshots visually distinguishable from diagrams; repo/live/documentation links shown only when present, `rel="noopener noreferrer"` `target="_blank"`.
- Use document navigation for publication-sensitive URLs; do not replay prefetched RSC content on navigation. Do not cache project data or responses across requests. Static chrome or loading boundaries must never embed publication-sensitive data.
- Project Markdown uses the shared renderer with inert markup and no inline image rendering; screenshots and diagrams come from the image attachments. Pages meet baseline accessibility (semantic structure, keyboard operability, visible focus, WCAG AA contrast, responsive from 320px, color never the only signal, reduced-motion respected).

## Media delivery requirements

- Media Management owns private R2 access and the shared HTTP handler. The Projects URLs contain the public slug and attachment ID; no direct bucket URL, redirect, or client-visible signed URL is permitted.
- Serve scoped image responses and errors with `Cache-Control: no-store`, without replaying prior bytes as a conditional response. Use a verified image `Content-Type` and `X-Content-Type-Options: nosniff`. Backend storage errors fail closed with a non-cacheable 5xx; invalid scope never reveals whether the project or asset exists.
- Render covers and galleries via `next/image` with `unoptimized` so the browser requests the authorized URL directly rather than a cached `/_next/image` variant. Admin picker thumbnails for non-public assets use Media Management's separate authenticated preview flow.
- Unpublishing a project or detaching an image revokes that scoped URL for subsequent requests. If a second published project uses the same asset, its own URL remains valid. An already displayed document or downloaded image is not recalled.

## Admin requirements

- Status badge (`components/admin/status-badge.tsx`, shared — Design System §9.3) and reorder controls (`components/admin/reorder-buttons.tsx`, shared, 40px touch targets) are reused, not re-implemented per module.
- Destructive actions (permanent delete of a never-published project, category/technology delete) require a confirmation dialog naming the item (Design System §9.2).
- The image picker lists existing media-library assets (owned by Media Management's admin surface — this feature only calls its read functions, never builds upload UI, FR-039), shows alt-text status per asset, and blocks attaching/publishing with a clear message naming the images missing alt text (FR-028).
- Markdown fields use the split-pane textarea + live preview pattern (Design System §9.2), without saving or publishing. No full-page draft preview route exists.
