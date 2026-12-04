
# Wait, do all of these tasks cover all of the features and modules in the docs/High-level application overview?

---

No. These tasks cover only the first slice of the overview's roadmap, on purpose. That matches the spec you gave `/speckit-specify`: "platform foundation and admin sign-in."

**Covered by this feature** (roadmap milestones 01–05, plus the CI part of 15):
- **01 Project Initialization:** the scaffold and conventions (T001–T006).
- **02 Platform Foundation:** Convex, Clerk, shadcn/ui and the environment configuration.
- **03 Authentication & Authorization:** Clerk–Convex integration, `requireAdmin` and admin route protection.
- **04 Data Foundation:** only the audit helper and the status validator. The content tables are not included.
- **05 Application Shell:** the admin layout and the design system. Public navigation is not included; the landing page is a placeholder.
- **15 CI/CD & Deployment:** GitHub Actions checks, the Vercel preview and per-environment config (US4).
- **14 Testing & Quality:** only the Vitest and `convex-test` authorization tests.

**Not covered**, and meant for later features, each with its own specify → plan → tasks cycle:
- **06 Media Management:** R2 integration, `mediaAssets`, uploads and the media library.
- **07 Personal Portfolio, 08 Project Showcase, 09 Photography Portfolio, 10 Developer Documentation, 11 Articles & Discussions:** the five content modules.
- **12 Administration & CMS:** the dashboard, publishing workflows, site settings and the audit log viewer. The viewer was deliberately deferred in clarification.
- **13 Search**.
- **16 Analytics**.
- **17 Production Hardening:** SEO, performance and security hardening.
- **Rest of 14:** Playwright and end-to-end tests.

The spec lists the content modules, media and dashboard data as out of scope. Specifying everything as one feature would be too big to plan or review well.

I'd suggest finishing this feature, then running `/speckit-specify` for Media Management (06), then the modules in roadmap order. If you want a different split, I can adjust the spec and tasks before you implement.


---

First, a heads-up. PF-03 (resume download) and the profile photo need the media pipeline from Milestone 06, because they're stored as media assets. If you do Module 01 first, scope those two out and add them once Media Management ships. The prompt below does that.

## Start from a clean `main`

```powershell
git checkout main
git pull
git status
```

## Run these in the Claude Code chat, one at a time

Here are all ten, in roadmap order (06, then 08 to 14, then 16 and 17), since the content modules depend on the media pipeline. Every prompt has the same shape: the visitor experience, the admin experience, the rules that always apply, what's out of scope, and which docs to read. That is what `/speckit-specify` handles best.

Module 01 (Personal Portfolio) is Milestone 07, which you already have a prompt for. Run the usual loop for each: specify → clarify → plan → tasks → analyze → implement.

## 06 · Media Management - DONE

```
/speckit-specify Media management infrastructure (roadmap Milestone 06). Give the admin a secure way to upload images and documents (such as a resume PDF) and manage them in a media library, so later content modules can attach media without building their own upload logic. Uploads are admin-only, use random unguessable object keys, store file bytes in Cloudflare R2 (never in the database) and metadata in the database, and move from a pending state to a ready state once the upload is confirmed. Images capture dimensions, alt text, and raw EXIF data where available. Abandoned pending uploads are cleaned up. Unpublished content never exposes its media, and public pages receive media URLs only through published content. Admin media library: browse, search by filename or alt text, view details, edit alt text, see where an asset is used, and delete assets that are unused. Every admin change is written to the audit log. Uses the shared dark theme and admin shell. Constraints to settle in clarification: allowed file types, maximum upload size, web-quality master guidance (long edge about 3000 to 4000 px), and how development, preview, and production use separate buckets. Out of scope: any content-module UI (portfolio, projects, photography pages), image resizing pipelines beyond what next/image provides, and RAW file storage. See docs/Data_Model_and_Schema_Conventions.md (mediaAssets), docs/Product_Requirements_Light.md (ADM-04, PH-03, PH-05, PH-06), docs/Engineering_Principles.md (sections 2.3 and 4.3), and docs/Design_System.md.
```

Follow it with the small follow-up for Module 01: `/speckit-specify Add resume/CV download and profile photo to the Personal Portfolio using the media pipeline (PF-01, PF-03).`

## 08 · Project Showcase - DONE

```
/speckit-specify Project Showcase module (roadmap Milestone 08). Visitors can browse a list of projects and open a detail page for each showing the description, objectives, features, technology stack, architecture overview, development stage (planned, in progress, released, archived), release information, screenshots and diagrams, and links to the GitHub repository and live application. Visitors can filter the list by category and by technology. Admin can create, edit, order, feature, and publish projects, manage categories and technologies, attach and order images from the media library, and choose a cover image, using the draft/review/published/archived lifecycle. Public pages show published projects only and never expose unpublished projects or their images. Every admin change is written to the audit log. Uses the shared dark theme, with screenshots displayed per the photography rules (no frames or overlays). Project descriptions and architecture sections are authored in Markdown. Depends on: Media Management. Out of scope: search (handled by the search feature) and documentation spaces linked to a project beyond storing the optional link. See docs/Product_Requirements_Light.md (PJ-01 to PJ-05), docs/Data_Model_and_Schema_Conventions.md (projects, projectImages, projectCategories, projectTechnologies), and docs/Design_System.md.
```

## 09 · Photography Portfolio - DONE

```
/speckit-specify Photography Portfolio module (roadmap Milestone 09). Visitors can browse a gallery and albums organized by collection (Bird Photography, Wildlife, Nature, General Photography), see featured photographs, and open a photograph page showing the image, title, description, species (where applicable), camera and lens, exposure details, capture date, and an optional general location label. Images load responsively at appropriate sizes and can be viewed at high resolution in a full-screen viewer. Visitors can filter by species. Admin can upload photographs, assign collection, albums, species, tags, and featured status, and publish them using the draft/review/published/archived lifecycle. EXIF data is extracted on upload and the admin can correct the curated display values (camera, lens, capture date, exposure) before publishing. Location is a free-text label only, with no coordinates stored. Admin manages species, albums, collections, and tags. Alt text is required before a photograph can be published. Public pages show published photographs only and never expose unpublished images. Every admin change is written to the audit log. Uses the shared dark theme and follows the photography rules in the Design System: photos sit directly on the neutral background, original aspect ratios, no borders, shadows, or colored overlays, and captions in muted text below. Depends on: Media Management. Out of scope: search beyond species filtering and RAW file support. See docs/Product_Requirements_Light.md (PH-01 to PH-06), docs/Data_Model_and_Schema_Conventions.md (photographs, photoAlbums, photoCategories, photoTags, species, mediaAssets), and docs/Design_System.md (section 8).
```

## 10 · Developer Documentation - DONE

```
/speckit-specify Developer Documentation module (roadmap Milestone 10). Visitors can browse documentation spaces organized by project, navigate hierarchical pages with a sidebar and a table of contents, and read Markdown pages with syntax-highlighted code blocks and rendered diagrams. Each page has its own readable URL under its space. Admin can create spaces, create and organize pages in a hierarchy, and write pages in Markdown with a live side-by-side preview that matches how visitors will see them, then publish using the draft/review/published/archived lifecycle. Each time a page is published a version is saved, and the admin can view previous versions and restore one. Version history is admin-only. A public page is only visible when both the page and its space are published. Every admin change is written to the audit log. Uses the shared dark theme and the reading typography from the Design System (comfortable line length, one dark code theme, diagrams themed to match the site). Out of scope: documentation search (handled by the search feature), visitor comments, and a rich-text editor. See docs/Product_Requirements_Light.md (DOC-01 to DOC-06, DOC-04 excluded here), docs/Data_Model_and_Schema_Conventions.md (documentationSpaces, documentationPages, documentationVersions), and docs/Design_System.md (section 9.1).
```

## 11 · Articles - DONE

```
/speckit-specify Articles module (roadmap Milestone 11). Visitors can browse a list of articles, open one to read it with its publication date and an estimated reading time, and read Markdown content with syntax-highlighted code snippets and embedded images. Visitors can filter by category and tag and see featured articles and related articles on each article page, where related means sharing a category or tags. Admin can write articles in Markdown with a live preview, set an excerpt and cover image, assign a category and tags, mark articles as featured, and publish using the draft/review/published/archived lifecycle. Reading time is calculated automatically from the content, never typed by hand. Public pages show published articles only. Every admin change is written to the audit log. Uses the shared dark theme and reading typography from the Design System. Depends on: Media Management (for cover and embedded images). Out of scope: article search (handled by the search feature), visitor comments, and a rich-text editor. See docs/Product_Requirements_Light.md (ART-01 to ART-05), docs/Data_Model_and_Schema_Conventions.md (articles, articleCategories, tags), and docs/Design_System.md.
```

## 12 · Administration and CMS completion - DONE

```
/speckit-specify Administration and CMS completion (roadmap Milestone 12). Complete the admin portal started in the platform foundation. Add a dashboard summarizing content across all modules by status (draft, review, published, archived) with quick links into each module. Add publishing workflow views that list content across modules filtered by status so the admin can see what needs review and what is live. Add site settings and navigation management: site title, tagline, default description, default social image, and an ordered list of navigation links used by the public site. Add an audit log viewer showing administrative changes newest first, filterable by entity and action, read-only, with no way to edit or delete entries. This viewer was deliberately deferred from the platform foundation feature. All admin functions remain restricted to the administrator and enforced in the backend. Uses the shared dark theme and admin layout. Depends on: the content modules that exist by then. Out of scope: analytics views (separate feature) and the optional EDITOR role. See docs/Product_Requirements_Light.md (ADM-02, ADM-03, ADM-05, ADM-06), docs/Data_Model_and_Schema_Conventions.md (siteSettings, auditLogs), and docs/Design_System.md (section 9.2).
```

## 13 · Search

```
/speckit-specify Cross-site search (roadmap Milestone 13). Visitors can search from one place across articles, documentation pages, projects, and species, and see results grouped or labeled by type, each linking to its page. Search matches titles, summaries, and body text, returns results ordered by relevance, and handles no-result queries with a clear empty state. Search results include published content only, so draft, review, and archived content never appears. The index stays in sync when content is created, edited, published, or archived. Search is reachable from the public navigation and is keyboard accessible. Uses the shared dark theme. Out of scope: search analytics (deferred to the analytics feature), typo-tolerant or semantic search, and searching admin-only data. See docs/Product_Requirements_Light.md (DOC-04, ART-04, PH-04, X-04) and docs/Data_Model_and_Schema_Conventions.md (section 7, full-text search).
```

## 14 · Testing and Quality

```
/speckit-specify End-to-end testing and quality (roadmap Milestone 14). Add Playwright end-to-end tests for the critical flows. Public flows: home, portfolio, projects, photography, documentation, articles, and search pages render published content only. Security flows: a draft or archived item cannot be reached through any public page or direct URL, and a signed-out or non-admin user is denied admin pages and admin functions. Admin flows: sign in, create content, publish it, see it appear on the public site, archive it, and see it disappear. Add any missing unit and authorization tests found by reviewing coverage of the published-only and requireAdmin rules across all modules. Tests run in CI against separate test configuration for the identity, database, and storage services, never production. Define the pass bar for merging. Out of scope: load and performance testing, and visual regression testing. See docs/Engineering_Principles.md (sections 3.2 and 6) and docs/Product_Requirements_Light.md (section 9, success criteria).
```

## 16 · Analytics

```
/speckit-specify Analytics (roadmap Milestone 16). Add privacy-respecting traffic and content performance measurement for the public site: page views, popular content, referrers, and search terms where the chosen provider supports it. First record the provider decision (Vercel Analytics or PostHog) with the criteria used: cost within free or low-cost tiers, privacy and consent approach, data retention, and ease of use. Analytics must not collect more personal data than the provider needs, and the consent or notice approach must be documented. Admin sees a link or summary for traffic and content performance from the Analytics area of the admin portal. Administrative activity continues to use the audit log and is not mixed with visitor analytics. Out of scope: building a custom analytics database, A/B testing, and tracking admin users. See docs/Tech_Stack_v2.md (Analytics), docs/High-Level_Overview_v2.md (section 4), and docs/Engineering_Principles.md (section 7).
```

## 17 · Production Hardening

```
/speckit-specify Production hardening (roadmap Milestone 17). Prepare the site for public launch with no new features. SEO: per-page titles and descriptions, a generated sitemap and robots file, canonical URLs, and social sharing images. Accessibility: audit every public page against the Design System baseline (contrast, keyboard use, headings, alt text, reduced motion) and fix findings. Performance: set concrete page-load targets during clarification (the PRD leaves these open), measure, and fix the worst offenders. Security review: confirm every admin function enforces the administrator check, every public query returns published content only, secrets are only in environment configuration, and sensible security headers are set. Production setup: production identity instance, production database deployment, production storage bucket on a custom domain, the site's custom domain and DNS, HTTPS, error monitoring, and backups. Cost safety: spending limits or alerts on every metered service before launch. Out of scope: new content modules or features. See docs/Engineering_Principles.md (sections 2, 5, 7), docs/Product_Requirements_Light.md (sections 7 to 9, X-01 to X-03), docs/Tech_Stack_v2.md (Production, Cost and Limits), and docs/Design_System.md (section 11).
```

## Two tips

- **Let `/speckit-clarify` settle the open decisions.** The PRD leaves a few open (performance targets, whether `Review` is enforced, doc version retention), and these prompts deliberately don't answer them. Decide them when clarify asks.
- **Re-check scope before each run.** If a module turns out larger than expected, split the prompt, for example photography upload separate from the public gallery, rather than stretching one feature.


```
/speckit-clarify
```
Answer its questions in the chat. Likely topics are page layout (one page or several), how experience dates and ordering display, and how skills are grouped.

```
/speckit-plan
/speckit-tasks
/speckit-analyze
/speckit-implement
```

Run `/speckit-analyze` before implementing so any gaps between the spec, plan, and tasks surface first.

## When it's implemented

```powershell
git add .
git commit -m "feat: personal portfolio module"
git push -u origin <branch-name>
```

Open a pull request, merge it into `main`, then `git checkout main` and `git pull`.



---

Reminder for later: once you set up a real production Clerk instance + custom domain (per section 4 of the quickstart), you'll need to re-run the same npx convex env set --deployment adept-porcupine-331 ... commands with the production Clerk issuer URL and your production Clerk user ID.