# Feature Specification: Articles Module

**Feature Branch**: `007-articles-module`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Articles module (roadmap Milestone 11). Visitors can browse a list of articles, open one to read it with its publication date and an estimated reading time, and read Markdown content with syntax-highlighted code snippets and embedded images. Visitors can filter by category and tag and see featured articles and related articles on each article page, where related means sharing a category or tags. Admin can write articles in Markdown with a live preview, set an excerpt and cover image, assign a category and tags, mark articles as featured, and publish using the draft/review/published/archived lifecycle. Reading time is calculated automatically from the content, never typed by hand. Public pages show published articles only. Every admin change is written to the audit log. Uses the shared dark theme and reading typography from the Design System. Depends on: Media Management (for cover and embedded images). Out of scope: article search (handled by the search feature), visitor comments, and a rich-text editor. See docs/Product_Requirements_Light.md (ART-01 to ART-05), docs/Data_Model_and_Schema_Conventions.md (articles, articleCategories, tags), and docs/Design_System.md."

## Clarifications

### Session 2026-12-03

- Q: Which status changes should the admin be allowed to make when publishing or restoring an article? → A: The admin can move directly between any statuses. Review is optional, and archived articles can be republished directly if they meet publication requirements.
- Q: What should happen to the featured articles section when a visitor filters by category or tag? → A: Hide the featured section whenever a filter is active. Matching featured articles still appear in the main list.
- Q: Which description should visitors get as alt text for an image embedded in an article? → A: Use nonblank Markdown alt text first, then fall back to the media library's alt text. A cover image uses the library's alt text.
- Q: How soon should visitors see edits to a published article after the admin saves them? → A: Edits that keep the article Published must appear within 60 seconds. Once an article leaves Published, no subsequent public request may return it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor browses articles and opens one (Priority: P1)

A visitor opens the Articles section and sees published articles, newest first. Each entry shows the title, excerpt, cover image (when set), category, publication date, and estimated reading time. Selecting an entry opens the article at its own readable address, showing the title, publication date, reading time, category, tags, cover image, and full content.

**Why this priority**: PRD ART-01. This is the core public value of the module; without it nothing else is visible.

**Independent Test**: Publish three articles and leave one as a draft. Open the Articles section and confirm only the three published ones appear, newest first, each with date and reading time. Open one and confirm its page shows the same date and reading time and full content. Request the draft's address directly and confirm "not found".

**Acceptance Scenarios**:

1. **Given** published, draft, review, and archived articles exist, **When** a visitor opens the Articles section, **Then** only published articles are listed, newest publication date first.
2. **Given** more published articles than fit on one page, **When** the visitor reaches the end of the list, **Then** they can move to the next set of articles without losing their place or filters.
3. **Given** a published article, **When** the visitor opens it, **Then** the page shows its title, publication date, estimated reading time, category, tags, cover image (if any), and rendered content.
4. **Given** an article that is draft, in review, archived, deleted, or nonexistent, **When** anyone requests its address publicly, **Then** the same "not found" result is shown, revealing nothing about whether it exists.
5. **Given** no published articles exist, **When** a visitor opens the Articles section, **Then** a neutral empty state is shown, never an error.

---

### User Story 2 - Visitor reads Markdown with highlighted code and embedded images (Priority: P1)

The article body is written in Markdown and displays comfortably for long reading: headings, paragraphs, lists, links, quotes, tables, inline code, and code blocks. Code blocks that name a language are syntax-highlighted in the site's single dark code theme. Images embedded in the body appear inline with their alt text and optional caption.

**Why this priority**: PRD ART-02. Technical articles are unreadable without proper code and image rendering.

**Independent Test**: Publish a reference article containing every supported Markdown element, code in at least three languages, and two embedded library images. Open it and confirm every element renders, code is highlighted, long lines scroll inside the code block, and images show with alt text.

**Acceptance Scenarios**:

1. **Given** an article with fenced code blocks in several languages, **When** a visitor reads it, **Then** each block is highlighted in the one dark code theme, and a block with no or unknown language shows as plain monospaced text in the same style.
2. **Given** a code block or table wider than the reading column, **When** displayed, **Then** it scrolls horizontally inside its own container and the page itself never scrolls sideways.
3. **Given** an article body with ready library images, one with Markdown alt text and another without it, **When** a visitor reads it, **Then** each image appears in place without layout shift, using the Markdown alt text for the first image and the library alt text for the second.
4. **Given** an article body containing raw markup or script-like content, **When** displayed, **Then** it is shown as inert text and never executes.

---

### User Story 3 - Admin writes an article in Markdown with live preview and publishes it (Priority: P1)

The admin opens the Articles area of the admin portal, creates an article, and fills in the title, address name, excerpt, category, tags, optional cover image, and Markdown body. A live side-by-side preview shows the body exactly as visitors will see it. The admin can insert images from the media library into the body. The reading time is calculated automatically from the body and shown to the admin, never typed. The admin can move directly between Draft, Review, Published, and Archived.

**Why this priority**: PRD ART-05. Without authoring, there is nothing to publish.

**Independent Test**: As the admin, create a draft with a body of known length, confirm the shown reading time matches the documented rule, insert a library image, confirm the preview updates while typing, publish, and confirm it appears publicly with the computed reading time and the date of publication. Archive it and confirm it disappears from public view.

**Acceptance Scenarios**:

1. **Given** the signed-in admin, **When** they create an article, **Then** it starts as a draft and is not public.
2. **Given** the admin types in the body, **When** they pause, **Then** the preview updates within about one second using the same reading typography, code theme, and image display as the public page.
3. **Given** a body of N words, **When** the article is saved, **Then** its reading time is set automatically from the body using the documented rule, and there is no way to enter or override it by hand.
4. **Given** the admin chooses "insert image", **When** they upload or pick an image from the media library, **Then** a reference to that image is inserted into the body and the preview shows it.
5. **Given** a draft with a title, excerpt, category, and body, **When** the admin publishes it, **Then** it becomes public and its publication date is set to the moment it was first published.
6. **Given** a published article, **When** the admin archives it, **Then** it disappears from all public pages and listings; if it still meets publication requirements, the admin can republish it directly from Archived.
7. **Given** a published article, **When** the admin saves edits without changing its status, **Then** visitors see the edits and recalculated reading time within 60 seconds, and the original publication date is kept.
8. **Given** a signed-out visitor or a signed-in non-admin, **When** they try any admin article operation by any path, **Then** it is refused and nothing changes.
9. **Given** an article with no cover and valid embedded images, **When** the admin previews it in Draft and then publishes it, **Then** the images appear in the private preview and on the published page, with the same alt text.
10. **Given** a published article, **When** the admin tries to save an embed with neither Markdown nor library alt text, **Then** the save is refused and the last valid published article remains unchanged.

---

### User Story 4 - Visitor filters by category and tag (Priority: P2)

From the Articles section a visitor can narrow the list to one category, one tag, or both. Selecting a category or tag on an article page also leads to the filtered list. Filtered views have their own shareable addresses.

**Why this priority**: PRD ART-03. Improves discovery once there are enough articles to need it.

**Independent Test**: Publish articles across two categories and several tags. Filter by a category, then add a tag, and confirm only matching published articles appear. Copy the address, open it in a new window, and confirm the same filtered result.

**Acceptance Scenarios**:

1. **Given** published articles in several categories, **When** the visitor selects a category, **Then** only published articles in that category are listed, newest first.
2. **Given** a selected category, **When** the visitor also selects a tag, **Then** only published articles that match both are listed.
3. **Given** a category or tag used only by unpublished articles, **When** a visitor views the filter options, **Then** it is not offered.
4. **Given** a filtered view, **When** the visitor copies and reopens its address, **Then** the same filter is applied.
5. **Given** a filter with no matching published articles (for example an old shared address), **When** opened, **Then** a neutral empty state with a way to clear filters is shown.

---

### User Story 5 - Visitor sees featured and related articles (Priority: P2)

The unfiltered Articles section highlights featured articles above the main list. Each article page ends with a short list of related published articles, where related means sharing the article's category or at least one of its tags.

**Why this priority**: PRD ART-03. Encourages further reading but is not needed to publish or read articles.

**Independent Test**: Mark two published articles as featured and one draft as featured; confirm only the two published ones appear in the featured area. Open an article that shares tags with some articles and a category with others, and confirm the related list contains only published, matching articles, excludes the current one, and is ordered by the documented rule.

**Acceptance Scenarios**:

1. **Given** featured published articles, **When** a visitor opens the unfiltered Articles section, **Then** up to 3 featured articles are shown prominently, newest first; featured drafts or archived articles never appear.
2. **Given** no featured published articles, **When** the section loads, **Then** the featured area is omitted entirely.
3. **Given** an article page, **When** related articles exist, **Then** up to 3 related published articles are shown, ranked by the number of shared tags plus a shared category, then by newest publication date, never including the current article.
4. **Given** an article with no published article sharing its category or tags, **When** displayed, **Then** the related area is omitted.
5. **Given** a featured section is visible, **When** the visitor applies a category or tag filter, **Then** the featured section is hidden and matching featured articles still appear in the main list.

---

### User Story 6 - Admin manages categories, tags, featured flag, and lifecycle (Priority: P2)

The admin sees every article regardless of status in a list with status badges, and can filter it by status, category, and featured. The admin can create, rename, and delete categories and tags, reorder categories, and mark or unmark articles as featured.

**Why this priority**: PRD ART-03 and ART-05. Needed to organize content as it grows.

**Independent Test**: Create two categories and three tags, assign them to articles, rename one tag and confirm the change everywhere, attempt to delete a category in use and confirm refusal, delete an unused tag, and toggle featured on an article.

**Acceptance Scenarios**:

1. **Given** articles in all statuses, **When** the admin opens the article list, **Then** all articles are shown with text-labeled status badges, featured indicator, category, and last updated date.
2. **Given** a category or tag name, **When** the admin creates it, **Then** it receives a unique address name and becomes available for assignment.
3. **Given** a category or tag assigned to any article (in any status), **When** the admin tries to delete it, **Then** deletion is refused with a message naming how many articles use it.
4. **Given** an unused category or tag, **When** the admin confirms deletion in a dialog naming it, **Then** it is removed.
5. **Given** a never-published article currently in Draft, **When** the admin confirms deletion, **Then** it is removed; **Given** any other article, **When** the admin tries to delete it, **Then** deletion is refused.

---

### User Story 7 - Every admin change is auditable (Priority: P2)

Each successful admin change to articles, categories, and tags is written to the shared audit log, identifying who did it, what action, which item, and which fields changed, without storing article bodies.

**Why this priority**: Constitution Principle I and ADM-06. Required for accountability, but adds no visitor value.

**Independent Test**: Perform a create, edit, publish, feature toggle, archive, category rename, and tag delete. Confirm exactly one matching audit record exists for each, and none contain the article body or excerpt text.

**Acceptance Scenarios**:

1. **Given** the admin performs any successful change in this feature, **When** it completes, **Then** exactly one audit record is written with actor, action, entity type, entity identifier, and changed field names.
2. **Given** a rejected change (validation failure or refused delete), **When** it ends, **Then** no audit record claims a change occurred.

---

### Edge Cases

- No articles, categories, or tags yet: admin lists and forms open ready to fill; the public section shows a neutral empty state.
- An article leaves Published while a visitor has it open: the next public request for it returns "not found"; content already on screen need not disappear.
- An article's address name changes after it was shared: the old address stops working with no redirect; the admin is warned before saving a change to a published article's address.
- A body that is empty, only whitespace, or only code/images: reading time is never below 1 minute.
- A very long body: it renders fully, reading time scales accordingly, and the editor preview stays responsive.
- The body references an image that is not a ready library asset, an external image address, or an image later deleted: it is not displayed as an image; the alt text (if any) is shown instead and the page still loads. Publishing is refused while any embedded image is not a valid library image.
- A selected cover has no library alt text, or an embedded image has neither Markdown nor library alt text: publishing or saving while Published is refused with a message identifying the image; saving a draft is allowed.
- The library's alt text is cleared after publication: the public page omits an image that no longer has alt text, without hiding the rest of the article. An embed with nonblank Markdown alt text remains visible.
- Featured is set on a draft: allowed, but it only appears publicly once published.
- More than 3 featured published articles: the 3 newest are shown in the featured area; all still appear in the main list.
- Featured articles also appear in the main list, even when the featured area is shown; active filters apply to those entries the same way as to other articles.
- An article has no tags: related articles are based on its category only.
- A category or tag is renamed: all articles show the new name; the category's or tag's public filter address changes with its address name, and old filter addresses show the empty state.
- Duplicate address names for articles, categories, or tags: rejected with a clear message and nothing stored.
- Markdown with unsupported or malformed constructs: rendered as plain text where possible; the page never fails to load.
- Two admin sessions edit the same article: last saved change wins; each save is audited.
- A diagram code block: shown as a normal code block (diagram rendering is not part of this feature).
- Browser scripting disabled: article text, images, and code blocks remain readable.

## Requirements *(mandatory)*

### Functional Requirements

**Public visibility**

- **FR-001**: The system MUST show an article to visitors only when its status is Published.
- **FR-002**: The system MUST return the same "not found" result for an article that is draft, in review, archived, deleted, or nonexistent.
- **FR-003**: Public views MUST NOT return unpublished articles, their metadata, bodies, or media references in any view, including lists, filters, featured areas, and related lists. This applies from the first public request after a successful change out of Published. An image independently used in other published content remains visible through that content.
- **FR-004**: Public filter options MUST list only categories and tags used by at least one published article.

**Browsing and reading (visitor)**

- **FR-005**: The Articles section MUST list published articles newest publication date first, in pages of a fixed size (assumed 10), each entry showing title, excerpt, cover image (if any), category, publication date, and reading time.
- **FR-006**: Each article MUST have a stable, human-readable address formed from its unique address name.
- **FR-007**: An article page MUST show the title, publication date, estimated reading time, category, tags, cover image (if any), and rendered body.
- **FR-008**: Dates MUST be shown in a consistent, human-readable format, and reading time as whole minutes (for example "5 min read").

**Markdown rendering**

- **FR-009**: The system MUST render article bodies written in Markdown, supporting at least headings, paragraphs, emphasis, ordered and unordered lists, links, blockquotes, inline code, fenced code blocks, tables, and images.
- **FR-010**: Fenced code blocks that name a language MUST be syntax-highlighted in the one dark code theme used across the site; blocks with no or unsupported language MUST render as plain monospaced text in the same style.
- **FR-011**: Code blocks MUST use the card background, a 1 px border, and the standard corner radius, and MUST scroll horizontally inside the block; tables MUST scroll inside their own container.
- **FR-012**: Inline code and blockquotes MUST follow the Design System styling (inline code with its own subtle background and monospaced font; blockquotes with a left border and muted text).
- **FR-013**: The public page and private admin preview MUST use nonblank Markdown alt text for an embedded image when provided, otherwise the library alt text. A cover image MUST use the library alt text. Embedded images MUST have reserved dimensions to avoid layout shift and show the Markdown caption/title when present.
- **FR-014**: The public view MUST display images only for published articles and only when they refer to ready library images with nonblank alt text under FR-013. If an image does not qualify, the public view MUST omit it and still display the rest of the article. The private admin preview MUST show valid images regardless of article status and flag missing alt text or invalid image references.
- **FR-015**: All Markdown content MUST render inert: raw markup and script-like content MUST never execute, on public pages or in the preview.
- **FR-016**: Reading pages MUST use the Design System reading size and line spacing and cap body line length at roughly 65 to 72 characters.

**Reading time**

- **FR-017**: The system MUST calculate reading time automatically from the article body every time the body is saved, as the word count divided by 200 words per minute, rounded up, with a minimum of 1 minute.
- **FR-018**: The system MUST NOT allow reading time to be entered or overridden by any person or interface.

**Filtering, featured, and related**

- **FR-019**: Visitors MUST be able to filter the list by one category, one tag, or one category and one tag together (matching both), and each filtered view MUST have its own shareable address.
- **FR-020**: Category and tag names shown on article entries and pages MUST link to the corresponding filtered list.
- **FR-021**: The unfiltered Articles section MUST show up to 3 featured published articles, newest first, in a featured area above the main list. The area MUST be hidden when a category or tag filter is active or no featured published articles exist. Featured status MUST NOT exclude an otherwise matching article from the main list.
- **FR-022**: Each article page MUST show up to 3 related published articles that share its category or at least one tag, ranked by number of shared tags plus one for a shared category, ties broken by newest publication date, excluding the current article, and MUST omit the area when none exist.

**Admin: articles**

- **FR-023**: The admin MUST be able to create, edit, and delete articles, each with a title, unique address name, excerpt, at most one category, zero or more tags, optional cover image, Markdown body, featured flag, and status. An article MUST have a category to be published.
- **FR-024**: The system MUST propose an address name from the title, allow the admin to edit it, and reject a duplicate with a clear message and no change.
- **FR-025**: A new article MUST start in Draft. The admin MUST be able to move directly between Draft, Review, Published, and Archived without an intermediate status. Any move to Published MUST meet the publication requirements; all other statuses are private.
- **FR-026**: Publishing or saving changes while an article is Published MUST be refused with a clear message unless it has a title, excerpt, category, and nonblank body, and each embedded image and the cover (if set) refer to ready library images with nonblank alt text under FR-013. A rejected save MUST leave the previously published article unchanged. Saving an incomplete draft MUST be allowed.
- **FR-027**: The publication date MUST be set when an article is first published and MUST NOT change on later edits, archiving, or republishing.
- **FR-028**: Edits saved without changing the Published status MUST be visible in affected public views within 60 seconds of a successful save. The editor MUST tell the admin that saving publishes the edits without a separate publish action.
- **FR-029**: The admin MUST see all articles regardless of status, with text-labeled status badges, featured indicator, category, and last updated date, filterable by status, category, and featured.
- **FR-030**: The admin MUST be able to mark and unmark any article as featured.
- **FR-031**: Deleting an article MUST be refused unless its current status is Draft and it has never been published (archiving is the alternative); permitted deletion MUST require a confirmation dialog naming the article.
- **FR-032**: The system MUST warn the admin before saving a change to a published article's address name that the old address will stop working.
- **FR-033**: The excerpt MUST be plain text with a documented maximum length (assumed 300 characters).

**Admin: editor and media**

- **FR-034**: The editor MUST provide a plain-text Markdown area and a live preview side by side on large screens, and stacked or switchable with keyboard-operable controls on small screens.
- **FR-035**: The preview MUST update without a page reload within about one second of a typing pause, using the same reading typography, code theme, and image display as the public page, and MUST show the computed reading time.
- **FR-036**: The admin MUST be able to set or clear the cover image and insert images into the body using the shared "upload or choose from library" capability from Media Management, without any separate upload mechanism.
- **FR-037**: The system MUST register the cover image and every embedded image as usages of their media assets so the media library shows where they are used and blocks their deletion.
- **FR-038**: The editor MUST warn before navigating away with unsaved changes.
- **FR-039**: The feature MUST NOT provide a rich-text (WYSIWYG) editor.

**Admin: categories and tags**

- **FR-040**: The admin MUST be able to create, rename, and delete categories (each with a name, unique address name, and position) and reorder them; public category filters MUST follow that order.
- **FR-041**: The admin MUST be able to create, rename, and delete tags (each with a name and unique address name); tags MUST be shown in alphabetical order.
- **FR-042**: The admin MUST be able to create a new tag while editing an article.
- **FR-043**: Deleting a category or tag assigned to any article in any status MUST be refused with a message stating how many articles use it; permitted deletion MUST require a confirmation dialog naming the item.

**Audit and security**

- **FR-044**: The system MUST write exactly one audit record for every successful admin create, edit, status change, feature toggle, delete, and reorder of articles, categories, and tags, identifying the actor, action, entity type and identifier, and changed field names.
- **FR-045**: Audit records MUST NOT contain article bodies or excerpts, and rejected actions MUST NOT produce a record claiming a change.
- **FR-046**: Every admin operation, and reading any unpublished article, MUST be denied to signed-out and non-admin identities, enforced at the system level independent of the interface.
- **FR-047**: The system MUST validate input and reject invalid values with a clear message and no stored change, including missing required fields, over-limit text, and duplicate address names.

**Design and accessibility**

- **FR-048**: All public and admin article pages MUST use the shared dark theme and Design System tokens and fonts.
- **FR-049**: Public article pages MUST be fully keyboard operable with visible focus, meet WCAG AA text contrast, provide alt text for every image, never rely on color alone, and be readable from 320 px wide upward.
- **FR-050**: Public article pages MUST provide a page title and description (from the article title and excerpt) for sharing and search engines.

### Key Entities

- **Article**: One published-or-not piece of writing. Has a title, unique address name, excerpt, Markdown body, at most one category (required to publish), zero or more tags, optional cover image, featured flag, automatically computed reading time, status (draft, review, published, archived), first publication date, and updated date.
- **Article Category**: A named grouping with a unique address name and a position; every published article belongs to exactly one.
- **Tag**: A named label with a unique address name; an article may have many tags and a tag may label many articles.
- **Related articles**: Not stored; derived when an article is shown from shared category and tags among published articles.
- **Media Asset (existing)**: An image from the media library used as a cover or embedded image; its usage by articles is registered through the shared mechanism.
- **Audit record (existing)**: The shared record of administrative changes that this feature writes to.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of tested cases the public listing, filters, featured area, and related lists contain only published articles, and every non-published or nonexistent article address returns an indistinguishable "not found".
- **SC-002**: A visitor can open any article visible on the current list page in one selection, and can navigate the full list without missing or repeating entries in a test collection that spans at least four pages and does not change during the test.
- **SC-003**: For a reference article containing every supported Markdown element, 100% of elements render correctly, including highlighted code in at least three languages and at least two embedded images with alt text.
- **SC-004**: In 100% of tested bodies, the displayed reading time equals the documented rule (words / 200, rounded up, minimum 1), and in 0% of cases can a person set it by hand.
- **SC-005**: In 100% of tested filter combinations, the main list contains exactly the published articles matching the chosen category and/or tag across its pages, the featured area is hidden, and reopening a copied filter address gives the same result.
- **SC-006**: In 100% of tested cases the related list contains only published articles sharing the category or a tag, excludes the current article, holds at most 3 items, and follows the documented ranking.
- **SC-007**: In a visual comparison of admin preview and public page for the same content, 100% of tested articles look identical in typography, line length, code theme, and image display.
- **SC-008**: The admin can write, categorize, tag, add a cover image, and publish a new article in under 10 minutes entirely through the admin pages, with no code changes or redeployments.
- **SC-009**: The preview reflects a typing pause within 1 second; saved edits that keep the article Published appear in affected public views within 60 seconds. After a successful change out of Published, the very next public request to each affected view no longer returns the article or its references.
- **SC-010**: On a typical broadband connection an article page's text is readable and usable within 3 seconds, with no layout shift from images or code highlighting.
- **SC-011**: 100% of successful admin changes in this feature have exactly one matching audit record, and 0% of audit records contain article bodies or excerpts.
- **SC-012**: 100% of attempts by signed-out or non-admin identities to perform admin operations or read unpublished articles are denied.
- **SC-013**: Invalid input (missing required fields, duplicate address name, over-limit excerpt, publishing or saving a published article with an invalid image or no applicable alt text, deleting an article that is not a never-published draft or deleting an in-use category or tag) is rejected with a clear message and no stored change in 100% of tested cases.
- **SC-014**: All public article pages pass a baseline accessibility review: keyboard operable, visible focus, WCAG AA contrast, alt text on every image, and no page-level horizontal scrolling from 320 px wide upward; body line length is about 65 to 72 characters on large screens.

## Assumptions

- The platform admin sign-in and admin shell (feature 001), the shared audit log, and Media Management (feature 004, including the "upload or choose from library" capability, usage registration, and alt-text check) are in place and reused; there is a single owner-administrator.
- The "Product_Requirements_Light.md", "Data_Model_and_Schema_Conventions.md", and "Design_System.md" references correspond to the existing `docs/Product Requirements.md`, `docs/Data Model and Schema Conventions.md` (section 5.4), and `docs/Design System.md` (sections 5.2 and 9.1).
- "Review" is a non-public status label like draft; with one admin, no approval workflow is needed (consistent with features 002 to 006).
- Reading time uses 200 words per minute over all words in the body, including code, rounded up with a 1-minute minimum; it is recomputed on every save.
- An incomplete draft can be saved without a category; a published article has exactly one. Tags are optional. Categories and tags have no status of their own and are public only through published articles.
- The publication date is set once on first publish; edits and republishing after archiving keep it. An "updated" date is shown only to the admin.
- Embedded and cover images must come from the media library; external image addresses are not displayed, so public pages receive image addresses only through published content.
- Editing a published article goes live on save; there is no separate working copy or version history for articles.
- Diagram rendering, table of contents, and series/multi-part articles are not part of this feature.
- Article search is delivered by the Search feature (Milestone 13), which also adds the article's searchable text; visitor comments, a rich-text editor, redirects after address changes, and RSS feeds are out of scope.
