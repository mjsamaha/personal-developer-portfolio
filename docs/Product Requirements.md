# Product Requirements (Light)

Personal Developer Portfolio · input for `/speckit.specify`

---

## 1. Purpose

One personal website that presents your professional identity, software projects, technical writing and documentation, and photography, all managed through a private admin area so that adding content never requires a code change.

## 2. Goals

- Establish a professional online presence.
- Showcase software projects and technical accomplishments.
- Publish technical documentation, tutorials, and articles.
- Showcase bird, wildlife, nature, and general photography.
- Provide one place to manage and publish all content.
- Demonstrate full-stack TypeScript development, secure access control, and production deployment.

## 3. Non-goals (at launch)

- Visitor accounts, comments, or any open forum.
- Multiple authors or an `EDITOR` role (reserved for later).
- Storing RAW or very large original photo files.
- Page-view analytics (deferred; admin activity is logged separately).
- A rich-text or WYSIWYG editor (Markdown with live preview first).

## 4. Users

|User|Needs|
|---|---|
|**Visitor** (recruiter, hiring manager, peer, photography fan)|Quickly understand who you are, see what you've built, read your writing, browse photos. No sign-in.|
|**Administrator** (you)|Create, edit, preview, publish, and archive all content, upload and organize media, and see what changed.|

---

## 5. Requirements by module

Acceptance criteria (AC) are written to be verifiable by a test or a quick manual check.

### 5.1 Personal Portfolio (PF)

|ID|Pri|Story|
|---|---|---|
|PF-01|P1|As a visitor, I can read a personal introduction and biography.|
|PF-02|P1|As a visitor, I can see professional experience, education, skills, and certifications.|
|PF-03|P1|As a visitor, I can download a resume/CV.|
|PF-04|P1|As a visitor, I can find contact details and external professional links.|
|PF-05|P1|As the admin, I can edit all of the above without changing code.|

AC: PF-03 downloads the current published CV. PF-05 edits appear on the public site after publishing.

### 5.2 Project Showcase (PJ)

|ID|Pri|Story|
|---|---|---|
|PJ-01|P1|As a visitor, I can browse a list of projects.|
|PJ-02|P1|As a visitor, I can open a project page with description, objectives, features, technology stack, status, and release info.|
|PJ-03|P1|As a visitor, I can see screenshots or diagrams and follow GitHub and live-app links.|
|PJ-04|P2|As a visitor, I can filter projects by category and technology.|
|PJ-05|P1|As the admin, I can create, edit, and publish projects and attach images.|

AC: PJ-01/02 show published projects only. PJ-05 follows the lifecycle in section 6.

### 5.3 Developer Documentation (DOC)

|ID|Pri|Story|
|---|---|---|
|DOC-01|P1|As a visitor, I can browse documentation spaces organized by project.|
|DOC-02|P1|As a visitor, I can navigate hierarchical pages and see a table of contents.|
|DOC-03|P1|As a visitor, I can read Markdown pages with syntax-highlighted code and diagrams.|
|DOC-04|P2|As a visitor, I can search documentation.|
|DOC-05|P1|As the admin, I can author pages in Markdown with a live preview and publish them.|
|DOC-06|P2|As the admin, I can see and restore previous versions of a page.|

AC: DOC-03 renders code blocks and diagrams from Markdown. DOC-06 keeps a version each time a page is published.

### 5.4 Articles & Technical Discussions (ART)

|ID|Pri|Story|
|---|---|---|
|ART-01|P1|As a visitor, I can browse articles and open one with its date and estimated reading time.|
|ART-02|P1|As a visitor, I can read articles with code snippets and embedded images.|
|ART-03|P2|As a visitor, I can filter by category and tag and see featured and related articles.|
|ART-04|P2|As a visitor, I can search articles.|
|ART-05|P1|As the admin, I can write, categorize, tag, and publish articles in Markdown.|

AC: Only published articles are visible. Reading time is computed, not typed by hand.

### 5.5 Photography Portfolio (PH)

|ID|Pri|Story|
|---|---|---|
|PH-01|P1|As a visitor, I can browse a gallery and albums organized by collection (Bird, Wildlife, Nature, General).|
|PH-02|P1|As a visitor, I can open a photograph page with the image, species (where applicable), camera and lens, capture date, and optional location.|
|PH-03|P1|As a visitor, I can view photos at high resolution with fast, appropriately sized loading.|
|PH-04|P2|As a visitor, I can search or filter photos by species.|
|PH-05|P1|As the admin, I can upload photos and assign collection, album, species, and featured status.|
|PH-06|P1|As the admin, EXIF data is extracted on upload and I can correct it before publishing.|

AC: PH-02 shows location only when the admin has provided it. PH-03 serves responsive sizes, not the full master to every device. Every public image has alt text.

### 5.6 Administration & CMS (ADM)

|ID|Pri|Story|
|---|---|---|
|ADM-01|P1|As the admin, I can sign in securely, and anyone else is denied access to admin functions.|
|ADM-02|P1|As the admin, I see a dashboard summarizing content by status.|
|ADM-03|P1|As the admin, I can move content through Draft, Review, Published, and Archived.|
|ADM-04|P1|As the admin, I can manage a media library of uploaded images.|
|ADM-05|P2|As the admin, I can edit site settings and navigation.|
|ADM-06|P1|As the admin, I can view an audit log of administrative changes.|

AC: ADM-01 denial holds even if someone calls the backend directly, not just through the UI. ADM-06 records who changed what and when.

### 5.7 Cross-cutting (X)

|ID|Pri|Story|
|---|---|---|
|X-01|P1|Public pages are search-engine friendly: per-page title and description, sitemap, and readable server-rendered content.|
|X-02|P1|The site works on phone, tablet, and desktop.|
|X-03|P1|Public pages meet a baseline of accessibility: semantic structure, keyboard navigation, readable contrast, image alt text.|
|X-04|P2|A visitor can search across articles, documentation, projects, and species from one place.|

---

## 6. Content lifecycle

```
Draft  ->  Review  ->  Published  ->  Archived
```

- Content is publicly visible **only** when its status is `Published`.
- Draft, Review, and Archived content, and the media it uses, are never reachable by visitors.

## 7. Quality expectations

- **Security:** non-admins can never read unpublished content or perform admin actions.
- **Performance:** pages feel fast on a typical mobile connection. Specific targets to be set (see open questions).
- **Cost:** stays within free or low-cost tiers for a personal site, with spending limits in place before launch.
- **Maintainability:** adding content never requires editing code.

## 8. Launch scope

- **Launch (P1):** every module delivers its P1 stories, plus cross-cutting X-01 to X-03.
- **Soon after (P2):** filtering, search, doc version history, site settings, cross-site search.
- **Later:** analytics, `EDITOR` role, visitor comments, richer editor.

## 9. Success criteria

- You can publish a new project, article, and photograph without touching code.
- A non-admin cannot see any unpublished item through any public page or query.
- Every module's P1 stories pass their acceptance criteria.
- The site is deployed to a production domain with spending limits configured.

---

## 10. Open questions

- **Sign-in method:** the original tech stack listed Google SSO via Clerk. Confirm it is the intended admin sign-in.
- **Photo location privacy:** for wildlife, should the admin be able to show only a general area (or hide location) per photo?
- **Version history visibility:** is DOC-06 admin-only, or visible to visitors?
- **Review status:** is `Review` an enforced step with its own behavior, or just a label at launch?
- **Performance targets:** set concrete numbers (for example page-load or Lighthouse scores) before Milestone 17.
- **Resume/CV:** one current file, or multiple versions?
- **Content inventory:** what is seeded on day one (projects, articles, photos)? Needed before Milestones 07 to 11.