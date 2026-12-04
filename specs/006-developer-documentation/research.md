# Research: Developer Documentation

All unknowns from the Technical Context are resolved here. Sections are referenced from `plan.md`, `data-model.md`, and the contracts.

## 1. Dependency sequencing and shared pieces

- **Decision**: Build against these already-planned shared pieces and never add a second copy of any of them:
  - Feature 001 (implemented): `requireAdmin`, `writeAudit`, the `status` validator, the admin shell.
  - Feature 003 (planned): the `projects` table (for the optional `projectId` link) and the shared `convex/lib/slugs.ts`, `convex/lib/ordering.ts`, `components/admin/status-badge.tsx`, `components/admin/reorder-buttons.tsx`, and `components/markdown-content.tsx` (research 003 §3, §4). Whichever of 002/003/005/006 is implemented first creates them; later features reuse them.
- **Rationale**: Only feature 001 exists in code today (`convex/schema.ts` holds only `auditLogs`). Constitution V forbids a second way of doing something that already has a pattern, and Constitution III/IV make shared helpers the single source of truth.
- **Sequencing consequence**: `documentationSpaces.projectId` is `v.optional(v.id("projects"))`, so the schema line, the project picker, and the "linked project published?" check are blocked until the `projects` table ships. Everything else (pages, versions, hierarchy, Markdown pipeline, editor, public pages) does not touch `projects` and can proceed. `/speckit-tasks` should isolate the project-link tasks.
- **Alternatives**: Stub a `projects` table here — rejected (duplicates Project Showcase and breaks its schema).

## 2. Markdown pipeline (one renderer for public pages and the preview)

- **Decision**: `react-markdown` (v10) with `remark-gfm`, `rehype-slug`, one Shiki rehype plugin, and a small custom rehype plugin that turns ` ```mermaid ` blocks into a diagram element. The renderer is configured once in `lib/markdown/plugins.ts` (plugin list) and `lib/markdown/elements.tsx` (element-to-component map carrying the Design System reading styles). Two thin wrappers use the same configuration:
  - `components/markdown-content.tsx` (Server Component, `MarkdownAsync`) for public pages and the admin version viewer.
  - `components/markdown-preview.tsx` (Client Component, `MarkdownHooks`) for the live preview.
- **Rationale**: FR-040 and SC-005 require the preview to match the public page. Using the same plugin list and element map, with only the async runner differing, makes drift structurally impossible. `react-markdown` renders no raw HTML by default, which satisfies FR-021 (inert content) with no sanitizer; `rehype-raw` is never enabled. The existing planned `components/markdown-content.tsx` becomes this module's canonical renderer; modules 002/003 get heading ids and highlighting for free, which is harmless.
- **No typography plugin**: Tailwind's typography plugin is not installed and would be a new dependency. The element map applies Tailwind classes directly (reading size 17–18 px / line-height 1.65, `max-w-prose`-style cap of about 68ch, heading scale, tight letter spacing, blockquote left border, inline code on `--popover`, tables inside an `overflow-x-auto` wrapper), per Design System §5.2 and §9.1.
- **Alternatives**: MDX (rejected: executes JavaScript; violates the inert-content rule and is a rich-editor slide); `marked` + `dangerouslySetInnerHTML` (rejected: HTML pipeline needs a sanitizer; two renderers); a separate preview-only renderer (rejected: drift).

## 3. Code highlighting: Shiki, one dark theme

- **Decision**: Shiki through `@shikijs/rehype/core` with a fine-grained highlighter (`shiki/core`, the JavaScript regex engine, one theme, a fixed language list). Theme: **`github-dark-default`**. Languages (about 25): `typescript`, `tsx`, `javascript`, `jsx`, `json`, `jsonc`, `bash`, `shellscript`, `powershell`, `python`, `go`, `rust`, `java`, `kotlin`, `c`, `cpp`, `csharp`, `sql`, `yaml`, `toml`, `html`, `css`, `markdown`, `diff`, `dockerfile`, `graphql`. Unknown or missing languages fall back to plain text (`fallbackLanguage: "text"`), never an error (FR-015).
- **Block styling**: Shiki's own background is ignored; the block uses `--card`, a 1 px `--border`, `--radius`, `overflow-x: auto` (FR-016). Only token colors come from the theme.
- **Why this theme**: neutral near-black code surface with blue/teal/orange token colors that sit well on `--card` (`#17171a`) and the blue `--primary` (`#5ea6f2`) without introducing a second accent. This closes the Design System §9.1 / §12 "candidate decision"; the decision is written back to `docs/Design System.md` during implementation.
- **Where it runs**: on the server for public pages (no highlight flash, no layout shift, SC-007) and in the browser for the preview. The fine-grained core with the JavaScript engine needs no WASM and loads only inside the admin editor (dynamically imported), so public pages ship no Shiki to the client.
- **Alternatives**: `rehype-highlight` (rejected: lower quality, theme per CSS); server-only highlighting with a round trip for the preview (rejected: slower than the 1-second preview target and a second path); the full Shiki bundle (rejected: size).

## 4. Diagrams: Mermaid, client-rendered, themed

- **Decision**: A client component `components/mermaid-diagram.tsx` renders a mermaid block. Server HTML contains the diagram source in a `<pre>` (so it is readable without JavaScript and before hydration). After hydration it dynamically imports `mermaid`, initializes once with `startOnLoad: false`, `securityLevel: "strict"`, `theme: "base"`, and theme variables read from the site's CSS tokens, then calls `mermaid.render` and swaps in the SVG.
- **Theme mapping** (`lib/markdown/mermaid-theme.ts`, tokens are hex in `app/globals.css`, so Mermaid can use them directly): `background` → `--card`; `primaryColor` → `--popover`; `primaryBorderColor` and `lineColor` → `--primary`; `primaryTextColor` and `textColor` → `--foreground`; `secondaryColor` → `--muted`; `fontFamily` → the sans stack. Tokens are read with `getComputedStyle(document.documentElement)` with literal fallbacks so the mapping cannot drift from the stylesheet. Written back to `docs/Design System.md` §9.1.
- **Failure handling (FR-018)**: `mermaid.parse`/`render` errors are caught per diagram; that block shows its source in a code block plus a short notice (`role="note"`). The rest of the page is unaffected. A rendering queue serializes calls because Mermaid's global state is not re-entrant.
- **Accessibility (FR-022)**: the SVG is wrapped in `role="img"` with an `aria-label` of "Diagram", and a `<details>` ("View diagram source") exposes the Markdown source as text.
- **Layout (SC-007)**: the container reserves a minimum height; shift is confined to the diagram's own area.
- **Alternatives**: Server-side Mermaid (rejected: needs a headless browser); pre-rendered SVG stored with the page (rejected: second source of truth, stale on theme change); `securityLevel: "loose"` (rejected: allows scripts in labels).

## 5. Heading anchors and the table of contents

- **Decision**: `rehype-slug` (GitHub-style slugger, de-duplicates repeats as `-1`, `-2`) gives every heading a stable unique id (FR-012). The TOC is computed by a pure function `lib/docs/toc.ts` that runs the same `unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeSlug)` chain on the Markdown, collects `h2`–`h4` (`id`, text via `hast-util-to-string`, level), and returns a flat list. The page renders it in a `nav aria-label="On this page"`; no headings → no TOC (FR-011).
- **Rationale**: Deriving ids and TOC from the same plugin chain guarantees every TOC entry matches a rendered id, including repeats and skipped levels (edge cases).
- **Alternatives**: Re-scanning the body with a regex (rejected: wrong inside code fences); extracting from the rendered tree at runtime (rejected: needs client JS, breaks no-JS and prerendering).

## 6. Hierarchy, sidebar, and visibility inheritance

- **Decision**:
  - Pages form a tree via `parentId`; URL is flat per space (`/docs/<space>/<page>`), per Data Model §11 item 4, so moving a page never changes its URL.
  - **Public index**: `documentationPages.by_status_spaceId` (`["status", "spaceId"]`) so a public query reads `status="published"` for one space without scanning (Constitution II, IV). `by_space_slug` serves page lookup and duplicate checks; `by_space_parent_sortOrder` serves admin ordering and "has children" checks.
  - **Outline building** (`convex/lib/docsTree.ts`, pure): input is the space's published pages plus a loader for parent records; for each published page walk `parentId` up (at most `MAX_PAGE_DEPTH`) to find the nearest published ancestor; unpublished ancestors contribute nothing visible (no title, no content, FR-003). Siblings are ordered by the full chain of `sortOrder` values from the root, so lifted children land where their unpublished parent used to be. Output is a nested `{ slug, title, children }` tree.
  - **Visibility**: `getPublished` first resolves the space by `by_slug` and requires `status === "published"`, then the page by `by_space_slug` and requires `status === "published"`; any miss returns the same `null` (FR-001, FR-002).
  - **Maximum depth**: `MAX_PAGE_DEPTH = 4` (top level is level 1). Move validation (a) rejects a target that is the page itself or any descendant (walk the target's parent chain), and (b) rejects when `depth(target) + 1 + height(subtree) > 4`, with `height` computed by walking children via `by_space_parent_sortOrder` (bounded by the depth cap).
  - **Bounds**: `MAX_SPACES = 50`, `MAX_PAGES_PER_SPACE = 300`, enforced on create. This is what makes reading a whole space with `.collect()` safe (Complexity Tracking).
- **Rationale**: Matches Data Model §5.3 and the clarified rules; avoids a second tree structure; keeps public reads index-driven.
- **Alternatives**: Full-path URLs (rejected: moving a page breaks URLs, contradicts Data Model §11.4); materialized path column (rejected: second source of truth); `.paginate()` for the sidebar (rejected: a sidebar needs the whole tree).

## 7. Sibling ordering and moves

- **Decision**: Reuse `convex/lib/ordering.ts` (append-at-end, swap-with-neighbour), using its scoped variant (003 introduced scoping for `projectImages`). The scope for pages is `(spaceId, parentId)` through `by_space_parent_sortOrder`; for spaces it is the whole table (at most 50 rows, read and sorted by `sortOrder` in code, since `by_status_sortOrder` splits rows by status). A move to a new parent appends the page at the end of the new parent's children; descendants keep their `parentId`, so they travel with it (FR-032). Controls are up/down buttons and a parent `<select>` (no drag-only interaction).
- **Rationale**: Accessible, matches the shared reorder component, no new mechanism.
- **Alternatives**: Drag-and-drop (rejected: not keyboard-first, needs a library).

## 8. Versions

- **Decision**: One pure helper `convex/lib/docsVersioning.ts`: `shouldRecordVersion(prev, next)` returns true iff `next.status === "published"` and (`prev.status !== "published"` or `prev.title !== next.title` or `prev.body !== next.body`). `adminUpdate` (single partial-update mutation for title, body, slug, status) loads the page, applies the change, calls the helper, and when true inserts a `documentationVersions` row with `version = latest + 1` (latest read through `by_page_version` descending, same transaction, so numbering has no gaps or duplicates), `savedBy = actorId`, `savedAt = now`.
- **Version rules covered**: first publish, re-publish with changed content, and saving restored content on a published page all record one; leaving published, saving a non-published page, and address/parent/position-only changes never record. A save that changes nothing about title/body while already published records nothing.
- **Restore (clarified)**: restore is a client action. The history screen links to `/admin/docs/pages/<id>?restore=<n>`; the editor reads that version through `adminGetVersion`, loads its title and body into the form as unsaved edits, shows the preview, and warns before replacing existing unsaved edits. Saving sends the normal `adminUpdate` with an optional `restoredFromVersion` that the backend validates (version exists for this page) and records only in the audit summary. No dedicated restore mutation exists, so there is no "instant publish" path.
- **Retention**: keep every version (Data Model §11 item 7 default); versions are separate documents (Data Model §10). Versions are never updated or deleted; a page with versions has been published, so it cannot be hard-deleted (§9).
- **Alternatives**: A dedicated `adminRestoreVersion` mutation (rejected by the clarification: would publish instantly); storing diffs (rejected: complexity for no benefit at this scale).

## 9. Lifecycle, deletion, and the project link

- **Status**: `draft → review → published → archived`; any transition is allowed (single admin, no approval workflow). Publishing a page requires a non-empty `title` and `body` (FR-037). The first transition to `published` sets `publishedAt` for both spaces and pages (a `publishedAt` field is added to `documentationSpaces`, a widening change recorded for Data Model §5.3, so "never published" is decidable).
- **Deletion** (Constitution II: hard delete for drafts only): a page may be deleted only when `status === "draft"`, `publishedAt` is unset, and it has no children (checked via `by_space_parent_sortOrder`); a space only when `status === "draft"`, `publishedAt` is unset, and it has no pages (`by_space_slug` with `spaceId`, first). Otherwise refused with a message pointing to archiving. This also guarantees no versions are ever orphaned.
- **Project link (clarified)**: the public listing resolves `projectId` through a plain helper exported from `convex/projects.ts` (`getPublishedProjectTitle(ctx, id)`, owned by Project Showcase): it returns the title only when the project exists and is published; otherwise the space is listed under the general heading and the project name is never returned. A dangling `projectId` (project deleted) is treated as unpublished. The admin picker reads `projects.adminListOptions` (added to Project Showcase if absent).
- **Alternatives**: Cascade space status to pages (rejected: would overwrite the admin's per-page choices; visibility is computed instead, FR-027); an index on `projectId` for reverse lookups (rejected: no query needs it now, Constitution V).

## 10. Public rendering under Cache Components

- **Decision**: Follow the repository's Cache Components model (research 003 §2): public data is read by `'use cache'` functions that call `fetchQuery` (`convex/nextjs`) with `cacheLife({ stale: 30, revalidate: 30, expire: 300 })` and `cacheTag("docs")`. Route `params` are awaited inside a `<Suspense>` boundary and passed to the cached function; "not found" is a `null` from the cached function followed by `notFound()` outside it, so unknown, unpublished, and deleted all resolve identically (FR-002). `/docs` takes no `searchParams` and is fully `'use cache'`.
- **Rationale**: Published edits become visible within about a minute (SC-009) with no webhook. `generateMetadata` is built from published data only.
- **Alternatives**: `export const revalidate` (legacy model, wrong here); on-demand revalidation (no server-side write path to call it from).

## 11. Admin editor

- **Decision**: Client-rendered split editor (`components/admin/docs/page-editor.tsx`): a plain `<textarea>` (monospace) beside `MarkdownPreview`. The preview input is debounced (about 250 ms) so a pause yields an update well inside the 1-second target (FR-039); parsing and highlighting are not blocked on the input because the preview uses `useDeferredValue`. Below the `lg` breakpoint, "Write | Preview" is a keyboard-operable segmented control (`role="tablist"`). A published page shows a persistent notice that saving updates the live page (clarification, FR-041). Unsaved-changes guard: `beforeunload` plus a capture-phase click handler that confirms before following same-origin links while the form is dirty (the App Router has no route-blocking API). Forms mirror backend limits and use plain controlled state (no form library; `react-hook-form`/`zod` stays a candidate for later).
- **Alternatives**: A rich-text editor (out of scope, Constitution VI); CodeMirror/Monaco (a new heavy dependency without a concrete need, Constitution V).

## 12. Slugs and addresses

- **Decision**: Reuse `slugs.ts`. Space slug unique across spaces via `documentationSpaces.by_slug` (same transaction); page slug unique within a space via `by_space_slug` (same transaction). Slugs are proposed from the title, editable before first save, and never auto-changed afterwards. Changing a page's slug is allowed; the editor warns first if the page is published (FR-035), and no redirect is created. Duplicate → rejected, no silent suffixing.

## 13. Limits

| Field | Limit |
|---|---|
| Space `title` | 1–160 chars |
| Space `slug`, page `slug` | 1–96 chars, lowercase hyphenated ASCII |
| Space `description` | ≤500 chars |
| Page `title` | 1–160 chars (empty allowed only for a draft being typed; publish requires non-empty) |
| Page `body` | ≤100,000 chars (Markdown); empty allowed for drafts |
| Maximum nesting depth | 4 levels |
| Spaces total | 50 |
| Pages per space | 300 |

- **Rationale**: Convex documents are limited to 1 MiB; 100,000 characters (≤ about 400 KB UTF-8) fits with room, and each version is a separate document. Bounded sets let public reads of a whole space use `.collect()`.

## 14. Audit

- **Decision**: `writeAudit` inside the same mutation as every change, `entityTable` `documentationSpaces`/`documentationPages`, field names only, never bodies or descriptions (FR-051). Actions: `documentation.space.create|update|reorder|remove`; `documentation.page.create|update|move|reorder|remove`. A status change is an `update` with `status` in `changedFields`. The `summary` carries `"recorded version N"` when a version was written and `"content restored from version M"` when `restoredFromVersion` was supplied; never content. Rejected actions throw before any write, so they produce no record.

## 15. SEO and sitemap

- **Decision**: `generateMetadata` from published content only (page title; description from the space's description or a neutral sentence). Each module exposes `listPublishedForSitemap` returning slugs and `updatedAt` for published spaces and for published pages in published spaces. This feature does not create `app/sitemap.ts` (owned by the milestone that builds the sitemap, as in 003/005).

## 16. Testing

- **Decision**: Vitest + `convex-test` for the backend (`tests/convex/documentationSpaces.test.ts`, `documentationPages.test.ts`, `documentationVersions.test.ts`): non-admin rejection on every admin function, published-only and space-inheritance rules, identical not-found, slug uniqueness, hierarchy rules, version rules, deletion rules, audit content. Pure unit tests under `tests/lib/` (`docsToc`, `docsTree`, `docsVersioning`, `markdown`) with `// @vitest-environment node` where the Markdown pipeline needs it; `vitest.config.ts` `include` is widened to `tests/lib/**/*.test.ts` (005 already requires this; do it once). Manual quickstart scenarios cover visual and interaction behavior (Playwright arrives at Milestone 14).
