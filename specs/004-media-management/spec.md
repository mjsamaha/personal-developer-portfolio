# Feature Specification: Media Management

**Feature Branch**: `004-media-management`

**Created**: 2026-11-16

**Status**: Draft

**Input**: User description: "Media management infrastructure (roadmap Milestone 06). Give the admin a secure way to upload images and documents (such as a resume PDF) and manage them in a media library, so later content modules can attach media without building their own upload logic. Uploads are admin-only, use random unguessable object keys, store file bytes in Cloudflare R2 (never in the database) and metadata in the database, and move from a pending state to a ready state once the upload is confirmed. Images capture dimensions, alt text, and raw EXIF data where available. Abandoned pending uploads are cleaned up. Unpublished content never exposes its media, and public pages receive media URLs only through published content. Admin media library: browse, search by filename or alt text, view details, edit alt text, see where an asset is used, and delete assets that are unused. Every admin change is written to the audit log. Uses the shared dark theme and admin shell. Constraints to settle in clarification: allowed file types, maximum upload size, web-quality master guidance (long edge about 3000 to 4000 px), and how development, preview, and production use separate buckets. Out of scope: any content-module UI (portfolio, projects, photography pages), image resizing pipelines beyond what next/image provides, and RAW file storage. See docs/Data_Model_and_Schema_Conventions.md (mediaAssets), docs/Product_Requirements_Light.md (ADM-04, PH-03, PH-05, PH-06), docs/Engineering_Principles.md (sections 2.3 and 4.3), and docs/Design_System.md."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin uploads an image or document (Priority: P1)

The signed-in admin opens the media library, chooses one or more files (or drags them in), and uploads them. Each file is checked against the allowed types and size limit before any bytes are sent. While a file is uploading, its record is in a "pending" state; once the upload is confirmed complete, the record becomes "ready" and the asset appears in the library. For images, the system records pixel dimensions and any camera (EXIF) data found in the file, and the admin can enter alt text. Documents (for example a resume PDF) are uploaded the same way but have no dimensions, EXIF, or alt text.

**Why this priority**: PRD ADM-04, PH-05, PH-06. Nothing else in this feature, and no later content module (profile photo and resume, project screenshots, article images, photography), can work until a file can be safely uploaded and become a usable asset.

**Independent Test**: Sign in as the admin, upload one JPEG photo and one PDF. Confirm both show progress and then appear in the library as "ready", the photo shows its dimensions and stored camera data, and the file bytes are served from the media storage location rather than kept in the database. Then try a disallowed file type, an oversized file, and an upload attempt without admin rights, and confirm each is refused.

**Acceptance Scenarios**:

1. **Given** the admin is signed in, **When** they select an allowed image under the size limit, **Then** a pending asset is created, the file uploads, and on confirmation the asset becomes ready and appears in the library with a thumbnail.
2. **Given** an uploaded image contains EXIF data, **When** the upload is confirmed, **Then** the asset's pixel dimensions and the extracted EXIF values are stored on the asset; location (GPS) values are not stored.
3. **Given** an uploaded image has no EXIF data (for example a screenshot or PNG), **When** the upload is confirmed, **Then** dimensions are still recorded and the asset is created without EXIF, with no error.
4. **Given** the admin selects a file of a disallowed type (for example a RAW camera file, SVG, or executable) or one larger than the size limit, **When** they attempt to upload, **Then** the file is rejected with a clear message naming the reason and no asset is created.
5. **Given** the admin selects a PDF, **When** the upload is confirmed, **Then** it is stored as a document asset, ready for later attachment (for example as a resume download), without dimensions or alt text.
6. **Given** a visitor or a signed-in user who is not the admin, **When** they try to start an upload through any path, **Then** the request is refused and nothing is created or stored.
7. **Given** an upload fails or is cancelled partway, **When** the admin returns to the library, **Then** the incomplete asset is not shown as a usable ready asset and the admin can retry.
8. **Given** the admin uploads several files at once, **When** some succeed and some fail, **Then** each file shows its own outcome and the successes are kept.
9. **Given** an image whose long edge is far above the recommended web-quality range, **When** the admin selects it, **Then** guidance explains the recommended master size (roughly 3000 to 4000 px on the long edge) without blocking an otherwise valid upload.

---

### User Story 2 - Admin browses and searches the media library (Priority: P1)

The admin opens the media library and sees all ready assets, newest first, as a grid of thumbnails (documents show a file icon). They can filter by kind (images or documents) and search by filename or alt text. Selecting an asset opens a details view showing a large preview, original filename, kind, file type, file size, dimensions, alt text, stored EXIF data (images only), who uploaded it, when, and where it is used.

**Why this priority**: PRD ADM-04. Upload is only useful if the admin can find assets again and inspect them. This also provides the browse-and-pick surface later content modules will reuse.

**Independent Test**: With several assets uploaded (including ones with distinctive filenames and alt text), open the library, confirm newest-first ordering, filter to documents only, search for a word from a filename and from an alt text, and open an asset to confirm the details view shows the listed fields.

**Acceptance Scenarios**:

1. **Given** ready assets exist, **When** the admin opens the library, **Then** they appear newest first, with pending and failed uploads not mixed in as ready assets.
2. **Given** a mix of images and documents, **When** the admin filters by kind, **Then** only the chosen kind is shown.
3. **Given** assets with various filenames and alt texts, **When** the admin searches for a term, **Then** assets whose filename or alt text contains it are listed, and clearing the search restores the full list.
4. **Given** a search with no matches, **When** results are shown, **Then** a clear "no matching media" state is displayed, not an error or a blank page.
5. **Given** the library holds more assets than fit on one screen, **When** the admin scrolls or pages, **Then** more assets load without losing the active filter or search.
6. **Given** the admin opens an asset's details, **When** the view loads, **Then** every stored detail for that asset is shown, EXIF appears only for images that have it, and a missing alt text on an image is visibly flagged.
7. **Given** no assets exist yet, **When** the admin opens the library, **Then** an empty state invites them to upload their first file.

---

### User Story 3 - Admin edits alt text, sees usage, and deletes unused assets (Priority: P2)

From the details view the admin can edit an image's alt text and save it. The details view also lists where the asset is currently used (for example the profile photo, a project cover or screenshot, an article image, a photograph), each with the kind of content and its title. An asset that is not used anywhere can be deleted after a confirmation; an asset that is in use cannot be deleted and the admin is told what is using it.

**Why this priority**: PRD ADM-04 and the accessibility requirement that every public image has alt text. It makes the library manageable over time but is not needed to unblock content modules.

**Independent Test**: Edit alt text on an image and confirm the new text is shown and searchable. Open an asset referenced by a content item and confirm that item is listed and delete is refused. Open an unreferenced asset, delete it after confirming, and confirm it disappears from the library and its file is removed from storage.

**Acceptance Scenarios**:

1. **Given** an image asset, **When** the admin edits and saves its alt text, **Then** the new alt text is stored, shown in the details view, and used by library search.
2. **Given** the admin clears the alt text of an image, **When** they save, **Then** it is allowed (alt text is only required later, when content using the image is published) and the asset is flagged as missing alt text.
3. **Given** an asset is referenced by one or more content items, **When** the admin opens its details, **Then** each usage is listed with the content type and title (including usages in draft or archived content).
4. **Given** an asset is referenced by any content item, **When** the admin attempts to delete it, **Then** deletion is refused with a message naming the usages.
5. **Given** an asset has no usages, **When** the admin confirms deletion, **Then** its metadata record and its stored file are both removed and it no longer appears in the library.
6. **Given** a deletion is requested while another admin session has just attached the asset to content, **When** the check runs, **Then** usage is re-evaluated at deletion time and an in-use asset is never deleted.
7. **Given** a non-admin caller, **When** they try to edit alt text or delete an asset, **Then** the request is refused and nothing changes.

---

### User Story 4 - Public pages see media only through published content (Priority: P1)

Visitors never see a media library. Public pages receive media URLs only as part of published content (for example a published project's cover image). Media attached to draft, review, or archived content, and media not attached to anything, is never returned to any public request. Images shown publicly must have alt text; media metadata that is admin-only (raw EXIF, uploader identity, original filename) is never included in public responses.

**Why this priority**: Constitution principle II and III ("published means public"). A leak of unpublished media is the highest-impact failure for this site, so the rule must be established with the infrastructure, before any content module relies on it.

**Independent Test**: Attach an asset to published content and to draft content; as an anonymous visitor, confirm the published content's media is returned and the draft content's media is not. Confirm no public request can list, look up, or enumerate assets directly, and that public responses never include EXIF, uploader, or original filename.

**Acceptance Scenarios**:

1. **Given** an asset is attached to published content, **When** a visitor loads that content, **Then** the media URL, dimensions, and alt text needed to render it are included.
2. **Given** an asset is attached only to draft, review, or archived content, **When** any public request is made, **Then** no URL or metadata for that asset is returned.
3. **Given** an asset is not attached to any content, **When** any public request is made, **Then** nothing about it is returned.
4. **Given** a public request, **When** it tries to list or look up assets directly (by ID or key), **Then** it is refused or returns nothing; the only public path to a media URL is through published content.
5. **Given** a public media response, **When** its fields are inspected, **Then** it never contains raw EXIF, uploader identity, or original filename.
6. **Given** published content references an image with no alt text, **When** the content module tries to publish it, **Then** the shared media rules make the missing alt text detectable so that module can block publishing.

---

### User Story 5 - Abandoned uploads are cleaned up (Priority: P3)

If an upload is started but never confirmed (browser closed, network lost, upload refused by storage), the pending record and any partial file are removed automatically after a set age, so the library and storage do not fill with orphans.

**Why this priority**: Housekeeping. Pending records are hidden from the library and harmless in the short term, so this can follow the core flow, but it must exist to keep storage and records from drifting.

**Independent Test**: Start an upload and abandon it. After the abandonment age passes, confirm the pending record and any partial file are gone, while recently started pending uploads and all ready assets remain untouched.

**Acceptance Scenarios**:

1. **Given** a pending asset older than the abandonment age, **When** the cleanup runs, **Then** its record and any stored file are removed.
2. **Given** a pending asset younger than the abandonment age (still uploading), **When** the cleanup runs, **Then** it is left alone.
3. **Given** ready assets of any age, **When** the cleanup runs, **Then** they are never removed.
4. **Given** the cleanup removes the record but the stored file is already absent, **When** it runs, **Then** it completes without error.

---

### User Story 6 - Later content modules reuse upload and selection (Priority: P2)

Content modules built later (profile, projects, articles, photography) can offer the admin an "upload new" and "choose from library" control backed by this feature, so none of them implement their own upload, validation, storage, or metadata handling. They can also register their usages so the library can report where each asset is used and refuse to delete in-use assets.

**Why this priority**: This is the stated purpose of the feature ("so later content modules can attach media without building their own upload logic"). It depends on the P1 stories and is delivered as reusable capability rather than a module-specific UI.

**Independent Test**: Using only the shared capability (no new upload code), open the chooser from a test surface, pick an existing ready asset and upload a new one; confirm it returns the chosen asset's identity to the caller, and that a usage registered against an asset appears in the library's usage list.

**Acceptance Scenarios**:

1. **Given** a content form needs an image, **When** the admin opens the shared chooser, **Then** they can browse and search ready images, or upload a new one, and the chosen asset is handed back to the form.
2. **Given** a content form needs a document (such as a resume), **When** it requests documents only, **Then** the chooser shows and accepts only documents.
3. **Given** a content record references an asset, **When** the admin views that asset in the library, **Then** the record is listed under "used in".
4. **Given** a pending asset, **When** a content module tries to attach it, **Then** the attach is refused; only ready assets can be attached.

---

### Edge Cases

- A file's extension says one type but its contents are another (for example a renamed executable): the type is determined from the file's actual content, and mismatches are rejected.
- An image is corrupted or unreadable so dimensions cannot be determined: the upload is rejected rather than stored as a ready image with missing dimensions.
- EXIF data is present but malformed or very large: the image still uploads; unreadable EXIF is skipped and an unusually large EXIF block is not stored in full.
- EXIF includes GPS location: the location values are discarded and not stored, consistent with "no precise coordinates at launch".
- Two uploads share the same filename: both are accepted; each has its own unique, unrelated storage key.
- A filename contains unusual characters, very long text, or path segments: it is stored only as display metadata after sanitizing, and never affects the storage key.
- The admin uploads the same file twice: both are kept as separate assets (no deduplication at launch).
- Upload is confirmed but the storage object cannot be found: the asset is not marked ready and the admin sees a retryable error.
- The admin's session expires mid-upload: confirmation is refused, the asset stays pending, and is cleaned up if never confirmed.
- Storage is unreachable while deleting: the asset record is not removed unless the stored file is also removed or confirmed absent, so no orphaned file is left without a record.
- The asset is referenced from content that is archived: it still counts as "in use" and cannot be deleted.
- The deployment's storage settings are missing or point at the wrong environment's bucket: uploads fail safely with a clear admin-facing error and never write to another environment's storage.

## Requirements *(mandatory)*

### Functional Requirements

**Upload and storage**

- **FR-001**: Only the signed-in admin MUST be able to start, confirm, edit, or delete uploads. Every such operation MUST be authorized by the backend itself, independent of what the UI shows.
- **FR-002**: The system MUST store file contents only in the media storage service (Cloudflare R2) and MUST NOT store file bytes in the database; the database holds only metadata and relationships.
- **FR-003**: Each upload MUST be given a random, unguessable storage key (random identifier plus file extension) that is never derived from the filename, title, or any content text.
- **FR-004**: The system MUST create an asset record in a "pending" state when an upload is authorized and change it to "ready" only after the upload is confirmed as complete and verified (the stored file exists and matches the expected type and size).
- **FR-005**: The system MUST accept only these file types: JPEG, PNG, and WebP images, and PDF documents. All other types, including SVG, GIF, HEIC/HEIF, RAW camera formats, and executables, MUST be rejected. The type MUST be validated from file content, not only extension or declared type.
- **FR-006**: The system MUST enforce a maximum upload size of 20 MB per file, rejecting larger files before the upload is authorized where the size is known, and again at confirmation.
- **FR-007**: The system MUST NOT store RAW camera files. The admin interface MUST show guidance that uploaded images should be web-quality masters with a long edge of roughly 3000 to 4000 px; this guidance MUST NOT block an otherwise valid upload.
- **FR-008**: For each ready image, the system MUST record pixel width and height, content type, and size in bytes, and MUST reject images whose dimensions cannot be read.
- **FR-009**: For each ready image, the system MUST extract and store raw EXIF data as read from the file where present, excluding location (GPS) fields. Missing or unreadable EXIF MUST NOT fail the upload.
- **FR-010**: Stored EXIF data MUST be visible only in the admin interface and MUST NOT be included in any public response.
- **FR-011**: Each asset MUST record its kind (image or document), content type, size, sanitized original filename (display only), uploader identity, creation time, and state.
- **FR-012**: The system MUST allow multiple files to be uploaded in one action, with independent per-file progress and outcome.
- **FR-013**: The system MUST remove abandoned pending assets (record and any stored file) automatically once they are older than 24 hours, and MUST NOT remove pending assets younger than that or any ready asset.

**Media library (admin)**

- **FR-014**: The admin MUST be able to browse all ready assets, newest first, as a thumbnail grid (documents shown with a file icon), with incremental loading for large libraries.
- **FR-015**: The admin MUST be able to filter the library by kind (all, images, documents).
- **FR-016**: The admin MUST be able to search the library by original filename and by alt text.
- **FR-017**: The admin MUST be able to open a details view showing a preview, original filename, kind, content type, size, dimensions (images), alt text (images), EXIF (images, where present), uploader, upload date, and usages.
- **FR-018**: The admin MUST be able to edit an image's alt text. Alt text MAY be empty on the asset, but the library MUST visibly flag images with no alt text.
- **FR-019**: The details view MUST list every place the asset is used (content type and title), including usages in draft, review, and archived content.
- **FR-020**: The admin MUST be able to delete an asset only when it has no usages. Deletion MUST re-check usage at the moment it runs, require confirmation in the interface, and remove both the stored file and the metadata record. An in-use asset MUST NOT be deleted, and the refusal MUST name its usages.
- **FR-021**: The library interface MUST show clear empty, no-results, loading, and error states, and MUST use the shared dark theme and existing admin shell and navigation.

**Public delivery and visibility**

- **FR-022**: The system MUST NOT provide any public way to list, search, or look up media assets directly.
- **FR-023**: Public queries MUST return an asset's URL and display data (dimensions, alt text, content type) only as part of content that is published, and MUST return nothing for assets attached only to draft, review, or archived content or to nothing at all.
- **FR-024**: Public media responses MUST NOT include raw EXIF, uploader identity, original filename, or storage key details beyond what is needed to build the displayed URL.
- **FR-025**: The shared media rules MUST make it possible for content modules to determine whether an image lacks alt text, so a module can refuse to publish content showing an image without alt text.
- **FR-026**: Only ready assets MUST be attachable to content; attempting to attach a pending asset MUST be refused.

**Reuse by content modules**

- **FR-027**: The system MUST provide a reusable admin "upload or choose from library" capability, filterable by kind, that content modules can embed without implementing their own upload, validation, storage, or metadata logic.
- **FR-028**: The system MUST provide a single shared way for content modules to register the assets they reference, so the library's usage list and delete protection cover all current and future modules.

**Auditing, environments, and security**

- **FR-029**: Every administrative change MUST write an audit record naming the action, the asset, and the names of fields changed, without storing file contents, signed upload links, credentials, or full EXIF bodies. Audited actions include upload confirmed, alt text edited, and asset deleted.
- **FR-030**: Development, preview, and production MUST each use their own separate storage bucket and credentials, and a deployment MUST never read from or write to another environment's bucket. Storage credentials MUST exist only in server-side environment configuration and MUST NOT be committed; the repository's example environment file MUST list the variable names only.
- **FR-031**: Authorization to upload MUST be time-limited and single-purpose: each authorization applies to one pending asset, one file, and a short time window, and cannot be reused to store a different file or to overwrite another asset.
- **FR-032**: The system MUST NOT perform image resizing or conversion pipelines of its own; responsive delivery relies on the site's built-in image optimization, and ready assets are stored as uploaded.

### Key Entities *(include if feature involves data)*

- **Media Asset**: One uploaded file. Key attributes: random storage key, kind (image or document), content type, size, optional pixel dimensions, optional alt text, optional stored EXIF (images only, no location data), sanitized original filename, uploader, creation time, and state (pending or ready). State is a technical upload state and is separate from the published/draft status of the content that uses the asset.
- **Media Usage**: A reference from a content record (for example the profile photo, a project cover or screenshot, an article image, a photograph) to a Media Asset. Used to show "where used", to block deletion, and to decide whether public delivery is allowed (only via published content). Maintained through the single shared registration mechanism rather than by each module separately.
- **Upload Authorization**: A short-lived, single-use permission, issued only to the admin, that allows exactly one file to be stored under one pending asset's key.
- **Audit Entry**: The existing audit record, extended with media actions (upload confirmed, alt text edited, asset deleted).
- **Media Environment Configuration**: The per-environment storage bucket and credentials that keep development, preview, and production isolated.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The admin can upload a typical 5 MB web-quality photo and see it ready in the library in under 15 seconds on a normal broadband connection.
- **SC-002**: 100% of files outside the allowed types or above the size limit are rejected with a clear reason, and none of them is stored or appears in the library.
- **SC-003**: 100% of upload, confirm, alt-text-edit, and delete attempts by anyone other than the admin are refused with no change to data or storage.
- **SC-004**: Across tests covering draft, review, archived, and unattached assets, 0 public requests return a URL or metadata for unpublished or unattached media, and 0 public responses contain EXIF, uploader, or original filename data.
- **SC-005**: For a library of 1,000 assets, browsing, filtering by kind, and searching by filename or alt text each show results in under 1 second.
- **SC-006**: The admin can find a specific asset by a word in its filename or alt text and open its details within 30 seconds.
- **SC-007**: 100% of in-use assets are refused deletion, and 100% of successful deletions remove both the stored file and the record (no orphans in either direction).
- **SC-008**: 100% of abandoned pending uploads older than 24 hours are removed within 48 hours of being abandoned, while 0 ready assets and 0 recent pending uploads are removed.
- **SC-009**: 100% of admin media changes produce a matching audit record, and none contains file contents, upload links, or credentials.
- **SC-010**: A later content module can offer upload-and-choose and usage reporting by using only the shared capability, with no module-specific upload, validation, or storage code.
- **SC-011**: Uploads performed in development or preview are never present in the production bucket, and vice versa.

## Assumptions

- Only the single admin uses the library; there are no other roles, per-asset permissions, folders, or collaborative features.
- Allowed types are limited to JPEG, PNG, and WebP images and PDF documents. SVG is excluded because it can carry executable content, and GIF, HEIC/HEIF, and RAW formats are excluded for simplicity. The type list can be widened later.
- The 20 MB per-file limit comfortably fits a 3000 to 4000 px web-quality JPEG and a typical resume PDF. The abandonment age of 24 hours is a sensible default for pending uploads.
- The recommended web-quality master (long edge roughly 3000 to 4000 px) is guidance only; the system does not resize, recompress, or reject for dimensions. Responsive sizes for visitors come from the site's built-in image optimization.
- Stored EXIF excludes GPS and other location data, to stay consistent with the project rule that precise coordinates are not stored at launch. All other fields are stored as extracted. Curated, publicly displayed camera values live on the photograph content record (Photography module), not on the media asset.
- The media bucket is served from a custom domain, so unpublished media is protected by unguessable keys and by never being returned from public queries, not by bucket secrecy. This matches the data model decision for media.
- Alt text is optional on the asset but required for any image shown on a public page; enforcing this at publish time is the responsibility of each content module, using the shared check from this feature.
- Content modules that already exist or will exist (profile, projects, articles, documentation, photography) hold references to assets; this feature provides the shared usage registration and the library's usage display, and module-specific attachment UIs are delivered by those modules.
- The pending-asset cleanup is a system action rather than an admin change, so it does not need to appear in the audit log, though it may be summarized in server logs.
- Hard deletion of unused assets is acceptable because assets are not content with a draft, published, or archived lifecycle; protection comes from the in-use check.
- Cloudflare R2 (with the project's chosen integration for it), the existing admin sign-in and admin shell, the audit log, and the shared dark theme from earlier features are available and reused.
- Out of scope: any content-module UI (portfolio, projects, photography pages), image resizing or conversion pipelines beyond the site's built-in image optimization, deduplication, folders or tags for media, bulk edit, RAW file storage, and public media browsing.
