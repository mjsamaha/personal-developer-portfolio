# Implementation Plan: Developer Documentation

**Branch**: `006-developer-documentation` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-developer-documentation/spec.md`

## Summary

Add the Developer Documentation content module (DOC-01 to DOC-03, DOC-05, DOC-06; DOC-04 search excluded): three Convex tables (`documentationSpaces`, `documentationPages`, `documentationVersions`) — spaces and pages under the shared `draft → review → published → archived` lifecycle, versions as an admin-only immutable history; a public route group `/docs` (space listing grouped by project, space overview, page with a hierarchical sidebar and a table of contents) that renders only pages that are published inside published spaces, with Markdown rendered through one shared pipeline (`react-markdown` + `remark-gfm` + `rehype-slug`, Shiki highlighting with a single dark theme, client-rendered Mermaid diagrams themed from the site tokens) styled to the Design System reading typography; and an admin route group `/admin/docs/*` to create spaces, build and reorder the page tree (move, nest up to 4 levels), write pages in a split Markdown editor with a live preview that uses the same renderer, publish, and view and restore version history. A version is recorded by the pure rule `shouldRecordVersion` whenever a page is published or saved with changed content while published; restore is "load into the editor, then save", so nothing goes live until the admin saves. Every admin function is gated by `requireAdmin`, every mutation is audited via `writeAudit` (field names only, never bodies), public queries are separate functions on `status`-prefixed indexes with child-inherits-parent visibility, and non-public cases return one identical not-found. No search index or `searchText` is added (Milestone 13). This feature consumes Project Showcase (`projects`) for the optional project link and adds new runtime dependencies for the Markdown/diagram pipeline.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 22 LTS

**Primary Dependencies**: Next.js 16 (App Router, `cacheComponents: true`, `partialPrefetching: true`) + React 19, Convex, `@clerk/nextjs` (admin gate reuse only), Tailwind CSS + shadcn/ui, `lucide-react`. **New**: `react-markdown` 10 and `remark-gfm` (documented Tech Stack choice; shared with features 002/003, add only if absent), `rehype-slug`, `unified`, `remark-parse`, `remark-rehype`, `hast-util-to-string` (heading ids and table of contents), `shiki` + `@shikijs/rehype` (code highlighting, fine-grained, JS regex engine), `mermaid` (diagrams, client-only, dynamically imported). No rich-text editor, form library, drag-and-drop library, or typography plugin

**Storage**: Convex database — 3 new tables; `documentationSpaces.projectId` references Project Showcase's `projects` table (not yet in `schema.ts`, see research §1). No bytes stored; Markdown is stored as plain Markdown, never HTML

**Testing**: Vitest + `convex-test` extending `tests/convex/` (`documentationSpaces`, `documentationPages`, `documentationVersions`); pure unit tests in `tests/lib/` (`docsToc`, `docsTree`, `docsVersioning`, `markdown`) with `vitest.config.ts` `include` widened to `tests/lib/**/*.test.ts`; manual quickstart scenarios for visual and interaction behavior (Playwright arrives at Milestone 14)

**Target Platform**: Vercel (Next.js), Convex Cloud; phone, tablet, desktop, modern browsers

**Project Type**: Web application, single repository; fourth module with its own public route group (after `app/projects/` and `app/photography/`)

**Performance Goals**: Page text and highlighted code visible in the first server render (highlighting runs on the server, no client Shiki on public pages); Mermaid loaded only when a page contains a diagram; preview updates within about 1 second of a typing pause (SC-009, debounced + deferred); published edits visible within about 1 minute (short `cacheLife`); full-space reads bounded by 300 pages per space

**Constraints**: Backend is the security boundary (`requireAdmin` first in every `admin*`); public reads only via `status="published"` indexes and require both the page and its space to be published; non-public cases return one identical not-found; version history never leaves the admin functions; unpublished project names never appear publicly; Markdown rendered inert (no raw HTML, no MDX, Mermaid `securityLevel: "strict"`); hard delete only for never-published empty drafts; dark theme only, tokens only from `docs/Design System.md` (one code theme, diagrams mapped to tokens, `--card` code background); admin not indexed; every admin mutation audited with no content; no `any`/non-null assertions without justification; documentation search, comments, and rich-text editing out of scope

**Scale/Scope**: One administrator, up to 50 spaces and 300 pages per space, depth ≤ 4, pages up to 100,000 characters, all versions kept. 3 public routes, 1 admin route group (7 screens), 3 Convex module files, 2 pure helpers (`docsTree.ts`, `docsVersioning.ts`), 1 shared Markdown pipeline (`lib/markdown/`), 2 client Markdown components (preview, diagram)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How the plan satisfies it |
|---|---|---|
| I. Backend is the security boundary | PASS | Every `admin*` function in the three modules calls `requireAdmin` first; `/admin/docs/*` is UX-only; every mutation calls `writeAudit` (field names only, never bodies); version functions are admin-only and no public function reads `documentationVersions` |
| II. Published means public | PASS | Public functions are separate and read `status`-first indexes (`by_status_sortOrder`, `by_status_spaceId`) or point lookups (`by_slug`, `by_space_slug`) followed by an explicit `status === "published"` check; the page query also confirms the space is published (child inherits parent); unpublished parent pages never leak titles; draft/review/archived/unpublished-space/unknown all return the same `null`; hard delete is limited to never-published drafts and archive is the soft delete |
| III. Media and secrets | PASS | No media, uploads, or secrets in this feature; Markdown images are not a feature; no new environment variables |
| IV. Typed end to end | PASS | Strict TS; `v.*` validators on every function; `schema.ts` is the source of truth; every filtering query uses an index (research §6); slugs checked via `by_slug`/`by_space_slug` in the same transaction; Markdown stored as plain Markdown; `searchText` deferred to Milestone 13 (not hand-written); schema change is widening only (optional `publishedAt` on spaces, new index) |
| V. Minimal, modular, single repo | PASS (one justified entry) | One Convex file per table; two small pure helpers; reuses `slugs.ts`, `ordering.ts`, `status-badge`, `reorder-buttons`, `markdown-content` rather than copies; one shared Markdown pipeline used by public pages and preview; new dependencies each have a written need (research §2–§5); Shiki and Mermaid are the Tech Stack's documented choices. Reading whole spaces with `.collect()` is bounded by caps (Complexity Tracking) |
| VI. Frontend, design, accessibility | PASS | Server Components with `'use cache'` + `<Suspense>` for `params`; semantic `nav`/landmarks, `aria-current`, `<details>` disclosures usable without JS; Design System §5.2 reading scale and §9.1 rules applied; one dark code theme chosen and written back to the Design System; diagrams exposed with text alternative and source; admin is client-rendered and `noindex`; editor is a Markdown textarea with live preview (no rich editor) |
| VII. Spec-driven and testing | PASS | Authorization, published-only, space-inheritance, identical not-found, hierarchy, version-rule, deletion, and audit-content rules are automated (contracts/backend-functions.md mapping); acceptance scenarios map to quickstart scenarios 1–15 |

**Post-design re-check (Phase 1)**: all PASS. The design adds no table relationship, service, auth path, or dependency beyond those above. The only data-model deviations from the catalog are two widenings (`documentationSpaces.publishedAt?`, `documentationPages.by_status_spaceId`) that must be written back to `docs/Data Model and Schema Conventions.md` §5.3 as part of implementation, along with the code-theme and Mermaid-mapping decisions in `docs/Design System.md` §9.1/§12.

**Documentation updates owed (Constitution VII)**: `docs/Data Model and Schema Conventions.md` §5.3 (above), `docs/Design System.md` §9.1 and §12 (theme `github-dark-default`, Mermaid token mapping), `docs/Tech Stack.md` (list the added Markdown/diagram dependencies), in the same pull request.

## Project Structure

### Documentation (this feature)

```text
specs/006-developer-documentation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── backend-functions.md
│   └── routes.md
├── checklists/
│   └── requirements.md
├── spec.md
└── tasks.md              # created later by /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── docs/
│   ├── page.tsx                         # space listing grouped by project
│   └── [space]/
│       ├── page.tsx                     # space overview + outline
│       └── [page]/page.tsx              # page: sidebar, article, table of contents
└── admin/
    └── docs/
        ├── page.tsx                     # space list
        ├── new/page.tsx                 # create space
        ├── [spaceId]/
        │   ├── page.tsx                 # edit space + page outline
        │   └── pages/new/page.tsx       # create page
        └── pages/[pageId]/
            ├── page.tsx                 # editor (?restore=<version>)
            └── history/
                ├── page.tsx             # version list
                └── [version]/page.tsx   # version viewer

components/
├── markdown-content.tsx                 # shared server renderer (MarkdownAsync); created by first module needing it
├── markdown-preview.tsx                 # client renderer (MarkdownHooks), same plugins/elements
├── mermaid-diagram.tsx                  # client island: lazy mermaid, token theme, source fallback
├── docs/
│   ├── space-groups.tsx                 # /docs listing
│   ├── docs-sidebar.tsx                 # nested nav, aria-current, <details> on small screens
│   ├── table-of-contents.tsx            # "On this page"
│   └── page-article.tsx                 # title + MarkdownContent
└── admin/
    ├── admin-sidebar.tsx                # + Documentation entry
    └── docs/
        ├── space-form.tsx               # fields, project select, status
        ├── page-outline.tsx             # admin tree with badges, reorder, move, delete/archive
        ├── page-form-fields.tsx         # title, address (publish warning), parent, status
        ├── page-editor.tsx              # split pane, tabs below lg, dirty guard, restore load
        ├── version-list.tsx
        └── version-viewer.tsx

convex/
├── documentationSpaces.ts
├── documentationPages.ts
├── documentationVersions.ts
├── projects.ts                          # + getPublishedProjectTitle, adminListOptions (if absent)
├── schema.ts                            # + three tables, indexes per data-model.md
└── lib/
    ├── docsTree.ts                      # pure: outline building, depth, descendants
    ├── docsVersioning.ts                # pure: shouldRecordVersion
    ├── validators.ts                    # + DOC_LIMITS and length checks
    ├── slugs.ts                         # shared (reuse; add if not yet present)
    └── ordering.ts                      # shared (reuse; add if not yet present)

lib/
├── markdown/
│   ├── plugins.ts                       # remark/rehype plugin list (shared by server and preview)
│   ├── elements.tsx                     # element → styled component map (Design System §5.2, §9.1)
│   ├── shiki.ts                         # fine-grained highlighter, theme + language list
│   ├── rehype-mermaid.ts                # ```mermaid → diagram element
│   └── mermaid-theme.ts                 # token → Mermaid theme variables
└── docs/
    └── toc.ts                           # pure: Markdown → h2–h4 entries with ids

tests/
├── convex/{documentationSpaces,documentationPages,documentationVersions}.test.ts
└── lib/{docsToc,docsTree,docsVersioning,markdown}.test.ts

docs/
├── Data Model and Schema Conventions.md # §5.3 updates
├── Design System.md                     # §9.1, §12 decisions
└── Tech Stack.md                        # added dependencies
```

Also touched: `vitest.config.ts` (`include` widened), `package.json` (dependencies), `components/admin/{status-badge,reorder-buttons}.tsx` (shared, reuse if present).

**Structure Decision**: Public pages live in their own route group (`app/docs/`) with a flat two-segment address (`/docs/<space>/<page>`), so hierarchy is navigation only and moving a page never changes its URL (Data Model §11.4). Admin mirrors the established `app/admin/<module>/` pattern. Convex keeps one file per table at the flat `convex/*.ts` level; the non-trivial pure logic (outline/visibility lifting, depth/cycle checks, version rule) lives in two `convex/lib` helpers so it is unit-testable. The Markdown pipeline is shared infrastructure (`lib/markdown/` plus three components at `components/`), because Articles (Milestone 11) and other modules render Markdown too (Constitution V); public output is server-rendered and only the preview and the Mermaid island are client code.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Public sidebar/outline and the admin outline read a whole space's pages with `.collect()` instead of `.paginate()` (Data Model §6 says to paginate lists that can grow, including documentation pages) | A navigation tree needs every page of a space at once, and a tree cannot be paginated meaningfully | Pagination would force a fetch-per-expand design with a second query path. The set is bounded by enforced caps (300 pages per space, depth 4, 50 spaces), so the read stays small and index-driven (`by_status_spaceId`). Revisit if the caps are raised |
