# Implementation Plan: Administration and CMS Completion

**Feature branch (Spec Kit)**: `008-admin-cms-completion` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: [Feature specification](spec.md), including four accepted clarifications.

## Summary

Replace the placeholder admin dashboard with exact content counts and link them to an indexed, read-only Publishing view. Add settings and navigation editing with atomic auditing and published-only public rendering. Add a read-only audit viewer with indexed filters and stable paging through historical entries.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 22+, Next.js 16.4.6 App Router with Cache Components, React 19.3.

**Primary Dependencies**: Convex 1.50, Clerk, current shadcn/ui and admin shell, delivered content-module editors, and feature 004's shared media picker, usage registry, and public media helpers. No new runtime package planned.

**Storage**: Convex for admin content summaries and counters, one status-bearing site settings record, and existing append-only audit entries. Image bytes stay in the environment-specific R2 bucket.

**Testing**: Vitest and `convex-test` as configured in the repository; production-mode browser/HTTP smoke and timing checks without adding a browser test framework.

**Target Platform**: Vercel-hosted responsive public pages and private admin portal.

**Project Type**: Existing single-repository web application.

**Performance Goals**: Exact dashboard counts at 5,000 content items and first audit page at 10,000 entries within 2 seconds; publish settings within 60 seconds; bounded Publishing and Audit log pages.

**Constraints**: `requireAdmin` before each admin operation; separate public projection through a status-first index; keep module publishing rules and append-only history; no analytics, editor role, or status changes in the Publishing view.

**Scale/Scope**: One administrator; up to eleven workflow content types across five modules. The current checkout contains only the platform foundation. Integrate with each module delivered before this milestone; do not build, fake, or link to missing modules. Media-dependent delivery requires feature 004.

## Constitution Check

| Principle | Pre-design gate and post-design result |
|---|---|
| I. Backend is the security boundary | Pass: every admin function runs `requireAdmin` first; settings changes and their sanitized audit record commit together. |
| II. Published means public | Pass: settings save explicitly publishes a status-bearing public settings record; a separate public query reads it through `by_status_key` and projects only allowed fields. Non-published records and non-selected media never contribute public values; module and parent checks are unchanged. |
| III. Media and secrets handling | Pass: the selected image is resolved only through the published settings record, using the existing ready-image/alt-text checks and minimal media projection. No direct public media lookup, new credential, or byte store. |
| IV. Typed end to end | Pass: validated functions and index-backed filtering; additive schema, bounded internal backfill, and a separate deployment if any existing schema must later be tightened. |
| V. Minimal, modular repository | Pass: a small admin projection and counters support the required global sort and exact totals without scanning module tables during portal reads. Reuse shared auth, audit, media, and admin UI; no separate service. |
| VI. Frontend and accessibility | Pass: server-rendered, request-time public header and metadata with a content-neutral cached shell; admin layout remains dark, keyboard-operable, and non-indexable. |
| VII. Spec-driven workflow and testing | Pass: the [quickstart](quickstart.md) covers automated authorization, published-only behavior, and end-to-end gates. Update [schema conventions](../../docs/Data%20Model%20and%20Schema%20Conventions.md) in the implementation PR. |

No amendment is required for this design: it makes site-wide settings genuine published content with an indexed publication boundary, not a bypass for admin-only settings or media IDs. The implementation must preserve that boundary and verify it in automated tests.

## Project Structure

### Documentation (this feature)

```text
specs/008-admin-cms-completion/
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
  admin/page.tsx                   # Replace placeholder dashboard
  admin/{publishing,settings,audit-log}/
  (public)/                       # Shared public layout and delivered routes; no URL changes
components/
  admin/                          # Existing sidebar, badges, and admin controls
  site/                           # Public header and responsive navigation
convex/
  cms.ts                          # Admin dashboard and Publishing queries
  siteSettings.ts                 # Admin settings and separate public projection
  auditLog.ts                     # Admin-only historical read
  schema.ts                       # Indexed read models and site settings
  lib/                            # Shared CMS writers and existing auth/audit/media helpers
lib/
  site/                           # Shared settings validation, public defaults, metadata merge
tests/
  convex/                         # Authorization, read models, settings, and audit history
  lib/                            # Pure validation and metadata behavior
```

**Structure Decision**: Keep one Next.js application and one Convex backend. Mount the public header only for public site pages and keep existing route URLs, indexing, and module editors. Reuse source mutations and the media usage registry rather than inventing a second publishing workflow or a second media system.

## Phase 0: Research

See [research.md](research.md) for publication, read models, audit paging, and rendering decisions.

## Phase 1: Design and Contracts

See [data-model.md](data-model.md), [route contracts](contracts/routes.md), [backend contracts](contracts/backend-functions.md), and [quickstart.md](quickstart.md). The post-design gate is recorded above. Next phase: `/speckit-tasks`.
