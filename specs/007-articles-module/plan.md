# Implementation Plan: Articles Module

**Feature branch (Spec Kit)**: `007-articles-module` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: [Articles Module specification](spec.md), including four accepted clarifications.

## Summary

Deliver published-only browsing, category/tag filters, featured and related articles, and readable Markdown article pages. Add an admin-only Markdown editor with live preview, media library integration, taxonomy management, lifecycle controls, and atomic audit logging. Use indexed Convex queries, and keep public article data request-time while retaining Next.js prerendering and regeneration for the static shell.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 22+, Next.js 16.4.6 App Router, React 19.3.

**Primary Dependencies**: Convex 1.50, Clerk, the existing admin shell and shared status/audit helpers; reuse Media Management (004) and the shared Markdown/GFM and Shiki pipeline planned by earlier milestones.

**Storage**: Article content, taxonomy, indexes, and audit records in Convex. Managed image bytes stay in Media Management's environment-specific Cloudflare R2 bucket.

**Testing**: Vitest + `convex-test` for auth, public visibility, indexing/projections, lifecycle, media and audit; pure unit tests for Markdown analysis; production-mode browser/HTTP smoke checks for rendering, cache behavior, metadata, accessibility, and timing. No new browser test framework.

**Target Platform**: Vercel-hosted public and admin web portals; responsive and keyboard-operable from 320 px.

**Project Type**: Existing single-repository web application.

**Performance Goals**: Lists paginate at 10 entries; featured and related each show up to 3. Preview within 1 second after a pause; article usable within 3 seconds on a representative broadband run; edits visible within 60 seconds; no unpublished payload from the first request after a transition out of Published.

**Constraints**: `requireAdmin` at the Convex boundary; published-only indexes and media projections; no raw HTML execution or external Markdown image loads; no article search, comments, rich-text editor, or duplicate storage/rendering system.

**Scale/Scope**: Single administrator and a personal-site catalog. Lists and tag match ranges use bounded reads; do not silently truncate ranking. Taxonomy facets use indexed existence checks.

## Constitution Check

| Principle | Pre-design and post-design result |
|-----------|-----------------------------------|
| I. Backend is the security boundary | Pass: every admin operation authorizes first; each successful change writes one sanitized audit entry in the same transaction. |
| II. Published means public | Pass: separate public functions, status-first indexes for public article data, fresh public reads, and no content-bearing cached shell. Only never-published drafts can be deleted. |
| III. Media and secrets handling | Pass by design: use the Media Management integration for ready images, usage protection, per-environment storage, and minimal public projections. No new secret or byte store; missing applicable alt text suppresses the public image. Implementation requires the upstream feature. |
| IV. Typed end to end | Pass: typed validators and slugs, transactional index updates, additive schema, and plain Markdown. Search remains out of scope and will use the shared search-text helper when added later. |
| V. Minimal modular repository | Pass: one article module reuses shared auth, audit, Markdown, and media. Tag and embed projections exist only for required index-backed reads and usage protection. |
| VI. Frontend and accessibility | Pass: Server Components, Cache Components shell regeneration with fresh content regions, published-only metadata and sitemap feed, existing robots/admin noindex, shared dark theme, reading styles, and accessible editor and lists. |
| VII. Spec-driven workflow and testing | Pass: traceable tests and smoke scenarios in [quickstart.md](quickstart.md). Update the repository's [schema conventions](../../docs/Data%20Model%20and%20Schema%20Conventions.md) in the implementation PR. |

No constitution exception is required. The deployed cache behavior and cross-module media path are verification gates, not assumed test results.

## Project Structure

### Documentation (this feature)

```text
specs/007-articles-module/
  spec.md
  plan.md
  research.md
  data-model.md
  contracts/routes.md
  contracts/backend-functions.md
  quickstart.md
```

### Source Code (repository root)

```text
app/
  (articles)/articles/            # Public index and [slug] Server Components
  admin/articles/                 # Listing, new/edit routes, category/tag management
convex/
  articles.ts                     # Article public reads and authorized writes
  articleTaxonomy.ts              # Facets and authorized taxonomy operations
  schema.ts                       # Article, taxonomy, and lookup projections
  lib/                            # Existing auth/audit and upstream media integration
components/
  articles/                       # Public card, filters, and article body presentation
  admin/articles/                 # Authoring, preview, lifecycle, taxonomy
lib/
  markdown/                       # Shared parsing/renderer rules, not a second renderer
tests/
  convex/                         # Authorization, visibility, media, lifecycle, audit
  lib/                            # Reading time, Markdown media references and ranking
```

**Structure Decision**: Keep the existing Next and Convex layout. Wire article navigation into the site and admin shells. Reuse shared Markdown wrappers and the sitemap's existing owner if available; expose a paginated published contribution for sitewide sitemap integration if that owner has not landed. In this checkout Media Management and shared Markdown rendering are planned but not implemented. Sequence media-dependent tasks after 004; reconcile Markdown dependencies with earlier features before any installation. Do not fork either system.

## Phase 0: Research

[research.md](research.md) records the decisions for freshness, exact indexed discovery, shared rendering, media, and validation, with rejected alternatives. No unresolved design questions remain.

## Phase 1: Design and Contracts

See the [data model](data-model.md), [route contract](contracts/routes.md), [backend contract](contracts/backend-functions.md), and [quickstart](quickstart.md). Post-design constitution check is recorded above. The next phase is `/speckit-tasks`.
