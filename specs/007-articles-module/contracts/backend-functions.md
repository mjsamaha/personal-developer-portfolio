# Backend Function Contract: Articles

Function names describe planned Convex interfaces. Use generated types and `paginationOptsValidator`. Public reads accept no admin token and never switch to a privileged view based on caller. Use the existing Convex error conventions for invalid input, authorization failures, missing references, duplicate addresses, or refused changes.

## Public reads

| Function | Inputs | Contract |
|----------|--------|----------|
| `articles.listPublished` | optional `category`, `tag` address names; pagination options | Paginated `ArticleCard` results. Unknown taxonomy address returns an empty page; an invalid cursor is an explicit error. Resolve tag matches via `articleTags` and verify published state when hydrating. |
| `articles.listFeatured` | none | Up to three newest published featured cards. Request only on the unfiltered list. |
| `articleTaxonomy.listPublishedOptions` | term type and pagination options | Category/tag labels and slugs with at least one currently published use. Traverse taxonomy in bounded pages, checking published use by index. The UI combines those pages and sorts by category position or tag name. No unrelated taxonomy records or admin counts. |
| `articles.getPublishedBySlug` | `slug` | `ArticleDetail` or `null` for any missing or unpublished slug. Use the published+slug index and the same visibility result for detail and metadata. |
| `articles.listRelatedCategoryCandidates` / `articles.listRelatedTagCandidates` | current article `slug`; for tag, a tag address and pagination options | Status-first indexed candidates for the current published article's category or one of its tags; reject unrelated ranges. Tag batches expose only the identifiers and ranking inputs needed for accumulation. |
| `articles.hydrateRelatedPublished` | current article `slug`, bounded ordered candidate IDs | Return public cards only if the source is still published and candidate articles are still published, distinct from the source, and share its category or tags. Derive ranking across batches as in [research.md](../research.md#r2-indexed-discovery-and-exact-ranking); do not store recommendations. |
| `articles.listPublishedForSitemap` | pagination options | Only `{ slug, updatedAt }` for current published articles; no body. |

`ArticleCard`: slug, title, plain excerpt, category label/address, optional ready accessible cover display metadata, first publication date, and estimated reading time. `ArticleDetail`: card fields plus body Markdown, tag labels/addresses, and minimal permitted embedded image mappings. The public shapes do not include audit data, uploader details, storage internals, private drafts, or an arbitrary asset resolver.

## Admin reads and writes

| Function | Inputs | Contract |
|----------|--------|----------|
| `articles.adminList` / `articles.adminGet` | pagination and optional status/category/featured filters, or article ID | Admin listing in all statuses, or full editable record with authorized media information and validation context. |
| `articles.adminCreate` / `articles.adminUpdate` | editable fields; ID for update | Create in Draft; patch content and optionally save with a status change using the same lifecycle validator. Never accept reading time, publication timestamp, or embed associations from the client. A Published save validates all publication gates. |
| `articles.adminSetStatus` / `articles.adminSetFeatured` | ID and target status/flag | Set the requested value without a working copy or staged approval. Apply validation, projection sync, and audit; a true no-op does not produce a change record. |
| `articles.adminDelete` | article ID | Delete only a current Draft with no prior publication. Remove associations and adjust taxonomy counts transactionally. |
| `articleTaxonomy.adminList` / `adminCreate` / `adminRename` / `adminDelete` / `adminReorderCategories` | term type, IDs, pagination/name/order as appropriate | Authorize changes; reject duplicate slugs and in-use deletion, showing the total article count. Inline tag creation uses the same tag mutation. Reordering categories is one audited operation. |

Every `admin*` operation calls `requireAdmin` first. Every successful change writes one sanitized `writeAudit` entry with actor, action, entity and changed field names, atomically with the change. Do not expose contents in audit or write a successful-change record when validation fails. Library upload confirmation and alt edits keep their own existing audit flow.

Use the [shared Media Management contract](../../004-media-management/contracts/backend-functions.md) for private selection, readiness, public display, and registered usage. The article provider reports both cover and embedded use from their indexes, deduplicated by article across all statuses. Media checks and usage maintenance are part of the article mutation transaction.
