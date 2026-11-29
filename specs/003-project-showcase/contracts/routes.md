# Contract: Routes

| Route | Access | Rendering | Behavior |
|---|---|---|---|
| `/projects` | public | server (Server Component; filtered data fetched by a `'use cache: private'` function reading `searchParams`, wrapped in `<Suspense>` so the static shell still prerenders — research.md §2) | Lists published projects, featured first then admin order; category/technology filter controls (client island, `components/projects/project-filters.tsx`) update `?category=` / `?tech=` (comma-separated, match-any) in the URL; clearing filters removes the params; an unrecognized filter value is ignored, not an error; neutral empty states for "nothing published yet" and "no matches" |
| `/projects/[slug]` | public | server (Server Component; data fetched by a `'use cache'` function keyed on `slug` — research.md §2) | Full project detail (FR-006); any absent optional section/link is omitted entirely; `notFound()` for draft/review/archived/deleted/unknown slugs, identical in every case (FR-005); page title/description built from the project's own fields (FR-016) |
| `/admin/projects` | administrator | client | List of all projects regardless of status; status/stage/featured labelled; status filter; move up/down controls; featured toggle; links to `/new`, `/[id]`, `/categories`, `/technologies` |
| `/admin/projects/new` | administrator | client | Create form; starts as draft on save; slug proposed from title, editable |
| `/admin/projects/[id]` | administrator | client | Edit form (all FR-018 fields) plus the image panel: attach from the media library (`components/admin/projects/image-picker.tsx`), mark screenshot/diagram, caption, reorder, detach, choose cover; "Remove" action that archives (if ever published) or asks for confirmation before permanently deleting (if a never-published draft) |
| `/admin/projects/categories` | administrator | client | List/create/rename/reorder/delete categories; delete is refused (with explanation) while any project references the category |
| `/admin/projects/technologies` | administrator | client | List/create/rename/delete technologies (no reorder — always shown alphabetically); delete is refused while any project references the technology |

All `/admin/projects/*` routes inherit `noindex, nofollow` and the authentication gate from the existing `app/admin/layout.tsx` (feature 001) and are matched by the existing `proxy.ts` `/admin(.*)` matcher — no new middleware required beyond adding navigation entries to `components/admin/admin-sidebar.tsx`.

## Public page requirements

- **List (`/projects`)**: each card shows title, summary, stage (text label), category, a few technologies, featured indicator, and cover image (original aspect ratio, no frame/border/shadow/overlay, neutral placeholder if absent — Design System §8). Filter controls are built only from `listPublishedFilterOptions` (never reveal an unpublished-only category/technology). A filter combination matching nothing shows a clear message with a way to clear filters.
- **Detail (`/projects/[slug]`)**: title, summary, rendered `description`; `objectives`/`features`/`architecture overview`/`releaseInfo` each under their own heading, omitted entirely when absent; stage as a text label, clearly separate from (and never a substitute for) the publishing status visitors never see; screenshots and diagrams in admin-defined order with captions below in `--muted-foreground`, screenshots visually distinguishable from diagrams; repo/live/documentation links shown only when present, `rel="noopener noreferrer"` `target="_blank"`.
- Markdown fields render through the shared `components/markdown-content.tsx` (research.md §3); embedded markup/script is inert.
- Pages meet baseline accessibility (semantic structure, keyboard operability, visible focus, WCAG AA contrast, responsive from 320px, color never the only signal, reduced-motion respected) and are included in the generated sitemap when published.

## Admin requirements

- Status badge (`components/admin/status-badge.tsx`, shared — Design System §9.3) and reorder controls (`components/admin/reorder-buttons.tsx`, shared, 40px touch targets) are reused, not re-implemented per module.
- Destructive actions (permanent delete of a never-published project, category/technology delete) require a confirmation dialog naming the item (Design System §9.2).
- The image picker lists existing media-library assets (owned by Media Management's admin surface — this feature only calls its read functions, never builds upload UI, FR-039), shows alt-text status per asset, and blocks attaching/publishing with a clear message naming the images missing alt text (FR-028).
- Markdown fields use the split-pane textarea + live preview pattern (Design System §9.2), matching the public rendering.
