# Feature Specification: Administration and CMS Completion

**Feature Branch**: `008-admin-cms-completion`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Administration and CMS completion (roadmap Milestone 12). Complete the admin portal started in the platform foundation. Add a dashboard summarizing content across all modules by status (draft, review, published, archived) with quick links into each module. Add publishing workflow views that list content across modules filtered by status so the admin can see what needs review and what is live. Add site settings and navigation management: site title, tagline, default description, default social image, and an ordered list of navigation links used by the public site. Add an audit log viewer showing administrative changes newest first, filterable by entity and action, read-only, with no way to edit or delete entries. This viewer was deliberately deferred from the platform foundation feature. All admin functions remain restricted to the administrator and enforced in the backend. Uses the shared dark theme and admin layout. Depends on: the content modules that exist by then. Out of scope: analytics views (separate feature) and the optional EDITOR role. See docs/Product_Requirements_Light.md (ADM-02, ADM-03, ADM-05, ADM-06), docs/Data_Model_and_Schema_Conventions.md (siteSettings, auditLogs), and docs/Design_System.md (section 9.2)."

## Clarifications

### Session 2026-12-03

- Q: What should the Published filter show when a documentation page is marked Published but its parent space is not public? → A: Show the page under Published and mark it "Not live" with the reason.
- Q: Can the administrator make a ready library image public by saving it as the default social image, even if no published page already uses it? → A: Yes. Warn before saving; the saved public settings publish only the selected image for link previews, not any unpublished content that uses it.
- Q: Should the audit log show only what was recorded at the time, or also show whether the item still exists today? → A: Show recorded details only, without looking up items or linking to their editors.
- Q: What should public navigation do if a saved link points to a site page that is not public or no longer exists? → A: Show the saved link and preserve the destination's normal not-found behavior.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin sees a dashboard of content by status (Priority: P1)

The admin signs in and lands on a dashboard (replacing the placeholder dashboard from the platform foundation) that summarizes every content module: Portfolio (profile, experience, education, certifications, skills), Projects, Documentation (spaces and pages), Articles, and Photography (photographs and albums). For each module and content type, the dashboard shows how many items are Draft, Review, Published, and Archived, plus a total. Each module has a quick link into its admin area, and each non-zero status count opens a filtered list containing the items included in that count.

**Why this priority**: PRD ADM-02. The dashboard is the admin's starting point and the fastest way to see what exists and what state it is in.

**Independent Test**: Seed known counts in each status across at least three modules. Sign in and confirm the dashboard shows exactly those counts per module and status, that totals add up, and that each quick link and count link opens the matching module or filtered list.

**Acceptance Scenarios**:

1. **Given** content exists in several modules across all four statuses, **When** the admin opens the dashboard, **Then** each module and content type shows the correct count for Draft, Review, Published, and Archived, and a total equal to their sum.
2. **Given** a module has no content yet, **When** the admin opens the dashboard, **Then** that module still appears with zero counts and a link to create its first item, never an error.
3. **Given** the admin selects a module's quick link, **When** the link is followed, **Then** the module's admin area opens.
4. **Given** the admin selects a non-zero status count for a module or content type, **When** the link is followed, **Then** a list opens showing only items in that module or content type with the selected saved status.
5. **Given** the admin changes an item's status in a module, **When** they return to the dashboard, **Then** the counts reflect the change.
6. **Given** the profile singleton has not been created yet, **When** the dashboard is shown, **Then** the profile is shown as "not set up" with a link to create it rather than being counted in any status.

---

### User Story 2 - Admin reviews content across modules by status (Priority: P1)

The admin opens a Publishing view that lists content from all modules in one place, filtered by saved status: Draft, Review, Published, or Archived. Review is the default. Published includes items blocked from public view by an unpublished parent and labels them "Not live" with the reason. The admin can narrow the list to one module. Each row shows the item's title or name, module and content type, status badge, and when it was last updated, and opens the item's editor in its module, where the status change is made.

**Why this priority**: PRD ADM-03. Every module already lets the admin move items through Draft, Review, Published, and Archived; this view shows what needs attention and distinguishes live content from items blocked by an unpublished parent.

**Independent Test**: Put items from three modules into Review, and others into Published. Open the Publishing view and confirm only Review items appear by default, newest updated first, from all three modules. Switch to Published and confirm only published items appear. Filter to one module and confirm only its items remain. Open a row and confirm the correct editor opens.

**Acceptance Scenarios**:

1. **Given** items in Review exist across several modules, **When** the admin opens the Publishing view, **Then** all Review items from every module are listed, most recently updated first, and no item of another status appears.
2. **Given** the admin selects a different status, **When** the list refreshes, **Then** only items in that status are shown, across all modules.
3. **Given** the admin narrows to one module, **When** the list refreshes, **Then** only that module's items in the selected status are shown, and the status filter is kept.
4. **Given** the admin opens a row, **When** the editor loads, **Then** it is the module's existing editor for that exact item, and returning keeps the previous filters.
5. **Given** an item is moved to another status in its editor, **When** the admin returns to the Publishing view, **Then** the item appears only under its new status.
6. **Given** no items match the filters, **When** the list is shown, **Then** a neutral empty state explains that nothing matches.
7. **Given** more matching items than fit on one page, **When** the admin reaches the end of the list, **Then** they can move to the next set without losing their filters.
8. **Given** a Published documentation page belongs to a Draft, Review, or Archived space, **When** the admin selects Published, **Then** the page appears with its Published badge and a "Not live" label explaining that the parent space is not published. If the space becomes Published, the "Not live" label is removed without changing the page's status or dashboard count.

---

### User Story 3 - Admin views the audit log (Priority: P1)

The admin opens the Audit log and sees administrative changes, newest first. Each entry shows when the change happened, who made it, the action (for example "article.publish"), the entity type and identifier, a short summary, and the names of the fields that changed. The admin can filter by entity type, by a specific entity, and by action. The log is read-only: there is no way to edit, delete, or clear entries anywhere in the admin portal or backend.

**Why this priority**: PRD ADM-06. The recording mechanism shipped with the platform foundation; this makes the record usable, so the admin can answer "who changed what, and when".

**Independent Test**: Make a series of known changes across two modules and site settings. Open the Audit log and confirm the entries appear newest first with correct time, actor, action, entity, and changed field names. Apply each filter and confirm only matching entries remain. Confirm no edit or delete control exists, and that a direct backend request to modify or delete an entry is not possible.

**Acceptance Scenarios**:

1. **Given** administrative changes have been made, **When** the admin opens the Audit log, **Then** entries are listed newest first, each with time, actor, action, entity type, entity identifier, summary (if any), and changed field names (if any).
2. **Given** the admin filters by an entity type (for example articles), **When** the list refreshes, **Then** only entries for that entity type appear, newest first.
3. **Given** the admin filters by a recorded entity type and identifier, **When** the list refreshes, **Then** only that entity's history appears, newest first.
4. **Given** the admin filters by action, **When** the list refreshes, **Then** only entries with that action appear; combining action and entity type filters shows only entries matching both.
5. **Given** the log has more entries than fit on one page, **When** the admin reaches the end, **Then** older entries load in order without duplicates or gaps, even if new entries are written meanwhile.
6. **Given** any audit entry, **When** the admin looks for a way to change or remove it, **Then** none exists in the interface, and no backend operation exists to update or delete entries.
7. **Given** entries refer to items that still exist, were deleted, or belong to an unfamiliar entity type, **When** they are shown, **Then** their recorded details remain visible and filterable without current-state indicators or editor links.

---

### User Story 4 - Admin manages site settings and public navigation (Priority: P2)

The admin opens Site settings and edits the site title, tagline, default description, and default social image (chosen from the media library), and manages an ordered list of navigation links (each with a label and a destination). The admin can add, edit, remove, and reorder links. After saving, the public site uses the new title, tagline, and navigation, and pages without their own description or social image use the defaults.

**Why this priority**: PRD ADM-05 (P2). The site works with built-in defaults, but the owner should not need a code change to rename the site or adjust the menu.

**Independent Test**: Change the title and tagline, set a default description and social image, and reorder the navigation so a link moves first. Save, open the public site, and confirm the header shows the new title and the links in the new order, and that a page without its own description shares the default description and social image.

**Acceptance Scenarios**:

1. **Given** the admin edits the site title, tagline, and default description, **When** they save, **Then** the values are stored and the public site shows them within 60 seconds.
2. **Given** the admin selects a ready library image with alt text that is not already public, **When** the admin saves after being warned that the image will become public, **Then** public pages without their own image use it for link previews, without exposing any unpublished item or other asset.
3. **Given** the admin tries to choose a pending asset, a document, or an image without alt text as the social image, **When** they save, **Then** the save is rejected with a message explaining why.
4. **Given** a navigation list, **When** the admin adds, edits, removes, or reorders links and saves, **Then** the public navigation shows exactly the saved links in the saved order within 60 seconds.
5. **Given** a navigation link with an empty label, a destination that is neither a same-site path nor an absolute HTTPS web address, or a duplicate destination, **When** the admin saves, **Then** the save is rejected with a message naming the invalid link, and nothing is changed.
6. **Given** settings have never been saved, **When** the public site is visited, **Then** it uses built-in default values (a default title and the standard module navigation) and never shows an error or empty header.
7. **Given** the admin saves changes, **When** the save completes, **Then** an audit entry records the settings change and the names of the fields that changed.
8. **Given** the admin leaves the settings page with unsaved changes, **When** they navigate away, **Then** they are warned before the changes are lost.
9. **Given** the current default social image has no other published use, **When** the admin clears or replaces it and saves, **Then** public settings and page previews stop returning the old image within the settings visibility window.
10. **Given** a saved navigation link points to a site page that is unpublished or missing, **When** a visitor opens the menu and follows the link, **Then** the menu still shows the saved label and destination in order, and the destination returns its usual not-found response without revealing unpublished content.

---

### User Story 5 - Admin-only access is enforced everywhere (Priority: P1)

Every capability in this feature (dashboard, publishing views, settings, and audit log) is available only to the administrator. Anyone else, signed in or not, is denied, and the denial holds when the backend is called directly rather than through the admin portal.

**Why this priority**: PRD ADM-01 acceptance criterion and the project's non-negotiable backend security boundary. These views summarize unpublished content and the full administrative history.

**Independent Test**: As a signed-out visitor and as a signed-in non-admin, call each dashboard, publishing, settings, and audit log operation directly and confirm each is denied without revealing any data. Confirm the admin portal pages redirect or deny for those users.

**Acceptance Scenarios**:

1. **Given** a signed-out visitor, **When** they request any admin page or call any admin operation of this feature directly, **Then** they are denied and receive no content counts, titles, settings drafts, or audit entries.
2. **Given** a signed-in user who is not the administrator, **When** they do the same, **Then** they are denied in the same way.
3. **Given** the public site, **When** it reads the site settings, **Then** it receives only the public values (title, tagline, default description, public social image address, and navigation) and nothing admin-only.

---

### Edge Cases

- A module that is not yet delivered when this feature ships is absent from both views.
- An item's title is blank or missing (for example an untitled draft): it is shown with a neutral placeholder such as "Untitled" so it can still be opened.
- Child records that inherit visibility from a parent (for example project images) are not counted or listed on their own; documentation pages are counted on their own because they carry their own status.
- The media library prevents deleting an asset in use as the default social image. If the image nevertheless becomes unavailable or loses its alt text, the public site omits only the default social image and the settings page flags the problem.
- Navigation is saved empty: allowed; the public header shows the site title only, and the admin is warned before saving.
- Navigation has more links than fit on narrow screens: all saved links remain reachable in order within the 12-link limit.
- Two browser tabs save settings at nearly the same time: the later save wins in full, and both saves are recorded in the audit log.
- The audit log contains thousands of entries: browsing and filtering remain responsive because results load a page at a time.
- An audit entry's action or entity type is unfamiliar (for example from a module added later): it is still shown with its raw recorded values and is filterable.
- The admin's session expires while on any of these pages: further actions are denied by the backend and the admin is asked to sign in again; unsaved settings are not silently lost without warning.

## Requirements *(mandatory)*

### Functional Requirements

**Dashboard (ADM-02)**

- **FR-001**: The system MUST replace the placeholder admin dashboard with a dashboard showing, for each delivered content module and content type that carries a publishing status, the count of items in Draft, Review, Published, and Archived, and their total.
- **FR-002**: The dashboard MUST include every content type that carries a publishing status: profile, experience, education, certifications, skills, projects, documentation spaces, documentation pages, articles, photographs, and photo albums. Reference lists (categories, tags, technologies, species), media assets, site settings, and audit entries MUST NOT be counted as content.
- **FR-003**: The dashboard MUST provide a quick link into each module's admin area. Each non-zero status count MUST link to a list filtered to the same module or content type and saved status as that count.
- **FR-004**: The dashboard MUST show modules with no content with zero counts and a link to create content, and MUST show the profile as "not set up" when it does not exist yet.
- **FR-005**: Dashboard counts MUST reflect the current state of content each time the dashboard is opened.

**Publishing workflow views (ADM-03)**

- **FR-006**: The system MUST provide a Publishing view listing content items from all modules in FR-002, filtered by one saved status, defaulting to Review. The Published filter MUST include items blocked from public view by an unpublished parent and show a "Not live" label with the reason. Dashboard counts MUST use saved status regardless of parent visibility.
- **FR-007**: The Publishing view MUST allow narrowing to a single module or content type while keeping the status filter, and MUST keep the selected filters in the page address so a filtered view can be revisited or linked from the dashboard.
- **FR-008**: Each row MUST show the item's title or name (or "Untitled"), its module and content type, a text-labelled status badge, and its last-updated time, and MUST open that item's existing module editor.
- **FR-009**: The Publishing view MUST list items most recently updated first and MUST load results a page at a time without losing filters.
- **FR-010**: Status changes MUST continue to be made in each module's editor, so that every module's existing publication rules (for example required alt text, unique addresses, and parent visibility) and audit logging continue to apply unchanged. The Publishing view itself MUST NOT change content.

**Site settings and navigation (ADM-05)**

- **FR-011**: The admin MUST be able to edit the site title (required), tagline (optional), default description (optional), and default social image (optional, chosen from the media library).
- **FR-012**: The site title MUST be 1 to 80 characters, the tagline at most 160 characters, and the default description at most 300 characters, after trimming surrounding whitespace.
- **FR-013**: The default social image MUST be a ready image from the media library with alt text; any other choice MUST be rejected with an explanatory message. Before saving a new selection, the system MUST warn that saving publishes the image for link previews even if no published page already uses it. Only the image explicitly selected in the saved public settings is made public through those settings; unpublished items and other assets MUST remain private.
- **FR-014**: The admin MUST be able to add, edit, remove, and reorder navigation links, each with a label (1 to 40 characters) and a destination that is either a same-site path beginning with a single "/" or an absolute HTTPS web address. Destinations MUST be unique within the list, and the list MUST hold at most 12 links. A syntactically valid destination does not have to resolve to a public page; the menu MUST retain the link as saved and MUST NOT change the destination's visibility checks or not-found behavior.
- **FR-015**: A settings save MUST be validated as a whole: if any field or link is invalid, nothing is saved and the admin is told which value is invalid and why.
- **FR-016**: The public site MUST use the saved site title, tagline, and navigation (in saved order) in its shared layout, and MUST use the default description and default social image for any page that does not provide its own.
- **FR-017**: When settings have never been saved, the public site MUST use its built-in default title and standard navigation to delivered modules, with no default social image. When a saved default social image is cleared, replaced, or no longer usable, public settings and page previews MUST stop returning it as the default without resetting any other saved field. Replacement uses the newly selected image; clearing or loss of eligibility leaves no default image. Independent published uses of the old image are unaffected.
- **FR-018**: Saved settings changes MUST be visible on the public site within 60 seconds.
- **FR-019**: The settings page MUST warn the admin before leaving with unsaved changes.
- **FR-020**: The public site MUST receive only public settings values; external navigation links MUST be clearly distinguishable from site links for assistive technology and open safely.

**Audit log viewer (ADM-06)**

- **FR-021**: The system MUST provide an Audit log view listing administrative change records newest first, showing for each: time, actor, action, entity type, entity identifier, summary (if any), and changed field names (if any).
- **FR-022**: The admin MUST be able to filter the log by entity type, by a specific entity (recorded type and identifier together), or by action. The action filter MUST work on its own or with either entity filter. Filters MUST be kept in the page address.
- **FR-023**: The log MUST load a page at a time, newest first, without duplicates or gaps when new entries are written while browsing.
- **FR-024**: The audit log MUST be read-only: the admin portal MUST offer no edit, delete, or clear controls, and the backend MUST expose no operation that updates or deletes audit entries.
- **FR-025**: Audit entries MUST remain viewable and filterable even if the referenced item was deleted or its entity type is unfamiliar. The viewer MUST NOT look up current item state, show current-state indicators, or link to item editors.
- **FR-026**: Apart from presentation formatting, the audit log viewer MUST show only the recorded details listed in FR-021; it MUST NOT display or reconstruct full content bodies, tokens, or credentials.

**Security, audit, and consistency**

- **FR-027**: Every operation in this feature that reads admin data or changes settings MUST verify in the backend that the caller is the administrator before doing anything else, and MUST deny all others without revealing data. Interface checks alone are not sufficient.
- **FR-028**: Every settings change MUST write an audit entry, in the same operation as the change, recording the action, the settings entity, and the names of the fields that changed. Viewing the dashboard, Publishing view, or audit log MUST NOT write audit entries.
- **FR-029**: The new pages (Dashboard, Publishing, Site settings, Audit log) MUST be reachable from the existing admin navigation, use the shared dark theme, admin layout, and admin density rules, show status as text-labelled badges, and MUST NOT be indexable by search engines.
- **FR-030**: All new admin pages MUST show clear loading, empty, no-results, and error states, and MUST be fully usable by keyboard with a visible focus indicator.
- **FR-031**: When a new content module is delivered, it MUST be available in both the dashboard and the Publishing view without separate configuration by the administrator.

### Key Entities *(include if feature involves data)*

- **Content item (cross-module view)**: A read-only summary of any content item with a saved status: module, content type, identifier, title or name, status, and last-updated time.
- **Site settings**: The single record of site-wide public values: site title, tagline, default description, default social image (a reference to a media asset), ordered navigation links, and last-updated time.
- **Navigation link**: An entry in the site settings navigation list with a label, a destination (same-site path or HTTPS address), and a position in the order.
- **Audit entry**: An existing append-only record of one administrative change: actor, action, entity type, entity identifier, optional summary, optional changed field names, and creation time. This feature reads it; it never changes or removes it.
- **Media asset**: The existing media library record, referenced by site settings as the default social image.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With up to 5,000 content items across all modules, the dashboard shows complete, correct counts within 2 seconds of opening.
- **SC-002**: With 10 Review items distributed across at least three modules, the admin can identify all 10 from the Publishing view in under 30 seconds, without opening a module editor.
- **SC-003**: In a seeded test, 100% of dashboard counts and Publishing view results match the actual statuses of the seeded content.
- **SC-004**: The admin can change the site title and reorder a navigation link, save, and see the change on the public site in under 2 minutes end to end (including the 60-second visibility window).
- **SC-005**: With 10,000 audit entries, the first page of the log, and the first page of any filtered view, appears within 2 seconds.
- **SC-006**: 100% of direct backend calls to this feature's admin operations by signed-out and non-admin callers are denied in automated tests, and none return data.
- **SC-007**: Automated checks confirm that no backend operation exists that updates or deletes audit entries.
- **SC-008**: 100% of successful settings saves that change values produce exactly one audit entry listing the changed field names. Dashboard, Publishing, and Audit log views create no audit entries.
- **SC-009**: The public site renders with a valid title and navigation in 100% of cases, including before settings are first saved and after the default social image becomes unusable.

## Assumptions

- The platform foundation (feature 001) provides admin sign-in, the admin shell and navigation, the backend admin check, and audit recording. The content modules (features 002, 003, 005, 006, 007) and media management (004) are dependencies; existing module publication rules still apply.
- There is a single owner-administrator; the optional EDITOR role and any multi-user approval workflow are out of scope. "Review" remains a non-public status label like Draft, and the admin can move items between statuses directly in each module (consistent with features 002 to 007).
- The Publishing view is for finding and navigating to content; status changes stay in each module's editor so module-specific publication rules are not duplicated. Bulk status changes are out of scope.
- "Filter by entity" in the audit log covers both entity type (for example all articles) and a single entity (one article's history).
- The audit log actor is shown using the recorded administrator identity; with one admin, a readable label for the known admin identity is sufficient.
- Audit entries are retained indefinitely; retention, export, and archiving of the audit log are out of scope.
- Navigation is a single flat list (no nested menus) used by the public site's shared header; a footer or secondary navigation is out of scope.
- The 60-second public visibility window for settings changes matches the content freshness expectation used by earlier modules.
- Per-page metadata provided by individual modules takes precedence over the site defaults; the defaults fill gaps only.
- Planning must verify that publishing the selected social image through saved public site settings complies with the constitution's published-only media rules. If those rules do not permit this publication path, a constitution amendment is required before implementation.
- Analytics views, page-view tracking, and any visitor-facing changes other than using the settings values are out of scope.
