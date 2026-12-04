# Research: Articles Module

## R1. Public freshness and SEO

**Decision:** Use Next.js Server Components and Cache Components partial prerendering. Only the common layout and content-neutral fallbacks may participate in prerendering/ISR. In the request-time region, use fresh, non-persistently cached Convex reads for articles, cards, taxonomy facets, related results, and media. Use the same request-scoped detail read for `generateMetadata` and the page. A missing or non-published slug uses one `notFound()` path and generic/noindex metadata. Do not prerender content-bearing slugs or prefetch/store a rendered content-bearing payload for article navigation; use ordinary document links for article, filter, and paging navigation where needed to enforce a fresh request. The sitemap's article feed must also read current published state.

**Rationale:** An admin mutation commits before any separate invalidation call could run. Even hard tag expiry cannot close that gap or guarantee purge of independent CDN/browser copies. A shell containing no article data can be regenerated independently; closed or stale article pages must fail closed instead of showing the last successful response. Verify production HTML, RSC, navigation, and deployment cache headers; a dynamic segment must not introduce a cacheable content-bearing response. Next may stream a generic not-found UI with HTTP 200 after headers have been sent: both missing and unpublished slugs must behave identically and be noindexed.

**Alternatives considered:** Time-only ISR, stale-while-revalidate, and post-mutation tag expiry for article payloads (all can disclose stale content); a new cache purge service (does not achieve atomicity). Do not alter the site's global caching defaults for this module.

**Evidence:** The installed Next.js 16.4.6 guides `incremental-static-regeneration-cache-components.md`, `cdn-caching.md`, `connection.md`, `generate-metadata.md`, and `not-found.md`; existing `cacheComponents` and `partialPrefetching` in [next.config.ts](../../next.config.ts).

## R2. Indexed discovery and exact ranking

**Decision:** Keep `articles.tagIds` authoritative and atomically maintain a lean `articleTags` row per distinct article-tag pair. Order the four list shapes (unfiltered, category, tag, both) with the appropriate status-first index and paginate 10 entries at a time. Resolve the incoming filter slugs through taxonomy indexes, then publish only facets with indexed published-use probes. Featured reads take the first three from the published + featured index, and the UI skips this query when filtered.

For related results, read the newest four published rows in the source category (at least three after excluding the source if enough exist), and exhaust the published match ranges for its selected tags in paginated, bounded reads of lean records; deduplicate by article, score each distinct shared tag plus the category match, sort by score then publication date, and take three. A category-only candidate outside the first four cannot beat three earlier candidates from its category (all score at least one). No fixed truncation of tag ranges: a less recent multi-tag match can beat the newest single-tag articles. Use the newest-first index order for category ties, and a consistent final tie-break for ranking (article creation time descending, then ID when needed). Do not persist related results. On a multi-read request, verify the source and hydrate finalists against fresh published state in Convex rather than returning raw candidate rows to the page; hydrate enough ordered candidates to fill three if one no longer qualifies. Changes concurrent with a request need not produce a cross-query snapshot; requests started after a successful write must use its updated state.

**Rationale:** Convex indexes cannot index membership of a tag array. Normalizing the access path avoids post-filtering the catalog and supports exact ranking without storing pairwise recommendations. Narrow read batches bound per-query size; validate the latency target with realistic fixtures. Per-taxonomy total usage counters maintained transactionally allow exact, race-safe deletion refusal without reading every matching article.

**Alternatives considered:** In-memory filtering of a full article listing (violates the constitution); a fixed top-N cutoff per tag (incorrect); indexing every combination of tags (excessive write fan-out); persisted related lists (drift risk).

**Evidence:** [Schema conventions](../../docs/Data%20Model%20and%20Schema%20Conventions.md), [Convex indexes](https://docs.convex.dev/database/reading-data/indexes/), and [Convex pagination](https://docs.convex.dev/database/pagination). Avoid the deprecated experimental `consistentQuery` API in installed Convex.

## R3. Markdown, reading time, and preview

**Decision:** Reuse the shared `react-markdown` / GFM and Shiki pipeline planned by earlier milestones, with one dark theme (`github-dark-default` per [Developer Documentation research](../006-developer-documentation/research.md)). Keep HTML inert, safe link protocols, unsupported-language plain code, and disable documentation-only diagram behavior for Articles. Use the same parser semantics for rendering and extracting image references, including Markdown reference definitions; do not extract with regex. Compute reading time from whitespace-separated tokens in rendered body text, including inline and fenced code, excluding markup, link destinations, and image descriptions/captions. Divide by 200, round up, and clamp to one minute. Use one pure helper for preview and backend saves; never accept the computed value as input.

**Rationale:** Keeps preview and public output aligned, prevents accidental interpretation of code as media, and gives deterministic reading-time boundary tests (e.g. 200 vs. 201 body words).

**Alternatives considered:** Separate preview renderer; raw HTML support; client-supplied reading time; counting markup delimiters and URLs as reading material.

## R4. Media readiness and accessibility

**Decision:** Require [Media Management](../004-media-management/contracts/backend-functions.md) before end-to-end implementation and release. Use its image picker, `requireReadyAsset`, `getPublicMedia`, and usage-provider registry. For embedded images insert a reserved relative reference such as `/_media/<assetId>` into Markdown; it is a renderer identifier, not a public route or fetch destination. Only parsed references with typed IDs may resolve to approved images, using the existing shared reference format instead if upstream already established one. Embedded alt order is explicit Markdown alt then library alt; cover uses library alt. Reject invalid or inaccessible images on publish and saves that keep Published; omit images that later lose their qualifying alt text from public output. Preview can show valid draft images through the admin-only media surface; show diagnostics for unresolved or inaccessible images. Store only resolved, ready assets as use relations and remove those relations when the reference is removed or the draft deleted.

**Rationale:** The author can reuse media without making a draft independently public. A content-owned, indexed usage provider covers cover and embedded use (all statuses) and guards deletion in the shared media flow. Existing public media URLs already issued for published content are not revocation tokens; Articles never returns them through unpublished content and does not change storage policy.

**Alternatives considered:** Raw CDN URLs in Markdown; a standalone asset-by-ID public endpoint; new upload or storage pipeline; blocking library alt edits across all content modules.

## R5. Writes, validation, and rollout

**Decision:** Use existing shared status, `requireAdmin`, and `writeAudit`. Validate input in Convex before applying state changes and mirror constraints in admin forms. Write article, index projections, taxonomy counts, and one audit entry in the same mutation transaction. Preserve first `publishedAt`, and only hard-delete a never-published Draft. Log identifiers, action, actor, and changed field names, not body/excerpt. Prefer shared validation limits; use 120-character title, 80-character slug/name, 300-character excerpt, and 100,000-character body where no existing limit applies. Test these and image-reference parsing on representative Unicode, empty, unsupported, and long-body inputs. Ship new tables/indexes as a widening change; no existing article data to backfill in this checkout. Do not add a Search interface, field, or index for Milestone 13 in this feature.

**Rationale:** A single write transaction avoids publication drift and audit gaps. Conservative per-record text limits fit the established documentation envelope. Media Management and shared renderer concerns are upstream dependencies, not reasons to build competing copies.

**Alternatives considered:** Client-only validation, audit-after-commit, requiring Review, and shipping speculative Search infrastructure.
