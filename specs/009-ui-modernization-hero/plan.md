# Implementation Plan: UI Modernization, Visual Identity, and Hero Section

**Branch**: `009-ui-modernization-hero` (Spec Kit identifier; checkout remained `main`) | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: [Feature 009 specification](./spec.md)

## Summary

Recompose the published portfolio around an editorial hero, original chart/flight/signal line art, and a shared navy design system. Preserve the existing published reads and full content; give the hero a concise bio excerpt, up to three published skills, and actions only to rendered destinations. Derive home sections and navigation from the same ordered registrations. Keep the hero and sections server-rendered, use native scrolling and a small navigation enhancement, and add no runtime dependencies. The approved photography policy change requires a separate constitution amendment before activation.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 22+, React/React DOM 19.3.0.

**Primary Dependencies**: Next.js 16.4.6 App Router with Cache Components, Tailwind 4.3.3, shadcn/Base UI, Convex, Clerk, React Markdown/remark-gfm. Reuse existing Geist fonts and CSS motion; no additions.

**Storage**: Existing Convex content and publication state only. No schema, query contract, index, migration, or media change.

**Testing**: Vitest and `convex-test`; existing lint, Prettier, typecheck, and production build; browser accessibility, responsive, performance and visual review per [quickstart.md](./quickstart.md).

**Target Platform**: Public App Router page on Vercel; desktop and mobile browsers, including keyboard, reduced-motion and forced-colour modes.

**Project Type**: Existing single-repository portfolio/CMS.

**Performance Goals**: Main content visible within 2.5 s, CLS below 0.1, and neither metric more than 10% worse than baseline on the same mid-range mobile/4G profile.

**Constraints**: Published-only, server-rendered content; one shared dark theme; native scroll; preserve the full bio, contact safety, section data, and admin workflows. Read the repo-installed Next App Router caching and server/client guides before changing app code.

**Scale/Scope**: One public home route, its loading and empty states, shared theme, and existing sections/header/footer. No additional content modules or admin screens.

## Constitution Check

*GATE: Evaluated before research and again after Phase 1.*

| Principle | Before research | After design |
| --- | --- | --- |
| I–II: Admin security and published-only | Pass: no authorization or publication changes planned. | Pass: existing queries, admin checks and auditing untouched; tests and fixture checks verify no draft/review/archive leakage. |
| III–IV: Media and typed schema | Pass: no new data or imagery sources. | Pass: original decorative SVG is not content media; no storage or API changes; existing result types feed the presentation. |
| V: Minimal/modular | Pass: reuse the public route and existing UI stack. | Pass: no dependencies or duplicate systems; reuse token mappings, Markdown, section wrapper, and Sheet. |
| VI: Frontend and accessibility | Conditional: minimal motion and the shared dark theme remain; photos on navy conflict with an explicit rule. | Design passes for the graphite-to-navy UI and graphical-only hero. **Blocked for implementation of the photography exception until an amendment to Principle VI is merged in its own PR.** Allow only plain navy page surfaces behind photos, not accent or tinted overlays; keep neutral placeholders. Refresh the design system and validate public/admin contrast. |
| VII: Tests, documentation, and governance | Pass for planning: acceptance criteria and clarification already exist. | Pass for planning: preserve current rendering and SEO behavior, record validation and update the design decision log. Tasks and analysis follow; do not treat this plan as authority to bypass the amendment. |

No amendment is needed for additional fonts, motion engines, or component libraries because none is adopted. A narrow design-document change describes the original decorative art and short accent; it does not relax the constitution's minimal-motion rule. The separate photography amendment is a delivery prerequisite for the full spec even though 009 builds no photo components.

## Project Structure

### Documentation (this feature)

```text
specs/009-ui-modernization-hero/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── public-home.md
└── tasks.md              # Later: /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── globals.css                    # Shared theme/type, focus, motion, and layout tokens
└── (portfolio)/
    ├── page.tsx                   # Published reads, route composition, and section registrations
    └── loading.tsx                # Matching loading state
components/portfolio/
├── profile-intro.tsx              # Hero, original inline artwork, and existing bio
├── markdown-content.tsx          # Shared safe Markdown; public excerpt/heading treatment and hover token
├── portfolio-section.tsx          # Common section headings, spacing and anchor offset
├── entry.tsx                     # Shared entry typography/spacing
├── experience-section.tsx
├── education-section.tsx
├── skills-section.tsx
├── certifications-section.tsx
├── contact-section.tsx            # Existing section bodies; shared pattern without duplicating markup
├── site-header.tsx                # Header and navigation integration
├── mobile-nav.tsx                 # Existing Sheet and select/close behavior
├── section-nav.tsx                # Small client active-location controller/navigation enhancement
└── site-footer.tsx
lib/portfolio/
├── nav.ts                        # Visibility, order and action targets
└── hero-content.ts               # Pure presentation rules where testable independently
tests/unit/portfolio/
├── nav.test.ts
└── hero-content.test.ts
docs/
├── Design System.md              # Palette, contrast, layout, motifs and motion
└── Tech Stack.md                 # Record decision to add no motion dependencies
.specify/memory/constitution.md    # Separate governance PR only; no edit in this plan
```

**Structure Decision**: Extend existing files and helpers first. Keep content reads in the route and place browser-only code in the smallest nav boundary; avoid touching Convex, admin routes, shared control behavior, and application layout. Apply only the section-body edits needed to use the shared pattern and maintain one public `h1`. Keep all anchor IDs stable.

## Delivery Sequence

1. **Governance and baseline:** Obtain the separate photo-rule amendment, log the design decision, and capture the pre-change production performance/accessibility baseline before UI edits. Review the [audit and design decisions](./research.md).
2. **Foundation and hero:** Update global tokens and documentation; compose the hero, complete bio, original static art, and short CSS accent from existing content. Preserve empty/loading paths.
3. **Sections and navigation:** Reuse the section wrapper and entries; derive both anchors and hero actions from one ordered list. Set a single `aria-current="location"` per nav surface and a non-colour cue; preserve normal fragment history and mobile focus management.
4. **Verification:** Check the [public contract](./contracts/public-home.md) using the [quickstart](./quickstart.md), including content fixtures, the sample extension exercise, and admin workflows before release.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| Current Principle VI forbids dark blue behind photographs. | FR-011 explicitly permits the plain navy page background; the constitution, not this plan, must grant the exception. | A charcoal photo backing remains valid under current rules but does not deliver the clarified policy. No other photography rules change. |
