# Feature Specification: Project Showcase

**Feature Branch**: `003-project-showcase`

**Created**: 2026-11-15

**Status**: Draft

**Input**: User description: "Project Showcase module (roadmap Milestone 08). Visitors can browse a list of projects and open a detail page for each showing the description, objectives, features, technology stack, architecture overview, development stage (planned, in progress, released, archived), release information, screenshots and diagrams, and links to the GitHub repository and live application. Visitors can filter the list by category and by technology. Admin can create, edit, order, feature, and publish projects, manage categories and technologies, attach and order images from the media library, and choose a cover image, using the draft/review/published/archived lifecycle. Public pages show published projects only and never expose unpublished projects or their images. Every admin change is written to the audit log. Uses the shared dark theme, with screenshots displayed per the photography rules (no frames or overlays). Project descriptions and architecture sections are authored in Markdown. Depends on: Media Management. Out of scope: search (handled by the search feature) and documentation spaces linked to a project beyond storing the optional link. See docs/Product_Requirements_Light.md (PJ-01 to PJ-05), docs/Data_Model_and_Schema_Conventions.md (projects, projectImages, projectCategories, projectTechnologies), and docs/Design_System.md."

## Clarifications

### Session 2026-11-15

- Q: Should each project have a stored, optional link field for its future documentation space, even though the Documentation module doesn't exist yet? → A: Add a simple optional field now (a plain external URL, not a reference to a `documentationSpaces` record), shown on the detail page like the repo/live links.
- Q: When a visitor filters projects by technology, can they select more than one technology at once? → A: Yes, multiple technologies with match-any logic (a project shows if it has at least one of the selected technologies).
- Q: What should the maximum number of images (screenshots + diagrams combined) be that an admin can attach to a single project? → A: 20 images per project.

### Session 2026-12-04

- Q: What should happen if the admin tries to clear the alt text of an image used by a published project? → A: Reject the edit while any published project uses the image.
- Q: When a projects link contains both valid and invalid filters, which filters should still apply? → A: Apply the valid filters; show the unfiltered list only if none remain.
- Q: What should the admin be able to preview before publishing a draft project? → A: Preview the rendered Markdown fields in the edit form; no full-page draft preview.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor browses the project list (Priority: P1)

A visitor opens the projects page and sees every published project as a card or row: title, short summary, development stage, category, a few technologies, and the cover image when one is set. Featured projects are called out so the strongest work is seen first. Selecting a project opens its detail page.

**Why this priority**: PRD PJ-01. This is the entry point to the showcase and the smallest slice that already shows visitors what the owner has built.

**Independent Test**: Publish two projects (one featured) plus one draft, one in review, and one archived project. As an anonymous visitor, open the projects page and confirm only the two published projects appear, featured first, in the admin-defined order, each linking to its own detail page.

**Acceptance Scenarios**:

1. **Given** published projects exist, **When** a visitor opens the projects page, **Then** each is listed with title, summary, stage, category, and technologies, and selecting one opens its detail page.
2. **Given** some published projects are marked featured, **When** the list is shown, **Then** featured projects are visibly identified and appear before non-featured ones; within each group the admin-defined order is followed.
3. **Given** a published project has a cover image, **When** it appears in the list, **Then** the cover is shown at its original aspect ratio directly on the page background with no frame, border, shadow, or colored overlay; a project without a cover shows a neutral placeholder or none, never a broken image.
4. **Given** projects in draft, review, or archived status, **When** a visitor opens the projects page, **Then** none of them, nor their images, appear.
5. **Given** no project is published, **When** a visitor opens the projects page, **Then** a neutral "no projects published yet" state is shown, never an error.

---

### User Story 2 - Visitor reads a project's detail page (Priority: P1)

A visitor opens a project and reads everything about it: description, objectives, a list of features, technology stack, architecture overview, development stage, release information, screenshots and diagrams, and links to the GitHub repository and the live application. Each project has a stable, readable address that can be shared.

**Why this priority**: PRD PJ-02 and PJ-03. This is the substance of the showcase and the reason visitors browse the list.

**Independent Test**: Publish a project with every field filled in, open its address as an anonymous visitor, and confirm each section, image, and link is shown. Then publish a second project with only required fields and confirm absent sections are omitted cleanly.

**Acceptance Scenarios**:

1. **Given** a published project, **When** a visitor opens its detail page, **Then** the title, summary, description, stage, category, and technology stack are shown, and the description is rendered as formatted text (headings, lists, links, emphasis, code) with no raw markup visible.
2. **Given** a project with objectives, features, architecture overview, and release information, **When** the detail page is shown, **Then** each appears under its own heading; the objectives and architecture overview are rendered as formatted text and the features as a list.
3. **Given** a project that lacks objectives, architecture overview, release information, features, images, or links, **When** the detail page is shown, **Then** each missing section or link is omitted entirely, with no empty heading, label, or broken control.
4. **Given** a project with a repository link and a live-application link, **When** a visitor follows either, **Then** it opens the external destination without passing originating-page information to that site; a project with only one of them shows only that one.
5. **Given** a project with screenshots and diagrams, **When** the detail page is shown, **Then** they appear in the admin-defined order, each with its caption (when provided) in muted text below it, at original aspect ratio with no frames, borders, shadows, or colored overlays, and screenshots are distinguishable from diagrams.
6. **Given** a visitor requests the address of a project that is draft, in review, archived, deleted, or does not exist, **When** the page loads, **Then** they get the same "not found" result in every case, revealing nothing about whether the project exists.
7. **Given** a project's development stage is planned, in progress, released, or archived, **When** its stage is shown, **Then** it is labelled in words (never by color alone) and is clearly separate from the project's publishing status, which visitors never see.
8. **Given** a project's text contains markup or script-like content, **When** it is displayed, **Then** it is rendered inert and never executed.

---

### User Story 3 - Admin creates, edits, and publishes projects (Priority: P1)

The signed-in admin creates a project with its title, summary, description, optional objectives, features, optional architecture overview, optional repository and live links, development stage, optional release information, category, and technologies. They preview the rendered Markdown fields in the form, save the project as a draft, manage its publishing status, and see published changes appear on the public site without any code change.

**Why this priority**: PRD PJ-05. Without admin authoring, the public pages have no content source, so this is co-equal with the public stories.

**Independent Test**: Sign in as admin, create a project, confirm it is a draft that visitors cannot see, publish it, confirm it appears publicly, edit it, confirm the edit appears, archive it, and confirm it disappears publicly but stays in the admin list. Confirm an audit record exists for each change.

**Acceptance Scenarios**:

1. **Given** the admin is signed in, **When** they create a project, **Then** it starts as a draft, is placed last in the project order, is not featured, and is not visible publicly.
2. **Given** the admin submits a project missing a required field (title, summary, description, category, or stage), **When** they save, **Then** the save is rejected with a field-level message for each problem and nothing is stored.
3. **Given** a project title, **When** the project is first saved, **Then** a readable address is generated from the title and shown to the admin; the admin can edit it, and an address already used by another project is rejected with a clear message.
4. **Given** a project already has a published address, **When** the admin changes the title, **Then** the address does not change on its own.
5. **Given** a draft project, **When** the admin sets it to published, **Then** the public pages show it and the first-publication time is recorded and retained if it is later archived.
6. **Given** a published project, **When** the admin edits and saves it, **Then** the edit is visible publicly right away (published content is edited live; there is no separate draft copy).
7. **Given** a repository or live-application link that is not a valid secure web address, **When** the admin saves, **Then** the save is rejected with a clear message.
8. **Given** a project that is or ever was published, **When** the admin removes it, **Then** it is archived (hidden publicly, still listed in admin and restorable), not permanently deleted.
9. **Given** a project that is still a draft and was never published, **When** the admin deletes it, **Then** it is permanently removed, together with its image attachments, after an explicit confirmation; the underlying media assets are not deleted.
10. **Given** a non-admin or signed-out user, **When** they attempt to read or change project data through the admin area, **Then** access is denied by the system itself, not merely hidden in the interface.
11. **Given** the admin is entering Markdown in the project form, **When** they edit the description, objectives, or architecture overview, **Then** the form previews the formatted field without saving or publishing the project.

---

### User Story 4 - Admin attaches, orders, and captions project images (Priority: P1)

From a project's edit page, the admin attaches images chosen from the media library, marks each as a screenshot or a diagram, adds an optional caption, reorders them, removes them, and chooses one attached image as the project's cover.

**Why this priority**: PRD PJ-03 and PJ-05. Screenshots and diagrams are central to showing a project; this depends on Media Management being available but is otherwise independent of filtering and ordering.

**Independent Test**: Attach three images to a project, mark one as a diagram, reorder them, set a cover, publish, and confirm the public page shows them in the saved order with the correct captions and the chosen cover on the list. Switch the project to draft and confirm none of its images are reachable publicly.

**Acceptance Scenarios**:

1. **Given** images exist in the media library, **When** the admin opens the image picker on a project, **Then** they can select one or more existing images and attach them; attaching the same image twice to one project is prevented.
2. **Given** attached images, **When** the admin marks each as screenshot or diagram, edits captions, or moves an image up or down, **Then** the changes are saved and the public page reflects the exact saved order and captions.
3. **Given** several attached images, **When** the admin chooses one as the cover, **Then** it is used as the project's cover on the list and detail pages; only an image attached to that project can be chosen.
4. **Given** the cover image is detached from the project, **When** the admin saves, **Then** the project has no cover (the admin is told) rather than a dangling reference.
5. **Given** an attached image has no alt text, **When** the admin tries to publish the project (or attach that image to an already-published project), **Then** the action is rejected with a message naming the images that need alt text; alt text is never invented on the visitor's behalf.
6. **Given** a project that is draft, in review, or archived, **When** anyone other than the admin requests it or any of its images, **Then** no image address or image data for it is returned or reachable through public pages.
7. **Given** an image is attached to a project, **When** the admin views that image's usage in the media library, **Then** the project is listed as a place it is used, and the image cannot be deleted while attached.

---

### User Story 5 - Visitor filters projects by category and technology (Priority: P2)

On the projects page, a visitor narrows the list by choosing a category, one or more technologies, or both, and can clear the filters to see everything again. The chosen filters are reflected in the page address so a filtered view can be shared or reloaded.

**Why this priority**: PRD PJ-04 (P2). The list is useful without filtering; filtering improves it as the project count grows.

**Independent Test**: Publish projects across two categories and several technologies. Apply a category filter, then a technology filter, then both, and confirm results match exactly; reload the page and confirm the filter persists; clear and confirm the full list returns.

**Acceptance Scenarios**:

1. **Given** published projects in several categories, **When** a visitor selects a category, **Then** only published projects in that category are listed.
2. **Given** published projects using various technologies, **When** a visitor selects one technology, **Then** only published projects that use that technology are listed.
3. **Given** a visitor selects several technologies at once, **When** the list is shown, **Then** every published project that uses at least one of the selected technologies is listed (match-any).
4. **Given** a category and one or more technologies are selected together, **When** the list is shown, **Then** only projects matching the category AND at least one of the selected technologies are listed.
5. **Given** a filter combination that matches nothing, **When** the list is shown, **Then** a clear "no matching projects" message with a way to clear the filters is shown.
6. **Given** the filter controls, **When** they are displayed, **Then** they offer only categories and technologies used by at least one published project, so they never reveal names that exist only on unpublished projects.
7. **Given** a filtered address, **When** a visitor loads it, **Then** valid filters are restored, invalid values are ignored individually, and the unfiltered list is shown only if no valid filters remain.

---

### User Story 6 - Admin manages categories and technologies (Priority: P2)

The admin maintains the lists of project categories and technologies used to classify projects: create, rename, reorder categories, and create, rename technologies. A category or technology that is still used by any project cannot be deleted, so no project is ever left pointing at something missing.

**Why this priority**: Required for classification and filtering (PJ-04), but projects can be authored with a small seeded or minimal set first, so it ranks after the core flows.

**Independent Test**: Create a category and a technology, assign them to a project, rename each and confirm the public page and filters show the new name, try to delete each while in use and confirm refusal, then delete an unused one and confirm it is gone.

**Acceptance Scenarios**:

1. **Given** the admin is signed in, **When** they open category management, **Then** they can create, rename, reorder, and delete categories; **and** in technology management they can create, rename, and delete technologies.
2. **Given** a new category or technology, **When** it is saved, **Then** it gets a readable address-safe identifier that is unique within its type; a duplicate name or identifier is rejected with a clear message.
3. **Given** a category or technology is assigned to any project (in any status), **When** the admin tries to delete it, **Then** the deletion is refused with a message saying it is in use.
4. **Given** a category or technology that is unused, **When** the admin deletes it after explicit confirmation, **Then** it is removed.
5. **Given** a category or technology is renamed, **When** a visitor views a project that uses it, **Then** the new name is shown everywhere, since projects reference it rather than copy it.
6. **Given** categories have an admin-defined order, **When** filter controls are shown to visitors, **Then** categories appear in that order and technologies appear alphabetically.

---

### User Story 7 - Admin orders and features projects (Priority: P2)

The admin controls the order in which projects appear and which projects are featured. They move a project up or down in the order and toggle its featured flag from the admin list, with the public list following the saved choices.

**Why this priority**: Curates the showcase but is not required for the basic browse/read flows.

**Independent Test**: With four published projects, reorder two and feature one in the admin list, then confirm the public list shows the featured project first and the others in the new order, including after a reload.

**Acceptance Scenarios**:

1. **Given** several projects, **When** the admin moves one up or down, **Then** the new order is saved and the public list reflects it.
2. **Given** the admin toggles featured on a project, **When** the change is saved, **Then** the public list shows it as featured and ahead of non-featured projects.
3. **Given** two projects share the same order position, **When** the list is shown, **Then** they are ordered consistently (for example by creation time) so the page does not change between loads.
4. **Given** the admin project list, **When** it is displayed, **Then** it shows every project regardless of publishing status, with status, stage, and featured state clearly labelled and filterable by status.

---

### User Story 8 - Every admin change is auditable (Priority: P2)

The owner can later review what was changed in the showcase, when, and by whom. Every create, edit, reorder, feature toggle, status change, archive, delete, image attach/detach/reorder/cover change, and category/technology change produces an audit record naming the action, the entity, and the fields changed, without storing full content.

**Why this priority**: A non-negotiable project rule (every administrative change is audited); cross-cutting, so it ranks after the primary content stories.

**Independent Test**: Perform one of each admin action in this module, then inspect the audit log and confirm one record per action with the correct action, entity, actor, and changed field names, and no description or caption text inside the records.

**Acceptance Scenarios**:

1. **Given** the admin performs any successful create, edit, reorder, feature toggle, status change, archive, delete, image attach, image detach, image reorder, caption edit, cover change, or category/technology change, **When** the action completes, **Then** exactly one audit record is written identifying actor, action, entity type, entity identifier, and names of the fields changed.
2. **Given** an action that is rejected (validation failure, in-use deletion, or not authorized), **When** it fails, **Then** no content change is stored and no audit record claims a change occurred.
3. **Given** an audit record, **When** it is inspected, **Then** it contains no description, objectives, architecture, caption, or other content bodies.

---

### Edge Cases

- No projects, categories, or technologies exist yet: the admin list and forms open ready to fill (a project cannot be saved until a category exists, and the form tells the admin so); the public page shows a neutral empty state, never an error.
- A project is moved back to draft or archived while a visitor has its page open: the next load shows "not found"; its images stop being reachable publicly.
- A cover image or attached image is deleted from the media library while attached: prevented, because attached images cannot be deleted (see Story 4, scenario 7).
- A project has many images (up to its 20-image limit): all display in order without breaking layout; an upper limit of 20 images is enforced and over-limit attaches are rejected clearly.
- A published project uses a category or technology: renaming flows through; deletion is blocked.
- Project titles that produce the same address: the second is rejected until the admin changes the address; no silent suffixing that could change an already-shared address.
- Very long description, architecture text, caption, or feature item: accepted up to documented limits and displayed without breaking layout; over-limit input is rejected with a clear message.
- A project in the "archived" development stage versus the "archived" publishing status: the stage is a descriptive label that visitors can see and that does not hide the project; only the publishing status controls visibility.
- Two admin sessions edit the same project: the last saved change wins and each is audited.
- The admin loses their session mid-edit: the save is rejected as unauthorized and the unsaved input is not silently lost from the form.
- A filter in the address refers to a category or technology that no longer exists or has no published projects: only that value is ignored; all valid values still apply.
- Visitors on small screens or using only a keyboard or screen reader: list, filters, detail sections, and images are readable and operable; every image has alt text.
- An image's alt text is edited in the media library after the project is published: a non-blank replacement is allowed; clearing the text is rejected with an explanation, leaving the existing alt text unchanged.

## Requirements *(mandatory)*

### Functional Requirements

**Public pages**

- **FR-001**: The system MUST provide a public projects list page and a public detail page for each project, viewable without signing in.
- **FR-002**: Public pages MUST show only projects whose status is "published". Projects in draft, review, or archived status MUST NOT appear anywhere on public pages, in page metadata, in filter options, or in any publicly reachable data.
- **FR-003**: The list MUST show, for each published project, its title, summary, development stage, category, technologies, featured indication, and cover image (when set), and MUST link to the project's detail page.
- **FR-004**: The list MUST place featured projects before non-featured ones; within each group projects MUST follow the admin-defined order, with a stable, consistent tie-break for equal positions.
- **FR-005**: Each project MUST have a unique, readable, stable address. A request for an address that is unpublished, deleted, or unknown MUST return an identical "not found" result.
- **FR-006**: The detail page MUST show title, summary, description, development stage, category, and technology stack, plus objectives, features, architecture overview, release information, images, repository link, live-application link, and documentation link whenever provided; any absent section or link MUST be omitted entirely with no empty heading or placeholder.
- **FR-007**: Description, objectives, and architecture overview MUST be authored and stored as Markdown and rendered on public pages as formatted text; any embedded markup or script MUST be rendered inert.
- **FR-008**: Development stage MUST be one of planned, in progress, released, or archived, MUST be displayed as a text label (color never the only signal), and MUST be distinct from, and never confused with, the publishing status.
- **FR-009**: Repository, live-application, and documentation links MUST open their destination without leaking the originating page to that site and MUST be shown only when present.
- **FR-010**: Screenshots and diagrams MUST be displayed in the admin-defined order, with the optional caption below each image in muted text, and screenshots MUST be distinguishable from diagrams. Images MUST be displayed per the Design System photography rules: directly on the page background, original aspect ratio, no frames, borders, shadows, rounded corners beyond the documented minimum, or colored overlays, with neutral placeholders while loading.
- **FR-011**: Every image shown on a public page MUST have alt text.
- **FR-012**: The list page MUST let visitors filter by category, by one or more technologies (matching a project if it has at least one of the selected technologies), or by both together (matching both the category AND at least one selected technology when combined), and MUST let them clear filters. The active filters MUST be reflected in the page address so a filtered view can be shared and reloaded. Each unknown or invalid value, including one absent from the published filter options, MUST be ignored individually. The unfiltered list is shown only if no valid filters remain.
- **FR-013**: Filter options MUST include only categories and technologies used by at least one published project; categories MUST appear in admin-defined order and technologies alphabetically.
- **FR-014**: Empty states (no published projects, no filter matches) MUST be neutral, explanatory, and never present as errors.
- **FR-015**: Public pages MUST use the single shared dark theme and documented design tokens, meet baseline accessibility (semantic structure, keyboard operability, visible focus, sufficient contrast, responsive layout, color never the only signal), and respect reduced-motion preferences.
- **FR-016**: Public pages MUST provide appropriate page titles and descriptions for search and sharing, built from published content only, and published projects MUST be included in the site's generated list of public pages.

**Admin: projects**

- **FR-017**: The system MUST provide admin pages, reachable from the existing admin navigation, to list, create, edit, and manage the status of projects, and to manage categories and technologies. Admin pages MUST NOT be indexable by search engines.
- **FR-018**: A project MUST support: title, readable address, summary, description (Markdown), optional objectives (Markdown), an ordered list of features, optional architecture overview (Markdown), optional repository link, optional live-application link, optional documentation link, development stage, optional release information, exactly one category, zero or more technologies, optional cover image, featured flag, admin-defined order, and publishing status.
- **FR-019**: The admin MUST be able to move a project to any of draft, review, published, or archived without code changes; "review" is a selectable non-public label equivalent to draft for visibility.
- **FR-020**: New projects MUST start as draft, not featured, and placed last in the order. The readable address MUST be proposed from the title at creation, be editable by the admin, be unique among projects, and not change automatically when the title is later edited.
- **FR-021**: The first time a project becomes published, the system MUST record its publication time and retain it if the project is later archived.
- **FR-022**: Editing a published project MUST update the public view directly; there is no separate pending copy at launch.
- **FR-023**: Removing a project that is or ever was published MUST archive it (soft delete: hidden publicly, visible and restorable in admin). Permanent deletion MUST be allowed only for projects that are still drafts and have never been published, MUST require explicit confirmation, and MUST remove the project's image attachments without deleting the underlying media assets.
- **FR-024**: The admin MUST be able to reorder projects and toggle featured status from the admin list; the admin list MUST show every project regardless of status with status, stage, and featured state labelled, and MUST allow filtering by status.
- **FR-025**: The system MUST validate all admin input and reject invalid saves with field-level messages, storing nothing: required fields (title, address, summary, description, stage, category) present; text lengths and feature count within documented limits; address in lowercase hyphenated form and unique; repository, live-application, and documentation links valid secure web addresses; category and every technology existing.

**Admin: images**

- **FR-026**: The admin MUST be able to attach existing media-library images to a project, mark each as screenshot or diagram, add an optional caption, reorder them, and detach them. The same image MUST NOT be attached to the same project twice, and the number of attached images per project MUST NOT exceed 20.
- **FR-027**: The admin MUST be able to choose one attached image as the project's cover; a cover MUST always be one of the project's attached images, and detaching the cover image MUST clear the cover and inform the admin.
- **FR-028**: An image without alt text MUST NOT be attachable to a published project, and a project with any attached image lacking alt text MUST NOT be publishable; the rejection MUST name the images that need alt text. The media library MUST reject edits that would leave an image's alt text empty or whitespace-only while any published project uses it.
- **FR-029**: Image attachments MUST inherit the visibility of their project: image addresses and data for a project MUST be returned to visitors only when the project is published, and never for draft, review, or archived projects.
- **FR-030**: Attached images MUST be reported as "in use" by this project to the media library so that an attached image cannot be deleted, and detaching MUST release it.

**Admin: categories and technologies**

- **FR-031**: The admin MUST be able to create, rename, reorder, and delete project categories, and create, rename, and delete project technologies; each has a unique name and a unique, readable address-safe identifier within its type.
- **FR-032**: A category or technology that is assigned to any project in any status MUST NOT be deletable; the refusal MUST explain why. Deleting an unused one MUST require explicit confirmation.
- **FR-033**: Renaming a category or technology MUST be reflected everywhere it is displayed, without editing each project.

**Security and audit**

- **FR-034**: Every admin read and write operation in this module MUST be authorized by the system's backend itself using the verified admin identity; hiding links or pages in the interface MUST NOT be the only protection. Non-admin and signed-out requests MUST be denied.
- **FR-035**: Requests that serve visitors MUST be kept distinct from requests that serve the admin so that unpublished projects, their images, and their category or technology associations cannot be obtained through the public path.
- **FR-036**: Every successful admin create, edit, reorder, feature toggle, status change, archive, delete, image attach, image detach, image reorder, caption edit, cover change, and category or technology create, rename, reorder, or delete in this module MUST write exactly one audit record containing actor, action, entity type, entity identifier, and the names of changed fields, and MUST NOT include description, objectives, architecture, caption, or other content bodies.
- **FR-037**: A rejected operation (validation failure, in-use deletion, missing alt text, or authorization failure) MUST NOT change stored content and MUST NOT produce an audit record implying a change occurred.

**Scope boundaries**

- **FR-038**: This feature MUST NOT include site-wide or project search (handled by the search feature) or documentation spaces for a project. A project MAY store and show a plain optional documentation link (a web address, not a reference to a documentation space record); the full documentation space itself, and converting this field into a structured reference, is the responsibility of the later Documentation module and MUST NOT be built here.
- **FR-039**: This feature MUST NOT build its own upload mechanism; all images come from the existing media library.
- **FR-040**: The project form MUST preview formatted description, objectives, and architecture overview Markdown without requiring a save or publish. A full-page draft preview is out of scope.

### Key Entities

- **Project**: One showcased piece of work. Title, readable address, summary, description, optional objectives, ordered features, optional architecture overview, optional repository, live-application, and documentation links, development stage, optional release information, one category, a set of technologies, optional cover image, featured flag, order position, publishing status, first-published time, last-updated time.
- **Project image**: A link between a project and a media-library image. Kind (screenshot or diagram), optional caption, order position. Exists only as part of its project and inherits its visibility.
- **Project category**: A named classification of projects (for example "Web application" or "Library"). Name, readable identifier, order position. Every project has exactly one.
- **Project technology**: A named technology a project uses (for example a language, framework, or service). Name and readable identifier. A project can have many; filtering and display use these.
- **Media asset** (existing shared record, from Media Management): The stored image and its alt text; referenced, not owned, by this feature.
- **Audit record** (existing shared record): One entry per admin change, identifying actor, action, entity, and changed field names only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can go from the site's projects page to reading any published project's full details, including its images and links, in 2 or fewer page views and without signing in.
- **SC-002**: In testing with a mix of draft, review, published, and archived projects (each with images), 100% of non-published projects and their images are absent from every public page, filter option, and publicly reachable response, and requests for their addresses return an identical "not found" result.
- **SC-003**: A visitor can narrow the list to the projects matching a chosen category and/or technology in 2 or fewer interactions, and 100% of tested filter combinations return exactly the matching published projects.
- **SC-004**: The admin can create, fill in, attach images to, and publish a new project in under 10 minutes, and a published edit is visible to visitors within 1 minute of saving.
- **SC-005**: The admin can update any project content, image, order, category, technology, or status entirely through the admin pages, with zero code changes or redeployments required.
- **SC-006**: 100% of successful admin changes in this module have a matching audit record, and 0% of audit records contain description, objectives, architecture, caption, or other content bodies.
- **SC-007**: 100% of admin operations attempted by a signed-out or non-admin identity are denied, verified at the system level independent of the interface.
- **SC-008**: Reordering projects or images, and featuring projects, in the admin area is reflected in the same order on public pages in 100% of tested cases, including items with equal order position.
- **SC-009**: Invalid input (missing required fields, duplicate address, invalid or insecure links, over-limit text or image count, missing alt text on an image being published, in-use category or technology deletion) is rejected with a clear message in 100% of tested cases, with no data stored.
- **SC-010**: All public project pages pass a baseline accessibility review: fully keyboard operable, visible focus, text contrast at least WCAG AA, every image has alt text, and readable on screens from 320 px wide upward without horizontal scrolling.
- **SC-011**: In a visual review of the list and detail pages, 100% of displayed screenshots and diagrams appear at original aspect ratio with no frame, border, shadow, or colored overlay.

## Assumptions

- The platform admin sign-in and admin shell (feature 001) and the shared audit log are in place and reused; a single owner-administrator exists, and this feature adds navigation entries and pages to the existing admin area.
- Media Management (roadmap Milestone 06) is delivered first: it provides the media library, image alt text, usage reporting, and the rule that attached images cannot be deleted. This feature consumes it and does not add upload capability.
- The "Product_Requirements_Light.md" and "Data_Model_and_Schema_Conventions.md" references in the request correspond to the existing `docs/Product Requirements.md` and `docs/Data Model and Schema Conventions.md`; `docs/Design System.md` is the design reference (photography rules in its section 8).
- "Review" is a selectable status label treated as non-public, like draft; there is only one admin, so no approval workflow is needed (consistent with feature 002).
- Each project belongs to exactly one category and can have any number of technologies, as defined in the data model.
- When a category and one or more technologies are chosen together, a project must match the category AND at least one of the selected technologies (match-any across technologies, AND against category).
- Categories and technologies are plain reference lists with no publishing status of their own; they are visible to visitors only through published projects, as filter options and labels.
- Development stage (planned, in progress, released, archived) is purely descriptive and independent of the publishing status; an "archived"-stage project that is published stays visible.
- Reasonable documented limits for text lengths and feature count will be set during planning, in line with the limits used by feature 002; the images-per-project limit is fixed at 20.
- Release information is a short free-text note (for example a version and date), not a structured release history.
- Project descriptions and architecture sections are plain Markdown; embedded diagrams in the architecture section are provided as attached diagram images rather than rendered diagram code.
- Documentation spaces and search are separate features; this feature only stores a plain optional documentation link as a web address on the project, with no reference to an actual documentation space record.
