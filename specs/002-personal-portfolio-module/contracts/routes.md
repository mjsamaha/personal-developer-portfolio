# Contract: Routes

| Route | Access | Rendering | Behavior |
|---|---|---|---|
| `/` | public | server (Server Component, `revalidate = 60`) | Replaces the feature 001 "coming soon" placeholder. Renders, in order: introduction/bio, experience, education, skills (grouped), certifications, contact — each section omitted entirely if it has no published content (FR-003); shows a neutral empty state if nothing at all is published; page title/description built from the published profile (FR-011) |
| `/admin/portfolio/profile` | administrator | client | Single-record editor (no list); shows blank form before first save; status control for draft/review/published/archived; save button disabled/erroring with field messages on invalid input |
| `/admin/portfolio/experience` and `/education`, `/skills`, `/certifications` | administrator | client | List of all entries regardless of status, status badge (Design System §9.3) and status filter, move up/down controls, links to `/new` and `/[id]` |
| `/admin/portfolio/experience/new` (and per type) | administrator | client | Create form; starts as draft on save |
| `/admin/portfolio/experience/[id]` (and per type) | administrator | client | Edit form; status control; "Remove" action that archives (if ever published) or asks for confirmation before permanently deleting (if a never-published draft) |

All `/admin/portfolio/*` routes inherit `noindex, nofollow` and the authentication gate from the existing `app/admin/layout.tsx` (feature 001) — no new middleware or layout changes required beyond adding navigation entries to `components/admin/admin-sidebar.tsx`.

## Public page section requirements

- **Introduction**: display name, headline, biography (rendered Markdown), location if present. Omitted entirely (whole page shows the neutral empty state) if the profile is not published.
- **Experience**: company, title, location (if present), date range ("Mar 2021 – Present" style), rendered summary; ordered by admin `sortOrder`.
- **Education**: institution, credential, field/dates/summary only when present.
- **Skills**: grouped under category headings per `lib/portfolio/group-skills.ts`; a heading appears only if it has ≥1 published skill.
- **Certifications**: name, issuer, dates/verification link only when present; an expired certification (computed, not stored) is visibly marked.
- **Contact**: public email (if present) rendered through the anti-scraping client island (research.md §5); external links with label + kind, `rel="noopener noreferrer"` and `target="_blank"`. Section omitted entirely if there is no email and no links.

## Admin list requirements (experience/education/skills/certifications)

- Status badge uses the Design System's status colors/text (§9.3); status is never color-only.
- Filter by status (draft/review/published/archived/all).
- Move up/down controls (40px touch targets); disabled at the top/bottom of the list.
- "Remove" action: a confirmation dialog naming the item (Design System §9.2) for permanent delete; a lighter confirmation (or none) for archiving a previously-published item, since it remains recoverable in the admin list.
