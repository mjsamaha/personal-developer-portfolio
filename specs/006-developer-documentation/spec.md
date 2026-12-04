# Feature Specification: Developer Documentation

**Feature Branch**: `006-developer-documentation`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Developer Documentation module (roadmap Milestone 10). Visitors can browse documentation spaces organized by project, navigate hierarchical pages with a sidebar and a table of contents, and read Markdown pages with syntax-highlighted code blocks and rendered diagrams. Each page has its own readable URL under its space. Admin can create spaces, create and organize pages in a hierarchy, and write pages in Markdown with a live side-by-side preview that matches how visitors will see them, then publish using the draft/review/published/archived lifecycle. Each time a page is published a version is saved, and the admin can view previous versions and restore one. Version history is admin-only. A public page is only visible when both the page and its space are published. Every admin change is written to the audit log. Uses the shared dark theme and the reading typography from the Design System (comfortable line length, one dark code theme, diagrams themed to match the site). Out of scope: documentation search (handled by the search feature), visitor comments, and a rich-text editor. See docs/Product_Requirements_Light.md (DOC-01 to DOC-06, DOC-04 excluded here), docs/Data_Model_and_Schema_Conventions.md (documentationSpaces, documentationPages, documentationVersions), and docs/Design_System.md (section 9.1)."

## Clarifications

### Session 2026-12-03

- Q: When a published space is linked to a project that is not itself published, how should the public listing treat it? → A: Show the space under the general (no-project) heading until the project is published; the unpublished project's name never appears publicly.
- Q: When the admin saves edits to an already published page, do they go live immediately? → A: Yes; there is no separate working copy. The editor tells the admin that saving a published page updates the live page, and the admin may set the page to draft first to rework it privately.
- Q: When the admin restores a previous version of a published page, should it go live immediately or load into the editor first? → A: It loads into the editor as unsaved changes (with preview); saving then applies the normal save and version rules, so nothing goes live until the admin saves.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor browses documentation spaces by project (Priority: P1)

A visitor opens the documentation section and sees the published documentation spaces. Spaces that belong to a project are grouped under that project's name; spaces that belong to no project are grouped together under a general heading. Each space shows its title and short description. Selecting a space opens it, showing its description and the outline of its published pages.

**Why this priority**: PRD DOC-01. This is the entry point to the whole documentation section and the smallest slice that lets visitors discover what documentation exists.

**Independent Test**: Create spaces for two projects and one with no project, publish two of them, and leave one draft, one in review, and one archived. As an anonymous visitor open the documentation section and confirm only the published spaces appear, grouped as described, each opening to its own outline.

**Acceptance Scenarios**:

1. **Given** published spaces exist, **When** a visitor opens the documentation section, **Then** each published space is listed with its title and description, grouped under the name of its project or under a general heading when it has none.
2. **Given** a space linked to a project, **When** the listing is shown, **Then** the project name is displayed as a heading above its spaces and the groups follow a stable, consistent order; **and given** the linked project is not published, **Then** the space is listed under the general heading and the project's name appears nowhere publicly.
3. **Given** spaces in draft, review, or archived status, **When** a visitor opens the documentation section, **Then** none of them appear, and a project that has no published space is not shown as a group.
4. **Given** a published space, **When** a visitor selects it, **Then** they see its title, description, and the outline of its published pages in hierarchy order, each linking to its page.
5. **Given** a published space that contains no published pages yet, **When** a visitor opens it, **Then** a neutral "no pages published yet" message is shown, never an error.
6. **Given** no space is published, **When** a visitor opens the documentation section, **Then** a neutral "no documentation published yet" message is shown, never an error.
7. **Given** a visitor requests the address of a space that is draft, in review, archived, deleted, or nonexistent, **When** the page loads, **Then** they get the same "not found" result in every case, revealing nothing about whether the space exists.

---

### User Story 2 - Visitor navigates pages with a sidebar and table of contents (Priority: P1)

A visitor reading a documentation page sees a sidebar listing the published pages of the space in their hierarchy, with the current page clearly indicated, and a table of contents for the current page built from its headings. Selecting a sidebar entry opens that page; selecting a table-of-contents entry jumps to that section. Every page has its own readable, shareable address under its space.

**Why this priority**: PRD DOC-02. Navigation is what makes a set of pages usable as documentation rather than a pile of articles.

**Independent Test**: Publish a space with a three-level page hierarchy. As an anonymous visitor open a nested page by its address, confirm the sidebar shows the hierarchy with the current page indicated, move to a sibling and a parent through the sidebar, and use the table of contents to jump to a heading.

**Acceptance Scenarios**:

1. **Given** a published page in a published space, **When** a visitor opens its address, **Then** the page is shown with a sidebar of the space's published pages nested by hierarchy and the current page visibly indicated by more than color alone.
2. **Given** a page with several headings, **When** it is shown, **Then** a table of contents lists its section headings (levels 2 to 4) indented by level, and selecting an entry moves the visitor to that section.
3. **Given** a page with no headings, **When** it is shown, **Then** no table of contents and no empty heading for it is rendered.
4. **Given** a page that has child pages, **When** the sidebar is shown, **Then** its children are nested beneath it in the admin-defined order, and the branch containing the current page is expanded.
5. **Given** a published page whose parent page is not published, **When** the sidebar is shown, **Then** the page still appears, placed under its nearest published ancestor or at the top level, and remains reachable by its own address.
6. **Given** a page address of the form space address followed by page address, **When** it is opened, **Then** the page loads at that stable, human-readable address, and no page address is a database identifier.
7. **Given** a phone-sized screen, **When** a visitor opens a page, **Then** the sidebar and table of contents are reachable through a keyboard-operable control rather than crowding the reading area, and the page has no horizontal scrolling of the page itself.
8. **Given** a visitor requests a page address that is draft, in review, archived, deleted, or nonexistent, or belongs to a space that is not published, **When** the page loads, **Then** they get the same "not found" result in every case.
9. **Given** the sidebar and table of contents, **When** a visitor uses only the keyboard, **Then** every entry is reachable and operable with a visible focus indicator.

---

### User Story 3 - Visitor reads Markdown pages with highlighted code and diagrams (Priority: P1)

A visitor reads a page written in Markdown and sees headings, paragraphs, lists, links, tables, blockquotes, inline code, and fenced code blocks with syntax highlighting. A fenced block marked as a diagram is shown as a rendered diagram themed to match the site. The text is set in the Design System reading style with a comfortable line length.

**Why this priority**: PRD DOC-03. Rendering code and diagrams correctly is the purpose of the documentation section for a developer audience.

**Independent Test**: Publish a page containing every Markdown element: several headings, lists, a table, a blockquote, inline code, code blocks in at least three languages, one valid diagram, and one invalid diagram. As an anonymous visitor open it and confirm everything renders, the invalid diagram fails gracefully, and the page text stays within the comfortable reading width.

**Acceptance Scenarios**:

1. **Given** a page with fenced code blocks that name a language, **When** it is shown, **Then** each block is syntax-highlighted using a single dark code theme shared across the whole site, on the card background with a thin border and rounded corners.
2. **Given** a code block wider than the reading area, **When** it is shown, **Then** it scrolls horizontally inside its own block and does not widen the page.
3. **Given** a code block that names no language or an unsupported one, **When** it is shown, **Then** it is displayed as plain monospaced text in the same block style, never as an error.
4. **Given** a fenced block marked as a diagram, **When** the page is shown, **Then** it is displayed as a rendered diagram whose background, text, and primary colors match the site's dark theme.
5. **Given** a diagram whose definition is invalid, **When** the page is shown, **Then** that one diagram falls back to showing its source text with a short notice, and the rest of the page renders normally.
6. **Given** inline code, blockquotes, and tables, **When** the page is shown, **Then** inline code has its own subtle background and monospaced font, blockquotes have a left border and muted text, and a wide table scrolls horizontally inside its own container.
7. **Given** body text, **When** it is shown on a large screen, **Then** the line length stays within about 65 to 72 characters and the type uses the reading size and line spacing defined in the Design System.
8. **Given** Markdown that contains raw markup or script-like content, **When** the page is shown, **Then** it is rendered inert and never executed.
9. **Given** headings in a page, **When** they are rendered, **Then** each receives a stable section anchor so a link to a section can be shared and opens at that section.
10. **Given** a diagram or code block, **When** a visitor uses assistive technology, **Then** the diagram is exposed with a text alternative or its source, and code is exposed as readable text.

---

### User Story 4 - Admin creates and manages documentation spaces (Priority: P1)

The admin creates a documentation space with a title, an address name, a description, and an optional link to one of the portfolio's projects. They edit spaces, order them, and move them through the draft/review/published/archived lifecycle. Publishing a space makes its published pages visible; unpublishing or archiving it hides all of them at once.

**Why this priority**: PRD DOC-01 (admin side). Without spaces nothing else can be created, and the space status is the master switch for public visibility.

**Independent Test**: As the admin create a space linked to a project, publish it, confirm it appears publicly; archive it, confirm it and all its pages disappear publicly while the pages remain intact in admin; publish it again and confirm they return.

**Acceptance Scenarios**:

1. **Given** the admin opens the space form, **When** they enter a title, description, optional project, and an address name and save, **Then** the space is stored as a draft and appears in the admin space list with a status badge that carries a text label.
2. **Given** a title is typed, **When** the address name field is untouched, **Then** a readable address name is proposed from the title and the admin may edit it before saving.
3. **Given** an address name already used by another space, **When** the admin saves, **Then** the save is rejected with a clear message and nothing is stored.
4. **Given** the admin chooses a project, **When** they open the choices, **Then** the existing projects are offered, including unpublished ones, and the admin may also leave the space with no project.
5. **Given** a space, **When** the admin changes its status among draft, review, published, and archived, **Then** the new status is saved and public visibility follows the lifecycle: only the published status is public.
6. **Given** a published space, **When** the admin moves it out of published, **Then** the space and every one of its pages stop being publicly reachable, even pages whose own status is published, and the pages' own statuses are left unchanged.
7. **Given** several spaces, **When** the admin reorders them, **Then** the public listing follows that order within each project group.
8. **Given** a space that is not a never-published draft or that contains pages, **When** the admin tries to delete it, **Then** the deletion is refused with a message explaining that it can be archived instead (or that pages must be removed first); **and given** an empty space that has never been published, **Then** deletion is allowed after a confirmation dialog that names the space.
9. **Given** a signed-out or non-admin identity, **When** it attempts any space operation, **Then** it is denied.

---

### User Story 5 - Admin creates and organizes pages in a hierarchy (Priority: P1)

Inside a space the admin creates pages and arranges them as a tree: a page can sit at the top level or beneath another page of the same space. The admin sees the whole tree in an admin outline, creates a page at a chosen position, moves a page to a different parent, and reorders siblings with controls that work without dragging.

**Why this priority**: PRD DOC-02 and DOC-05 (admin side). The hierarchy is what the visitor's sidebar reflects, and organizing it is core to authoring documentation.

**Independent Test**: In one space create five pages, nest two beneath one parent and one beneath a child, reorder siblings, move a page to another parent, and confirm the admin outline and the public sidebar (after publishing) both show the new arrangement.

**Acceptance Scenarios**:

1. **Given** a space, **When** the admin creates a page with a title and an address name, **Then** it is stored as a draft at the chosen position (top level or beneath a chosen parent in the same space).
2. **Given** an address name already used by another page in the same space, **When** the admin saves, **Then** the save is rejected with a clear message; **and given** the same address name in a different space, **Then** it is accepted.
3. **Given** a page tree, **When** the admin views a space, **Then** all of its pages are shown in a nested outline regardless of status, each with a status badge carrying a text label.
4. **Given** sibling pages, **When** the admin moves one up or down using the provided controls, **Then** the sibling order is saved and both the admin outline and the public sidebar follow it.
5. **Given** a page, **When** the admin changes its parent to another page in the same space, **Then** the page and its descendants move together and the outline and sidebar update.
6. **Given** a page, **When** the admin tries to make it a child of itself or of one of its own descendants, **Then** the move is refused with a clear message and nothing changes.
7. **Given** a page tree already at the maximum supported depth, **When** the admin tries to nest another level, **Then** the action is refused with a clear message.
8. **Given** a page that has been published at least once or that has child pages, **When** the admin tries to delete it, **Then** the deletion is refused with a message that it can be archived instead (or that the children must be moved or removed first); **and given** a never-published draft page with no children, **Then** deletion is allowed after a confirmation dialog that names the page.
9. **Given** the admin changes the address name of a published page, **When** they save, **Then** the admin is warned beforehand that the old address will stop working, and after saving only the new address resolves.

---

### User Story 6 - Admin writes Markdown with a live preview and publishes (Priority: P1)

The admin writes a page in Markdown in a split view: a plain text editor on one side and a live preview on the other. The preview uses exactly the same reading styles, code theme, and diagram rendering as the public page, so what the admin sees is what visitors will see. When the page is ready the admin sets its status through draft, review, published, and archived; only published pages in a published space are public.

**Why this priority**: PRD DOC-05. Authoring and publishing is the admin's primary workflow in this feature and the reason the module exists.

**Independent Test**: As the admin write a page with headings, a code block, and a diagram; watch the preview update while typing; publish it; open the public address and confirm it looks the same as the preview; then move it back to draft and confirm the public address returns "not found".

**Acceptance Scenarios**:

1. **Given** the page editor, **When** the admin types Markdown, **Then** the preview updates without a page reload within about one second of pausing, and shows headings, code, tables, and diagrams as visitors will see them.
2. **Given** a preview and the same text on a public page, **When** both are compared, **Then** they use the same typography, line length, code theme, diagram theme, and invalid-diagram fallback.
3. **Given** a large screen, **When** the editor is open, **Then** the editor and preview sit side by side; **and given** a phone-sized screen, **Then** they stack or switch with a keyboard-operable control, and both remain usable.
4. **Given** a page being edited, **When** the admin saves, **Then** the title, body, address name, parent, and status are stored, and the admin sees a clear confirmation.
5. **Given** a draft page, **When** the admin sets its status to published in a published space, **Then** it becomes publicly reachable and appears in the sidebar; **and given** a published page, **When** the admin sets it to draft, review, or archived, **Then** it stops being publicly reachable.
6. **Given** a page with an empty title or empty body, **When** the admin tries to publish it, **Then** publishing is refused with a clear message; **and given** a draft with an empty body, **Then** it may be saved as a draft.
7. **Given** the admin has unsaved changes in the editor, **When** they try to leave the page, **Then** they are warned before the changes are lost.
8. **Given** a published page, **When** the admin saves changes to its title or body, **Then** the editor has told them beforehand that saving updates the live page, the changes are visible to visitors within about one minute, and (per the version rules in the next story) a new version is recorded.
9. **Given** Markdown that contains raw markup or script-like content, **When** it is previewed or published, **Then** it is rendered inert exactly as on the public site.
10. **Given** a signed-out or non-admin identity, **When** it attempts to read an unpublished page or perform any page operation, **Then** it is denied, verified at the system level independent of the interface.

---

### User Story 7 - Admin views previous versions and restores one (Priority: P2)

Each time the admin publishes a page, a version of its title and body is saved. In the admin the page shows a history list: version number, who saved it, and when. The admin can open any previous version to read it and restore it, which loads that version's title and body into the editor for review and saving. Version history is never shown to visitors.

**Why this priority**: PRD DOC-06 (P2). It is a safety net for the authoring workflow rather than a precondition for reading or writing documentation.

**Independent Test**: Publish a page, edit and publish it twice more, and confirm three versions are listed in order. Open the first, restore it, confirm it loads into the editor without changing the live page, save it, and confirm the page's title and body match that version and the change is audited. Confirm no version or version list is reachable by an anonymous visitor.

**Acceptance Scenarios**:

1. **Given** a page that is moved to published for the first time, **When** the status change is saved, **Then** version 1 is recorded with the page's title, body, who saved it, and when.
2. **Given** a page that is already published, **When** the admin saves changed content (title or body), **Then** this counts as publishing again and the next version number is recorded; **and given** a save that changes only the address, parent, or position, **Then** no version is recorded.
3. **Given** a page moved from published to draft, review, or archived, **When** the change is saved, **Then** no version is recorded.
4. **Given** a page with saved versions, **When** the admin opens its history, **Then** the versions are listed newest first with version number, saved-by, and saved-at, and the admin can open any version to read its title and body rendered as visitors see it and also as raw Markdown.
5. **Given** a previous version, **When** the admin chooses to restore it (and, only if the editor has unsaved edits, confirms in a dialog that names the page and version that those edits will be replaced), **Then** the version's title and body are loaded into the page editor as unsaved changes, with the preview showing them, while the page's stored content, address, parent, position, and status remain unchanged until the admin saves.
6. **Given** restored content loaded in the editor of a currently published page, **When** the admin saves, **Then** the restored content is what visitors see and a new version is recorded under the normal version rules, so history stays complete and linear; **and given** the admin leaves without saving, **Then** nothing changes.
7. **Given** restored content loaded in the editor of a page that is not published, **When** the admin saves, **Then** only the page's current content changes and no version is recorded.
8. **Given** any saved version, **When** history is used, **Then** versions are never edited, renumbered, or deleted by normal use (a page that has versions has been published, so it can only be archived, never deleted).
9. **Given** an anonymous visitor or non-admin identity, **When** it tries to view or request a page's versions or restore one, **Then** it is denied, and public pages and public responses never contain any version data.

---

### User Story 8 - Every admin change is auditable (Priority: P2)

The owner can later review what was changed in the documentation section, when, and by whom. Every create, edit, status change, reorder, move, deletion, publish, and restore made through this feature produces an audit record naming the action, the entity, and the fields changed, without storing page content.

**Why this priority**: A non-negotiable project rule (every administrative change is audited). It is cross-cutting, so it ranks after the primary content stories.

**Independent Test**: Perform one of each admin action in this feature, then open the audit log and confirm exactly one record per action with the correct action, entity, actor, and changed field names, and no page body or description text inside the records.

**Acceptance Scenarios**:

1. **Given** the admin performs any successful space or page create, edit, status change, reorder, move, or delete, **When** the action completes, **Then** exactly one audit record is written identifying actor, action, entity type, entity identifier, and the names of fields changed.
2. **Given** the admin publishes a page, or saves content that was restored from a previous version, **When** the action completes, **Then** the audit record states the action and, for restored content, which version number it was restored from, without storing the page content.
3. **Given** an action that is rejected (validation failure, duplicate address, refused move, refused delete, or not authorized), **When** it fails, **Then** no content change is stored and no audit record claims a change occurred.
4. **Given** an audit record, **When** it is inspected, **Then** it contains no page body, version body, or description text.

---

### Edge Cases

- No spaces or pages exist yet: the admin lists and forms open ready to fill, and the public documentation section shows a neutral empty state, never an error.
- A space or page is unpublished, archived, or deleted while a visitor has it open: the next load shows "not found"; content already on screen is not guaranteed to disappear instantly.
- A page is published but its space is draft, in review, or archived: the page is not public in any way, and returns the same "not found" as a missing page.
- A page's parent is archived or draft while the child stays published: the child remains public, appears under its nearest published ancestor in the sidebar, and a visitor never sees the unpublished parent's title or content.
- A page's address name equals a name already used by a deleted page: it is accepted, since deleted pages no longer hold their address.
- Two spaces or two pages in different spaces share an address name: allowed for pages in different spaces, rejected for spaces (global) and for pages in the same space.
- A page's title or address is changed after being shared: the old address stops working; no redirect is provided, and the admin is warned before saving.
- A very long page: it renders fully, the table of contents stays usable, and the preview stays responsive without freezing the editor.
- A very long title, space description, or address name: accepted up to documented limits and displayed without breaking layout; over-limit input is rejected with a clear message.
- Duplicate heading text on one page: each heading still receives a unique section anchor so every table-of-contents entry jumps to its own section.
- Heading levels skip (for example level 2 straight to level 4): the table of contents still lists them without failing.
- A diagram that is very wide: it scrolls or scales inside its own container and never widens the page.
- A diagram or code block with markup-like text: displayed as inert text, never executed.
- Markdown with an unsupported or malformed construct: rendered as plain text where possible; the page never fails to load.
- Two admin sessions edit the same page: the last saved change wins, and each save is audited and versioned as the rules above require.
- Restoring a version whose content equals the current content: allowed; the editor simply shows identical content and saving it follows the normal rules.
- The admin publishes a page whose body contains a diagram that fails to render: publishing is allowed; the page shows the graceful fallback to visitors, and the preview already showed it.
- Restoring a version after the page's address or parent changed: only title and body are restored; address and position are untouched.
- Browser scripting disabled: the page text, headings, and code blocks (unrendered diagrams shown as source) remain readable.

## Requirements *(mandatory)*

### Functional Requirements

**Public visibility**

- **FR-001**: The system MUST show a documentation space, and each of its pages, to visitors only when the space status is Published **and** the page status is Published.
- **FR-002**: The system MUST return the same "not found" result for a space or page that is draft, in review, archived, deleted, in an unpublished space, or nonexistent, revealing nothing about whether it exists.
- **FR-003**: The system MUST never expose unpublished spaces or pages, their titles, or their content through any public page, listing, sidebar, table of contents, or response.
- **FR-004**: The system MUST never expose version history, version contents, or the existence of versions to visitors.

**Browsing (visitor)**

- **FR-005**: The documentation section MUST list published spaces grouped under their linked project's name, with spaces that have no project, or whose linked project is not published, grouped under a general heading, showing each space's title and description; an unpublished project's name MUST never be exposed.
- **FR-006**: The system MUST hide any project group that has no published space.
- **FR-007**: A published space MUST show its title, description, and the outline of its published pages in hierarchy and sort order.
- **FR-008**: Each page MUST have a stable, human-readable address under its space, formed from the space's address name and the page's address name.
- **FR-009**: A page MUST display a sidebar listing the space's published pages nested by hierarchy, with the current page and its expanded branch clearly indicated by more than color alone.
- **FR-010**: A published page whose parent is not published MUST still appear in the sidebar, placed under its nearest published ancestor or at the top level, and MUST remain reachable by its own address.
- **FR-011**: A page MUST display a table of contents built from its section headings (levels 2 to 4), each entry navigating to its section, and MUST omit the table of contents when the page has no such headings.
- **FR-012**: The system MUST give every rendered heading a stable section anchor that is unique within the page, including when headings repeat.
- **FR-013**: On small screens the sidebar and table of contents MUST be reachable through a keyboard-operable control without causing horizontal scrolling of the page.

**Markdown rendering**

- **FR-014**: The system MUST render page bodies written in Markdown, supporting at least headings, paragraphs, emphasis, ordered and unordered lists, links, blockquotes, inline code, fenced code blocks, and tables.
- **FR-015**: Fenced code blocks that name a language MUST be syntax-highlighted using one dark code theme used everywhere on the site; blocks with no or unsupported language MUST render as plain monospaced text in the same style.
- **FR-016**: Code blocks MUST use the card background, a 1 px border, and the standard corner radius, and MUST scroll horizontally inside the block rather than widening the page.
- **FR-017**: Fenced blocks marked as diagrams MUST be rendered as diagrams whose background, text, and primary colors are mapped to the site's dark theme tokens.
- **FR-018**: An invalid diagram MUST fall back to showing its source text with a short notice and MUST NOT prevent the rest of the page from rendering.
- **FR-019**: Inline code, blockquotes, and tables MUST follow the Design System styling: inline code with its own subtle background and monospaced font, blockquotes with a left border and muted text, and tables scrolling horizontally inside their own container.
- **FR-020**: Reading pages MUST use the Design System reading size and line spacing and cap content line length at roughly 65 to 72 characters.
- **FR-021**: The system MUST render all Markdown content inert: raw markup and script-like content MUST never execute, on public pages, in the preview, or in the version viewer.
- **FR-022**: Diagrams MUST have a text alternative or expose their source for assistive technology.

**Admin: spaces**

- **FR-023**: The admin MUST be able to create, edit, reorder, and delete documentation spaces, each with a title, a unique address name, a description, a status, and an optional link to one of the portfolio's projects.
- **FR-024**: Space address names MUST be unique across all spaces; a duplicate MUST be rejected with a clear message and nothing stored.
- **FR-025**: The system MUST propose an address name from the title and allow the admin to edit it.
- **FR-026**: Space status MUST follow the lifecycle Draft, Review, Published, Archived, and a new space MUST start as a draft.
- **FR-027**: Changing a space out of Published MUST make the space and all its pages non-public without altering the pages' own statuses.
- **FR-028**: Deleting a space MUST be refused with a clear message unless it has never been published and contains no pages (archiving is the alternative); permitted deletion MUST require a confirmation dialog naming the space.

**Admin: pages and hierarchy**

- **FR-029**: The admin MUST be able to create, edit, move, reorder, and delete pages within a space, each with a title, an address name unique within its space, a Markdown body, a status, and an optional parent page in the same space.
- **FR-030**: A new page MUST start as a draft.
- **FR-031**: The admin MUST see all of a space's pages, regardless of status, in a nested outline with status badges that carry a text label.
- **FR-032**: The admin MUST be able to reorder sibling pages and change a page's parent using controls that do not require dragging; moving a page MUST carry its descendants with it.
- **FR-033**: The system MUST refuse any move that would make a page its own ancestor or descendant, and MUST refuse nesting beyond the supported maximum depth, with a clear message and no change.
- **FR-034**: Deleting a page MUST be refused with a clear message unless it has never been published and has no child pages (archiving is the alternative); permitted deletion MUST require a confirmation dialog naming the page.
- **FR-035**: The system MUST warn the admin before saving a change to a published page's address that the old address will stop working, and MUST NOT silently redirect or alter existing addresses.
- **FR-036**: Page statuses MUST follow the lifecycle Draft, Review, Published, Archived; only Published (in a published space) is public.
- **FR-037**: Publishing a page MUST be refused when its title or body is empty; saving an incomplete draft MUST be allowed.

**Admin: editor and preview**

- **FR-038**: The page editor MUST provide a plain-text Markdown editing area and a live preview shown side by side on large screens and stacked or switchable, keyboard-operable on small screens.
- **FR-039**: The preview MUST update without a page reload as the admin types, within about one second of a pause.
- **FR-040**: The preview MUST use the same reading typography, code theme, diagram rendering, and invalid-diagram fallback as the public page.
- **FR-041**: The editor MUST warn the admin before navigating away with unsaved changes, and MUST tell the admin, while editing a published page, that saving updates the live page immediately.
- **FR-042**: The feature MUST NOT provide a rich-text (WYSIWYG) editor.

**Versions**

- **FR-043**: The system MUST record a new version (title, body, who saved it, when saved, and a sequential version number per page) each time a page is published: when its status changes to Published, and when changed title or body of an already Published page is saved.
- **FR-044**: The system MUST NOT record a version when a page leaves Published, when a non-Published page is saved, or when only the page's address, parent, or position changes.
- **FR-045**: The admin MUST be able to list a page's versions newest first with version number, saved-by, and saved-at, and to open any version to read its title and body both rendered as visitors see it and as raw Markdown.
- **FR-046**: The admin MUST be able to restore a previous version, which loads that version's title and body into the page editor as unsaved changes (with a confirmation naming the page and version only when it would replace existing unsaved edits); restoring MUST NOT change the page's stored content, address, parent, position, or status until the admin saves, and MUST NOT change address, parent, position, or status even after saving.
- **FR-047**: Saving restored content on a currently Published page MUST publish it and record a new version under FR-043; saving it on a non-Published page MUST NOT record a version.
- **FR-048**: Saved versions MUST NOT be altered, renumbered, or deleted by normal use.
- **FR-049**: Version history and restore MUST be admin-only and denied to every other identity.

**Audit and security**

- **FR-050**: The system MUST write exactly one audit record for every successful admin create, edit, status change, publish, reorder, move, delete, and version restore in this feature, identifying the actor, the action, the entity type and identifier, and the names of the fields changed, and for content restored from a version, the version number it came from.
- **FR-051**: Audit records MUST NOT contain page bodies, version bodies, or descriptions, and rejected actions MUST NOT produce a record that claims a change occurred.
- **FR-052**: Every admin operation (and reading unpublished spaces, pages, or versions) MUST be denied to signed-out and non-admin identities, enforced at the system level independent of the interface.
- **FR-053**: The system MUST validate input and reject invalid values with a clear message and no stored change, including missing required fields, over-limit text, duplicate addresses, and invalid moves.

**Design and accessibility**

- **FR-054**: All public documentation pages and the admin documentation pages MUST use the shared dark theme and the Design System tokens and fonts.
- **FR-055**: All public documentation pages MUST be fully keyboard operable with visible focus, meet WCAG AA text contrast, and be readable from 320 px wide upward.

### Key Entities

- **Documentation space**: A named collection of documentation, usually for one project. Has a title, a unique address name, a description, an optional link to a project, a position among spaces, a status (draft, review, published, archived), and an updated date.
- **Documentation page**: One Markdown document inside a space. Has a title, an address name unique within its space, a Markdown body, an optional parent page in the same space, a position among its siblings, a status, a published date, and an updated date.
- **Documentation version**: An immutable snapshot of a page's title and body taken when the page is published, with a sequential version number per page, who saved it, and when. Visible and restorable by the admin only.
- **Project (existing)**: A portfolio project from the Project Showcase, optionally linked to a space for grouping on the public documentation listing.
- **Audit record (existing)**: The shared record of administrative changes that this feature writes to.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can get from the documentation section to any published page in 3 or fewer selections, and in 100% of tested cases the listing shows exactly the published spaces and pages, with 0% of unpublished items appearing.
- **SC-002**: In 100% of tested cases a page is publicly reachable only when both the page and its space are published; any other combination (page unpublished, space unpublished, deleted, nonexistent) returns an indistinguishable "not found".
- **SC-003**: For a reference page that contains every supported Markdown element, 100% of elements render correctly for visitors, including highlighted code in at least three languages and a rendered diagram.
- **SC-004**: In 100% of tested cases an invalid diagram affects only itself: the rest of the page renders and the visitor sees the source and a notice instead of a blank or broken page.
- **SC-005**: In a visual comparison of the admin preview and the public page for the same content, 100% of tested pages look identical in typography, line length, code theme, and diagram styling.
- **SC-006**: A visitor can jump from the table of contents to any section of a long page in a single selection, and 100% of headings, including repeated ones, have working unique anchors.
- **SC-007**: On a typical broadband connection a documentation page's text is readable and the page is usable within 3 seconds, and the layout does not shift as code highlighting finishes loading; diagrams appear inside their own reserved area.
- **SC-008**: The admin can create a space, create a three-level page hierarchy of five pages, and publish them in under 10 minutes, entirely through the admin pages with no code changes or redeployments.
- **SC-009**: The preview reflects a keystroke pause within 1 second in typical use, and a published edit is visible to visitors within 1 minute of saving.
- **SC-010**: In 100% of tested cases a version is recorded exactly when the rules require (first publish, re-publish with changed content, saving restored content on a published page) and never otherwise, and version numbers per page are sequential with no gaps or duplicates.
- **SC-011**: The admin can load any previous version into the editor in 2 or fewer interactions and save it in 1 more, and in 100% of tested cases nothing changes for visitors until the admin saves, and after saving the page's title and body match the restored version while address, parent, position, and status are unchanged.
- **SC-012**: In 100% of tested cases, no public page, response, or listing contains version data, and every attempt by a signed-out or non-admin identity to read versions or perform an admin operation is denied.
- **SC-013**: 100% of successful admin changes in this feature have a matching audit record, and 0% of audit records contain page or version content.
- **SC-014**: Invalid input (missing required fields, duplicate address, over-limit text, invalid move, deletion of a published-before space or page, or of a space with pages or a page with children, publishing an empty page) is rejected with a clear message in 100% of tested cases, with no data stored.
- **SC-015**: All public documentation pages pass a baseline accessibility review: keyboard operable, visible focus, text contrast at least WCAG AA, diagrams and code exposed as text, and readable on screens from 320 px wide upward without page-level horizontal scrolling.
- **SC-016**: On large screens, body text line length falls between about 65 and 72 characters in 100% of reviewed pages, and the reading type size and line spacing match the Design System in 100% of reviewed pages.

## Assumptions

- The platform admin sign-in and admin shell (feature 001) and the shared audit log are in place and reused; a single owner-administrator exists, and this feature adds navigation entries and pages to the existing admin area. A Documentation entry is added to the public navigation if one exists when this feature is delivered; otherwise it is added when the site navigation is built.
- The Project Showcase (feature 003) is delivered first, so spaces can optionally link to an existing project; a space without a project is fully supported.
- The "Product_Requirements_Light.md", "Data_Model_and_Schema_Conventions.md", and "Design_System.md" references in the request correspond to the existing `docs/Product Requirements.md`, `docs/Data Model and Schema Conventions.md`, and `docs/Design System.md` (documentation rules in section 9.1 and reading scale in section 5.2).
- "Review" is a selectable status label treated as non-public, like draft; there is only one admin, so no approval workflow is needed (consistent with features 002, 003, and 005).
- Version history is admin-only, answering the open question in the PRD; visitors see only the current published content.
- A page's address is a single readable name unique within its space (not the full tree path), so moving a page within the tree never changes its address.
- The page tree supports a documented maximum depth (assumed 4 levels), and moving a page across spaces is out of scope; a page stays in the space it was created in.
- Space and page deletion is permitted only for never-published drafts that are empty (no pages in a space, no children under a page), following the project rule that hard delete is for drafts only; archiving is the normal way to remove content from public view without losing it.
- Versions capture title and body only, not address, parent, position, or status; therefore restoring never changes where the page lives or whether it is published. Restoring is a load-then-save action in the editor, never an instant publish.
- Editing a published page's content goes live immediately on save (there is no separate unpublished working copy), and doing so counts as publishing again for versioning purposes.
- Markdown images are not a feature of this module; no media upload or library integration is added here.
- Documentation search is a separate later feature (Milestone 13); this feature delivers no search interface, ranking, or search index, and the page's searchable text is added by that feature.
- Visitor comments, a rich-text editor, page-to-page redirects after an address change, and cross-space moves are out of scope.
- Reasonable documented limits for text lengths (titles, descriptions, address names, page body size) will be set during planning, in line with limits used by earlier features.
- The single dark code theme and the diagram color mapping are chosen during planning (the Design System defers them to this milestone) and apply site-wide; the spec requires only that there is one code theme and that diagrams match the site tokens.
