# Tech Stack (v2)

Personal Developer Portfolio · single repository · serverless architecture

---

## Enterprise Tech Stack

### Frontend

- Next.js (App Router)
- React
- TypeScript (strict mode)
- shadcn/ui (Radix primitives, copied into the repo)
- Tailwind CSS
- Next.js routing (route groups for public and admin areas)
- Server Components, ISR / revalidation, `generateMetadata`, generated sitemap and `robots`
- `next/image` (responsive images)
- `lucide-react` (icons, ships with shadcn/ui)
- `react-hook-form` + `zod` (admin forms and validation) _(candidate)_

### Backend (Convex)

- Convex queries (reads, reactive)
- Convex mutations (transactional writes)
- Convex actions (external calls: R2, EXIF processing)
- Convex HTTP actions (only if a plain HTTP endpoint is needed)
- Convex scheduled functions and crons (only if needed, for example cleanup of orphaned media)
- Convex schema (`schema.ts`) with validators
- Shared `requireAdmin` helper and audit log helper

### Identity & Security

- Clerk (hosted authentication)
- Oauth2 with Google SSO
- Clerk-issued JWT validated by Convex
- Role-based access control (single `admin` role; `EDITOR` reserved for later)
- Admin checks enforced inside every Convex admin function
- Next.js middleware / Clerk components for admin route UX (not the security boundary)
- Environment-based secrets (Convex env vars, Vercel env vars)

### Database (Convex)

- Convex document tables, indexed by `status` and by module-specific keys
- Convex full-text search indexes (articles, documentation pages, projects, species)
- Relationships by document ID (no joins); link tables or ID arrays for many-to-many
- Schema evolution: widen the schema, backfill, then tighten (no Flyway equivalent needed)

### Object Storage

- Cloudflare R2 (S3-compatible object storage)
- Convex R2 component (`@convex-dev/r2`): signed-URL uploads, metadata, URL generation
- Metadata and relationships in Convex (`mediaAssets`); bytes only in R2
- Random object keys; public delivery through a custom domain on the bucket
- `next/image` for responsive sizes
- `exifr` for EXIF extraction (browser or Convex action) _(candidate)_

### Content Rendering _(candidates)_

- Markdown rendering: `react-markdown` + `remark-gfm`
- Syntax highlighting: Shiki (or `rehype-highlight`)
- Diagrams: Mermaid, rendered client-side
- Admin editor: plain Markdown textarea with live preview first; richer editor only if needed

### Deployment

- Vercel: Next.js hosting (production and preview deployments)
- Convex Cloud: backend, database, and search hosting
- Clerk: hosted identity service (development and production instances)
- Cloudflare R2: production media storage (separate dev and prod buckets)
- GitHub: single repository, issues and project board for tracking
- GitHub Actions: CI checks (lint, type-check, tests, build)
- Vercel Git integration: automatic deploys from `main` and pull requests

### Analytics (deferred)

- Vercel Analytics or PostHog, chosen when Milestone 16 starts
- Convex `auditLogs` for administrative activity (not page views)

---

## Repository Structure (proposed)

```
/                       repository root
├── app/                Next.js App Router
│   ├── (public)/       public portal routes
│   └── admin/          admin portal routes
├── components/         shared UI (shadcn/ui in components/ui)
├── convex/             schema.ts, queries, mutations, actions, convex.config.ts
├── lib/                shared utilities
├── public/             static assets
├── docs/               project documentation (overview, tech stack)
└── .github/workflows/  CI
```

Convex code is organized per module (for example `convex/projects.ts`, `convex/articles.ts`, `convex/photos.ts`) plus shared files for auth, media, and audit logging.

---

## Development Environment

- Next.js (`localhost`)
- Convex development deployment (`npx convex dev`, syncs functions and schema as you edit)
- Clerk development instance
- Cloudflare R2 development bucket
- No Docker required

## Testing

- Vercel preview deployments for every pull request
- A separate Convex deployment for testing (whether preview deployments get their own isolated Convex backend depends on the Convex plan; confirm at Milestone 15)
- Clerk and R2 test configuration, kept separate from production
- Test tooling:
    - Vitest (unit tests) _(adopted in feature 001)_
    - `convex-test` (Convex function tests, especially authorization and published-only rules) _(adopted in feature 001)_
    - Playwright (end-to-end) _(candidate)_
    - ESLint, Prettier, and `tsc --noEmit` in CI

## Production

- Next.js on Vercel
- Convex production deployment
- Clerk production instance (production domain and keys)
- Cloudflare R2 production bucket with custom domain
- HTTPS, secrets in environment configuration, spending limits on every metered service

---

## Cost and Limits Notes

Figures below come from third-party summaries and vendor pages found in November 2026 and **must be re-checked on the live pricing pages** before relying on them.

|Service|Free allowance (approximate)|Watch for|
|---|---|---|
|Convex|1M function calls, 0.5 GB database, 1 GB file storage per month on the free plan|Database bandwidth from queries that scan many documents; add indexes. File storage is not used for photos here.|
|Cloudflare R2|10 GB storage, 1M write-class and 10M read-class operations per month; no egress fees|Storage beyond 10 GB is billed per GB-month; operations are billed beyond the free amount|
|Vercel|Hobby plan for personal, non-commercial use|Image optimization and bandwidth quotas|
|Clerk|Free plan with monthly active user allowance|A single admin account is well within typical free limits|

Practical guidance:

- Store web-quality photo masters (long edge roughly 3000 to 4000 px) rather than RAW files.
- Set spending limits or alerts on Convex, Vercel, and Cloudflare before launch.
- If `next/image` optimization quotas become a problem, move resizing to Cloudflare's image tooling in front of R2. Do not build this until needed.

---

## Key Decisions

|Decision|Choice|Reason|
|---|---|---|
|Repository layout|One repo|No separate backend to build or host|
|Backend|Convex|Typed functions and database in the same TypeScript codebase|
|Auth|Clerk + Convex|Native integration; Convex verifies tokens|
|Authorization|Inside Convex functions|The backend is the security boundary|
|Photo storage|R2 via Convex R2 component|Free egress, same service as the original plan|
|Public rendering|Server Components + ISR|SEO for public pages|
|Search|Convex search indexes|Replaces PostgreSQL full-text search|
|Local infrastructure|Convex dev deployment|Replaces Docker Compose|
|Package manager|npm (Node.js 22 LTS)|Resolved in feature 001; `package-lock.json` is committed and CI uses `npm ci`|
|Test tooling|Vitest + `convex-test`|Resolved in feature 001; Playwright remains a candidate for end-to-end tests|
|Public-home effects: Magic UI Border Beam|Copied source in `components/portfolio/effects/border-beam.tsx`; registry item `border-beam` fetched 2026-12-04; MIT|Role: border accent. Runs on `motion` 15.0.1. [library-audit.md](../specs/009-ui-modernization-hero/library-audit.md) section 1|
|Public-home effects: Motion Primitives Animated Background|Copied source in `components/portfolio/effects/animated-background.tsx`; `ibelick/motion-primitives` commit `120f64f`; MIT|Role: control transition. Runs on `motion`. [library-audit.md](../specs/009-ui-modernization-hero/library-audit.md) section 1|
|Public-home effects: Motion|`motion` 15.0.1 (`^15.0.1` in `package.json`); MIT|Runtime for Border Beam and Animated Background, imported from `motion/react`. Allowed by constitution v1.1.0. [library-audit.md](../specs/009-ui-modernization-hero/library-audit.md) section 2|
|Public-home effects: GSAP|`gsap` 3.15.1 (`^3.15.1`); GSAP Standard "no charge" licence, accepted for this use|Roles: headline emphasis and scroll-linked accents via ScrollTrigger. Gate M cleared by constitution v1.1.0. [library-audit.md](../specs/009-ui-modernization-hero/library-audit.md) sections 2 and 6|
|Public-home effects: Lenis|`lenis` 1.3.30 (`^1.3.30`); MIT|Role: wheel and trackpad smoothing only; everything else stays native. [library-audit.md](../specs/009-ui-modernization-hero/library-audit.md) sections 2 and 6|
|Public-home effects: lottie-web|`lottie-web` 5.13.0 (`^5.13.0`); MIT|Role: decorative flight motif from the original in-repo `flight-motif.json`, loaded on demand. [library-audit.md](../specs/009-ui-modernization-hero/library-audit.md) sections 2 and 7|
|Public-home effects: static grid and headline emphasis|Original in-repo code (`chart-grid.tsx`, `split-headline.tsx`); no third-party source|Replaces Aceternity Grid and React Bits SplitText, which failed the licence audit (see the decision log below)|

The effects add no second runtime, no content field and no change to the public data contract. `package-lock.json` pins the exact versions above.

## Design Decision Log

### Feature 009: sources dropped after a failed audit (FR-044)

|Source|Failed check|Evidence|Owner approval|Replacement|
|---|---|---|---|---|
|Aceternity Grid and Dot Backgrounds|Licence|<https://ui.aceternity.com/licence> forbids re-distributing item or source files, even modified, and this repository commits copied source. Recorded in [library-audit.md](../specs/009-ui-modernization-hero/library-audit.md) sections 1, 3 and 5|Approved by the repository owner in conversation, 2026-12-04|Original CSS `chart-grid.tsx` (two gradients on `--effect-line` with a radial mask). No third-party code or package|
|React Bits SplitText|Licence|React Bits `LICENSE.md` (MIT with Commons Clause style limits) forbids redistributing the components themselves. Recorded in [library-audit.md](../specs/009-ui-modernization-hero/library-audit.md) sections 1 and 3|Approved by the repository owner in conversation, 2026-12-04, to keep an original GSAP word effect|`split-headline.tsx` rewritten as original code on the GSAP runtime; the React Bits attribution is removed. No React Bits source or `@gsap/react` package ships|

An approved omission does not waive a constitution rule. No other source failed its audit row, T066 or Gate M. T066 browser checks are still pending, and any failure there adds a row here.

## Open Decisions

- Package manager: **npm** (resolved in feature 001).
- Whether preview deployments use an isolated Convex backend (plan-dependent).
- Analytics provider (Vercel Analytics or PostHog), deferred to Milestone 16.
- Markdown editor complexity for documentation and articles.
- Custom domain and DNS setup for the site and for the R2 media domain.

---

## Appendix: Mapping from the original stack

|Original|Replacement|
|---|---|
|Angular, TypeScript, PrimeNG, Tailwind|Next.js, TypeScript, shadcn/ui, Tailwind|
|Angular Router, SSR / prerendering|Next.js routing, Server Components, ISR|
|Java, Spring Boot, Spring Web|Convex queries, mutations, actions|
|Spring Data JPA, Hibernate|Convex schema and database API|
|Flyway|Convex schema evolution (widen, backfill, tighten)|
|Springdoc OpenAPI (Swagger)|Typed Convex function API (no REST layer)|
|Keycloak, OAuth2, OIDC, JWT|Clerk (JWT validated by Convex)|
|Spring Security, RBAC|`requireAdmin` checks in Convex functions|
|PostgreSQL, Neon|Convex database|
|PostgreSQL full-text search|Convex search indexes|
|Cloudflare R2|Cloudflare R2 via Convex R2 component (unchanged)|
|Docker, Docker Compose|Not needed (Convex dev deployment)|
|GitHub Actions|GitHub Actions (unchanged) plus Vercel Git integration|
|Cloudflare Pages / Vercel|Vercel|
|Render|Not needed|