# Research: Personal Portfolio Module

## 1. Public route structure

- **Decision**: Replace `app/page.tsx` with `app/(portfolio)/page.tsx`. Keep admin pages under `app/admin/(portfolio)/portfolio/`; do not add another root layout. Generate `/sitemap.xml` from `app/sitemap.ts` and advertise it in the existing `app/robots.ts`. Both use the same validated `SITE_URL` origin (HTTPS on deployed sites; HTTP localhost for local verification). List only the public home page; preserve the `/admin` crawl exclusion and inherited admin `noindex`.
- **Rationale**: Next.js route groups organize the module without adding URL segments. A single public page satisfies SC-001. A configured origin keeps generated absolute URLs independent of request headers or machine-specific defaults.
- **Alternatives**: Separate routes per section (`/about`, `/experience`, …) — rejected for now as unneeded navigation complexity; can be introduced later without changing the data layer if the page grows long.

## 2. Server rendering and freshness (SC-003)

- **Decision**: `app/(portfolio)/page.tsx` and `generateMetadata` use request-time `fetchQuery` reads from `convex/nextjs`. The installed helper sets `cache: "no-store"`; do not put content-bearing results or route output behind a cache that can serve stale records. Keep metadata routes independently cacheable because their output does not depend on portfolio records.
- **Rationale**: Constitution VI requires server rendering with ISR/revalidation, but a 60-second interval alone does not establish a 60-second freshness bound. SC-003 must be measured, and previously published content must stop being served when it becomes non-public (FR-002).
- **Alternatives**: Time-based ISR can serve an expired page while regenerating it, so it cannot enforce immediate withdrawal. On-demand invalidation adds a cross-system failure mode without a demonstrated performance need.

## 3. Markdown rendering (bio, experience/education summaries)

- **Decision**: Render with `react-markdown` + `remark-gfm` (the Tech Stack's documented choice), no HTML plugin enabled.
- **Rationale**: `react-markdown` does not render raw HTML or execute embedded scripts by default — satisfies FR-006 ("embedded markup or script MUST be rendered inert") with no extra sanitization library. One shared `components/portfolio/markdown-content.tsx` wrapper is reused by every markdown field, consistent with "one shared helper" patterns elsewhere in the codebase.
- **Alternatives**: Enabling `rehype-raw` (would render embedded HTML — rejected, violates FR-006); a server-side sanitizer like DOMPurify — unnecessary since raw HTML is never parsed in the first place.

## 4. External link "kind" and admin link editor

- **Decision**: Fixed enum `"github" | "linkedin" | "website" | "other"` (per clarification), stored per link in the profile's `links` array; admin editor offers a select of these four with a label text field.
- **Rationale**: Matches the clarified requirement; keeps the schema-level enum small and reusable for icon/label mapping on the public page.
- **Alternatives**: Freeform kind string — rejected by clarification (harder to render consistent icons/labels).

## 5. Public email anti-scraping display

- **Decision**: The contact section's email control is a small Client Component (`"use client"`) nested inside the otherwise server-rendered `contact-section.tsx`. It receives the email as a prop, assembles the `mailto:` href at render time (e.g. joining user/domain parts), and renders a real link — so the page's initial server-rendered HTML never contains the plain address as crawlable text, while real visitors still get a working `mailto:` link.
- **Rationale**: Satisfies the clarification (lightly obfuscated, still functional) without a third-party contact-form service or CAPTCHA, and without making the whole public page a Client Component (constitution VI still requires server rendering for the page overall).
- **Alternatives**: Plain mailto link — rejected by clarification; image-based email — worse for accessibility and copy-paste; no email shown — rejected, contradicts FR-001/User Story 5.

## 6. Skill category grouping

- **Decision**: `skills.listPublished` returns a flat array (already filtered to `status == "published"`, ordered by `sortOrder` then `_creationTime`). A small pure function, `lib/portfolio/group-skills.ts`, groups them for display: normalize each `group` value (`trim().toLowerCase()`) as the grouping key, but display the raw `group` text of whichever skill in that key was encountered first in array order.
- **Rationale**: Keeps the Convex query a plain indexed read (no business logic in the backend beyond filter+sort, matching "no joins / minimal" conventions) while implementing the clarified case/whitespace-insensitive grouping and first-entered-casing display rule in one shared, unit-testable function.
- **Alternatives**: Normalizing and storing a separate `groupKey` field in the table — rejected as an unnecessary stored derivation for a handful of rows; grouping logic duplicated per page — rejected, violates "one shared helper" convention.

## 7. Reordering mechanism

- **Decision**: One shared helper, `convex/lib/ordering.ts`, used by `experiences.ts`, `education.ts`, `skills.ts`, and `certifications.ts`:
  - `nextSortOrder(ctx, table, statusIndexArgs)`: reads the current max `sortOrder` for new entries (placed last, FR-020).
  - `moveEntry(ctx, table, id, direction: "up" | "down")`: loads all entries for that table ordered by `sortOrder`/`_creationTime`, finds the entry's neighbor in the requested direction, and swaps their `sortOrder` values in the same mutation. Each `admin*Move` function calls this and writes one audit record for the entry the admin acted on (FR-028: one record per action).
- **Rationale**: Matches the clarified "move up/down" UX (Assumptions) and keeps the tie-break-by-creation-time rule (edge cases) by always sorting through the same index before computing neighbors.
- **Alternatives**: Drag-and-drop with a float/fractional order field — more flexible but not needed per the clarified scope; a full re-numbering pass on every move — unnecessary write amplification for a swap.

## 8. Archive vs. permanent delete (FR-022)

- **Decision**: One `admin*Remove(id, confirmDelete?)` mutation per table:
  - If `status === "draft"` and `publishedAt` is unset, require `confirmDelete === true` before hard deletion. Otherwise, removal archives the item and ignores `confirmDelete`; reject a request to remove an already archived item without changing content or writing an audit record.
- **Rationale**: `publishedAt` already exists as the "ever published" signal per `docs/Data Model and Schema Conventions.md` §4 ("Moving to archived keeps it"), so no extra boolean field is needed to distinguish "never published" drafts.
- **Alternatives**: A separate `everPublished` boolean — redundant with `publishedAt`.

### Public profile index

- **Decision**: Use `by_status_key` (`status`, `key`) with equality on `"published"` and `"main"` for the public lookup; keep `by_key` for admin singleton reads and upserts.
- **Rationale**: All public reads constrain status inside a status-leading index, including the singleton.
- **Alternatives**: Looking up `by_key` then testing the status prevents a leak in the response but fails Constitution II. Adding a separate status-only index would not directly constrain the singleton key.

## 9. Field length limits and date validation

- **Decision**: Validate in the mutation (Convex `v.string()` cannot enforce length/pattern at the schema level) against these bounds, enforced server-side and mirrored in the admin form:

  | Field | Limit |
  |---|---|
  | `profile.displayName` | 1–100 chars |
  | `profile.headline` | 1–160 chars |
  | `profile.bio` | 1–10,000 chars |
  | `profile.location` | ≤100 chars |
  | `profile.links[].label` | 1–60 chars |
  | `experiences.company` / `.title` | 1–160 chars |
  | `experiences.summary` / `education.summary` | ≤5,000 chars |
  | `education.institution` / `.credential` / `.field` | 1–160 chars |
  | `certifications.name` / `.issuer` | 1–160 chars |
  | `skills.name` / `.group` | 1–100 chars |

  Calendar dates are strings matching `YYYY-MM-DD` or `YYYY-MM`; a shared `lib/portfolio/dates.ts` validates the pattern, formats for display ("12 Mar 2021" / "Mar 2021" / "Present"), and compares two calendar dates (normalizing `YYYY-MM` to the 1st for comparison) so "end before start" can be rejected the same way everywhere.
- **Rationale**: Generous but bounded values keep every document well under Convex's 1 MiB limit and give the admin form concrete, testable constraints (resolves the Assumption that deferred exact numbers to planning).
- **Alternatives**: No enforced limit — rejected, FR-024/SC-009 require rejecting over-limit input with a message.

## 10. URL and email validation

- **Decision**: External and credential links: parse with `new URL(value)` and require `protocol === "https:"`. Email: a standard `local@domain.tld`-shaped regex (reject anything without exactly one `@`, a dot in the domain, and no whitespace).
- **Rationale**: Matches the edge case "insecure or non-web scheme... rejected" and keeps validation simple and dependency-free.
- **Alternatives**: Allowing `http:` — rejected (edge case explicitly calls out insecure schemes); a full RFC 5322 email validator — unnecessary complexity for a single display field.

## 11. Testing

- **Decision**: Extend the existing Vitest + `convex-test` setup with one test file per table (`tests/convex/{profile,experiences,education,skills,certifications}.test.ts`), following the structure of `tests/convex/auth.test.ts`: `ADMIN_CLERK_USER_IDS` set per test, `convexTest(schema, modules)`, cases for unauthenticated/non-admin rejection, published-only public reads, validation rejections, audit-record assertions, and reorder/archive/delete behavior.
- **Rationale**: Constitution VII requires automated tests for authorization and published-only rules; reusing the proven pattern from feature 001 needs no new tooling.

## 12. Package manager and tooling

- **Decision**: No change — npm (resolved in feature 001), same CI gates (ESLint, Prettier check, `tsc --noEmit`, Vitest, `next build`).
