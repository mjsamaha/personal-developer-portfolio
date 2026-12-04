# Data Model: Articles Module

## Authoritative records

| Table | Fields and relationships | Indexes |
|-------|--------------------------|---------|
| `articles` | `slug`, `title`, plain `excerpt`, Markdown `body`, optional `categoryId → articleCategories`, unique `tagIds → tags`, optional `coverAssetId → mediaAssets`, `featured`, server-owned `readingTimeMinutes`, `status`, optional first `publishedAt`, `updatedAt` | `by_slug`, `by_status_slug`, `by_status_publishedAt`, `by_status_categoryId_publishedAt`, `by_status_featured_publishedAt`, `by_status_categoryId_featured_publishedAt`, `by_categoryId_featured_updatedAt`, `by_featured_updatedAt`, `by_updatedAt`, `by_coverAssetId` |
| `articleCategories` | `name`, `slug`, `sortOrder`, internal `usageCount` | `by_slug`, `by_sortOrder` |
| `tags` | `name`, `slug`, internal `usageCount` | `by_slug` |
| `auditLogs` (existing) | Existing fields: verified actor, action, entity table and ID, changed field names. No content or media URLs. | Existing shared index |
| `mediaAssets` (004) | Articles reference existing ready images. Bytes, image validation, alt metadata, and upload lifecycle remain owned by Media Management. | Existing shared indexes |

Admin list access may reuse status-first article indexes for status combinations; sort the admin rows by the chosen index order rather than read the entire table for a secondary sort. All lists use opaque cursors where they can grow.

## Derived lookup records

| Table | Fields | Access paths |
|-------|--------|--------------|
| `articleTags` | `articleId`, `tagId`, optional `categoryId`, copied `status`, optional `publishedAt` | `by_articleId` for write reconciliation, `by_status_tagId_publishedAt` and `by_status_tagId_categoryId_publishedAt` for public filtering and ranking |
| `articleEmbeddedImages` | Unique pair `articleId`, `assetId` for each resolved embedded image, even if embedded multiple times | `by_articleId` for write reconciliation, `by_assetId` for the shared usage provider |

Write projections in the same Convex transaction as the article. Preserve existing tag rows when membership is unchanged, patching projected attributes only as needed. For equal publication timestamps, prefer article creation time in related ranking, then ID if needed; a paginated list uses the selected Convex index's stable ordering and cursor. `usageCount` counts distinct associated articles in all statuses, incremented/decremented on assignment changes or deletion in that transaction. Confirm count is zero before deleting a category/tag.

Cover usage is resolved via `by_coverAssetId`; the shared provider merges it with matching embed rows and reports one usage per article with title, status and admin URL. An unresolved draft embed stays Markdown only; registering its usage requires resolving it to a ready image in a subsequent save. Only validated asset associations can produce public display metadata. Related cards are derived at request time, not stored.

## Validation and state changes

- `slug` is a lowercase hyphenated ASCII address name, unique within each table. Generate a default from the title/name, allow article override, and validate uniqueness transactionally. Renaming a taxonomy item updates its public filter address; old addresses show empty results. Changing an article slug requires an explicit warning when editing a published article.
- Drafts can omit category and have blank excerpt or body; create with a title and a unique editable address. Use the caps in [research.md](research.md#r5-writes-validation-and-rollout). Reject unknown category/tag IDs; deduplicate tag associations.
- New articles start Draft. Every transition between Draft, Review, Published and Archived is allowed; moves to Published and edits that keep Published require nonblank title, excerpt, body, exactly one category, and valid images with the applicable alt text. The cover is optional. `publishedAt` is set once on the first successful publication, never client-supplied or cleared on later writes. Refuse hard deletion unless current status is Draft and `publishedAt` is absent.
- Read raw Markdown from the article record, never rendered HTML. Commit reading time with the body using the shared deterministic rule in [research.md](research.md#r3-markdown-reading-time-and-preview). Use parsed media references for validation and resolution, not caller-supplied asset IDs for embeds.
- A rejected mutation leaves the article, projections, counts, and audit log unchanged. Concurrent successful changes follow the last successful save; authorization and validation still apply to every write.
- Tables and indexes are additive with no article backfill in the current repository. Add the separate search field/index only when Search is implemented.
