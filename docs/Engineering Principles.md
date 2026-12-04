# Engineering Principles

Personal Developer Portfolio · input for `/speckit.constitution`

---

## 1. Architecture

### 1.1 One repo, one deploy

- The whole application lives in a single repository: Next.js app, Convex backend, docs, and CI.
- There MUST be no separate backend service to build, host, or version.

### 1.2 Minimal moving parts

- A new service, library, or pattern MUST have a concrete need written down before it is added.
- Items marked _(candidate)_ in the Tech Stack are not commitments. Adopt them at the milestone that needs them, not earlier.
- Prefer deleting or not building over adding "just in case" (for example, do not build a custom image-resizing pipeline until `next/image` quotas actually become a problem).

### 1.3 Modular by feature

- Each module has its own Convex file(s) and its own Next.js route group.
- Shared infrastructure (auth helpers, media, audit logging) lives in shared files, not copied into modules.

---

## 2. Security

### 2.1 The backend is the security boundary (NON-NEGOTIABLE)

- Every admin query, mutation, and action MUST call the shared `requireAdmin` check before doing anything else.
- Next.js middleware, Clerk components, and hidden UI are UX only. They MUST NOT be the only protection for any operation.
- Admin is identified from the verified Clerk token (role claim or an allowed Clerk user ID). There is no `adminUsers` table at launch.

### 2.2 Published means public (NON-NEGOTIABLE)

- Public queries and admin queries MUST be separate functions.
- Public queries MUST filter on `status == "published"` using the `status` index.
- Draft, review, and archived content, and the media it references, MUST never be returned by a public query.
- Every content table MUST carry a `status` field and an index on it.

### 2.3 Media access

- Upload URLs are issued only to the administrator, from an admin-checked mutation.
- Object keys MUST be random (for example UUIDs). Never derive keys from filenames or titles.
- Public pages receive image URLs only through queries that return published content.

### 2.4 Secrets and configuration

- Secrets (R2 credentials, Clerk keys) live only in environment configuration on Convex and Vercel. They MUST NOT be committed.
- Development, preview, and production use separate Clerk instances, Convex deployments, and R2 buckets.
- The repo MUST include a `.env.example` listing every required variable (names only, no values).

### 2.5 Auditability

- Every administrative change MUST write an `auditLogs` record through the shared audit helper.

---

## 3. Code quality

### 3.1 TypeScript strict, typed end to end

- TypeScript strict mode is on. `any` and non-null assertions need a comment explaining why.
- All Convex functions MUST declare argument validators. The schema (`schema.ts`) is the single source of truth for table shapes.
- Admin forms validate with the same shapes the backend enforces (for example, `zod` schemas that mirror Convex validators).

### 3.2 Quality gates

- CI MUST pass before merge: ESLint, Prettier check, `tsc --noEmit`, tests, and a production build.
- `main` MUST always be deployable.

### 3.3 Consistency over cleverness

- Follow the conventions already set in the repo. Do not introduce a second way to do something that already has a pattern.
- Keep changes small and reviewable: one feature or fix per pull request.

---

## 4. Data

### 4.1 Schema discipline

- Convex has no joins. Relationships are document IDs; many-to-many uses ID arrays or small link tables.
- Schema changes follow **widen, backfill, tighten**. A breaking change in one step is not allowed.

### 4.2 Queries

- Every query that filters MUST use an index. Do not scan whole tables to filter in code.
- Return only the fields a page needs. Large documents and wide lists inflate bandwidth and cost.

### 4.3 Media data

- Image bytes live only in Cloudflare R2. Metadata and relationships live in Convex (`mediaAssets`).
- A `mediaAssets` record holds the R2 object key, content type, dimensions, alt text, optional EXIF data, and status.
- Alt text is required for any image shown on a public page.
- Store web-quality masters (long edge roughly 3000 to 4000 px). Do not store RAW files.

---

## 5. Frontend and delivery

### 5.1 Public pages are server-rendered

- Public portal pages use Server Components with ISR/revalidation, `generateMetadata`, a generated sitemap, and `robots`.
- The admin portal is client-rendered and is never indexed.

### 5.2 UI

- Use shadcn/ui components and Tailwind.
- Icons: Phosphor or Lucide
- Animations: Motion.dev
	- Motion-Primitives (micro-interations)
	- Recharts (visuals/analytics) or Evil Charts  *maybe*
- Public pages meet a baseline of semantic HTML, keyboard access, sufficient contrast, and responsive layout.
- Use `next/image` for all content images.

### 5.3 Content authoring

- Documentation and articles are authored in Markdown. Start with a plain textarea and live preview; add a richer editor only when a real need appears.

---

## 6. Testing

- Authorization and published-only rules are the highest-risk logic and MUST have automated tests: admin functions reject non-admins, and public queries never return non-published content.
- Test tooling: **Vitest + `convex-test`** adopted in feature 001 for the authorization tests (Playwright remains a candidate for end-to-end tests).
- Every feature spec MUST state acceptance criteria that a test or a manual check can verify.
- Every pull request gets a Vercel preview deployment.

---

## 7. Cost and operations

- Spending limits or alerts MUST be set on Convex, Vercel, and Cloudflare before launch.
- Free-tier figures in documentation are approximate. Re-check live pricing pages before relying on them.
- Production requires HTTPS, environment-based secrets, backups, and error monitoring.

---

## 8. Process (spec-driven)

- Every feature goes through Spec Kit: constitution, specify, clarify, plan, tasks, analyze, implement.
- Specs describe **what and why**. Plans describe **how** and MUST respect this document.
- When a plan conflicts with a principle here, change the plan, or amend the principle through Governance. Do not quietly ignore it.
- Project documentation lives in the repo under `docs/` and is updated in the same pull request as the change it describes.

---

## 9. Governance

- These principles override feature plans and convenience.
- A **SHOULD** can be overridden when the reason is recorded in the spec or an ADR entry.
- A **MUST** changes only by amending this document in its own pull request, stating what changes and why.
- Record notable decisions in a short decision log (the Key Decisions tables in the Tech Stack are the starting point).

---

## Open items to confirm before ratifying

- Package manager: **npm** (resolved in feature 001).
- Test coverage bar, if any, beyond the authorization and published-only tests in section 6.
- Whether any "review" step is enforced in the UI or the `Review` status is only a label at launch.