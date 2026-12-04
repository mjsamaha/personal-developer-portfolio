# Quickstart: Validation Guide

## Prerequisites

- Feature 001 (Platform Foundation and Admin Sign-In) is set up: Clerk, Convex, `ADMIN_CLERK_USER_IDS`, admin shell (see [specs/001-platform-admin-signin/quickstart.md](../001-platform-admin-signin/quickstart.md)).
- The shared helpers from features 002/003 exist (`slugs.ts`, `ordering.ts`, `status-badge`, `reorder-buttons`, `markdown-content`); whichever feature is implemented first creates them.
- **Project Showcase (feature 003) is implemented** for scenarios that link a space to a project (scenario 3 and the project-grouping checks in scenario 4). All other scenarios run without it.
- Node.js 22 LTS, npm, `.env.local` populated as in feature 001. No new environment variables.
- New packages are installed once (see `plan.md` Technical Context): `react-markdown`, `remark-gfm`, `rehype-slug`, `unified`, `remark-parse`, `remark-rehype`, `hast-util-to-string`, `shiki`, `@shikijs/rehype`, `mermaid`.

## Run

```text
npm install
npx convex dev            # terminal 1: syncs schema and functions
npm run dev               # terminal 2: Next.js on localhost
```

## Automated checks

```text
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Expected: all pass. `tests/convex/{documentationSpaces,documentationPages,documentationVersions}.test.ts` and `tests/lib/{docsToc,docsTree,docsVersioning,markdown}.test.ts` cover the behaviors listed in [contracts/backend-functions.md](./contracts/backend-functions.md).

## Manual scenarios

Mapped to the user stories in [spec.md](./spec.md). Run as the admin first, then re-check public pages in a signed-out/private window.

1. **Space CRUD (US4)**: `/admin/docs/new` → title "Portfolio Docs"; the address name proposes `portfolio-docs`; save → listed as Draft. Create a second space with the same address name → rejected, nothing stored. Reorder the two spaces.
2. **Draft invisibility (US1, US4)**: signed out, open `/docs` → neutral "no documentation published yet"; open `/docs/portfolio-docs` → not found. Set the space to Review, then Archived → still not found, same page every time.
3. **Project grouping (US1)**: link a space to a published project and another to an unpublished project; publish both spaces. `/docs` shows the first under the project's name and the second under "General"; the unpublished project's name appears nowhere on the page, in its source, or in the network responses.
4. **Hierarchy (US5)**: in a space create five pages (A, B, B1, B2, B2a): B1 and B2 under B, B2a under B2. Move B1 down; move A under B2 (depth 4 reached) then try to move B under B2a → refused (descendant). Try to nest a fifth level → refused with a depth message. Delete a never-published empty draft page → confirmation names it; try deleting B (has children) → refused with a message.
5. **Editor and live preview (US6)**: open a page; type headings, a paragraph, a table, a blockquote, inline code, a TypeScript code block, a JSON code block, and a `mermaid` block; preview updates within about a second of pausing and shows everything highlighted and themed. Narrow the window below `lg` → Write/Preview tabs appear and work with the keyboard. Make an edit and try to leave → warned.
6. **Publish rules (US6)**: with an empty body try to set Published → refused; fill title and body, set the space and page to Published → `/docs/<space>/<page>` loads publicly and matches the preview (same typography, code theme, diagram colors). Set the page back to Draft → public address is now not found; set the space to Draft while the page is Published → also not found.
7. **Reading experience (US2, US3)**: on a published page confirm: sidebar shows the hierarchy with the current page marked by more than color; TOC lists the h2–h4 headings, repeated headings jump to the right section; line length stays about 65–72 characters on a wide window; a very wide code block scrolls inside its block; a wide table scrolls inside its container; an unsupported code language renders as plain monospace; an invalid `mermaid` block shows its source plus a notice and the rest of the page is intact; a `<script>` or raw HTML snippet in the body appears as inert text.
8. **Unpublished parent (US2)**: publish B2a while B2 is Draft → B2a stays public, appears in the sidebar under B's branch (nearest published ancestor), and B2's title never appears publicly.
9. **Versions (US7)**: publish a page (version 1), edit the body and save while published (version 2), change only the address or reorder it (no new version), set it to Draft and save (no version), set it to Published again with no content change since the last save (version 3 because it was not published). Open `/admin/docs/pages/<id>/history` → versions listed newest first with saved-by and saved-at. Open version 1 → rendered and raw views.
10. **Restore (US7)**: from version 1 choose Restore → the editor opens with version 1's title and body as unsaved edits and the preview shows them; nothing changed publicly yet. Leave without saving → page unchanged. Repeat and Save while the page is Published → public page shows the restored content; a new version is recorded; address, parent, position, and status are unchanged. If unsaved edits exist when choosing Restore, a confirmation naming page and version appears first.
11. **Publish warning (US5/US6)**: change the address of a Published page → warned before saving that the old address stops working; after saving the old address is not found and the new one works.
12. **Audit (US8)**: after the actions above, inspect `auditLogs` (Convex dashboard): one record per successful action (`documentation.space.*`, `documentation.page.*`), changed field names only, `summary` like `recorded version 2` or `content restored from version 1`, and no page body, version body, or description text anywhere. A rejected action (duplicate address, depth overflow) leaves no record.
13. **Authorization (US6, FR-052)**: signed out or as a non-allow-listed user, call each `admin*` function from `documentationSpaces`, `documentationPages`, and `documentationVersions` (Convex dashboard / client) → every call is rejected; the public functions never return a version, a draft, or a `status` field.
14. **Accessibility (SC-015)**: keyboard-only walk through `/docs`, a space, and a page: all sidebar and TOC links reachable with visible focus; the mobile disclosures open/close with Enter/Space; contrast AA; 320 px wide has no page-level horizontal scroll; diagrams expose "View diagram source".
15. **Freshness (SC-009)**: edit and save a published page; reload the public address within one minute → new content is visible.
