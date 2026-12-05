# Research: Project Showcase

## 1. Dependency sequencing with Media Management (Milestone 06)

- **Decision**: Reuse Media Management's `mediaAssets`, picker, and synchronous usage-provider registry. Image work depends on those contracts and on revising Media Management's permanent public R2 URL policy before deployment (see §14). The image-free work can proceed independently; do not add a placeholder media table or substitute a public CDN URL.
- **Rationale**: The spec's own Assumptions state Media Management is delivered first; the roadmap (`docs/IMPORTANT.md`) lists it as Milestone 06, before this feature's Milestone 08. Designing to the documented contract now lets `/speckit-tasks` sequence the image-dependent tasks correctly without blocking the whole feature.
- **Alternatives**: Build a placeholder/stub media table inside this feature — rejected; it would create "a second way to do something that already has a pattern" (constitution V) and duplicate work Media Management must do anyway.

## 2. Public rendering under this project's Cache Components model

- **Decision**: Keep Cache Components enabled, but cache only static chrome, never publication-sensitive data or responses. Await `connection()` before uncached Convex reads for the list (including filter options), slug detail and metadata, and generated sitemap. Isolate the list/detail request-time content under Suspense where required by Cache Components. Use plain links/document navigations for Projects entry points and filter changes so a prefetched or retained React Server Component response cannot replay a published snapshot on a new navigation. Reloads and new requests after a committed unpublish must reflect current state; documents already displayed, in-flight responses, and downloaded copies cannot be recalled.
- **Rationale**: Installed Next.js guides for `connection`, Cache Components and `sitemap` distinguish prerenderable content from request-time reads; sitemap is cached by default unless opted out. A revalidation window is not a visibility boundary. Verify production response headers and warm-fetch behavior rather than assuming development mode proves the absence of caching.
- **Alternatives considered**: TTL-based caching can serve a stale published snapshot; mutation-triggered invalidation adds distributed failure modes to direct Convex writes. Legacy route-segment revalidation is not the Cache Components model.

## 3. Markdown rendering (description, objectives, architecture overview)

- **Decision**: Promote the existing Portfolio `react-markdown` + `remark-gfm` wrapper to a shared component and keep raw HTML disabled. Project descriptions, objectives, and architecture reuse it for public rendering and live field previews. Project Markdown does not embed image URLs; use Media Management attachments for screenshots and diagrams.
- **Rationale**: `react-markdown` does not render raw HTML or execute embedded scripts by default — satisfies FR-007 ("embedded markup or script MUST be rendered inert") with no extra sanitization library. Feature 002 also needs identical Markdown rendering for `bio`/`summary`; placing the wrapper at the top level avoids two independent copies of the same thing (constitution V).
- **Alternatives**: A per-module copy under `components/projects/` — rejected now that a second module needs the exact same behavior; if feature 002 ships first with its own copy, implementation tasks for this feature should consolidate onto one shared component rather than add a third pattern. Enabling `rehype-raw` — rejected, would render embedded HTML in violation of FR-007.

## 4. Slug generation and uniqueness (projects, categories, technologies)

- **Decision**: One shared `convex/lib/slugs.ts`: `slugify(text)` (lowercase, ASCII, hyphenated, matching Data Model Conventions §3) and `isValidSlug(slug)`. `adminCreate` for projects/categories/technologies proposes a slug from the name/title via `slugify`, which the admin can edit before first save; `adminCreate`/`adminUpdate` check the relevant `by_slug` index inside the same mutation and reject a duplicate. Once a project is first saved, its slug does not change automatically when the title is later edited (FR-020).
- **Rationale**: This is the first feature in the codebase to need slugs (feature 001 has none; feature 002's tables are keyed by `sortOrder`/`key`, not slug), so it is the natural place to introduce the shared helper that every later slugged table (articles, photographs, documentation spaces) will also use, per constitution V ("shared infrastructure... MUST live in shared files").
- **Alternatives**: Auto-renaming the slug when the title changes — rejected by FR-020 (would break a previously shared address); silent de-duplication by suffixing (`-2`) — rejected by the edge case "no silent suffixing that could change an already-shared address."

## 5. Technology filtering (match-any) and category "in use" checks

- **Decision**: Keep the schema convention's `technologyIds` array as the project source of truth, and add a derived `projectTechnologyMemberships` row per distinct project/technology pair. Index by `projectId` for synchronization, by `technologyId` for any-status deletion protection, and by `(status, technologyId, categoryId)` for published match-any technology filtering with optional category restriction. Synchronize membership rows in the same transaction as creation, edits, status changes, and removal; the rows have no independent lifecycle. Public filtered reads union and deduplicate indexed matches and confirm the parent remains published before returning data. Category-only reads and deletion checks use `by_status_categoryId`; the latter runs one lookup per status. Public detail uses `by_status_slug`; global slug uniqueness still uses `by_slug`.
- **Rationale**: Convex cannot index individual values in the project array. These access paths satisfy constitution II and IV without scanning projects or filtering a broad project result in code. Computing distinct filter options from the indexed published set is a projection, not a project scan for filter matches.
- **Alternatives considered**: Project scans violate Principle IV. A usage count cannot implement public membership filtering. Making membership the only persisted relation would break the existing project schema convention.

## 6. Image attach/reorder/cover/caption mechanics

- **Decision**: Use `by_project_asset` to reject duplicates and `by_assetId` to enumerate the indexed attachments for Media Management's usage provider. Return the parent project's ID, title, status, and admin route for each usage. Media Management calls the provider in the same transaction as delete eligibility and alt-text clearing checks. Reuse scoped neighbor movement for image ordering. Cover detachment deletes the attachment and clears `coverAssetId` in one transaction, reports the clear, and writes one `projectImages.detach` audit record containing both field changes.
- **Rationale**: Matches FR-026/FR-027/FR-030 directly with the smallest additional surface (two small indexes, one combined detach+clear-cover step) rather than a new standalone "usage registry" table, which would duplicate what `projectImages` already records.
- **Alternatives**: A separate `mediaUsage` link table spanning every content module — rejected as premature cross-module infrastructure; each module can expose its own indexed "is this asset used by me" read, which is simpler and matches "per-module query and mutation files own the access patterns for their tables" (Data Model Conventions §8).

## 7. Alt-text gating at publish/attach time

- **Decision**: Read `mediaAssets.altText` directly; do not copy it onto `projectImages`:
  1. `adminAttachImage` on an already-published project rejects an asset with no/blank `altText`.
  2. `adminSetStatus` to `"published"` rejects if any currently attached image's referenced asset has no/blank `altText`, naming every offending image.
  3. Media Management rejects clearing or replacing alt text with whitespace while the usage provider reports any published project, checking usage in the same mutation as the edit. Non-blank replacements are allowed. Public projections and byte delivery fail closed if an asset is invalid or lacks alt text.
- **Rationale**: Preserves the clarified FR-028 and constitution III after publication as well as during attach and publish.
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

- **Decision**: Extend Vitest + `convex-test` for every admin operation (including reorder and feature), published-only reads, indexed membership transitions, filter normalization, validation, media usage/delete/alt-text integration, and single-transaction audit outcomes. Add an HTTP contract check for media requests and an end-to-end production-mode cache/sitemap/byte-delivery check; use the existing test runner and the manual measurements in [quickstart.md](./quickstart.md).
- **Rationale**: Constitution VII requires automated tests for authorization and published-only rules; reusing the proven pattern from features 001/002 needs no new tooling.

## 13. Package manager and tooling

- **Decision**: No change — npm, existing Markdown dependencies, and the same CI gates (ESLint, Prettier check, typecheck, Vitest, and `next build`).

## 14. Private image delivery and revocation

- **Decision**: Media Management keeps the R2 origin private (no `r2.dev` or direct public custom-domain URL for the asset store). Its shared Convex HTTP action serves project images at `/media/projects/<slug>/<attachmentId>` on the environment's Convex site origin. Validate the slug and attachment ID, then use an internal query to look up the published project via `by_status_slug`, verify that the attachment belongs to it, and check that the asset is a ready supported image with non-blank alt text. Resolve and read the object only on the server using Media Management's R2 signing infrastructure, and stream the response without disclosing the object key or signed URL. Return the same uncached 404 for missing/invalid scope and unpublished parents, or a non-cacheable 5xx for storage failure. Use `Cache-Control: no-store`, a validated media type and `X-Content-Type-Options: nosniff`. Public query results carry only scoped URLs with safe presentation fields; the project renderer uses `next/image` with `unoptimized` and stored dimensions.
- **Rationale**: A saved gallery URL must not outlive the publication grant on the next request. Per-attachment URLs keep two projects' grants independent when sharing an image. [Convex HTTP actions](https://docs.convex.dev/functions/http-actions) support internal queries and streaming responses; [Cloudflare R2](https://developers.cloudflare.com/r2/buckets/public-buckets/) documents private-by-default buckets. Validate real R2 response streaming and response headers in preview before enabling project images. Track media bandwidth and action concurrency through existing deployment monitoring rather than adding a second cache path.
- **Alternatives considered**: Permanent URLs, browser-visible signed redirects, and cached Next image optimization all leave usable URLs or bytes beyond the project's publication state. The [Media Management public-CDN plan](../004-media-management/research.md) must be revised before image work is accepted; no public-origin fallback is allowed. Where an environment has already exposed objects, disable its public origins and purge existing CDN copies before enabling this feature.
