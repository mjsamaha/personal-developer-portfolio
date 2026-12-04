# Personal Developer Portfolio

High-level application overview (v2)

Full-stack web application · single repository · serverless architecture

---

## 1. Project overview

The **Personal Developer Portfolio** is a full-stack web application that serves as a personal website, professional portfolio, technical knowledge base, and photography showcase.

It has two interfaces:

- A **public portal** where visitors explore your professional background, software projects, technical documentation, articles, and photography.
- A **private administrative portal** where you manage and publish all content through a CMS, without modifying application code each time you add a project, article, or photograph.

The project is built as a single Next.js application backed by Convex (database and server functions), with Clerk for authentication and Cloudflare R2 for photo and media storage. It is deployed on Vercel and tracked in one GitHub repository.

**Primary objectives**

- Establish a professional online presence.
- Showcase software development projects and technical accomplishments.
- Publish technical documentation, tutorials, and articles.
- Showcase bird, wildlife, and general photography.
- Provide a centralized content management experience.
- Demonstrate full-stack TypeScript development, secure access control, and production deployment practices.

**Design principles**

- **One repo, one deploy.** No separate backend service to build, host, or version.
- **Backend is the security boundary.** Every sensitive operation is authorized inside Convex functions, never only in the UI.
- **Published means public.** Draft, review, and archived content is never reachable from public queries.
- **Minimal moving parts.** Add a service only when a concrete need appears.

---

## 2. Application architecture overview

```
                       Visitors                      Administrator
                          |                               |
                          v                               v
                 +-------------------------------------------------+
                 |   Next.js application (Vercel)                  |
                 |   Public portal  |  Admin portal (/admin)       |
                 |   Server Components, ISR, shadcn/ui             |
                 +-------------------------------------------------+
                      |                  |                  |
                      v                  v                  v
                +-----------+     +-------------+     +--------------+
                |  Clerk    |     |   Convex    |     | Cloudflare R2|
                |  (auth)   |---->| DB, queries,|---->| photos/media |
                |           | JWT | mutations,  |     | (via R2      |
                +-----------+     | actions,    |     |  component)  |
                                  | search      |     +--------------+
                                  +-------------+
                                         |
                                  Analytics (later)
```

- **Next.js** renders public pages on the server (SEO-friendly) and the admin portal as client-rendered routes. Both live in one app under separate route groups, so navigation, layouts, and permissions stay distinct.
- **Convex** is the backend: relational-style document tables, typed queries and mutations, actions for external calls (R2, EXIF processing), and built-in full-text search.
- **Clerk** handles sign-in. Convex validates the Clerk-issued token on every request.
- **Cloudflare R2** stores image bytes. Convex stores the metadata and relationships.

---

## 3. Core application modules

Six functional modules, unchanged from the original scope.

### Module 01: Personal Portfolio

**Purpose:** Present your professional background, qualifications, and experience. _Public-facing._

- Personal introduction and biography.
- Professional experience and employment history.
- Education and academic background.
- Technical skills and competencies.
- Professional certifications.
- Resume/CV download.
- Contact information and external professional links.

### Module 02: Project Showcase

**Purpose:** Showcase software development projects and technical accomplishments. _Public-facing._

- Project listings and individual project pages.
- Descriptions, objectives, and features.
- Technology stacks and architecture overviews.
- Screenshots, diagrams, and demonstrations.
- GitHub repository and live application links.
- Development status and release information.
- Categorization and filtering.

Candidate projects include CITADEL, OakSignal Signals Master.

### Module 03: Developer Documentation

**Purpose:** A centralized technical documentation portal. _Public-facing._

- Documentation spaces organized by project.
- Hierarchical pages and navigation.
- Markdown-based authoring.
- Syntax-highlighted code examples.
- Architecture diagrams and technical illustrations.
- Search and table of contents.
- Page version history.
- Draft and published states.

This works like a lightweight documentation platform for exploring the design and implementation of your projects.

### Module 04: Articles & Technical Discussions

**Purpose:** Publish technical articles, tutorials, and development discussions. _Public-facing._

- Article creation and publishing.
- Categories and tags.
- Markdown editing (rich text optional later).
- Code snippets and embedded images.
- Featured and related articles.
- Reading time and publication dates.
- Search and filtering.

Potential subjects: software engineering, Java and Spring Boot, TypeScript and web development, C++ and competitive programming, database design and SQL, IT infrastructure and Windows Server, networking and cybersecurity, and development project experiences.

Initially these are author-published articles, not an open forum. Visitor comments may come in a future release.

### Module 05: Photography Portfolio

**Purpose:** Showcase bird, wildlife, nature, and general photography. _Public-facing._

- Photography gallery and album collections.
- Bird photography and wildlife categories.
- Individual photograph detail pages.
- Species identification and searchable metadata.
- Camera and lens information.
- EXIF metadata, where available.
- Capture date and optional location.
- Featured photographs.
- Optimized image delivery and high-resolution viewing.

|Collection|Examples|
|---|---|
|Bird Photography|Songbirds, raptors, waterfowl, shorebirds|
|Wildlife|Mammals and other wildlife|
|Nature|Landscapes, flowers, outdoor scenery|
|General Photography|Architecture, travel, everyday photography|

The photography module uses the shared media pipeline (Module 06 and Section 5): image bytes in Cloudflare R2, metadata in Convex.

### Module 06: Administration & CMS

**Purpose:** A centralized administrative interface for managing the whole application. _Private._

|Administrative area|Responsibilities|
|---|---|
|Dashboard|Overview of website activity and content|
|Portfolio|Manage biography, experience, education, and skills|
|Projects|Create, update, and publish projects|
|Documentation|Manage documentation spaces and pages|
|Articles|Create, edit, and publish articles|
|Photography|Upload, categorize, and manage photographs|
|Media Library|Manage images and other uploaded assets|
|Analytics|Review traffic and content performance (later)|
|Settings|Manage website configuration and navigation|
|Audit Logs|Track administrative changes|

**Content publishing lifecycle**

```
Draft  ->  Review  ->  Published  ->  Archived
```

Content is publicly accessible only when its status is `published`.

---

## 4. Technology summary

Full details, versions, and rationale belong in the Tech Stack document. At a glance:

|Layer|Technology|Responsibility|
|---|---|---|
|Frontend + server rendering|Next.js (App Router), TypeScript|Public and admin interfaces, SEO rendering|
|UI|shadcn/ui + Tailwind CSS|Component system and styling|
|Backend and database|Convex|Data, business logic, search, server functions|
|Authentication|Clerk|Sign-in and identity|
|Authorization|Convex functions (admin checks)|Enforced access control|
|Media storage|Cloudflare R2 via the Convex R2 component|Photography and uploaded assets|
|Hosting|Vercel (frontend), Convex Cloud (backend)|Deployment|
|CI/CD|GitHub Actions + Vercel Git integration|Checks and deploys|
|Analytics|Vercel Analytics or PostHog|Deferred; not required for launch|

**Architecture recommendation:** A serverless modular application. Each functional module has its own Convex files (schema section, queries, mutations) and its own Next.js route group, with shared infrastructure for auth helpers, media, and audit logging.

**SEO:** Public pages are server-rendered with incremental revalidation, per-page metadata, and a generated sitemap. The admin interface is client-rendered.

---

## 5. High-level data model

Convex tables are organized by module. Convex has no joins, so relationships are stored as document IDs, and many-to-many relationships use arrays of IDs or small link tables.

|Domain|Main tables|
|---|---|
|Portfolio|`profile`, `experiences`, `education`, `certifications`, `skills`|
|Projects|`projects`, `projectCategories`, `projectTechnologies`, `projectImages`|
|Documentation|`documentationSpaces`, `documentationPages`, `documentationVersions`|
|Articles|`articles`, `articleCategories`, `tags`|
|Photography|`photographs`, `photoAlbums`, `photoCategories`, `photoTags`, `species`, `photoMetadata`|
|Media|`mediaAssets`|
|Administration|`siteSettings`, `auditLogs`|
|Analytics (later)|`pageViews`, `contentViews`, `searchEvents`|

Notes:

- `mediaAssets` is shared. It supports project screenshots, article images, documentation illustrations, and photography.
- A `mediaAssets` record holds the R2 object key, content type, dimensions, alt text, optional EXIF data, and status. R2 holds only the bytes.
- Object keys are random (for example UUIDs), so URLs cannot be guessed.
- There is no `adminUsers` table at launch. Clerk owns identity, and admin status is determined from the verified token (see Section 6).
- Content tables carry a `status` field and an index on it, which public queries rely on.
- Search uses Convex search indexes on articles, documentation pages, projects, and species.

### Media and photo storage flow

1. The admin requests an upload. A mutation checks admin authorization and returns a signed upload URL.
2. The browser uploads the image directly to R2.
3. A `mediaAssets` record is created in Convex with the object key and metadata.
4. EXIF data is extracted in the browser before upload, or in a Convex action afterward, and attached to the photograph record.
5. Public pages receive image URLs only through queries that return published content. Next.js serves responsive sizes of those images.

**Upload guidance:** Store web-quality masters (long edge roughly 3000 to 4000 px) rather than RAW or very large originals, to stay within storage allowances.

---

## 6. User access and security model

Initially a single administrator.

|User type|Access|
|---|---|
|Public visitor|Read published content (no sign-in)|
|Administrator|Full administrative access|

Security considerations:

- Clerk handles authentication. Convex verifies the token on each function call.
- Public queries are separate from admin queries, and public queries filter on `status == "published"`.
- Every admin query, mutation, and action calls a shared `requireAdmin` check before doing anything. Admin is identified by a role claim or a specific allowed Clerk user ID.
- Next.js middleware and route protection improve the experience but are **not** the security boundary. Convex authorization is.
- Media upload URLs are issued only to the administrator.
- Unpublished content and its media references are never returned by public queries.
- Secrets (R2 credentials, Clerk keys) live in environment configuration on Convex and Vercel, never in the repository.
- Administrative changes write to `auditLogs`.

An optional `EDITOR` role can be added later if other people contribute.

---

## 7. Deployment environments

|Environment|Purpose|Infrastructure|
|---|---|---|
|Development|Local development and testing|Next.js on localhost, a Convex development deployment, Clerk development instance, R2 development bucket|
|Preview / Staging|Integration testing and release validation|Vercel preview deployments, a separate Convex deployment, Clerk and R2 test configuration|
|Production|Live public portfolio|Vercel production, Convex production deployment, Clerk production instance, R2 production bucket|

Production priorities: HTTPS, secure secrets handling, backups, error monitoring, and spending limits on every metered service. Free tiers are fine for development and early use. Check current plan limits before relying on them for production, particularly for Convex and Vercel.

Whether preview deployments get their own isolated Convex backend depends on the Convex plan. Confirm this when the deployment milestone begins.

---

## 8. Proposed development roadmap

Infrastructure first, then features. The shared media pipeline comes before the modules that depend on it.

|#|Milestone|Main deliverable|
|---|---|---|
|01|Project Initialization|Repository, conventions, Next.js scaffold|
|02|Platform Foundation|Convex, Clerk, shadcn/ui, environment configuration|
|03|Authentication & Authorization|Clerk-Convex integration, `requireAdmin`, admin route protection|
|04|Data Foundation|Schema conventions, status lifecycle, audit logging helper|
|05|Application Shell|Public navigation, admin layout, design system|
|06|Media Management|R2 integration, `mediaAssets`, upload pipeline, media library|
|07|Personal Portfolio|Profile and professional background|
|08|Project Showcase|Project management and public project pages|
|09|Photography Portfolio|Gallery, albums, species, EXIF, photo management|
|10|Developer Documentation|Documentation portal, Markdown editor, versions|
|11|Articles & Discussions|Article authoring and publishing|
|12|Administration & CMS|Dashboard, publishing workflows, settings, audit log views|
|13|Search|Convex search across articles, docs, projects, species|
|14|Testing & Quality|Unit, integration, and end-to-end testing|
|15|CI/CD & Deployment|GitHub Actions checks, Vercel and Convex deployment, environments|
|16|Analytics|Usage analytics (Vercel Analytics or PostHog)|
|17|Production Hardening|SEO, accessibility, performance, security, cost limits|

Milestones can be refined into epics, user stories, and implementation tasks before development begins.

---

## 9. Overall project vision

The finished application is a centralized personal platform with four areas of public content:

- **Professional identity:** who you are, your education, experience, and qualifications.
- **Technical work:** what you build, how you build it, and the decisions behind your projects.
- **Technical knowledge:** what you learn, document, research, and share.
- **Photography:** your bird photography, wildlife images, and other creative work.

The administrative portal ties everything together, so the platform can be maintained without changing source code.

**Overall recommendation:** Treat this as a long-term portfolio platform and a substantial software engineering project. It demonstrates end-to-end TypeScript development, a secure authorization model enforced at the backend, schema design for a document database, media handling with object storage, and deployment of a production application, all in one repository.

---

## Appendix: Changes from the original overview

|Area|Original|This version|
|---|---|---|
|Repositories|Two (Angular, Spring Boot)|One|
|Frontend|Angular + PrimeNG|Next.js + shadcn/ui|
|Backend|Spring Boot REST API|Convex functions|
|Database|PostgreSQL + JPA + Flyway|Convex tables and schema|
|Auth|Keycloak + Spring Security|Clerk + Convex authorization|
|API docs|Springdoc OpenAPI|Typed Convex function API|
|Media|Cloudflare R2|Cloudflare R2 via the Convex R2 component|
|Hosting|Cloudflare/Vercel, Render, Neon|Vercel and Convex Cloud|
|Local infrastructure|Docker Compose|Convex dev deployment|
|`adminUsers` table|Planned|Not needed at launch (identity in Clerk)|
|Milestones|18|17 (infrastructure milestones consolidated, media moved earlier)|