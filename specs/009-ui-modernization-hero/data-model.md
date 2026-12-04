# Data Model: UI Modernization, Visual Identity, and Hero Section

## Existing persisted content (unchanged)

| Entity | Fields used by this feature | Relationship and validation |
| --- | --- | --- |
| Profile | `displayName`, `headline`, Markdown `bio`, optional `location` and `email`, `links` (`label`, `url`, `kind`) | Singleton `main` profile. The published query returns `null` unless published. Existing nonblank fields, length limits, and link/email validation remain in force. The presentation uses the existing safe contact rules. |
| Skill | Public `name`, `group`, existing ID and creation time; persisted `sortOrder` and `status` drive the public query | Independently published records. No profile foreign key or curated selection field. Keep published index order for hero highlights and existing grouping in the Skills section. |
| Experience, Education, Certification | Existing public titles, named organizations, dates, summaries/status labels, and verification URL where applicable | Independently published records. Existing list ordering, date formatting, Markdown safety, and verification URL filtering remain unchanged. Experience also enables the secondary hero action. |

Existing draft/review/published/archived behavior and authentication stay unchanged: the public presentation consumes published results only. There are no new fields, tables, transitions, indexes, or migrations.

## Derived presentation

| Entity | Fields and invariants |
| --- | --- |
| Hero view | Existing display name and headline, optional plain-text bio excerpt, zero to three distinct skill names, optional location and filtered profile links, and up to two internal actions. Created only when the profile is published. Preserve the full published bio and never substitute personal facts for missing values. |
| Section registration | Unique stable `id`, visible `label`, position in the ordered page list, and a renderable section when visible. The same set drives rendering, header links, and action eligibility. Only `{ id, label }` is passed to the navigation client. |
| Active location | At most one rendered section ID or no selection. Navigation state is derived from the location and viewport; no history entry is written by passive scrolling. |
| Design token set | Shared visual roles for surface, text, semantic status, accents, control states, type, spacing, shape, and motion. Defined in styles, not stored as CMS content. |
| Effect assignment | One source and one visual responsibility per effect; its target, eligibility, and static fallback are defined in the public presentation. Effects consume only rendered or decorative data. No stored preferences, counters, animation fields, or additional content reads. |

The [public home contract](./contracts/public-home.md) defines the visible states and interactions.
