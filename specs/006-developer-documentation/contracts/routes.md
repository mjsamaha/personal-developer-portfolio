# Contract: Routes

## Public routes (`app/docs/`)

Server Components using `'use cache'` + `cacheLife` (research §10). All read only published data through the public Convex functions in `backend-functions.md`. Route `params` are awaited inside `<Suspense>` and passed to a cached function; a `null` result becomes `notFound()` outside the cache so every non-public case is identical.

| Route | Purpose | Rendering |
|---|---|---|
| `/docs` | Documentation home: published spaces grouped by project (general group last) | `'use cache'`, no `searchParams` |
| `/docs/[space]` | Space overview: title, description, outline of published pages | `'use cache'` keyed by `space`; unknown/non-published → `notFound()` |
| `/docs/[space]/[page]` | Page: sidebar, content, table of contents | `'use cache'` keyed by `space` and `page`; unknown/non-published/unpublished-space → `notFound()` |

Behavior contracts:
- **Home**: each group has a heading (project title or "General") and a list of space cards (title, description). No published space → a neutral "no documentation published yet" message. No unpublished project name ever appears.
- **Space overview**: nested list of published pages in hierarchy and sort order, each linking to its page; no published pages → "no pages published yet".
- **Page layout** (large screens): left sidebar (`nav aria-label="Documentation"`, nested list, current page has `aria-current="page"` plus a visible non-color marker, the branch containing it expanded), centered article capped at about 68ch, right table of contents (`nav aria-label="On this page"`, `h2`–`h4` entries indented by level, omitted when no headings). Below `lg` the sidebar and table of contents are collapsed into keyboard-operable `<details>` disclosures above the article; no page-level horizontal scrolling.
- **Article**: title as the page `h1`, body rendered by `components/markdown-content.tsx` (server): headings with stable anchors and `scroll-margin-top`; Shiki-highlighted code on `--card`/`--border`/`--radius` with horizontal scroll inside the block; Mermaid diagrams via `components/mermaid-diagram.tsx` with source fallback; tables in their own scroll container; blockquotes, inline code per Design System §9.1; raw markup inert.
- **Sidebar placement**: a published page under an unpublished parent appears under its nearest published ancestor or at the top level.
- **Metadata**: `generateMetadata` from the published page (title; description from the space description or a neutral sentence); unknown slugs yield `notFound()` metadata. No unpublished information in any message.
- **Not found / loading / error**: use the site's existing boundaries.
- Pages are included in the generated sitemap once it exists, via `listPublishedForSitemap`.

## Admin routes (`app/admin/docs/`)

Under the existing admin layout (sign-in gate, sidebar, `noindex`). Client-rendered with Convex hooks; UX gating only, the backend enforces authorization. The admin sidebar gains a **Documentation** entry.

| Route | Purpose |
|---|---|
| `/admin/docs` | Space list: status badges, project, page count, reorder, link to new |
| `/admin/docs/new` | Create space: title, address name (proposed from title, editable), description, optional project (published or not) |
| `/admin/docs/[spaceId]` | Edit space (fields, project, status) and the **page outline**: nested tree of all pages in all statuses with status badges (text labels), up/down reorder, parent selector ("Move to…"), links to edit/new child, delete (never-published empty drafts only, confirmation names the page) or archive |
| `/admin/docs/[spaceId]/pages/new` | Create page: title, address name, optional parent (`?parent=<pageId>` preselects), starts as draft, then opens the editor |
| `/admin/docs/pages/[pageId]` | **Editor**: title, address name (warning when a published page's address changes), parent, status; split-pane Markdown editor and live preview; "Saving updates the live page" notice while published; unsaved-changes guard; accepts `?restore=<version>` to load that version's title and body as unsaved edits; link to history |
| `/admin/docs/pages/[pageId]/history` | Version list newest first: number, saved-by, saved-at, actions "View" and "Restore" |
| `/admin/docs/pages/[pageId]/history/[version]` | Version viewer: rendered view (same renderer as public) and raw Markdown, with a "Restore this version" action that navigates to the editor with `?restore=<version>` |

Admin requirements:
- Status badge (`components/admin/status-badge.tsx`) and reorder controls (`components/admin/reorder-buttons.tsx`, 40 px targets) are the shared ones; destructive actions (delete) use a confirmation dialog naming the item (Design System §9.2).
- Editor panes use the same reading styles as the public page (`MarkdownPreview` shares the plugin list and element map with `MarkdownContent`, research §2); below `lg` a keyboard-operable "Write | Preview" tab control replaces the side-by-side panes.
- Restore asks for confirmation (naming page and version) only when it would replace existing unsaved edits; otherwise it loads straight into the editor. Nothing is stored until the admin saves (clarification).
- Every message names the field and the limit when a value is rejected; backend errors for refused moves/deletes are shown verbatim (they carry the archive/move-first guidance).
