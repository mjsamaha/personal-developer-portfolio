# Research: Project Showcase

## 1. Dependency sequencing with Media Management (Milestone 06)

- **Decision**: Design this feature's schema, mutations, and components against the `mediaAssets` contract already documented in `docs/Data Model and Schema Conventions.md` §5.6 (random `key`, `kind`, `contentType`, `width?`/`height?`, `altText?`, `state`). Implementation tasks that read or write `mediaAssets` (the image picker, alt-text gating, cover selection, `adminIsAssetReferenced`) are blocked until Media Management ships that table and its `adminList`/`adminGet` functions. Tasks not touching `mediaAssets` directly (schema for `projects`/`projectCategories`/`projectTechnologies`, slugging, validation, status lifecycle, audit, non-image parts of the public pages) can proceed independently.
- **Rationale**: The spec's own Assumptions state Media Management is delivered first; the roadmap (`docs/IMPORTANT.md`) lists it as Milestone 06, before this feature's Milestone 08. Designing to the documented contract now lets `/speckit-tasks` sequence the image-dependent tasks correctly without blocking the whole feature.
- **Alternatives**: Build a placeholder/stub media table inside this feature — rejected; it would create "a second way to do something that already has a pattern" (constitution V) and duplicate work Media Management must do anyway.

## 2. Public rendering under this project's Cache Components model

- **Decision**: This repository has `cacheComponents: true` and `partialPrefetching: true` set in `next.config.ts` (Next.js 16's stabilized Cache Components model), **not** the legacy `export const revalidate = <n>` segment config. Public data reads use the `'use cache'` / `'use cache: private'` directives with `cacheLife`:
  - `app/projects/[slug]/page.tsx` calls a cached function (`'use cache'`, no `searchParams`) keyed by `slug`, with `cacheLife({ stale: 30, revalidate: 30, expire: 300 })` (comfortably under the ~1 minute target in SC-004).
  - `app/projects/page.tsx` reads `searchParams` (category/technology filters), so the data-fetching function inside it uses `'use cache: private'` (the only directive allowed to read `searchParams`) with the same `cacheLife`, and a `cacheTag('projects-list')` so an optional future on-demand revalidation path has something to target.
  - The page itself is wrapped so the part that depends on `searchParams` sits behind a `<Suspense>` boundary per the `useSearchParams`/Cache Components prerendering guidance, keeping the static shell (header, filter chrome) prerenderable while the filtered list streams in.
- **Rationale**: `export const revalidate` is the "Previous Model" (non-Cache-Components) API; using it here would silently be the wrong mechanism (or simply not apply as intended) once Cache Components is enabled, since this project is explicitly **not** the Next.js the model already knows per the repo's agent-rules note. Short, finite `cacheLife` values give "visible within about 1 minute" without needing an on-demand revalidation webhook, matching the level of complexity feature 002 chose for the same requirement.
- **Alternatives**: On-demand invalidation via `revalidateTag`/`updateTag` — rejected for now because admin writes go through the Convex client SDK directly (no Next.js Server Action/Route Handler in the write path to call them from); revisit only if the freshness bar tightens. `generateStaticParams` for `/projects/[slug]` — not used; with Cache Components, per-slug caching already gives fast repeat loads without needing to know all slugs at build time, which fits a small, frequently-edited project list better than a build-time list.

## 3. Markdown rendering (description, objectives, architecture overview)

- **Decision**: Render with `react-markdown` + `remark-gfm` (the Tech Stack's documented choice), no HTML plugin enabled, via one shared wrapper component. Introduce this as a reusable `components/markdown-content.tsx` at the top level (not nested under `components/projects/`) so it is the one canonical renderer for every module that needs it.
- **Rationale**: `react-markdown` does not render raw HTML or execute embedded scripts by default — satisfies FR-007 ("embedded markup or script MUST be rendered inert") with no extra sanitization library. Feature 002 also needs identical Markdown rendering for `bio`/`summary`; placing the wrapper at the top level avoids two independent copies of the same thing (constitution V).
- **Alternatives**: A per-module copy under `components/projects/` — rejected now that a second module needs the exact same behavior; if feature 002 ships first with its own copy, implementation tasks for this feature should consolidate onto one shared component rather than add a third pattern. Enabling `rehype-raw` — rejected, would render embedded HTML in violation of FR-007.

## 4. Slug generation and uniqueness (projects, categories, technologies)

- **Decision**: One shared `convex/lib/slugs.ts`: `slugify(text)` (lowercase, ASCII, hyphenated, matching Data Model Conventions §3) and `isValidSlug(slug)`. `adminCreate` for projects/categories/technologies proposes a slug from the name/title via `slugify`, which the admin can edit before first save; `adminCreate`/`adminUpdate` check the relevant `by_slug` index inside the same mutation and reject a duplicate. Once a project is first saved, its slug does not change automatically when the title is later edited (FR-020).
- **Rationale**: This is the first feature in the codebase to need slugs (feature 001 has none; feature 002's tables are keyed by `sortOrder`/`key`, not slug), so it is the natural place to introduce the shared helper that every later slugged table (articles, photographs, documentation spaces) will also use, per constitution V ("shared infrastructure... MUST live in shared files").
- **Alternatives**: Auto-renaming the slug when the title changes — rejected by FR-020 (would break a previously shared address); silent de-duplication by suffixing (`-2`) — rejected by the edge case "no silent suffixing that could change an already-shared address."

## 5. Technology filtering (match-any) and category "in use" checks

- **Decision**: `technologyIds` stays an unindexed array field on `projects` (per Data Model Conventions §5.2: "an ID array cannot be indexed"). Both the public match-any filter and the admin "is this technology still in use" check for `projectTechnologies` deletion read the small, bounded project set (`.collect()` on `by_status_sortOrder` for public reads filtered to `"published"`, or all projects for the admin in-use check) and test `technologyIds.includes(id)` in code. For categories, `categoryId` **is** indexed (`by_status_categoryId`), so the admin "is this category in use" check for `projectCategories` deletion runs four cheap indexed point-lookups (one per `status` value) via `by_status_categoryId` instead of adding a new, redundant `by_categoryId` index.
- **Rationale**: Directly matches the already-documented design constraint and avoids inventing a new index "just in case" (constitution V) when the existing compound index already serves the check across all four status values individually.
- **Alternatives**: A denormalized `technologyUsageCount` field, updated on every project save — rejected as premature optimization for a personal-site scale (tens of projects); a new `by_categoryId` index — rejected as redundant with four `by_status_categoryId` lookups at this scale.

## 6. Image attach/reorder/cover/caption mechanics

- **Decision**: `projectImages` keeps the catalog's documented shape (`projectId`, `assetId`, `kind`, `caption?`, `sortOrder`) plus one addition: an index `by_project_asset` (`["projectId", "assetId"]`) to reject attaching the same image to the same project twice, and an index `by_assetId` so any module (ultimately Media Management's delete-safety check) can ask "is this asset referenced by any project image" with a single indexed lookup instead of a table scan. Reordering reuses the same move-a-neighbor swap mechanism research.md/data-model.md for feature 002 describe (`moveEntry`-style, specific to `projectId` scope here since `projectImages` has no `status` field of its own). `projects.coverAssetId` must reference one of the project's own attached images; the detach mutation for a `projectImages` row clears `projects.coverAssetId` first if it matches, in the same mutation, and reports that the cover was cleared.
- **Rationale**: Matches FR-026/FR-027/FR-030 directly with the smallest additional surface (two small indexes, one combined detach+clear-cover step) rather than a new standalone "usage registry" table, which would duplicate what `projectImages` already records.
- **Alternatives**: A separate `mediaUsage` link table spanning every content module — rejected as premature cross-module infrastructure; each module can expose its own indexed "is this asset used by me" read, which is simpler and matches "per-module query and mutation files own the access patterns for their tables" (Data Model Conventions §8).

## 7. Alt-text gating at publish/attach time

- **Decision**: Two checkpoints, both reading `mediaAssets.altText` directly (no caching of alt text on `projectImages`):
  1. `adminAttachImage` on an already-published project rejects an asset with no/blank `altText`.
  2. `adminSetStatus` to `"published"` rejects if any currently attached image's referenced asset has no/blank `altText`, naming every offending image.
- **Rationale**: Matches FR-028 exactly ("MUST NOT be attachable to a published project" / "MUST NOT be publishable") without inventing a stored "ready to publish" flag that could drift from the live `mediaAssets` record.
- **Alternatives**: Copying `altText` onto `projectImages` at attach time — rejected; it would go stale if the admin later clears alt text in the media library, and Data Model Conventions treats `mediaAssets` as the one source of truth for alt text.

## 8. Development stage vs. publishing status

- **Decision**: `stage` is a separate required field (`"planned" | "in-progress" | "released" | "archived"`), never conflated with `status`. The public detail/list UI renders `stage` as a plain text label (never color-only, FR-008); an "archived"-stage project that is `status: "published"` remains fully visible.
- **Rationale**: Directly carried over from Data Model Conventions §5.2's explicit warning ("deliberately not named `status` so it never gets confused with the publishing lifecycle") and FR-008/the edge case distinguishing the two.
- **Alternatives**: None considered; this is a fixed, already-resolved design constraint from the data model doc.

## 9. Field length and count limits

- **Decision**: Enforce these bounds in the mutation (Convex validators cannot express length/regex), mirrored in the admin form:

  | Field | Limit |
  |---|---|
  | `projects.title` | 1–160 chars |
  | `projects.slug` | 1–96 chars, lowercase hyphenated ASCII |
  | `projects.summary` | 1–300 chars |
  | `projects.description` | 1–20,000 chars (Markdown) |
  | `projects.objectives` | ≤5,000 chars (Markdown) |
  | `projects.features[]` | ≤20 items; each item 1–200 chars |
  | `projects.architecture` | ≤10,000 chars (Markdown) |
  | `projects.repoUrl` / `.liveUrl` / `.documentationUrl` | `https:` URL, ≤500 chars |
  | `projects.releaseInfo` | ≤300 chars |
  | `projects.technologyIds` | ≤15 items |
  | `projectImages` per project | ≤20 (clarification) |
  | `projectImages.caption` | ≤200 chars |
  | `projectCategories.name` / `projectTechnologies.name` | 1–60 chars |

- **Rationale**: Generous but bounded values keep every document well under Convex's 1 MiB limit and make FR-025/SC-009 ("over-limit text or image count... rejected... in 100% of tested cases") concretely testable; magnitudes follow the precedent set by feature 002's equivalent table.
- **Alternatives**: No enforced limit — rejected, contradicts FR-025/SC-009 directly.

## 10. URL validation (repo, live, documentation links)

- **Decision**: Parse with `new URL(value)` and require `protocol === "https:"` for `repoUrl`, `liveUrl`, and `documentationUrl`. All three use `rel="noopener noreferrer"` and `target="_blank"` when rendered (FR-009, no referrer leakage).
- **Rationale**: Matches the edge case ("insecure or non-web scheme... rejected") and keeps validation dependency-free; identical rule to feature 002's external/credential links, so the same small `isHttpsUrl` helper can be shared in `convex/lib/validators.ts` once either feature implements it first.
- **Alternatives**: Allowing `http:` — rejected (edge cases explicitly call out insecure schemes).

## 11. Deferred: full-text search

- **Decision**: Do **not** add `projects.searchText` or a `search_text` index in this feature, even though the Data Model Conventions §5.2 table catalog shows them as part of the table's eventual full shape. They are introduced at Milestone 13 (Search) per §7 ("Search indexes exist on articles, documentationPages, projects, and species (Milestone 13)").
- **Rationale**: FR-038 explicitly scopes search out of this feature ("handled by the search feature"); adding the field now would be exactly the "just in case" the constitution prohibits (principle V). Adding `searchText` later is a pure schema widen (optional field, backfilled, then tightened) per Data Model Conventions §9, so nothing here blocks it.
- **Alternatives**: Building `searchText`/`search_text` now "since the doc already lists it" — rejected; the doc explicitly timestamps it to Milestone 13.

## 12. Testing

- **Decision**: Extend the existing Vitest + `convex-test` setup with `tests/convex/projects.test.ts` (covering `projects` and the child `projectImages` functions together, since they share one Convex file), `tests/convex/projectCategories.test.ts`, `tests/convex/projectTechnologies.test.ts`, following the structure of `tests/convex/auth.test.ts`/`audit.test.ts`: unauthenticated/non-admin rejection, published-only public reads (including identical "not found" for draft/review/archived/deleted/unknown slugs), validation rejections (including the 20-image cap and alt-text gating), audit-record assertions, reorder/feature/archive/delete behavior, and category/technology in-use deletion refusal. A plain unit test covers `convex/lib/slugs.ts` and `lib/projects/sort.ts` (featured-first-then-order comparator).
- **Rationale**: Constitution VII requires automated tests for authorization and published-only rules; reusing the proven pattern from features 001/002 needs no new tooling.

## 13. Package manager and tooling

- **Decision**: No change — npm (resolved in feature 001), same CI gates (ESLint, Prettier check, `tsc --noEmit`, Vitest, `next build`). `react-markdown` + `remark-gfm` are new `package.json` dependencies shared with feature 002 (whichever feature implements first adds them).
