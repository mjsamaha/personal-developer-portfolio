# Research: Administration and CMS Completion

## 1. Publish settings through the same boundary as other public content

**Decision:** Model the singleton as status-bearing public site presentation content. The settings form's save is an explicit publish operation; to change the default image it requires acknowledgment that the chosen asset will be public. The public query selects only the Published singleton using the status-first index and resolves only its referenced ready image with nonblank alt text using the shared media helper. The raw record remains private. Register the reference in the media usage registry.

**Rationale:** This satisfies Constitution II–III and the accepted image behavior without granting read access to arbitrary assets. A valid published association makes the chosen image available on that path, not through unrelated unpublished records. Clearing or replacing it stops generating new default preview references; this does not retroactively revoke previously shared image URLs or change independent published uses. Reconcile the earlier schema catalog's private-only settings entry with this design in the implementation PR.

**Alternatives considered:** Read an admin-only singleton by key and treat any referenced asset as public (rejected: no publication boundary); require another published page to use the image first (rejected: contradicts clarification); introduce separate draft and published settings tables (rejected: no staged editing in scope).

## 2. Maintain a transactional, indexed admin read model

**Decision:** Use a typed workflow registry, one lightweight summary per item, and one four-status counter record per delivered content type. Maintain summaries and counts in the same Convex transaction as each relevant source edit. Use a bounded, idempotent internal backfill for historical content. Read dashboards from bounded counter lookups and page Publishing results directly from a single applicable index. Resolve parent visibility against the current module rules at read time for the bounded result page.

**Rationale:** Required global last-updated ordering and exact counts are available without reading thousands of full content records or scanning source tables at request time. Indexed summaries allow native pagination and deterministic ties. Per-type counters avoid rewriting one global aggregate on every change. [Convex transactions](https://docs.convex.dev/database/advanced/occ) and [indexed range reads](https://docs.convex.dev/database/reading-data/indexes/) support the design without a new dependency.

**Alternatives considered:** Count full source ranges per dashboard request and merge separate module cursors (rejected: unbounded synchronous reads and complex page ordering); persist parent visibility on summaries (rejected: fan-out writes); add the Aggregate component (rejected for this scale: only exact per-type buckets are needed).

## 3. Use native indexed pagination for append-only history

**Decision:** Index each equality-filter shape used by the viewer, sort by the indexes' implicit `_creationTime` tail, and use Convex's native reactive pagination and opaque ranges for a single filter selection. Retain the same query arguments when loading older rows; changing filters starts a new query. Render new entries at the top as they arrive. Historical type, ID, and action are exact string filters, not live joins or enums.

**Rationale:** [Convex pagination](https://docs.convex.dev/database/pagination) carries cursor boundaries between reactive pages to keep ranges adjacent; do not implement offset pages, rebuild earlier boundaries, or use a timestamp as a unique cursor. [Index performance guidance](https://docs.convex.dev/database/reading-data/indexes/indexes-and-query-perf) distinguishes index bounds from post-scan filters. Verify stable rendered history with live writes in the browser in addition to query-level tests.

**Alternatives considered:** Freeze every browsing session at a timestamp cutoff (not needed: the spec permits new rows at the top; native reactive cursors preserve older ranges); scan then filter audit rows or scan distinct historical filter values (rejected: rare filters would read the full history); fetch today's entity record per entry (rejected: contrary to recorded-history-only clarification).

## 4. Render fresh settings and compose page metadata explicitly

**Decision:** Use a public-only layout with a content-neutral cached shell and a request-time settings read shared within the render. Build document title and link-preview defaults from public settings. Merge description and image fallbacks independently with existing page metadata and preserve canonical URLs, robots behavior, and unrelated metadata. Never put settings-derived image URLs in a persistently cached shell or static image metadata file.

**Rationale:** The installed Next.js `generateMetadata` guide documents shallow merging of nested metadata and request-time metadata under Cache Components; layout inheritance alone can lose an image when a page overrides another Open Graph field. Fresh server reads preserve asset eligibility and the 60-second target without webhook delivery, with no change to admin metadata. Read the installed Next.js caching and metadata guides again before writing route code.

**Alternatives considered:** Put editable settings in the universal root layout (rejected: affects admin and sign-in); rely on nested metadata inheritance (rejected: partial overrides can drop defaults); persist a separate settings cache (not needed, and risks serving stale asset URLs).

## 5. Integrate with delivered modules only

**Decision:** Treat features 002–007 as upstream work, not implemented dependencies in this checkout. At implementation, inventory actual tables, mutations and editor routes; use the delivered implementations and register only what exists. Feature 004 is required for complete site settings behavior. Use existing Vitest and `convex-test` tooling and a configured preview for real auth, media, rendering, and latency checks.

**Rationale:** Missing modules must not create broken editor links or misleading zero counts. Using real module writes in verification catches paths that would otherwise drift from the read model.

**Alternatives considered:** Prototype upstream modules for this feature or ship placeholder adapters (rejected: out of scope and fails data and navigation validation).
