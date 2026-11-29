# Feature Specification: Photography Portfolio

**Feature Branch**: `005-photography-portfolio`

**Created**: 2026-11-16

**Status**: Draft

**Input**: User description: "Photography Portfolio module (roadmap Milestone 09). Visitors can browse a gallery and albums organized by collection (Bird Photography, Wildlife, Nature, General Photography), see featured photographs, and open a photograph page showing the image, title, description, species (where applicable), camera and lens, exposure details, capture date, and an optional general location label. Images load responsively at appropriate sizes and can be viewed at high resolution in a full-screen viewer. Visitors can filter by species. Admin can upload photographs, assign collection, albums, species, tags, and featured status, and publish them using the draft/review/published/archived lifecycle. EXIF data is extracted on upload and the admin can correct the curated display values (camera, lens, capture date, exposure) before publishing. Location is a free-text label only, with no coordinates stored. Admin manages species, albums, collections, and tags. Alt text is required before a photograph can be published. Public pages show published photographs only and never expose unpublished images. Every admin change is written to the audit log. Uses the shared dark theme and follows the photography rules in the Design System: photos sit directly on the neutral background, original aspect ratios, no borders, shadows, or colored overlays, and captions in muted text below. Depends on: Media Management. Out of scope: search beyond species filtering and RAW file support. See docs/Product_Requirements_Light.md (PH-01 to PH-06), docs/Data_Model_and_Schema_Conventions.md (photographs, photoAlbums, photoCategories, photoTags, species, mediaAssets), and docs/Design_System.md (section 8)."

## Clarifications

### Session 2026-11-16

- Q: Can one uploaded image be used by more than one photograph entry? → A: No, one photograph per image (an image backs at most one photograph).
- Q: When filtering the gallery by species, can a visitor pick more than one species at once? → A: No, one species at a time (combinable with a collection).
- Q: Where can the admin write a photograph's alt text? → A: On the photograph's edit page and in the media library; it is stored with the image either way.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor browses the gallery by collection and sees featured work (Priority: P1)

A visitor opens the photography page and sees the published photographs as a gallery that keeps every image at its original shape. Featured photographs are presented first so the strongest work is seen immediately. The visitor can narrow the gallery to one of the four collections (Bird Photography, Wildlife, Nature, General Photography) and return to the full gallery. Selecting a photograph opens its page.

**Why this priority**: PRD PH-01. This is the entry point to the photography section and the smallest slice that already shows visitors the owner's work.

**Independent Test**: Publish photographs across the four collections (two featured), plus one draft, one in review, and one archived photograph. As an anonymous visitor open the photography page and confirm only the published photographs appear, featured ones first, each linking to its own page. Choose each collection and confirm only that collection's published photographs are shown.

**Acceptance Scenarios**:

1. **Given** published photographs exist, **When** a visitor opens the photography page, **Then** each is shown as an image with its title in muted text below it, and selecting one opens its photograph page.
2. **Given** some published photographs are featured, **When** the gallery is shown, **Then** a featured section appears before the rest of the gallery, and featured photographs are visibly identified as featured by a text label or heading, not by color alone.
3. **Given** published photographs in several collections, **When** a visitor selects a collection, **Then** only published photographs in that collection are listed, the active collection is clearly indicated, and the visitor can clear the choice to see all photographs again.
4. **Given** the collection choices, **When** they are displayed, **Then** they appear in the admin-defined order and offer only collections that contain at least one published photograph.
5. **Given** photographs of mixed orientation (landscape, portrait, panoramic), **When** the gallery is shown, **Then** every image keeps its original aspect ratio, sits directly on the page background with no frame, border, shadow, colored overlay, or forced square crop, and a neutral placeholder appears while it loads.
6. **Given** photographs in draft, review, or archived status, **When** a visitor opens the photography page or any collection view, **Then** none of them, nor their images, appear.
7. **Given** no photograph is published, **When** a visitor opens the photography page, **Then** a neutral "no photographs published yet" message is shown, never an error.
8. **Given** a very large gallery, **When** the visitor scrolls or pages through it, **Then** more photographs load progressively without the page becoming unusable.

---

### User Story 2 - Visitor opens a photograph page (Priority: P1)

A visitor opens a single photograph and sees the image large, with its title and description, the species (when the photograph has one), the camera and lens, the exposure details (focal length, aperture, shutter speed, ISO), the capture date, and a general location label when one was provided. Each photograph has a stable, readable address that can be shared.

**Why this priority**: PRD PH-02. This is the substance of the photography section and the reason visitors browse the gallery.

**Independent Test**: Publish one photograph with every detail filled in and another with only the required details. Open each address as an anonymous visitor and confirm every provided detail is shown, every absent detail is omitted cleanly, and an address for an unpublished photograph returns "not found".

**Acceptance Scenarios**:

1. **Given** a published photograph, **When** a visitor opens its page, **Then** the image, title, and the details that exist for it are shown, with the title, description, and metadata placed below the image in muted text.
2. **Given** a photograph with a species, **When** its page is shown, **Then** the common name and (when recorded) scientific name are displayed, and the species links to the gallery filtered by that species.
3. **Given** a photograph with camera, lens, exposure, and capture date values, **When** its page is shown, **Then** each is displayed in plain readable form (for example "f/2.8", "1/1000 s", "ISO 400", "600 mm"), using the curated values set by the admin and never the raw extracted data.
4. **Given** a photograph that has a location label, **When** its page is shown, **Then** the label is displayed as text only; **and given** a photograph without one, **Then** no location heading, label, or placeholder appears.
5. **Given** a photograph that lacks a description, species, camera, lens, any exposure value, or capture date, **When** its page is shown, **Then** each missing item is omitted entirely with no empty heading, dash, or placeholder.
6. **Given** a photograph in one collection, in zero or more albums, and with zero or more tags, **When** its page is shown, **Then** the collection and any published albums it belongs to are shown as links, and its tags as plain labels.
7. **Given** a visitor requests the address of a photograph that is draft, in review, archived, deleted, or does not exist, **When** the page loads, **Then** they get the same "not found" result in every case, revealing nothing about whether the photograph exists.
8. **Given** a photograph's text contains markup or script-like content, **When** it is displayed, **Then** it is rendered as inert plain text and never executed.
9. **Given** any public photograph page or gallery item, **When** its image is shown, **Then** it has meaningful alt text.
10. **Given** the data that serves a photograph page, **When** it is inspected, **Then** it never includes raw EXIF data, GPS coordinates, uploader identity, or the original filename.

---

### User Story 3 - Visitor browses albums (Priority: P1)

A visitor opens the albums page and sees every published album with its title, short description, and a cover photograph. Opening an album shows its title, description, and the published photographs it contains, ordered newest capture date first. Visitors reach albums from the photography page and from a photograph's page.

**Why this priority**: PRD PH-01 (gallery *and albums*). Albums are the second way to browse the work and are in the request's headline scope.

**Independent Test**: Publish two albums (one containing a mix of published and unpublished photographs) and keep one album in draft. As an anonymous visitor confirm only the published albums are listed, each album shows only its published photographs in capture-date order, and the draft album's address returns "not found".

**Acceptance Scenarios**:

1. **Given** published albums exist, **When** a visitor opens the albums page, **Then** each is listed with title, description, cover photograph, and in the admin-defined order, and selecting one opens its album page.
2. **Given** an album page, **When** it is displayed, **Then** it lists only the published photographs assigned to that album, newest capture date first, with the same gallery presentation and design rules as the main gallery.
3. **Given** an album with some unpublished photographs, **When** a visitor views it, **Then** those photographs and their count are not revealed.
4. **Given** an album whose chosen cover photograph is not published (or no cover is chosen), **When** the album is listed, **Then** its newest published photograph is used as the cover; an album with no published photographs is not listed and its address returns "not found".
5. **Given** an album in draft, review, or archived status, **When** a visitor requests it, **Then** it is absent from the list, its address returns "not found", and its photographs remain visible in the main gallery if they are themselves published.
6. **Given** a visitor is on an album page, **When** they narrow it by collection, **Then** only the album's published photographs in that collection are shown.
7. **Given** no album is published, **When** a visitor opens the albums page, **Then** a neutral empty message is shown, never an error.

---

### User Story 4 - Visitor views photographs responsively and at high resolution (Priority: P1)

Photographs load quickly at a size suited to the visitor's screen: small versions in the gallery grid, larger versions on the photograph page, and a high-resolution version only when the visitor asks to see the photograph full screen. In the full-screen viewer the photograph fills the available space on a neutral background, and the visitor can zoom in to inspect detail, move to the next or previous photograph, and close the viewer.

**Why this priority**: PRD PH-03. Photography is image-heavy; without appropriately sized loading the section is slow on phones, and without a high-resolution view the photographs cannot be appreciated.

**Independent Test**: Load the gallery on a narrow phone-sized screen and a wide desktop screen and confirm the images delivered are sized to each and the original full-size file is not delivered to either. Open the full-screen viewer, confirm the high-resolution version is only requested then, and operate every viewer control with the keyboard alone.

**Acceptance Scenarios**:

1. **Given** the gallery on any screen, **When** the images load, **Then** each is delivered at a size appropriate to its displayed size and the visitor's screen, and the full-size master is never delivered to every device for the grid.
2. **Given** images still loading, **When** the page first appears, **Then** neutral placeholders reserve each image's space at its true aspect ratio so the layout does not jump, and the placeholder is never blue or otherwise colored.
3. **Given** a gallery, album, or photograph page, **When** the visitor activates "view full screen" on a photograph, **Then** a full-screen viewer opens showing that photograph at high resolution on the page background color (or marginally darker), with no frame, border, shadow, or colored overlay on the photograph.
4. **Given** the full-screen viewer is open on a photograph from a gallery or album, **When** the visitor chooses next or previous (by control, keyboard arrow keys, or swipe), **Then** the adjacent published photograph from the set being browsed is shown; there is no navigation to a photograph outside published content.
5. **Given** the viewer is open, **When** the visitor presses Escape or activates the close control, **Then** the viewer closes and focus returns to where the visitor was.
6. **Given** the viewer is open, **When** the visitor zooms in, **Then** they can inspect the photograph at its full available resolution and pan around it, and can return to the fitted view.
7. **Given** the viewer's controls, **When** they are displayed, **Then** they are neutral in color, with the accent color only on the active control, and are operable by keyboard with visible focus and announced to assistive technology.
8. **Given** a visitor who prefers reduced motion, **When** the viewer opens, closes, or changes photograph, **Then** transitions are minimal or absent.
9. **Given** the viewer is open, **When** the photograph's title and caption details are available, **Then** they are reachable from the viewer in muted text and are not placed on top of the photograph in a colored overlay.

---

### User Story 5 - Admin uploads, describes, and publishes a photograph (Priority: P1)

The signed-in admin uploads a photograph (or picks an already uploaded image from the media library), gives it a title and optional description, assigns it to one collection, to any number of albums, optionally to a species, and to any number of tags, optionally sets a general location label, and marks it featured if wanted. It starts as a draft. After reviewing it, the admin moves it through draft → review → published → archived. A photograph cannot be published until its image has alt text.

**Why this priority**: PRD PH-05. Without admin authoring the public pages have no content source, so this is co-equal with the public stories.

**Independent Test**: Sign in as admin, upload a JPEG, fill in the title, collection, species, albums, tags, and location label, and confirm it is a draft that visitors cannot see. Try to publish without alt text and confirm refusal; add alt text, publish, and confirm it appears publicly. Edit it and confirm the edit appears; archive it and confirm it disappears publicly but stays in the admin list. Confirm an audit record exists for each change.

**Acceptance Scenarios**:

1. **Given** the admin is signed in, **When** they upload a new image or choose an existing ready image from the media library for a new photograph, **Then** a photograph is created as a draft, not featured, with no one able to see it publicly.
2. **Given** a photograph being created or edited, **When** the admin saves with a missing required value (title, collection, image), **Then** the save is rejected with a field-level message for each problem and nothing is stored.
3. **Given** a title, **When** the photograph is first saved, **Then** a readable address is proposed from the title and shown to the admin; the admin can edit it, and an address already used by another photograph is rejected with a clear message.
4. **Given** a photograph that already has a published address, **When** the admin changes the title, **Then** the address does not change on its own.
5. **Given** a photograph whose image has no alt text, **When** the admin tries to publish it, **Then** publishing is rejected with a message that alt text is required; the admin can enter alt text for the image without leaving the photograph's edit page, after which publishing succeeds.
6. **Given** a draft or review photograph meeting every publish requirement, **When** the admin sets it to published, **Then** public pages show it and its first-publication time is recorded and retained if it is later archived.
7. **Given** a published photograph, **When** the admin edits and saves it, **Then** the edit is visible publicly right away (published content is edited live; there is no separate draft copy).
8. **Given** a photograph that is or ever was published, **When** the admin removes it, **Then** it is archived (hidden publicly, still listed in admin and restorable), not permanently deleted.
9. **Given** a photograph that is still a draft and was never published, **When** the admin deletes it after explicit confirmation, **Then** it is permanently removed; the underlying media asset is not deleted and becomes free for other uses.
10. **Given** an image that already backs a photograph, **When** the admin tries to create another photograph from the same image, **Then** the attempt is rejected with a clear message naming the existing photograph.
11. **Given** a non-admin or signed-out user, **When** they attempt to read or change photograph data through the admin area, **Then** access is denied by the system itself, not merely hidden in the interface.
12. **Given** the admin's photograph list, **When** it is displayed, **Then** it shows every photograph regardless of status, with a thumbnail, status, collection, and featured state clearly labelled, filterable by status and collection, and loading incrementally as it grows.

---

### User Story 6 - Admin reviews and corrects extracted camera data before publishing (Priority: P1)

When an image is uploaded, the camera information found inside the file (camera, lens, capture date, focal length, aperture, shutter speed, ISO) is read automatically and used to pre-fill the photograph's display values. The admin sees these values, corrects or clears any that are wrong or missing, and only the corrected display values are ever shown to visitors. The raw extracted data stays untouched and admin-only.

**Why this priority**: PRD PH-06. Raw camera data is frequently incomplete or wrong (adapted lenses, wrong clock), so correcting it before publication is part of the core workflow.

**Independent Test**: Upload a JPEG with camera data and one without. Confirm the first photograph's form is pre-filled and the second's is empty with no error. Change the lens, capture date, and aperture on the first, publish it, and confirm the public page shows the corrected values while the media library's raw data is unchanged.

**Acceptance Scenarios**:

1. **Given** an uploaded image with camera data, **When** the admin starts a photograph from it, **Then** camera model, lens model, capture date, focal length, aperture, shutter speed, and ISO are pre-filled from the extracted data where present.
2. **Given** an uploaded image with no usable camera data (for example a processed export), **When** the admin starts a photograph from it, **Then** the display values start empty and the photograph can still be saved and published with them blank.
3. **Given** pre-filled display values, **When** the admin edits or clears any of them and saves, **Then** the corrected values are stored on the photograph and are what visitors see.
4. **Given** the admin has corrected display values, **When** they look at the image's details in the media library, **Then** the raw extracted data is unchanged and still admin-only.
5. **Given** the admin enters an invalid value (a non-positive aperture, focal length, or ISO, a shutter speed that is not a recognizable duration, or a capture date in the future), **When** they save, **Then** the save is rejected with a field-level message and nothing is stored.
6. **Given** the extracted data contained location (GPS) information, **When** the photograph is created, **Then** no coordinates exist anywhere on the photograph and none are shown or stored by this feature; location can only be a text label entered by the admin.
7. **Given** a photograph with a location label, **When** the admin saves, **Then** the label is accepted as plain free text within the documented length limit, and no map, coordinates, or geocoding is performed.
8. **Given** a published photograph, **When** the admin later changes any display value, **Then** the change is visible publicly right away and is audited.

---

### User Story 7 - Visitor filters photographs by species (Priority: P2)

On the photography page, a visitor narrows the gallery to a single species and can clear the choice to see everything again. The chosen species is reflected in the page address so a filtered view can be shared or reloaded. The species filter can be combined with a collection choice.

**Why this priority**: PRD PH-04 (P2). The gallery is useful without it; the filter matters most to wildlife and bird photography fans as the collection grows.

**Independent Test**: Publish photographs of three species plus some with no species, and one unpublished photograph of a fourth species. Apply a species filter, then a species plus a collection, and confirm results match exactly; reload and confirm the filter persists; confirm the fourth species is not offered.

**Acceptance Scenarios**:

1. **Given** published photographs with various species, **When** a visitor selects one species, **Then** only published photographs of that species are listed.
2. **Given** a species and a collection are selected together, **When** the gallery is shown, **Then** only published photographs in that collection AND of that species are listed.
3. **Given** the species filter control, **When** it is displayed, **Then** it offers only species attached to at least one published photograph, labelled with the common name (and the species group, when recorded, to help scanning), so it never reveals species that exist only on unpublished photographs or only in the admin reference list.
4. **Given** a filter combination that matches nothing, **When** the gallery is shown, **Then** a clear "no matching photographs" message with a way to clear the filter is shown.
5. **Given** a filtered view, **When** the visitor reloads or shares its address, **Then** the same filters apply; unknown or invalid filter values in the address are ignored and the unfiltered gallery is shown.
6. **Given** a photograph that has no species, **When** a species filter is active, **Then** it is not listed.
7. **Given** a visitor is on a photograph's page, **When** they follow its species link, **Then** they land on the gallery filtered to that species.
8. **Given** the filter control, **When** it is used with the keyboard or a screen reader, **Then** it is fully operable and announces the active filter and the number of matching photographs.

---

### User Story 8 - Admin manages collections, albums, species, and tags (Priority: P2)

The admin maintains the lists used to classify photographs. Collections are the four seeded groupings, which can be renamed and reordered (and extended if the owner ever wants). Albums are curated groups with a title, description, cover photograph, order, and their own draft/review/published/archived lifecycle. Species are records with a common name, optional scientific name, and optional group. Tags are simple labels. A collection, species, or tag still used by a photograph cannot be deleted, so no photograph is ever left pointing at something missing.

**Why this priority**: Required for classification, filtering, and albums, but photographs can be authored first with the seeded collections and a small starting set, so it ranks after the core flows.

**Independent Test**: Confirm the four seeded collections exist. Create a species, tag, and album; assign them to a photograph; rename each and confirm the public pages show the new names; try to delete the in-use collection, species, and tag and confirm refusal; delete an unused species and confirm it is gone; publish and archive the album and confirm the public effect.

**Acceptance Scenarios**:

1. **Given** a fresh installation, **When** the admin opens collection management, **Then** the four collections (Bird Photography, Wildlife, Nature, General Photography) already exist in that order, and the admin can rename, reorder, and add collections.
2. **Given** the admin creates a species with a common name, **When** they save, **Then** an optional scientific name and optional group (for example "Raptors") can be provided, a readable address-safe identifier is generated, and a duplicate identifier is rejected with a clear message.
3. **Given** the admin creates a tag or collection, **When** they save, **Then** it gets a readable address-safe identifier unique within its type; duplicate names or identifiers are rejected with a clear message.
4. **Given** a collection, species, or tag assigned to any photograph in any status, **When** the admin tries to delete it, **Then** deletion is refused with a message saying it is in use; **and given** an unused one, **Then** deletion proceeds after explicit confirmation.
5. **Given** a collection, species, or tag is renamed, **When** a visitor views a photograph that uses it, **Then** the new name appears everywhere, since photographs reference it rather than copy it.
6. **Given** the admin creates an album, **When** they save, **Then** it requires a title, gets an editable unique readable address, starts as a draft placed last in the album order, and has an optional description and optional cover photograph.
7. **Given** an album's cover, **When** the admin chooses it, **Then** only a photograph assigned to that album can be chosen; removing a photograph from the album clears it as cover and the admin is told.
8. **Given** an album, **When** the admin sets it to published, **Then** it appears on the public albums page (if it has at least one published photograph); archiving hides it without affecting its photographs.
9. **Given** an album that is or ever was published, **When** the admin removes it, **Then** it is archived and restorable; an album that is still an unpublished draft that was never published can be permanently deleted after explicit confirmation, which removes it from its photographs' assignments without deleting the photographs.
10. **Given** the admin reorders albums or collections, **When** the change is saved, **Then** public pages follow the new order, with a stable tie-break for equal positions.
11. **Given** the admin edits a photograph, **When** they assign albums, **Then** they can choose any non-deleted album (including draft albums) so albums can be built before they are published.

---

### User Story 9 - Admin features photographs (Priority: P2)

The admin marks any photograph as featured or removes the featured mark from the photographs list or its edit page, and the public gallery's featured section follows the saved choice.

**Why this priority**: Curates what visitors see first but is not required for the basic browse or read flows.

**Independent Test**: Feature two published photographs and one draft photograph, then confirm the public featured section shows only the two published ones. Remove the featured mark from one and confirm it leaves the featured section but stays in the gallery.

**Acceptance Scenarios**:

1. **Given** a photograph, **When** the admin toggles its featured flag, **Then** the change is saved and, if the photograph is published, the public featured section reflects it immediately.
2. **Given** a draft, review, or archived photograph is marked featured, **When** a visitor opens the gallery, **Then** it does not appear anywhere, including the featured section.
3. **Given** several featured photographs, **When** the featured section is shown, **Then** they are ordered newest capture date first with a stable tie-break, and photographs without a capture date follow those with one.
4. **Given** no photograph is featured, **When** the gallery is shown, **Then** no featured section is rendered and the gallery has no empty heading.

---

### User Story 10 - Every admin change is auditable (Priority: P2)

The owner can later review what was changed in the photography section, when, and by whom. Every create, edit, status change, archive, delete, featured toggle, album and metadata assignment, alt text edit made through this feature, and every collection, album, species, and tag change produces an audit record naming the action, the entity, and the fields changed, without storing full content.

**Why this priority**: A non-negotiable project rule (every administrative change is audited); cross-cutting, so it ranks after the primary content stories.

**Independent Test**: Perform one of each admin action in this feature, then inspect the audit log and confirm one record per action with the correct action, entity, actor, and changed field names, and no description or caption text inside the records.

**Acceptance Scenarios**:

1. **Given** the admin performs any successful create, edit, status change, archive, delete, featured toggle, collection/album/species/tag assignment change, or alt text edit, **When** the action completes, **Then** exactly one audit record is written identifying actor, action, entity type, entity identifier, and names of the fields changed.
2. **Given** the admin creates, renames, reorders, publishes, archives, or deletes a collection, album, species, or tag, **When** the action completes, **Then** exactly one audit record is written in the same way.
3. **Given** an action that is rejected (validation failure, missing alt text, in-use deletion, or not authorized), **When** it fails, **Then** no content change is stored and no audit record claims a change occurred.
4. **Given** an audit record, **When** it is inspected, **Then** it contains no description, location label text, album description, or other content bodies, and no raw camera data or coordinates.

---

### Edge Cases

- No photographs, albums, species, or tags exist yet: the admin lists and forms open ready to fill (the four collections already exist); the public pages show neutral empty states, never errors.
- A photograph is moved back to draft or archived while a visitor has its page or the full-screen viewer open: the next load shows "not found" and its image stops being reachable publicly; images already on screen are not guaranteed to disappear instantly.
- An image is deleted from the media library while it backs a photograph: prevented, because an image backing a photograph is reported as in use (see Media Management).
- A photograph's image has its alt text edited or cleared in the media library after the photograph is published: the photograph continues to display; only publishing is gated on alt text being present, and the admin is shown which published photographs lack alt text.
- A very wide panoramic or very tall portrait image: displayed uncropped at its original aspect ratio in the gallery, on the photograph page, and in the viewer, without breaking the layout.
- A very small image (shorter than the gallery's display size): displayed without being stretched beyond its real pixel size; the viewer does not upscale it past its native resolution.
- A photograph with no capture date: shown without a date and ordered after dated photographs; ties are broken consistently so the order does not change between loads.
- A photograph in several albums: appears in each published album; removing it from one album does not affect the others.
- An album contains photographs of several collections: all appear in the album; narrowing by collection works within the album.
- A species is renamed or its group changes: the filter and every photograph page show the new values without editing each photograph.
- A published photograph's species is removed from it: it disappears from that species' filter results and, if that was the species' last published photograph, the species stops being offered as a filter.
- A photograph's title produces the same address as another: the second is rejected until the admin changes the address; no silent suffixing that could change an already shared address.
- Very long title, description, location label, album description, or tag: accepted up to documented limits and displayed without breaking layout; over-limit input is rejected with a clear message.
- The admin enters a location label that looks like coordinates: it is treated as plain text only; this feature does not parse, store, or display coordinates specially, and the admin guidance advises against exact locations for sensitive wildlife.
- Extracted camera data is malformed or implausible (for example a capture date far in the future): the form opens with the usable values pre-filled and the unusable ones empty; nothing fails.
- Two admin sessions edit the same photograph: the last saved change wins and each is audited.
- The admin loses their session mid-edit: the save is rejected as unauthorized and the unsaved input is not silently lost from the form.
- A filter in the address refers to a collection or species that no longer exists or has no published photographs: ignored, unfiltered gallery shown.
- Visitors on slow connections, small screens, keyboard only, or with a screen reader: the gallery, filters, photograph page, and viewer are readable and operable; every image has alt text.
- A visitor's device cannot run the enhanced interactions: the gallery and photograph pages still show images, titles, and links; only the enhanced viewer is lost, and the photograph page remains reachable.
- A newly uploaded image is still being processed or its upload is unconfirmed: it cannot be used for a photograph until it is ready.

## Requirements *(mandatory)*

### Functional Requirements

**Public pages**

- **FR-001**: The system MUST provide, viewable without signing in, a public photography gallery page, a public albums page, a public album page for each published album, and a public photograph page for each published photograph.
- **FR-002**: Public pages MUST show only photographs whose status is "published". Photographs in draft, review, or archived status, and their images, MUST NOT appear anywhere on public pages, in page metadata, in filter options, in album or collection listings, or in any publicly reachable data.
- **FR-003**: Public pages MUST show only albums whose status is "published" and that contain at least one published photograph. Draft, review, archived, or empty albums MUST NOT be listed and MUST return the same "not found" result as an unknown address.
- **FR-004**: The gallery MUST show published photographs with their images at original aspect ratio and title in muted text below, and MUST link each to its photograph page.
- **FR-005**: The gallery MUST present featured published photographs in a distinct featured section before the rest, labelled with text, and MUST omit that section entirely when no published photograph is featured.
- **FR-006**: The gallery MUST let visitors narrow by collection, MUST show collections in the admin-defined order, MUST offer only collections that contain at least one published photograph, and MUST let the visitor clear the choice.
- **FR-007**: Gallery, album, and featured listings MUST order photographs by capture date, newest first, with photographs lacking a capture date after those that have one, and a stable, consistent tie-break (for example first-publication time) so order never changes between loads.
- **FR-008**: Each photograph MUST have a unique, readable, stable address. A request for an address that is unpublished, deleted, or unknown MUST return an identical "not found" result.
- **FR-009**: The photograph page MUST show the image, title, description, species (common name and, when recorded, scientific name), camera model, lens model, exposure (focal length, aperture, shutter speed, ISO), capture date, location label, collection, published albums, and tags, whenever provided; any absent item MUST be omitted entirely with no empty heading or placeholder.
- **FR-010**: Public camera, lens, capture date, and exposure values MUST come only from the curated display values on the photograph, never from raw extracted data. Public responses MUST NOT include raw extracted camera data, location coordinates, uploader identity, original filename, or storage key details beyond what is needed to build the displayed image address.
- **FR-011**: The location shown publicly MUST be the admin's free-text label only. The system MUST NOT store, derive, or show coordinates or maps for a photograph.
- **FR-012**: Photograph titles, descriptions, location labels, album descriptions, and other admin-authored text MUST be displayed as inert plain text; embedded markup or script MUST never execute.
- **FR-013**: The albums page MUST list published albums in the admin-defined order with title, description, and a cover photograph (the chosen cover if it is published, otherwise the album's newest published photograph); an album page MUST list that album's published photographs only, newest capture date first, and let the visitor narrow by collection.
- **FR-014**: The gallery MUST let visitors filter by a single species, alone or combined with a collection; MUST offer only species attached to at least one published photograph; MUST reflect the active filters in the page address so a filtered view can be shared and reloaded; and MUST ignore unknown or invalid filter values.
- **FR-015**: A photograph's species on its page MUST link to the gallery filtered to that species.
- **FR-016**: Empty states (no published photographs, no albums, no filter matches) MUST be neutral, explanatory, and never presented as errors; a no-match state MUST offer a way to clear the filters.
- **FR-017**: Lists that can grow (gallery, album photographs) MUST load progressively rather than all at once.

**Images and viewer**

- **FR-018**: Every public image MUST be delivered at a size appropriate to its display size and the visitor's screen; the full-size master MUST NOT be delivered to every device for gallery grids or photograph pages. High-resolution delivery MUST occur only when a visitor asks for the full-screen view.
- **FR-019**: Public images MUST be displayed per the Design System photography rules: directly on the page background, original aspect ratio (no uniform cropping), no frames, borders, shadows, rounded corners beyond the documented 2 px, or colored overlays; neutral placeholders (never blue or colored) MUST reserve each image's space at its true aspect ratio while loading; neither dark blue nor the accent color MUST appear behind or around a photograph. Hover effects, if any, MUST be limited to slight opacity or scale changes.
- **FR-020**: Captions and metadata MUST appear below the image in muted text at the small type size, never on top of the photograph.
- **FR-021**: Every image shown on a public page MUST have alt text; the system MUST NOT invent alt text on the visitor's behalf.
- **FR-022**: Photograph pages and gallery items MUST offer a full-screen viewer that shows the high-resolution photograph on the page background color (or marginally darker), supports zoom and pan, next/previous navigation within the set being browsed, and close; it MUST be operable by keyboard (arrow keys, Escape), by touch (swipe), and by visible controls, MUST trap and restore focus, MUST expose accessible names and state to assistive technology, and MUST minimise motion for visitors who prefer reduced motion.
- **FR-023**: Viewer controls MUST be neutral in color, using the accent color only for the active control. Next/previous in the viewer MUST only reach published photographs.
- **FR-024**: Public pages MUST use the single shared dark theme and documented design tokens, meet baseline accessibility (semantic structure, keyboard operability, visible focus, sufficient contrast, responsive layout, color never the only signal), and respect reduced-motion preferences.
- **FR-025**: The gallery, album, and photograph pages MUST remain usable (images, titles, links, and metadata visible and reachable) when the enhanced viewer is unavailable.
- **FR-026**: Public pages MUST provide appropriate page titles and descriptions for search engines and social sharing, built from published content only, and published photographs and albums MUST be included in the site's generated list of public pages.

**Admin: photographs**

- **FR-027**: The system MUST provide admin pages, reachable from the existing admin navigation, to list, create, edit, and manage the status of photographs, and to manage collections, albums, species, and tags. Admin pages MUST NOT be indexable by search engines.
- **FR-028**: A photograph MUST support: title, readable address, optional description, exactly one image (from the media library), exactly one collection, zero or more albums, an optional species, zero or more tags, optional capture date, optional camera model, optional lens model, optional exposure (focal length, aperture, shutter speed, ISO), optional location label, featured flag, and publishing status.
- **FR-029**: Admin MUST be able to create a photograph by uploading a new image or choosing an existing ready image through the shared media upload/choose capability; this feature MUST NOT implement its own upload, file validation, storage, or metadata handling.
- **FR-030**: An image MUST back at most one photograph; an attempt to create a second photograph from the same image MUST be rejected naming the existing photograph. An image still pending upload MUST NOT be usable.
- **FR-031**: The admin MUST be able to move a photograph to any of draft, review, published, or archived without code changes; "review" is a selectable non-public label equivalent to draft for visibility.
- **FR-032**: New photographs MUST start as draft and not featured. The readable address MUST be proposed from the title at creation, be editable by the admin, be unique among photographs, and not change automatically when the title is later edited.
- **FR-033**: A photograph MUST NOT be publishable unless it has a title, a collection, a ready image, and alt text on that image. The rejection MUST state what is missing. The admin MUST be able to supply or edit the image's alt text from the photograph's edit page.
- **FR-034**: The first time a photograph becomes published, the system MUST record its publication time and retain it if the photograph is later archived.
- **FR-035**: Editing a published photograph MUST update the public view directly; there is no separate pending copy at launch.
- **FR-036**: Removing a photograph that is or ever was published MUST archive it (soft delete: hidden publicly, visible and restorable in admin). Permanent deletion MUST be allowed only for photographs that are still drafts and have never been published, MUST require explicit confirmation, and MUST NOT delete the underlying media asset.
- **FR-037**: The admin list MUST show every photograph regardless of status with thumbnail, status, collection, and featured state labelled, MUST allow filtering by status and collection, MUST load progressively, and MUST allow toggling featured from the list.
- **FR-038**: The system MUST validate all admin input and reject invalid saves with field-level messages, storing nothing: required values present; text lengths within documented limits; address in lowercase hyphenated form and unique; exposure values positive and plausible; capture date not in the future; collection, album, species, and tag references existing.

**Admin: camera data**

- **FR-039**: When a photograph is created from an image that has extracted camera data, the system MUST pre-fill the photograph's display values (camera model, lens model, capture date, focal length, aperture, shutter speed, ISO) from that data where present; missing or unusable values MUST be left empty without error.
- **FR-040**: The admin MUST be able to edit or clear every display value before and after publishing; the corrected values are the only ones shown publicly. Editing display values MUST NOT alter the raw extracted data stored with the media asset.
- **FR-041**: Raw extracted data and any location coordinates MUST NOT be copied onto the photograph or shown on any public page. The only location on a photograph is the optional free-text label.

**Admin: classification**

- **FR-042**: The system MUST provide the four collections (Bird Photography, Wildlife, Nature, General Photography), already present when the feature is first used, in that order; the admin MUST be able to rename and reorder collections and create additional ones.
- **FR-043**: The admin MUST be able to create, rename, and delete species (common name, optional scientific name, optional group) and tags (name); each has a unique readable address-safe identifier within its type, and species MAY be edited later without editing photographs.
- **FR-044**: A collection, species, or tag assigned to any photograph in any status MUST NOT be deletable; the refusal MUST explain why. Deleting an unused one MUST require explicit confirmation.
- **FR-045**: Renaming a collection, species, or tag MUST be reflected everywhere it is displayed, without editing each photograph.
- **FR-046**: The admin MUST be able to create and edit albums (title, readable address, optional description, optional cover photograph, order position, status), reorder them, and move them through draft, review, published, and archived. Albums start as drafts placed last in order. The cover MUST be a photograph assigned to that album, and removing that photograph from the album MUST clear the cover and inform the admin.
- **FR-047**: Albums MUST NOT need to be published for the admin to assign photographs to them. An album that is or ever was published MUST be archived rather than deleted; a never-published draft album MAY be permanently deleted after explicit confirmation, which removes the album from its photographs' assignments and MUST NOT delete the photographs.
- **FR-048**: An image backing a photograph MUST be reported as "in use" by the photograph to the media library so that it cannot be deleted while attached, and removing the photograph MUST release it.

**Security and audit**

- **FR-049**: Every admin read and write operation in this feature MUST be authorized by the system's backend itself using the verified admin identity; hiding links or pages in the interface MUST NOT be the only protection. Non-admin and signed-out requests MUST be denied.
- **FR-050**: Requests that serve visitors MUST be kept distinct from requests that serve the admin so that unpublished photographs, their images, their species, and their album associations cannot be obtained through the public path.
- **FR-051**: Every successful admin create, edit, status change, archive, delete, featured toggle, image or classification assignment change, alt text edit made through this feature, and collection, album, species, or tag create, rename, reorder, status change, or delete MUST write exactly one audit record containing actor, action, entity type, entity identifier, and the names of changed fields, and MUST NOT include descriptions, location labels, album descriptions, raw camera data, or other content bodies.
- **FR-052**: A rejected operation (validation failure, missing alt text, in-use deletion, or authorization failure) MUST NOT change stored content and MUST NOT produce an audit record implying a change occurred.

**Scope boundaries**

- **FR-053**: This feature MUST NOT include free-text or site-wide search (handled by the search feature) beyond the species and collection filtering described here, and MUST NOT include tag-based filtering.
- **FR-054**: This feature MUST NOT accept, store, or process RAW camera files; only the image types already permitted by Media Management are usable.
- **FR-055**: This feature MUST NOT build its own upload mechanism, image storage, or EXIF extraction; it consumes those from Media Management.

### Key Entities

- **Photograph**: One published or draftable photo entry. Title, readable address, optional description, one image, one collection, zero or more albums, optional species, zero or more tags, curated display values (capture date, camera model, lens model, exposure of focal length, aperture, shutter speed, and ISO), optional free-text location label, featured flag, publishing status, first-published time, last-updated time.
- **Collection** (photo category): One of the top-level groupings (seeded with Bird Photography, Wildlife, Nature, General Photography). Name, readable identifier, order position. Every photograph has exactly one.
- **Album**: A curated group of photographs. Title, readable address, optional description, optional cover photograph, order position, publishing status, last-updated time. Membership is recorded on the photograph, so an album's photographs are ordered by capture date, not hand-ordered.
- **Species**: A bird or animal kind that photographs can be attached to. Common name, optional scientific name, optional group, readable identifier. Used for display and for the public species filter.
- **Tag**: A simple label. Name and readable identifier. Displayed on the photograph page; not used for public filtering.
- **Media asset** (existing shared record, from Media Management): The stored image, its alt text, dimensions, and raw extracted camera data; referenced, not owned, by this feature, and the raw data stays admin-only.
- **Audit record** (existing shared record): One entry per admin change, identifying actor, action, entity, and changed field names only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can go from the site's photography page to a full-screen, high-resolution view of any published photograph in 2 or fewer interactions, and to its full details page in 1 interaction, without signing in.
- **SC-002**: In testing with a mix of draft, review, published, and archived photographs and albums (each with images), 100% of non-published photographs and albums, and their images, are absent from every public page, filter option, collection listing, album listing, and publicly reachable response, and requests for their addresses return an identical "not found" result.
- **SC-003**: A visitor can narrow the gallery to a collection and/or species in 2 or fewer interactions, and 100% of tested filter combinations return exactly the matching published photographs.
- **SC-004**: On the gallery page opened on a phone-sized screen, 0% of gallery images are delivered at the full-size master; the full-resolution version is requested only after the visitor opens the full-screen viewer.
- **SC-005**: On a typical broadband connection, the gallery's first screen of photographs is visible and the page is usable within 3 seconds, and the layout does not shift while remaining images load.
- **SC-006**: The admin can upload, describe, correct the camera data of, assign, and publish a new photograph in under 5 minutes, and a published edit is visible to visitors within 1 minute of saving.
- **SC-007**: The admin can update any photograph, album, collection, species, tag, or status entirely through the admin pages, with zero code changes or redeployments.
- **SC-008**: For a test image containing camera data, 100% of the extracted values (camera, lens, capture date, exposure) are pre-filled for the admin, and in 100% of tested cases the values shown to visitors are the admin's corrected values while the raw extracted data remains unchanged and unpublished.
- **SC-009**: In 100% of tested cases, no public page, response, or audit record contains coordinates, raw camera data, uploader identity, or original filenames, and location appears only when the admin entered a label.
- **SC-010**: In 100% of tested attempts, publishing a photograph whose image lacks alt text is refused; 100% of public images have alt text.
- **SC-011**: 100% of successful admin changes in this feature have a matching audit record, and 0% of audit records contain descriptions, location labels, or other content bodies.
- **SC-012**: 100% of admin operations attempted by a signed-out or non-admin identity are denied, verified at the system level independent of the interface.
- **SC-013**: Invalid input (missing required fields, duplicate address, invalid exposure values, future capture date, over-limit text, in-use classification deletion, missing alt text on publish, duplicate use of one image) is rejected with a clear message in 100% of tested cases, with no data stored.
- **SC-014**: All public photography pages and the full-screen viewer pass a baseline accessibility review: fully keyboard operable, visible focus, text contrast at least WCAG AA, every image has alt text, and readable on screens from 320 px wide upward without horizontal scrolling.
- **SC-015**: In a visual review of the gallery, album, photograph, and viewer views, 100% of displayed photographs appear at original aspect ratio with no frame, border, shadow, colored overlay, or colored placeholder, and every caption sits below its image in muted text.

## Assumptions

- The platform admin sign-in and admin shell (feature 001) and the shared audit log are in place and reused; a single owner-administrator exists, and this feature adds navigation entries and pages to the existing admin area.
- Media Management (roadmap Milestone 06, feature 004) is delivered first: it provides the upload and choose-from-library capability, allowed image types (JPEG, PNG, WebP) and size limit, dimensions, alt text editing, raw EXIF extraction (with GPS already discarded), usage reporting, and the rule that in-use images cannot be deleted. This feature consumes it and adds no upload capability.
- The "Product_Requirements_Light.md", "Data_Model_and_Schema_Conventions.md", and "Design_System.md" references in the request correspond to the existing `docs/Product Requirements.md`, `docs/Data Model and Schema Conventions.md`, and `docs/Design System.md` (photography rules in section 8).
- "Review" is a selectable status label treated as non-public, like draft; there is only one admin, so no approval workflow is needed (consistent with features 002 and 003).
- Each photograph belongs to exactly one collection, at most one species, and any number of albums and tags, as defined in the data model. Albums are not themselves tied to a collection; the collection narrowing on album pages is applied to the album's photographs.
- Photographs are not hand-ordered; they are ordered by capture date, newest first (as in the data model), so there is no manual photograph ordering and no per-album ordering.
- The species filter is single-select (one species at a time), and combining it with a collection narrows by both (AND). Tags are shown as plain labels but are not a filter, keeping scope to the species filtering the request specifies.
- An image backs at most one photograph, so each photograph has its own alt text and usage record; replacing a photograph's image is done by creating a new photograph rather than swapping the file.
- Alt text is stored with the media asset (as in Media Management) and can be entered or edited from the photograph's edit page as well as from the media library; both routes audit the change.
- Albums, like photographs, use the draft/review/published/archived lifecycle (the data model gives albums a status); collections, species, and tags are plain reference lists with no status of their own and are visible to visitors only through published photographs.
- Species and tag reference data hold non-sensitive labels. Exact locations of sensitive wildlife are never stored; the admin is guided to use a general label, and the system stores no coordinates.
- Reasonable documented limits for text lengths (title, description, location label, album description, names) will be set during planning, in line with the limits used by features 002 and 003.
- "Appropriately sized" images means using the site's standard responsive image delivery, with a high-resolution version used only for the full-screen viewer; specific breakpoints and size steps are decided during planning. The master image is expected to be web quality (long edge roughly 3000 to 4000 px) per Media Management guidance.
- Cross-site search (including species search) is a separate later feature; the species filter here is a simple selection, not text search.
