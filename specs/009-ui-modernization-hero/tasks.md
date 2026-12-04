---
description: "Implementation tasks for feature 009: UI modernization, visual identity, and hero section"
---

# Tasks: UI Modernization, Visual Identity, and Hero Section

**Input:** [Plan](./plan.md), [specification](./spec.md), [research](./research.md), [data model](./data-model.md), [public home contract](./contracts/public-home.md), and [validation guide](./quickstart.md).

**Format:** IDs are sequential; `[P]` identifies work on separate files that can overlap once its prerequisites are met. `[USn]` refers to the original story number, not the phase number. Paths below are repository-relative. Use existing tooling; add no packages, schema fields, admin screens, or future public sections.

## Phase 1: Setup

- [X] T001 [P] Reconcile the audit in `specs/009-ui-modernization-hero/research.md` and the file list in `specs/009-ui-modernization-hero/plan.md` against the checkout: public sections/states, existing admin workflows and profile fields, installed dependency versions, local Next caching/server-client guides, and reusable UI. Account for the charcoal browser theme colour in `app/layout.tsx`. Keep the no-new-dependencies decision unless the plan is revised before implementation.
- [X] T002 [P] Capture the **pre-change** baseline following `specs/009-ui-modernization-hero/quickstart.md`: retain five comparable cold mobile/4G runs, median LCP/CLS, accessibility findings, content state, and desktop/mobile screenshots as review evidence. Use only development fixtures for state changes; if comparable production measurements are unavailable, record the limitation rather than claiming SC-003.
- [X] T003 [P] Prepare a separate governance PR for `.specify/memory/constitution.md` Principle VI: allow only the plain navy page background behind photos; preserve neutral placeholders and restrictions on accent backdrops, tints, and overlays. Track its review/merge separately; opening the PR is not approval. No hero photo or media change belongs in either implementation slice.

## Phase 2: Foundation

- [X] T004 Define the shared colour and interaction roles in `docs/Design System.md`: page/surface hierarchy, primary/secondary type, control borders, active/focus states, semantic feedback, Geist sans/mono, shared spacing/radii and motion durations. Document the narrow static chart-art/short underline treatment; retain native scrolling and exclude glow, gradients, parallax and new libraries. Do not yet relax the photo rule.
- [X] T005 Implement those roles in `app/globals.css` using the existing CSS variables and Tailwind mappings, including sidebar and form states, one-shot opt-in motion, a genuinely static reduced-motion state, and visible forced-colour focus. Align the browser chrome colour in `app/layout.tsx` with the documented navy; leave fonts, providers and metadata behavior intact. Measure token pairs before story work: normal text at least 4.5:1; large text and essential controls at least 3:1. Keep photos on compliant neutral surfaces until T025.

**Checkpoint:** The public and admin surfaces share one documented theme. The graphical work does not depend on permission to display photography on navy.

## Phase 3: US1 — First impression from the hero (P1, MVP)

**Goal:** A visitor can identify the owner, their published interests and a valid next step without waiting for animation.

- [X] T006 [P] [US1] Cover the excerpt and highlight selection in `tests/unit/portfolio/hero-content.test.ts`: long prose and an unbroken word, Markdown links versus their URLs, image-only/non-prose content, duplicate skill names, query order and fewer than three skills. Assert presentation behavior rather than new backend rules.
- [X] T007 [P] [US1] Adapt `components/portfolio/markdown-content.tsx` to support the planned first-prose excerpt via the existing safe Markdown pipeline and subordinate public authored headings to the single page `h1`. Preserve full Markdown, existing image/link restrictions, and existing admin preview behavior.
- [X] T008 [US1] Implement pure presentation rules in `lib/portfolio/hero-content.ts` using T006–T007: excerpt the first usable prose in author order, cap displayed length at 140 characters including ellipsis when cut, prefer word boundaries, omit if none. For “zero to three distinct skill names,” use the first three published names in index order, deduplicating by trimmed case-insensitive name without changing display casing. Do not derive personal claims or modify content validators.
- [X] T009 [US1] Recompose `components/portfolio/profile-intro.tsx`: published name as sole page heading, headline, excerpt, technical interests, optional location and filtered profile links; preserve the complete bio below the hero without duplicating an identical plain bio. Use responsive type, original non-focusable and accessibility-hidden chart ticks/flight arc/signal points, and a short CSS underline accent on always-readable text. Avoid fixed-height clipping and omit unavailable elements.
- [X] T010 [US1] Wire `app/(portfolio)/page.tsx` to the hero using the existing five published reads and section list. Preserve “Singleton `main` profile” and “The published query returns `null` unless published”; “Existing nonblank fields, length limits, and link/email validation remain in force.” Emit “Get in touch” only for rendered `#contact`, “View experience” only for rendered `#experience`. Preserve HTTPS filtering, email handling, metadata, generic heading and empty state; no extra query, client fetch, or route cache setting.
- [ ] T011 [US1] Run the hero matrix in `specs/009-ui-modernization-hero/quickstart.md`: verify initial HTML and both CTA targets with full/partial/unpublished fixtures; check long copy, JavaScript off, reduced motion and missing skills. With representative content check the name, headline, excerpt and primary CTA above the fold at all four SC-002 sizes. Run the five-second review: at least four of five identify the owner, developer/systems identity and one published interest.

**Independent test:** Publish a profile and skills on the development deployment; compare visible claims and actions against the published records, then remove optional data. No fabricated or hidden facts, dead links, or missing full bio.

## Phase 4: US2 — Cohesive public visual identity (P1)

**Goal:** The hero, existing sections and page states follow the same hierarchy without losing content.

- [ ] T012 [P] [US2] Apply the shared width, spacing, heading treatment, anchor offset and token-backed entry layout to `components/portfolio/portfolio-section.tsx` and `components/portfolio/entry.tsx`. Review consumers in `components/portfolio/experience-section.tsx`, `components/portfolio/education-section.tsx`, `components/portfolio/skills-section.tsx`, `components/portfolio/certifications-section.tsx` and `components/portfolio/contact-section.tsx`; adjust only local overrides that defeat the shared treatment. Preserve all dates, grouping, labels, links, section IDs and visibility.
- [ ] T013 [P] [US2] Align `components/portfolio/site-footer.tsx` and `app/(portfolio)/loading.tsx` with the shared layout and type hierarchy, retaining their current content and actions. No animated placeholder may delay or masquerade as published content.
- [ ] T014 [US2] Align the empty state in `app/(portfolio)/page.tsx` and replace the hard-coded link-hover colour in `components/portfolio/markdown-content.tsx` with the shared role. Preserve a clear distinction between empty and still-loading states.
- [ ] T015 [US2] Review the public sections using `specs/009-ui-modernization-hero/quickstart.md`: compare before/after content, focus, hover/active states, status labels and all rendered foreground/background pairings; check at 320 px, 2560 px and zoom. Measure AA contrast and verify logical tab order, no horizontal overflow, and zero serious/critical automated accessibility findings.

**Independent test:** With published content in every existing section, compare each section and footer to the baseline; repeat with no published content. The design changes; the information and working links do not.

## Phase 5: US3 — Navigation to present sections (P2)

**Goal:** Desktop and mobile visitors can jump to a real section, see where they are, and navigate back normally.

- [ ] T016 [P] [US3] Extend `tests/unit/portfolio/nav.test.ts` with the contract for ordered, visible-only public sections and contact/experience action eligibility across combinations of missing sections. Keep stable fragment IDs and cover “no section” explicitly.
- [ ] T017 [P] [US3] Build the narrow client navigation enhancement in `components/portfolio/section-nav.tsx`: consume only `{ id, label }`; track “At most one rendered section ID or no selection.” Handle initial hashes, header offset, the final section at page end, and no selection above the first section; clean up listeners/observers. Use `aria-current="location"` plus a non-colour cue, and never write history during passive scrolling.
- [ ] T018 [US3] Integrate the visible entries and shared current ID with `components/portfolio/site-header.tsx` and `components/portfolio/mobile-nav.tsx`. Preserve real initial HTML anchors, skip-to-main, back-to-top, modal Sheet focus trapping/return, Escape and selection. Navigate to the fragment after the Sheet closes without breaking Back/Forward. Keep visibility/order logic in `lib/portfolio/nav.ts`, not in a second client registry.
- [ ] T019 [US3] Exercise `specs/009-ui-modernization-hero/contracts/public-home.md` on desktop and phone: follow every rendered destination, deep-link and reload, scroll past the last section, use Back/Forward, Escape, keyboard and touch. Confirm focus returns to the trigger, hash navigation lands clear of the header, no hidden/future links appear, and the open menu passes the accessibility scan.

**Independent test:** Start with a sparse publication fixture, then add a section. Menu, active location and actual targets agree in both states, without needing a new navigation design.

## Phase 6: US5 — Preserve admin workflows (P2)

**Goal:** Admin users inherit the palette, not a workflow redesign.

- [ ] T020 [P] [US5] Inspect the signed-in, signed-out and denied states, starting at `app/admin/layout.tsx` and `components/admin/access-gate.tsx`. Check shared sidebar, inputs, actions, focus and feedback contrast in development. Correct theme regressions through existing shared roles in `app/globals.css`; retain semantic text labels and do not change auth, routing or layouts.
- [ ] T021 [US5] Exercise the existing editable fields, Markdown preview, validation errors and publication transitions in `app/admin/(portfolio)/portfolio/profile/page.tsx`, plus each other portfolio workflow actually available on the checkout. Compare behavior to baseline and confirm changes in public visibility. Record results against `specs/009-ui-modernization-hero/quickstart.md`; do not implement absent admin screens to make the walkthrough pass.

**Independent test:** With the new theme only, use a development admin account to edit and publish content, then verify the public and unauthorized views. Existing actions, validations and status meanings must be unchanged.

## Phase 7: US4 — Extend the page without redesign (P3)

**Goal:** One section registration supplies rendering and navigation without maintaining two competing lists.

- [ ] T022 [US4] Consolidate the existing sections in `app/(portfolio)/page.tsx` and `lib/portfolio/nav.ts`: each page-local registration has “Unique stable `id`, visible `label`, position in the ordered page list, and a renderable section when visible.” Derive both rendered sections and link/action eligibility from the filtered list; send only IDs and labels to navigation. Keep typed section data, server rendering and existing anchor order; do not register future destinations.
- [ ] T023 [US4] Perform the disposable sample-section exercise in `specs/009-ui-modernization-hero/quickstart.md` using `components/portfolio/portfolio-section.tsx` and one registration in `app/(portfolio)/page.tsx`. Confirm the sample inherits width, heading, spacing, scroll offset and static/reduced-motion behavior, and that toggling availability adds/removes both content and link. Remove the sample before delivery.

**Independent test:** Review the disposable diff: only the new sample section and its registration should be needed; no existing section or menu component requires an edit.

## Phase 8: Polish and release gates

- [ ] T024 [P] Record the final dependency decision in `docs/Tech Stack.md` against `package.json`: keep native scroll, CSS motion, and the existing component foundation; confirm no added runtime library, duplicate engine, content field, or changed public data contract.
- [ ] T025 Verify the separate Principle VI amendment in `.specify/memory/constitution.md` **has merged** before updating the photo surface policy in `docs/Design System.md`. Permit only plain navy page backgrounds; preserve neutral placeholders, alt text and restrictions on accent surfaces, overlays and uniform crops. If approval is outstanding, leave the rule unchanged and mark full feature release blocked.
- [ ] T026 Execute the release gates in `specs/009-ui-modernization-hero/quickstart.md`: run targeted tests, lint, formatting, typecheck, full tests and production build. Repeat the matched five-run baseline (LCP <= 2.5 s, CLS < 0.1, neither over 110% of baseline); review integrated keyboard, forced-colour, reduced-motion and content states. Obtain owner sign-off on the three understated motifs and desktop/mobile composition; retain evidence and report unmet gates explicitly.

## Dependencies and execution order

```text
T001 audit + T002 baseline -> T004 design roles -> T005 theme -> all story phases
T003 separate governance PR -> merged amendment -> T025 photo-policy change
US1 (P1), US2 (P1), US3 (P2), US5 (P2): independently demonstrable after T005
US4 (P3): integrate after US1 route wiring, US2 section styling and US3 nav contract
All stories + T024 + T025 -> T026 final release validation
```

T003 may proceed alongside the baseline and does not block the graphical MVP. Do not overlap edits to the same file: serialize T010/T014/T022 (page), T007/T014 (Markdown), and any T020 global token fixes with public contrast measurements. If tokens change, repeat affected contrast checks. In each story complete its implementation before its acceptance walkthrough.

### Parallel examples by story

| Story | Safe overlap once prerequisites are complete |
| --- | --- |
| US1 | T006 exercises pure selection rules while T007 prepares safe Markdown handling. Join before T008–T010. |
| US2 | T012 shared sections/entries and T013 footer/loading touch separate files. |
| US3 | T016 exercises the data contract while T017 implements browser-only location tracking. Integrate in T018. |
| US5 | T020 can run alongside T016 on separate development fixtures; perform T021 after any theme corrections. |
| US4 | T022 can proceed alongside T024 decision logging once its upstream page/nav edits land. T023 must wait for T022. |

## Implementation strategy

**MVP:** Deliver T001–T002, T004–T005 and US1, then stop for the first-impression and responsive checks. T003 can run independently. A passing hero demo does not sign off on a photography policy change.

**Incremental delivery:** Follow with the rest of the public visual system (US2), navigation and admin regression review (US3/US5), then consolidate and prove extensibility (US4). Run the release gates against the integrated result. Do not ship sample sections, decorative dependencies, or any unapproved photo exception.
