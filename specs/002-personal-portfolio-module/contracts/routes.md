# Contract: Routes

| Route | Access | Rendering | Behavior |
|---|---|---|---|
| `/` | public | Server Component with uncached, request-time content reads | `app/(portfolio)/page.tsx` replaces the feature 001 placeholder. Renders introduction, experience, education, skills, certifications, and contact in order; omits each section without published content and shows a neutral state only when all are empty (FR-003). Metadata uses only published content (FR-011). |
| `/sitemap.xml` | public | generated metadata route | Lists the absolute public home URL using `SITE_URL`; never lists admin routes. |
| `/robots.txt` | public | generated metadata route | Allows `/`, disallows `/admin`, and advertises the absolute sitemap URL using the same origin. |
| `/admin/portfolio/profile` | administrator | client | Single-record editor (no list); shows blank form before first save; status control for draft/review/published/archived; save button disabled/erroring with field messages on invalid input |
| `/admin/portfolio/experience` and `/education`, `/skills`, `/certifications` | administrator | client | List of all entries regardless of status, status badge (Design System §9.3) and status filter, move up/down controls, links to `/new` and `/[id]` |
| `/admin/portfolio/experience/new` (and per type) | administrator | client | Create form; starts as draft on save |
| `/admin/portfolio/experience/[id]` (and per type) | administrator | client | Edit form and status control. Offer confirmed permanent deletion only for a never-published draft; offer archive for other non-archived entries; hide Remove for archived entries. |

All `/admin/portfolio/*` files live in `app/admin/(portfolio)/portfolio/` and inherit `noindex, nofollow` and the authentication gate from the existing `app/admin/layout.tsx`. Keep both URLs and backend authorization independent of the route-group name.

## Public page section requirements

- **Introduction**: display name, headline, biography (rendered Markdown), location if present. Omit only the introduction and contact if the profile is not published; any published background sections still render.
- **Experience**: company, title, location (if present), date range ("Mar 2021 – Present" style), rendered summary; ordered by admin `sortOrder`.
- **Education**: institution, credential, field/dates/summary only when present.
- **Skills**: grouped under category headings per `lib/portfolio/group-skills.ts`; a heading appears only if it has ≥1 published skill.
- **Certifications**: name, issuer, dates/verification link only when present; an expired certification (computed, not stored) is visibly marked.
- **Contact**: public email (if present) rendered through the anti-scraping client island (research.md §5); external links with label + kind, `rel="noopener noreferrer"` and `target="_blank"`. Section omitted entirely if there is no email and no links.

## Admin list requirements (experience/education/skills/certifications)

- Status badge uses the Design System's status colors/text (§9.3); status is never color-only.
- Filter by status (draft/review/published/archived/all).
- Move up/down controls (40px touch targets); disabled at the top/bottom of the list.
- "Remove" action: a confirmation dialog naming the item (Design System §9.2) for permanent deletion of a never-published draft. Other non-archived entries are archived instead and remain recoverable in the admin list.
