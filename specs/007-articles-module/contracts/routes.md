# Route Contract: Articles

| Route | Access | Behavior |
|-------|--------|----------|
| `/articles` | Public | Lists published cards, newest first, 10 per page. Optional `category`, `tag`, and opaque `cursor` query parameters. Covers, dates, and reading times appear where applicable. Shows up to three published featured cards above the unfiltered list. |
| `/articles/[slug]` | Public | Shows the published article, its metadata, rendered body, and up to three related cards. Unknown and unpublished slugs receive the same generic not-found view and no article-specific metadata. |
| `/admin/articles` | Admin | Paginated article list with status, category, featured filters, and update date. Opening a row enters the editor. |
| `/admin/articles/new` | Admin | Creates a Draft through the shared article editor. |
| `/admin/articles/[id]` | Admin | Edits article content, taxonomy, media, status and featured setting; warns about live saves, published address changes, and leaving with unsaved edits; confirms deletion by name where permitted. |
| `/admin/articles/taxonomy` | Admin | Manages categories and tags, including category ordering; blocks deletion of used terms and shows the article count. |

Use the existing public and admin navigation. Admin routes are noindex and use the existing sign-in/access gate; Convex independently denies unauthorized operations. All pages use the shared dark design and visible keyboard focus.

## Filters and navigation

- One category and one tag may be selected at once; if both are set, a card must match both. Only categories or tags with a published article appear as facets. Category order is configured; tag order is alphabetical.
- Applying/changing/clearing a filter resets the cursor; paging retains filters. An unknown filter shows the same empty-results UI as a valid filter without matches, with a clear-filters link. Invalid cursors provide a message and a way to return to the first page with filters intact. A failure to load is not an empty catalog.
- Hide the featured block on all filtered views. Featured status does not exclude matching articles from the main list. An empty featured or related block is not rendered.
- Article links, paging, and filter navigation must load current data, including after warming an earlier response. The public static shell contains only generic navigation and placeholders. Do not rely on the client router cache or prefetch for an already-rendered article payload.

## Reading and publishing

- Category and tag links lead to the corresponding filtered list. The public article title and excerpt provide share/search metadata; sitemap consumers receive only currently published URLs.
- The public page and private preview share Markdown typography, code theme, and image rendering rules. Use a split view on wide screens and a keyboard-operable stacked/switchable view on smaller screens. Render supported content without requiring browser JavaScript on public pages. Invalid media never becomes a network request sourced from Markdown.
- A successful content-only edit appears in public views within 60 seconds. A successful move out of Published is visible as removal on the very next public request across HTML, RSC, metadata, discovery, and the sitemap feed. Already displayed content in an open page is not retracted.
