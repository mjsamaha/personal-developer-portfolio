# Implementation Plan: UI Modernization, Visual Identity, and Hero Section

**Branch**: `009-ui-modernization-hero` (Spec Kit identifier; checkout remained `main`) | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: [Feature 009 specification](./spec.md)

## Summary

Build on the published, server-rendered portfolio and shared navy theme. Adopt all seven required sources in distinct roles, using only individual official components and necessary runtime imports. Keep shadcn/ui as the foundation, retain native anchors and existing sign-in controls, and isolate enhancements to the public homepage. The GSAP underline is interim, not evidence that the revised motion scope is complete.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 22+, React/React DOM 19.3.0.

**Primary Dependencies**: Next.js 16.4.6 App Router with Cache Components, React 19.3, Tailwind 4.3, shadcn/Base UI, Convex, Clerk, and the existing Markdown stack. Planned additions/configuration: individual Magic UI, Aceternity UI, React Bits, and Motion Primitives components, GSAP ScrollTrigger, Lenis, and Lottie. Pin or record exact resolved versions and registry revisions only after the [research gates](./research.md) pass.

**Storage**: Existing Convex content and publication state only. No schema, query contract, index, migration, or media change.

**Testing**: Vitest and `convex-test`; existing lint, Prettier, typecheck, and production build; browser accessibility, responsive, performance and visual review per [quickstart.md](./quickstart.md).

**Target Platform**: Public App Router page on Vercel; desktop and mobile browsers, including keyboard, reduced-motion and forced-colour modes.

**Project Type**: Existing single-repository portfolio/CMS.

**Performance Goals**: Main content visible within 2.5 s, CLS below 0.1, and neither metric more than 10% worse than baseline on the same mid-range mobile/4G profile.

**Constraints**: Server-render published content and links independently of effects. Use wheel/trackpad smoothing only; keep touch, keyboard, focus scrolling, anchors, Back/Forward, find-in-page, and assistive navigation native. Preserve reduced-motion and forced-colour behavior, the full bio, contact safety, section data, and admin workflows. Read the installed Next.js server/client and caching guides before editing.

**Scale/Scope**: One public home route, its loading and empty states, shared theme, and existing sections/header/footer. No additional content modules or admin screens.

## Constitution Check

*GATE: Evaluated before research and again after Phase 1.*

| Principle | Before research | After design |
| --- | --- | --- |
| I–II: Admin security and published-only | Pass: no authorization or publication changes planned. | Pass: existing queries, admin checks and auditing untouched; tests and fixture checks verify no draft/review/archive leakage. |
| III–IV: Media and typed schema | Pass: no new data or imagery sources. | Pass: original decorative SVG is not content media; no storage or API changes; existing result types feed the presentation. |
| V: Minimal/modular | Conditional: each requested source needs a concrete, separate purpose. | One owner per effect; reuse shared tokens, Markdown, the section wrapper, and Sheet. No full collections or redundant runtimes. |
| VI and Technology Constraints | **Failed for conflicting implementation**: the motion stack and navy photography exception are not authorized by the current constitution. | **Still blocked** for affected changes until applicable amendments merge separately under Governance. No parallax, pinning, autoplay loops, or scroll hijacking. Keep photography surfaces compliant and retain minimal motion, shadcn/ui, accessibility and reduced-motion requirements. |
| VII: Tests, documentation, and governance | Pass for planning: acceptance criteria and clarification already exist. | Pass for planning: preserve current rendering and SEO behavior, record validation and update the design decision log. Tasks and analysis follow; do not treat this plan as authority to bypass the amendment. |

Planning may identify how to clear these gates; it does not clear them. Before affected implementation, verify merged governance covering the additional engines and the separate photography policy, as applicable. Amend the design-system rules for individually sourced effects in the implementation change. Under FR-045, only verified, unblocked slices may ship separately; full sign-off remains pending. Record failed checks and any owner-approved omission under FR-044. Owner approval is not a constitutional waiver.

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
├── effects/                       # Planned narrow public-only effect components and scroll lifecycle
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
package.json                      # Only vetted runtime dependencies
package-lock.json                 # Resolved dependency graph
tests/unit/portfolio/
├── nav.test.ts
└── hero-content.test.ts
docs/
├── Design System.md              # Palette, contrast, layout, motifs and motion
└── Tech Stack.md                 # Record adopted and deferred motion/component libraries
.specify/memory/constitution.md    # Separate governance PR only; no edit in this plan
```

**Structure Decision**: Extend existing files and helpers first. Keep content reads in the route and place browser-only code in the smallest nav boundary; avoid touching Convex, admin routes, shared control behavior, and application layout. Apply only the section-body edits needed to use the shared pattern and maintain one public `h1`. Keep all anchor IDs stable.

## Delivery Sequence

1. **Governance and baseline:** Track motion and photography approvals separately. Verify a matched baseline before claiming performance results. Review the [audit and role map](./research.md).
2. **Provenance and compatibility:** Confirm each selected official component or package, license, dependency graph, and framework compatibility before adding it. Record evidence or block that integration; do not install namesake packages.
3. **Hero and shared controls:** Keep existing server content and native navigation. Layer effects in narrow client boundaries; replace duplicate underline animation rather than layering it alongside the new motion. Keep the current-location cue and Sheet focus behavior independent of animation.
4. **Scroll and verification:** Integrate wheel smoothing and decorative scroll progress only after governance approval; validate native interactions before adding further polish. Use the [public contract](./contracts/public-home.md) and [quickstart](./quickstart.md) for all release checks.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| Current Principle VI forbids dark blue behind photographs. | FR-011 explicitly permits the plain navy page background; the constitution, not this plan, must grant the exception. | A charcoal photo backing remains valid under current rules but does not deliver the clarified policy. No other photography rules change. |
| Technology Constraints name Motion.dev for animation. | FR-040 requires GSAP, Lenis and Lottie for separate jobs; an amendment must authorize their use. | CSS and Motion alone are the compliant fallback for a verified partial release, not fulfillment of the revised seven-library scope. |
