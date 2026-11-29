# Feature Specification: Personal Portfolio Module

**Feature Branch**: `002-personal-portfolio-module`

**Created**: 2026-11-15

**Status**: Draft

**Input**: User description: "Personal Portfolio module (roadmap Milestone 07). Public pages presenting a personal introduction and biography, professional experience, education, technical skills grouped by category, professional certifications, and contact details with external professional links. Admin pages to create, edit, order, and publish each of these without changing code, using the draft/review/published/archived lifecycle, with public pages showing published content only and every admin change written to the audit log. Uses the shared dark theme. See docs/Product_Requirements_Light.md (PF-01, PF-02, PF-04, PF-05), docs/Data_Model_and_Schema_Conventions.md (portfolio tables: profile, experiences, education, certifications, skills), and docs/Design_System.md. Out of scope for now: resume/CV download (PF-03) and the profile photo, which depend on Media Management and will be added after it."

## Clarifications

### Session 2026-11-15

- Q: What fixed set of "kind" values should external profile links use? → A: Fixed set: GitHub, LinkedIn, Website, Other
- Q: Should skill category names be matched exactly as typed, or normalized so different casing/spacing doesn't create duplicate groups? → A: Normalize for grouping (trim + case-insensitive match), display using the first-entered casing
- Q: Should the public profile email be displayed as a plain, crawlable mailto link, or protected against automated scraping? → A: Lightly obfuscated/assembled display (still a working mailto link) to deter scraping
- Q: When an admin has worked multiple roles at the same company over time, should the spec treat each role as a fully independent experience entry, or should entries be groupable under one company heading? → A: Each role is a fully independent experience entry; no grouping by company

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor reads the introduction and biography (Priority: P1)

A visitor opens the portfolio and sees who the owner is: display name, a one-line headline, location (if provided), and a longer biography written in formatted text. This is the front door of the personal site and the first thing a recruiter, client, or peer reads.

**Why this priority**: It is the minimum viable personal portfolio. With only this story, the site already introduces its owner (PRD PF-01). Every other story builds on the profile.

**Independent Test**: Publish the profile in the admin area, open the public portfolio as an anonymous visitor, and confirm the name, headline, and biography are shown. Set the profile back to draft and confirm the visitor no longer sees it.

**Acceptance Scenarios**:

1. **Given** the profile is published, **When** a visitor opens the portfolio, **Then** the display name, headline, and biography are shown, with the biography's formatting (headings, lists, links, emphasis) rendered readably and no raw markup visible.
2. **Given** the profile is in draft, review, or archived status, **When** a visitor opens the portfolio, **Then** no profile content is shown and the page presents a neutral "nothing published yet" state instead of an error.
3. **Given** the profile has no location, **When** a visitor views it, **Then** the location is simply omitted with no empty label or gap.

---

### User Story 2 - Admin manages the profile and publishes it without code changes (Priority: P1)

The signed-in admin edits the single profile record (display name, headline, biography, location, public email, external links) in the admin area, previews the result, moves it through the draft → review → published → archived lifecycle, and sees the change reflected on the public site once published.

**Why this priority**: PRD PF-05 requires that the owner can edit everything without code changes. Without admin editing, the public pages in Story 1 have no content source, so this is co-equal with Story 1.

**Independent Test**: Sign in as the admin, edit the profile, save as draft, confirm the public site is unchanged, publish, and confirm the public site now shows the edit. Confirm an audit entry exists for each change.

**Acceptance Scenarios**:

1. **Given** the admin is signed in, **When** they open the profile editor, **Then** they see the current values for every profile field and can change them.
2. **Given** the admin submits a profile with a missing display name, headline, or biography, **When** they save, **Then** the save is rejected with a clear message identifying each missing field and nothing is stored.
3. **Given** a draft profile, **When** the admin sets its status to published, **Then** the public page shows it right away (subject to normal page refresh) and the audit log records the status change.
4. **Given** a published profile, **When** the admin edits the biography and saves, **Then** the edit appears on the public page (published content is edited live; there is no separate draft copy).
5. **Given** a non-admin or signed-out user, **When** they attempt to view or change profile data through the admin area, **Then** access is denied by the system itself, not merely hidden in the interface.

---

### User Story 3 - Visitor sees experience, education, skills, and certifications (Priority: P1)

A visitor sees the owner's professional background: work experience (company, title, location, dates, summary), education (institution, credential, field of study, dates, summary), technical skills grouped by category (for example "Languages", "Frameworks"), and professional certifications (name, issuer, issue and expiry dates, link to verify the credential).

**Why this priority**: PRD PF-02. This is the substantive evidence of qualification that visitors come for.

**Independent Test**: Publish at least one entry of each type plus one draft, one in review, and one archived entry. As an anonymous visitor, confirm only the published entries appear, in the admin-defined order, and that skills are grouped under their category headings.

**Acceptance Scenarios**:

1. **Given** published experience entries, **When** a visitor views the portfolio, **Then** each entry shows company, title, optional location, a date range, and a formatted summary, in the order set by the admin.
2. **Given** an experience entry with no end date, **When** it is shown, **Then** it displays as current/present rather than showing a blank or invalid date.
3. **Given** published education entries, **When** a visitor views the portfolio, **Then** each shows institution and credential, plus field of study, dates, and summary only when provided.
4. **Given** published skills belonging to several categories, **When** a visitor views the portfolio, **Then** skills appear grouped under their category heading, with groups and the skills inside each group in the admin-defined order.
5. **Given** published certifications, **When** a visitor views the portfolio, **Then** each shows name and issuer, plus issue date, expiry date, and a verification link only when provided; a certification whose expiry date has passed is clearly marked as expired.
6. **Given** entries in draft, review, or archived status, **When** a visitor views the portfolio, **Then** none of those entries (or any trace of them, such as an empty heading for a skill group with no published skills) are shown.
7. **Given** a section with no published entries, **When** a visitor views the portfolio, **Then** that section is omitted entirely rather than shown empty.

---

### User Story 4 - Admin creates, edits, orders, and publishes background entries (Priority: P2)

The admin manages experience, education, skills, and certifications from admin list and form pages: create an entry, edit it, change its status through the lifecycle, reorder entries within a section, and archive entries no longer wanted. Draft entries that were created by mistake can be permanently deleted; anything that has been published is archived instead.

**Why this priority**: Completes PF-05 for the list-type content. It depends on the data model established in earlier stories but is separately deliverable once those exist.

**Independent Test**: As the admin, create an entry of each type, reorder two entries in one section, publish them, and confirm the public order matches. Archive one and confirm it disappears publicly but remains in the admin list. Delete a never-published draft and confirm it is gone.

**Acceptance Scenarios**:

1. **Given** the admin is signed in, **When** they open the admin list for experience, education, skills, or certifications, **Then** they see all entries regardless of status, with each entry's status clearly labelled and filterable.
2. **Given** the admin creates a new entry, **When** they save it, **Then** it starts as a draft, is placed at the end of its section's order, and is not visible publicly.
3. **Given** an entry with invalid data (for example an end date earlier than its start date, or a credential link that is not a valid web address), **When** the admin saves, **Then** the save is rejected with a field-level message and nothing is stored.
4. **Given** several entries in a section, **When** the admin moves an entry up or down, **Then** the new order is saved and the public page reflects it.
5. **Given** an entry that is or was published, **When** the admin removes it, **Then** it is archived (hidden publicly, still listed in admin and restorable), not permanently deleted.
6. **Given** an entry that is still a draft and was never published, **When** the admin deletes it, **Then** it is permanently removed after an explicit confirmation.
7. **Given** a skill's category is changed or a new category name is typed, **When** the admin saves, **Then** the skill appears under the new category publicly, with no separate category-management step.

---

### User Story 5 - Visitor finds contact details and external professional links (Priority: P2)

A visitor can find how to reach the owner and where to see their professional presence elsewhere: a public email address (if the owner chose to show one) and a set of labelled external links (for example source hosting, professional network profile, personal website). Links open the external destination and are clearly identifiable by purpose.

**Why this priority**: PRD PF-04. Valuable, but the site is still useful as a read-only portfolio without it, and it reuses the profile record from Story 2.

**Independent Test**: Add an email and three external links to the profile, publish it, and as a visitor confirm each is displayed with its label and works as a link. Remove one link in the admin and confirm it disappears.

**Acceptance Scenarios**:

1. **Given** a published profile with an email and external links, **When** a visitor views the contact area, **Then** the email is shown as a working contact action rendered so it is not plain crawlable text in the page source (deterring scraping), and each link is shown with its label and kind (GitHub, LinkedIn, Website, or Other).
2. **Given** the admin adds, edits, reorders, or removes external links in the profile editor, **When** they save and the profile is published, **Then** the public page reflects exactly the saved list in the saved order.
3. **Given** a link whose address is not a valid secure web address, **When** the admin saves, **Then** the save is rejected with a clear message.
4. **Given** the profile has no email and no links, **When** a visitor views the portfolio, **Then** no contact section is shown.
5. **Given** an external link, **When** a visitor follows it, **Then** it opens the destination without passing the visitor's originating-page information to that site.

---

### User Story 6 - Every admin change is auditable (Priority: P2)

The owner can later review what was changed in the portfolio, when, and by whom. Every create, edit, reorder, status change, archive, and delete in this module produces an audit record naming the action, the entity, and which fields changed, without storing the full content.

**Why this priority**: A non-negotiable project rule (every administrative change is audited) and part of the feature's stated scope; it is cross-cutting, so it ranks after the primary content stories.

**Independent Test**: Perform one of each admin action across the five content types, then inspect the audit log and confirm one record per action with correct action name, entity, actor, and changed field names, and no biography or summary text inside the records.

**Acceptance Scenarios**:

1. **Given** the admin performs any create, edit, reorder, status change, archive, or delete in this module, **When** the action succeeds, **Then** exactly one audit record is written identifying the actor, action, entity type, entity identifier, and names of the fields changed.
2. **Given** an action that is rejected (validation failure or not authorized), **When** it fails, **Then** no content change is stored and no audit record claims a change occurred.
3. **Given** an audit record, **When** it is inspected, **Then** it contains no full biography, summary, email, or other content bodies.

---

### Edge Cases

- The profile has never been created: the admin editor opens with a blank, ready-to-fill form; the public page shows a neutral "not published yet" state, never an error.
- Only some entries in a section are published: only those are shown, and ordering among them still follows the admin order even if hidden entries sit between them.
- Two entries have the same order position: they are ordered consistently by creation time so the page does not flip between loads.
- A skill group contains only unpublished skills: the group heading is not shown publicly.
- Start/end dates may be given as a full date or only year and month; both display sensibly (for example "Mar 2021" vs. "12 Mar 2021"). Dates with an end before the start are rejected.
- A certification with an expiry date in the past is still shown if published, but marked expired; one with no expiry date is never marked expired.
- A very long biography or summary: it is accepted up to a documented limit and displays without breaking the page layout; over-limit input is rejected with a clear message.
- Text that contains markup/script-like content: it is rendered inert (never executed) on the public page.
- The admin loses their session mid-edit: the save is rejected as unauthorized and the unsaved input is not silently lost from the form.
- Two admin sessions edit the same record: the last saved change wins and each is audited.
- An external link or credential link uses an insecure or non-web scheme: rejected on save.
- Public visitors on small screens or using only a keyboard or screen reader: all sections are readable and operable.

## Requirements *(mandatory)*

### Functional Requirements

**Public pages**

- **FR-001**: The system MUST provide public portfolio pages, viewable without signing in, that present the owner's introduction and biography, professional experience, education, technical skills grouped by category, professional certifications, and contact details with external links.
- **FR-002**: Public pages MUST show only content whose status is "published". Content in draft, review, or archived status MUST NOT appear anywhere on public pages, in page metadata, or in any publicly reachable data.
- **FR-003**: Each public section (experience, education, skills, certifications, contact) MUST be omitted entirely when it has no published content, and the pages MUST present a neutral state when nothing at all is published.
- **FR-004**: Public entries within a section MUST appear in the order set by the admin; entries with equal order position MUST appear in a stable, consistent order.
- **FR-005**: Skills MUST be displayed grouped under their category name; category names MUST be matched for grouping after trimming whitespace and ignoring case, displayed using the casing of the first skill entered for that category; a group MUST appear only if it contains at least one published skill, and groups MUST appear in a consistent admin-defined order.
- **FR-006**: Markdown-formatted fields (biography, experience summary, education summary) MUST be rendered as formatted text on public pages, and any embedded markup or script MUST be rendered inert.
- **FR-007**: Dates MUST display in a human-readable form, tolerate year-and-month-only values, and show "Present" for experience entries without an end date.
- **FR-008**: Certifications whose expiry date has passed MUST be visibly marked as expired; certifications without an expiry date MUST NOT be marked.
- **FR-009**: External links MUST open their destination in a way that does not leak the originating page to the destination, and MUST be identifiable by label and kind; the profile's public email, when present, MUST be rendered so it is not plain crawlable text in the page source, while remaining a working contact action for visitors.
- **FR-010**: Public pages MUST use the project's single shared dark theme and documented design tokens, meet baseline accessibility (semantic structure, keyboard operability, visible focus, sufficient contrast, responsive layout, color never the only signal), and respect reduced-motion preferences.
- **FR-011**: Public pages MUST provide appropriate page titles and descriptions for search and sharing, built from published content only.

**Admin management**

- **FR-012**: The system MUST provide admin pages, reachable from the existing admin navigation, to manage the profile, experience entries, education entries, skills, and certifications.
- **FR-013**: The admin MUST be able to create, edit, and change the status of every item through the lifecycle draft → review → published → archived without any code change; status may be moved to any of the four values by the admin.
- **FR-014**: The profile MUST be a single record: the admin can edit it but cannot create a second one or delete it. It consists of display name, headline, biography, optional location, optional public email, an ordered list of labelled external links (each with label, web address, and a kind chosen from GitHub, LinkedIn, Website, or Other), and a status.
- **FR-015**: Experience entries MUST support company, title, optional location, start date, optional end date, a formatted summary, an admin-defined order, and a status; each experience entry is independent and MUST NOT be grouped or nested under another entry, even when two entries share the same company.
- **FR-016**: Education entries MUST support institution, credential, optional field of study, optional start and end dates, optional formatted summary, an admin-defined order, and a status.
- **FR-017**: Skills MUST support a name, a category name (free text, for example "Languages"), an admin-defined order, and a status; categories exist only as the names used by skills, are matched for grouping case- and whitespace-insensitively, and need no separate management.
- **FR-018**: Certifications MUST support name, issuer, optional issue date, optional expiry date, optional credential verification link, an admin-defined order, and a status.
- **FR-019**: The admin MUST be able to reorder entries within each of experience, education, skills (within a category), and certifications, and the saved order MUST be what visitors see.
- **FR-020**: Newly created entries MUST default to draft status and be placed last in their section's order.
- **FR-021**: Admin lists MUST show all entries regardless of status with a clearly labelled status, and MUST allow filtering by status.
- **FR-022**: Removing an entry that is or ever was published MUST archive it (soft delete, still visible in admin and restorable). Permanent deletion MUST be allowed only for entries that are still drafts and have never been published, and MUST require explicit confirmation.
- **FR-023**: Editing a published item MUST update the public view directly; there is no separate pending copy at launch.
- **FR-024**: The system MUST validate all admin input and reject invalid saves with field-level messages, storing nothing: required fields present; text lengths within documented limits; end date not before start date; dates in a valid calendar form (full date or year-and-month); external and credential links valid secure web addresses; email in a valid format.
- **FR-025**: The admin pages MUST NOT be indexable by search engines, consistent with the existing admin area.

**Security and audit**

- **FR-026**: Every admin read and write operation in this module MUST be authorized by the system's backend itself using the verified admin identity; hiding links or pages in the interface MUST NOT be the only protection. Non-admin and signed-out requests MUST be denied.
- **FR-027**: Anything a visitor can request MUST only ever return published content, and requests that serve visitors MUST be kept distinct from requests that serve the admin so that unpublished content cannot be obtained through the public path.
- **FR-028**: Every successful admin create, edit, reorder, status change, archive, and delete in this module MUST write exactly one audit record containing actor, action, entity type, entity identifier, and the names of changed fields, and MUST NOT include full content bodies, email addresses, or credentials.
- **FR-029**: A rejected operation (validation failure or authorization failure) MUST NOT change stored content and MUST NOT produce an audit record that implies a change occurred.
- **FR-030**: The first time an item becomes published, the system MUST record its publication time and retain it if the item is later archived.

**Scope boundaries**

- **FR-031**: This feature MUST NOT include resume/CV download (PF-03) or a profile photo; the profile and public pages MUST be structured so these can be added later without redesigning existing content, and MUST NOT show placeholders or broken controls for them in the meantime.

### Key Entities

- **Profile**: The single owner introduction. Display name, headline, biography (formatted text), optional location, optional public email, an ordered list of external links (label, web address, kind: GitHub, LinkedIn, Website, or Other), status, last-updated time, and first-published time. Exactly one exists.
- **Experience entry**: A job or role. Company, title, optional location, start date, optional end date (absent means current), formatted summary, order position, status, last-updated time.
- **Education entry**: A school, course, or program. Institution, credential, optional field of study, optional start and end dates, optional formatted summary, order position, status, last-updated time.
- **Skill**: A single technical skill. Name, category name used for grouping, order position, status, last-updated time. Skills whose category names match after trimming whitespace and ignoring case form one displayed group, shown with the casing of whichever skill in that group was entered first.
- **Certification**: A professional credential. Name, issuer, optional issue date, optional expiry date, optional verification link, order position, status, last-updated time.
- **Audit record** (existing shared record): One entry per admin change, identifying actor, action, entity, and changed field names only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can reach and read the owner's introduction, experience, education, skills, certifications, and contact details from the public site in 3 or fewer page views, without signing in.
- **SC-002**: In testing with a mix of draft, review, published, and archived items in every content type, 100% of non-published items are absent from every public page and every publicly reachable response.
- **SC-003**: The admin can create, fill in, and publish a new entry in any content type in under 2 minutes, and a published edit is visible to visitors within 1 minute of saving.
- **SC-004**: The admin can update any portfolio content item (text, order, or status) entirely through the admin pages, with zero code changes or redeployments required.
- **SC-005**: 100% of successful admin changes in this module (create, edit, reorder, status change, archive, delete) have a matching audit record, and 0% of audit records contain full content bodies.
- **SC-006**: 100% of admin operations attempted by a signed-out or non-admin identity are denied, verified at the system level independent of the interface.
- **SC-007**: Reordering entries in the admin area is reflected in the exact same order on the public page in 100% of tested cases, including entries with equal order position.
- **SC-008**: All public portfolio pages pass a baseline accessibility review: fully keyboard operable, visible focus, text contrast at least WCAG AA, readable on screens from 320 px wide upward without horizontal scrolling.
- **SC-009**: Invalid input (missing required fields, reversed date ranges, invalid or insecure links, malformed email, over-limit text) is rejected with a field-level message in 100% of tested cases, with no data stored.

## Assumptions

- The platform admin sign-in and admin shell from feature 001 are already in place and are reused: a single owner-administrator, the existing admin navigation, and the existing shared audit log. This feature adds navigation entries and pages to them.
- The "Product_Requirements_Light.md" and "Data_Model_and_Schema_Conventions.md" references in the request correspond to the existing `docs/Product Requirements.md` and `docs/Data Model and Schema Conventions.md`; `docs/Design System.md` is the design reference.
- "Review" is a selectable status label in the lifecycle that is treated as non-public, like draft; no separate approval workflow is required (there is only one admin).
- The profile is a single record; it can be edited but not created twice or deleted. Its status controls whether the introduction and contact areas are public.
- The public portfolio presents all sections on a small number of pages (a home/introduction page plus background content); exact page layout and routing are decided in planning.
- Skills are ordered by the admin as a flat list; the display order of categories follows the order of the first skill in each category. No separate category-management screen is provided.
- Dates are stored as calendar dates without time zone: full date, or year and month when the day is unknown.
- External link "kind" is chosen from a fixed set: GitHub, LinkedIn, Website, or Other.
- Reordering is performed with simple move-up/move-down controls; drag-and-drop is not required.
- Text-length limits (for example biography and summaries) will be set during planning at generous but bounded values.
- Resume/CV download (PF-03) and the profile photo are explicitly out of scope; both depend on Media Management (Milestone 06) and will be specified as a follow-up feature (`/speckit-specify Add resume/CV download and profile photo ... PF-01 and PF-03`).
- Visitors need no accounts, cookies, or analytics for this feature; there are no contact forms (Contact & Feedback is a separate later module), only displayed contact details.
- Public pages tolerate normal refresh latency, with changes visible within about one minute of publishing.
