---
description: "Implementation tasks for feature 009: UI modernization, visual identity, and hero section"
---

# Tasks: UI Modernization, Visual Identity, and Hero Section

**Input**: Design documents from `specs/009-ui-modernization-hero/`: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/public-home.md](./contracts/public-home.md), [quickstart.md](./quickstart.md).

**Revision**: Regenerated 2026-12-04 after the spec made all seven libraries required (FR-036 to FR-045). Work finished before the revision keeps its original IDs under "Completed before this revision". All open work is renumbered from T031.

**Tests**: This is not a TDD feature. Only T041 and T062 add automated tests, because server markup is the one place FR-042 can be checked with this repo's Vitest setup (`tests/**/*.test.ts`, `renderToStaticMarkup`). Browser behaviour is checked through [quickstart.md](./quickstart.md).

**Organization**: Tasks are grouped by user story. Work that needs GSAP, Lenis or lottie-web is collected in Phase 8, because the constitution does not yet allow those engines. Phases 1 to 7 can be built and shipped without it (FR-045).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: The user story from spec.md (US1 to US5)
- Paths are repository-relative. The Next.js app lives at the repository root.

## Gates

- **Gate M (motion engines)**: GSAP, Lenis and lottie-web may not be installed, imported or shipped until a constitution amendment permitting them has merged in its own pull request (FR-035). T031 drafts it. T056 checks it. As of this file's generation the constitution is still version 1.0.0 and names only Motion.dev.
- **Gate P (photography)**: The "photos on navy" rule change waits for its own merged amendment (drafted in [governance-pr-draft.md](./governance-pr-draft.md)). T068 checks it.
- **Source gate**: A library whose row in `specs/009-ui-modernization-hero/library-audit.md` is not marked "pass" is not installed or copied in. Its tasks stay unchecked and T070 records the omission (FR-044).
- Owner approval in conversation does not clear Gate M or Gate P. Only a merged amendment does.

## Completed before this revision

These tasks are done. Descriptions say what was actually delivered.

- [X] T001 Reconciled the audit and file list against the checkout in `specs/009-ui-modernization-hero/setup-audit.md`. Its decision at the time was "no new dependencies"; T033 and T034 replace that.
- [X] T002 Recorded the baseline method in `specs/009-ui-modernization-hero/baseline-prechange.md`, with the limitation that no measurements were captured. T032 captures them.
- [X] T003 Drafted the photography amendment in `specs/009-ui-modernization-hero/governance-pr-draft.md`. Drafting is not approval.
- [X] T004 Defined the shared colour and interaction roles in `docs/Design System.md`, including the static chart art and one-shot underline.
- [X] T005 Implemented those roles in `app/globals.css` and aligned the browser chrome colour in `app/layout.tsx`. Contrast pairs are in `setup-audit.md`.
- [X] T006 [US1] Covered excerpt and skill-highlight selection in `tests/unit/portfolio/hero-content.test.ts`.
- [X] T007 [US1] Added the first-prose excerpt and demoted public headings in `components/portfolio/markdown-content.tsx`.
- [X] T008 [US1] Implemented the pure hero presentation rules in `lib/portfolio/hero-content.ts`.
- [X] T009 [US1] Recomposed the hero in `components/portfolio/profile-intro.tsx` with original decorative chart art.
- [X] T010 [US1] Wired the hero and gated actions in `app/(portfolio)/page.tsx`.
- [X] T012 [US2] Applied the shared width, spacing, heading and anchor offset in `components/portfolio/portfolio-section.tsx` and `components/portfolio/entry.tsx`.
- [X] T013 [US2] Aligned `components/portfolio/site-footer.tsx` and `app/(portfolio)/loading.tsx` with the shared layout.
- [X] T014 [US2] Aligned the empty state in `app/(portfolio)/page.tsx` and replaced the hard-coded link-hover colour in `components/portfolio/markdown-content.tsx`.
- [X] T016 [US3] Extended `tests/unit/portfolio/nav.test.ts` with the ordered, visible-only section contract.
- [X] T017 [US3] Built current-section tracking in `components/portfolio/section-nav.tsx`.
- [X] T018 [US3] Integrated the shared current ID in `components/portfolio/site-header.tsx` and `components/portfolio/mobile-nav.tsx`.
- [X] T022 [US4] Consolidated section registrations in `app/(portfolio)/page.tsx` and `lib/portfolio/nav.ts`.
- [X] T027 Audited npm packages that share the libraries' names and installed `gsap` only in `package.json`. Superseded by T033, T034, T036 and T057.
- [X] T028 [US1] Added a GSAP hero underline in `components/portfolio/hero-underline.tsx`. Interim; T036 removes it.
- [X] T029 [US2] Left `components/portfolio/site-header.tsx`, `components/portfolio/portfolio-section.tsx` and `components/portfolio/entry.tsx` without library effects (no code change).

Open tasks from the earlier list are carried forward under new IDs:

| Earlier ID | Now | Earlier ID | Now |
| --- | --- | --- | --- |
| T011 | T045 | T023 | T055 |
| T015 | T048 | T024 | T067 |
| T019 | T052 | T025 | T068 |
| T020 | T053 | T026 | T071 |
| T021 | T054 | T030 | T066 |

---

## Phase 1: Setup (evidence and governance preparation)

**Purpose**: Gather the evidence and decisions that later phases depend on. Nothing here changes application code or installs a package.

- [X] T031 [P] Draft the motion-engine amendment in `specs/009-ui-modernization-hero/governance-motion-pr-draft.md`, following the layout of `governance-pr-draft.md`. Propose changing "Animations: Motion.dev" in Technology & Delivery Constraints of `.specify/memory/constitution.md` to also permit GSAP (scroll-linked decorative accents and headline emphasis), Lenis (wheel and trackpad smoothing only) and lottie-web (one-shot decorative vector playback), on the public homepage only. Keep "Motion MUST be minimal and respect reduced-motion" unchanged. State the version bump (MINOR), the rationale (FR-040), and the retained guardrails: no parallax, pinning, autoplay loops or scroll hijacking. Do not edit the constitution in this feature's change; the amendment needs its own pull request.
- [X] T032 [P] Capture the pre-change baseline that T002 could not. Create a temporary git worktree of commit `3bd86ce` (the last commit before the redesign), run `npm ci`, copy `.env.local`, then `npm run build` and `npm run start` on a spare port. Follow section 1 of `specs/009-ui-modernization-hero/quickstart.md`: 390x844 viewport, fixed mid-range mobile CPU profile, typical 4G throttling, five cold loads. Fill in the five-run table, medians, tool versions, content state and accessibility findings in `specs/009-ui-modernization-hero/baseline-prechange.md`, then remove the worktree. If a throttled browser run is not possible, leave the rows Pending, say so in the file, and do not claim SC-003.
- [X] T033 Create `specs/009-ui-modernization-hero/library-audit.md` with one row each for the four copy-in sources in section 6 of `research.md`: Magic UI Border Beam, Aceternity Grid and Dot Backgrounds, React Bits SplitText (TypeScript + Tailwind variant) and Motion Primitives Animated Background. For each, record from published sources only: official page URL, documented install command, registry item or repository revision and the date fetched, licence file and its terms for committing source to this repository, the files it writes, its imports and package dependencies, and compatibility with React 19.3.0, Next.js 16.4.6 and Tailwind 4.3.3. State explicitly whether SplitText imports GSAP. Do not run any install command in this task.
- [X] T034 Add rows to `specs/009-ui-modernization-hero/library-audit.md` for the npm runtimes: `motion`, `gsap` (including that `gsap/ScrollTrigger` and `gsap/SplitText` ship in the audited version, and its non-MIT standard licence terms), `lenis` and `lottie-web`. Use `npm view <package> version license peerDependencies dependencies` and each project's README; record the exact version to install. Then add an ownership table that satisfies "One source and one visual responsibility per effect" (data-model.md): border accent, static background, headline emphasis, control transition, scroll-linked accent, wheel smoothing, vector playback. Mark every source "pass" or "fail" with the reason. Runs after T033 (same file).
- [X] T035 [P] Record in section 4 of `specs/009-ui-modernization-hero/research.md` how `/` will meet FR-042 and SC-013 with JavaScript disabled. Finding 2 in `us1-verification.md` shows the page streams behind `app/(portfolio)/loading.tsx`, so without JavaScript the loading state never swaps to content. Evaluate against `node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md`: (a) move the published reads into the prerendered shell with `"use cache"` and an explicit `cacheLife`, which replaces the current `connection()` convention and delays newly published content by up to the chosen lifetime; or (b) keep request-time streaming and have the owner relax FR-042 and SC-013 through `/speckit-clarify`. This needs the owner's choice. Record the decision, rationale and effect on publish latency. Change no code in this task.

**Checkpoint**: Every source has an audit row and a pass/fail result. The no-JavaScript decision is written down.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: Remove the duplicate animation, define effect tokens and rules, and add the shared motion runtime and preference hook.

**CRITICAL**: Effect work in Phases 3 to 5 cannot start until this phase is complete.

- [X] T036 Remove the interim GSAP underline. In `components/portfolio/profile-intro.tsx`, replace `<HeroUnderline />` with the server-rendered `<span aria-hidden="true" className="hero-rule block h-0.5 w-14 rounded-full bg-highlight" />` and drop the import; delete `components/portfolio/hero-underline.tsx`. The `hero-rule-draw` keyframe in `app/globals.css` already draws this rule once and is static under reduced motion, so GSAP and CSS currently animate the same element. Unless Gate M has already passed, also run `npm uninstall gsap` so no unapproved engine is declared in `package.json`; T057 reinstalls it. Run `npm test -- tests/unit/portfolio/profile-intro.test.ts`.
- [X] T037 Add effect roles to `:root` and the `@theme inline` block in `app/globals.css`: `--effect-line` (grid and accent lines), `--effect-beam` (border accent), `--effect-duration` and `--effect-ease`. Define the colours in terms of existing palette variables (`--border`, `--highlight`, `--primary`), not new literals. Keep the existing reduced-motion and forced-colours blocks working for them.
- [X] T038 Amend `docs/Design System.md` for effects layered on shadcn/ui: update the Motion row in section 2, add an "Effects layered on shadcn/ui" part to section 7, and revise sections 10 and 12. Replace "Don't introduce ... a second component library" with wording that permits individually copied effect components under `components/portfolio/effects/`, public pages only. State the rules: shared tokens only (document the T037 roles), static first render, nothing runs under reduced motion, no added focus stops, at most one prominent background effect per viewport, shared controls stay shadcn/ui. Record the rationale (FR-034). Do not mention GSAP, Lenis or lottie-web as permitted (T058 does that after Gate M) and leave the photography rule unchanged.
- [X] T039 Install `motion` at the version recorded as "pass" in `library-audit.md` (`npm install motion@<version>`), changing only `package.json` and `package-lock.json`. Motion.dev is the constitution's named animation library and the runtime for Border Beam and Animated Background. Skip if T034 recorded a failure. Runs after T036 (same files).
- [X] T040 [P] Create `components/portfolio/effects/use-motion-allowed.ts`: a `"use client"` hook `useMotionAllowed(extraQuery?: string)` built on `useSyncExternalStore` over `matchMedia("(prefers-reduced-motion: reduce)")` and an optional second media query such as `(min-width: 64rem)` or `(hover: hover) and (pointer: fine)`. The server snapshot returns `false`, so the first render is always static. It must update when the preference changes while the page is open.

**Checkpoint**: One owner for the underline, documented effect rules and tokens, `motion` installed, and a shared preference hook.

---

## Phase 3: User Story 1 - First impression from the hero (Priority: P1) MVP

**Goal**: The hero gains a static chart grid and a one-pass border accent on the published skills, without hiding or delaying any content.

**Independent Test**: With a published profile and skills, load `/` on desktop and phone. Name, headline, introduction, skills and both actions come from published content and are readable at every moment. With reduced motion or JavaScript effects unavailable, the static composition is unchanged.

- [X] T041 [P] [US1] Extend `tests/unit/portfolio/profile-intro.test.ts` using the existing `renderToStaticMarkup` approach. With a full profile and skills: the display name, headline, excerpt and both action hrefs each appear exactly once; hero content carries no inline `opacity`, `visibility` or `hidden`; every effect wrapper is `aria-hidden="true"` and contains no focusable element. With no skills: the interests group and its accent wrapper are absent. Run it before T044 and expect the new grid and accent assertions to fail.
- [X] T042 [P] [US1] Create `components/portfolio/effects/chart-grid.tsx` from the Aceternity Grid Background example recorded in `library-audit.md`. Server component, no `"use client"`, no `motion`, `clsx` or `tailwind-merge` import; import `cn` from the `cn` package as `components/ui/*` does. Render one `aria-hidden="true"`, `pointer-events-none`, absolutely positioned layer whose lines use `--effect-line`, with a radial mask so the grid fades out behind text. Static only. Add a one-line source and revision comment for provenance. **Deviation: Aceternity source is licence-blocked (`library-audit.md` "fail"), so this is an original CSS implementation with no third-party source. Record in T070.**
- [X] T043 [P] [US1] Create `components/portfolio/effects/border-beam.tsx` from Magic UI Border Beam, using the install command recorded in `library-audit.md`, then move the generated file out of `components/ui/` into `components/portfolio/effects/`. If the command edits `components.json`, keep only the registry entry it needs. Adapt it: colour from `--effect-beam`, timing from `--effect-duration` and `--effect-ease`, one pass and then rest, `aria-hidden="true"`, no focus stop. It renders nothing when `useMotionAllowed()` is false. Add a one-line source and revision comment.
- [X] T044 [US1] Integrate both in `components/portfolio/profile-intro.tsx`. Place `ChartGrid` behind the existing `HeroArt` at the same `lg` breakpoint so the hero has one background composition. Wrap the technical-interests group in a `relative` bordered container holding `BorderBeam`, only when there are interests ("zero to three distinct skill names"); keep the existing `Badge` components, labels, ids and markup order. Do not add a marquee, ticker or second headline effect. Make T041 pass. Runs after T036, T042 and T043. Delivered with `ChartGrid` (original) and `BorderBeam`.
- [ ] T045 [US1] Run the hero rows of section 3 and SC-001, SC-002 and SC-008 in `specs/009-ui-modernization-hero/quickstart.md` and append the results to `specs/009-ui-modernization-hero/us1-verification.md`: full, partial and unpublished fixtures; long copy; reduced motion before load and while open; the four SC-002 viewports plus 320 px and 2560 px; no more than one prominent background effect in the hero viewport. The five-second review needs five human reviewers and a profile with published skills; leave this task unchecked until it has been run. (Carries T011.)

**Checkpoint**: The hero is complete for an unblocked release. Headline emphasis and the vector motif arrive in Phase 8.

---

## Phase 4: User Story 2 - Cohesive navy visual identity (Priority: P1)

**Goal**: Every section shares one accent treatment, and the page states meet the no-JavaScript requirement.

**Independent Test**: With every section published, each section shows the same heading, accent and spacing; content and links match the baseline. Repeat with nothing published.

- [X] T046 [P] [US2] Add one static accent rule to the shared wrapper in `components/portfolio/portfolio-section.tsx`: a `<span data-section-accent aria-hidden="true">` under the `h2`, styled like the hero rule (`block h-0.5 w-10 origin-left rounded-full bg-highlight`) and fully drawn in server markup. Wrap the heading and the rule in a single sticky left-column element so the grid still has two children. No client code. Section ids, `aria-labelledby`, spacing and anchor offset stay as they are.
- [X] T047 [P] [US2] Apply the decision recorded by T035 in `app/(portfolio)/page.tsx` and `app/(portfolio)/loading.tsx`. If the decision is to prerender, read the Next.js caching guide named in T035 first, keep the five published reads and the published-only rule, keep request-time values such as today's date correct for certificate expiry, and make the initial response contain exactly one `h1` (finding 3 in `us1-verification.md`). If the decision is to keep streaming, change no code and leave SC-013's no-JavaScript half reported as unmet until the spec is amended. If T035 has no recorded decision, leave this task unchecked. **Delivered via `"use cache"` + `cacheLife("minutes")`, `ClerkProvider` moved to admin and sign-in layouts, and `loading.tsx` removed; see `us2-verification.md`.**
- [ ] T048 [US2] Review the public sections against `specs/009-ui-modernization-hero/quickstart.md` and record results in `specs/009-ui-modernization-hero/us2-verification.md`: content compared with the baseline; focus, hover and active states; status labels; all foreground and background pairings at AA; 320 px, 2560 px and zoom with no horizontal overflow; logical tab order; zero serious or critical automated accessibility findings. (Carries T015.)

**Checkpoint**: Sections and page states are consistent without any gated engine.

---

## Phase 5: User Story 3 - Modernized navigation (Priority: P2)

**Goal**: The desktop current-section cue slides between links, and the header no longer overflows on narrow screens.

**Independent Test**: Start with a sparse fixture, then publish another section. Menu entries, the current indicator and the real targets agree in both states, by mouse, keyboard and touch.

- [X] T049 [P] [US3] Create `components/portfolio/effects/animated-background.tsx` from Motion Primitives Animated Background, using the documented command recorded in `library-audit.md`, then move the generated file into `components/portfolio/effects/`. Adapt it to be controlled only: it takes the current id as a prop and keeps no hover or click selection of its own. The moving layer uses `bg-muted` and the T037 timing roles and is `aria-hidden="true"`. Children keep their element type, attributes and focus behaviour. When `useMotionAllowed()` is false it renders its children unchanged. Add a one-line source and revision comment.
- [X] T050 [P] [US3] Fix the narrow-screen overflow recorded as finding 1 in `us1-verification.md`, in `components/portfolio/site-header.tsx`: give the name link `min-w-0 truncate` and keep the navigation and menu button from shrinking, so a long unbroken display name cannot push the menu button out of view at 320 px. The link's accessible name stays the full name, and skip-to-content and `#top` behave as before.
- [X] T051 [US3] Use `AnimatedBackground` for the desktop links in `components/portfolio/section-nav.tsx`, driven by the existing `currentId` ("At most one rendered section ID or no selection"). Keep the native `<a href="#id">` elements, `aria-current="location"`, and the static underline and weight cue. With no current section there is no indicator. The mobile Sheet list is unchanged. Runs after T049.
- [ ] T052 [US3] Exercise the navigation rules in `specs/009-ui-modernization-hero/contracts/public-home.md` on desktop and phone and record results in `specs/009-ui-modernization-hero/us3-verification.md`: follow every rendered destination; deep-link and reload; scroll past the last section; Back and Forward; Escape; keyboard and touch; focus returns to the menu trigger; fragment jumps land clear of the header; no hidden or future links; the open menu passes the accessibility scan; a long name at 320 px. (Carries T019.)

**Checkpoint**: Navigation is complete apart from the Lenis safeguard in T065.

---

## Phase 6: User Story 5 - Admin portal unaffected (Priority: P2)

**Goal**: Admin and sign-in inherit the tokens and nothing else.

**Independent Test**: With a development admin account, edit and publish content, then check the public and unauthorized views. Actions, validation and status meanings are unchanged.

- [X] T053 [P] [US5] Inspect the signed-in, signed-out and denied states starting at `app/admin/layout.tsx` and `components/admin/access-gate.tsx`: sidebar, inputs, actions, focus and feedback contrast. Correct any theme regression only through shared roles in `app/globals.css`. Confirm FR-037 by searching `app/admin/`, `app/sign-in/` and `components/admin/` for imports of `components/portfolio/effects`, `motion`, `gsap`, `lenis` or `lottie-web`; there must be none. Do not change auth, routing or layouts. (Carries T020.)
- [X] T054 [US5] Exercise the editable fields, Markdown preview, validation errors and publication transitions in `app/admin/(portfolio)/portfolio/profile/page.tsx`, plus every other portfolio workflow present in the checkout, and confirm the resulting public visibility. Record results in `specs/009-ui-modernization-hero/us5-verification.md`. Do not build missing admin screens to make the walkthrough pass. (Carries T021.)

**Checkpoint**: Admin behaviour matches the baseline.

---

## Phase 7: User Story 4 - Extensible page architecture (Priority: P3)

**Goal**: A new section needs only its own component and one registration.

**Independent Test**: The disposable diff touches only the sample section and its registration.

- [X] T055 [US4] Perform the disposable sample-section exercise from `specs/009-ui-modernization-hero/quickstart.md` using `components/portfolio/portfolio-section.tsx` and one registration in `app/(portfolio)/page.tsx` ("Unique stable `id`, visible `label`, position in the ordered page list, and a renderable section when visible"). Confirm the sample inherits width, heading, accent rule, spacing and scroll offset, and that toggling availability adds and removes both the content and its link. Record the result in `specs/009-ui-modernization-hero/us4-verification.md` and remove the sample before delivery. (Carries T023.)

**Checkpoint**: Phases 1 to 7 form a releasable slice under FR-045. Full feature sign-off still needs Phase 8 or recorded omissions.

---

## Phase 8: Gated motion engines (Gate M)

**Purpose**: GSAP, Lenis and lottie-web effects across US1, US2 and US3. Keep this phase in its own commits so it can be withheld from a release.

**CRITICAL**: T056 must pass before any other task in this phase starts.

- [X] T056 Check Gate M. Confirm on the default branch that `.specify/memory/constitution.md` has an amended version above 1.0.0 whose Technology & Delivery Constraints permit GSAP, Lenis and lottie-web for the roles in section 6 of `research.md`. Record the constitution version and pull request reference in `specs/009-ui-modernization-hero/library-audit.md`. If the amendment has not merged, stop this phase, leave T057 to T066 unchecked, and report the feature as partially released under FR-045.
- [X] T057 Install the gated runtimes at the versions marked "pass" in `library-audit.md`: `npm install gsap@<version> lenis@<version> lottie-web@<version>`, changing only `package.json` and `package-lock.json`. Leave out any package whose row failed and handle it under T070.
- [X] T058 Extend sections 10 and 12 of `docs/Design System.md` for the approved engines: GSAP for scroll-linked decorative accents and headline emphasis, Lenis for wheel and trackpad smoothing only, lottie-web for one-shot decorative playback. Define why wheel-only smoothing is not scroll-jacking (touch, keyboard, focus, fragments, find-in-page and history stay native; nothing is pinned or locked) and keep "no parallax, autoplay loops or pinning". Record the rationale and the amendment reference.
- [X] T059 [P] [US1] Create `components/portfolio/effects/split-headline.tsx` from React Bits SplitText, using the install command and variant recorded in `library-audit.md`, then move the generated file into `components/portfolio/effects/`. Adapt it so the server-rendered headline is the only accessible text and stays at full opacity throughout: split into words after mount, animate only a small translate and a token colour shift, play once, then revert the split so the DOM returns to the server markup. Revert on cleanup too. Use the single installed `gsap`; add no second GSAP copy. It does nothing when `useMotionAllowed()` is false. Add a one-line source and revision comment.
- [X] T060 [P] [US1] Author an original flight motif as Lottie JSON at `components/portfolio/effects/flight-motif.json`: shape layers only, on the 480x480 canvas used by `HeroArt`, showing the gull travelling the existing flight arc once and ending in the same pose as the static gull. Give stroke layers a class (`cl`) so CSS sets their colour from `--highlight` and `--primary`; no images, expressions or remote references. Record its size and authorship in `library-audit.md`.
- [X] T061 [US1] Create `components/portfolio/effects/flight-motif.tsx`: a `"use client"` component that dynamically imports the lottie-web SVG player and `flight-motif.json`, with `loop: false`, on `lg` viewports and only when `useMotionAllowed("(min-width: 64rem)")` is true. It is `aria-hidden="true"`, adds no focus stop, destroys the player on unmount, and on completion or any load error leaves the static gull visible. Use the light player build if the asset renders correctly with it. Runs after T060.
- [X] T062 [US1] Integrate `SplitHeadline` and `FlightMotif` in `components/portfolio/profile-intro.tsx`: the headline `<p>` keeps its text and classes in server markup, and the static gull path in `HeroArt` stays as the fallback, hidden only while the player is running. Extend `tests/unit/portfolio/profile-intro.test.ts` to assert the headline text still appears exactly once and the static gull is present in server markup. Runs after T044, T059 and T061.
- [X] T063 [P] [US2] Create `components/portfolio/effects/scroll-effects.tsx`: a `"use client"` component that renders nothing. When `useMotionAllowed()` is true it registers `ScrollTrigger` and scrubs the `scaleX` of each `[data-section-accent]` as its section enters, with no pinning and no change to content opacity or visibility. When `useMotionAllowed("(hover: hover) and (pointer: fine)")` is true it also starts Lenis for wheel and trackpad input only, with touch left native and Lenis's own animation loop off; drive `lenis.raf` from `gsap.ticker` and call `ScrollTrigger.update` on Lenis scroll so there is one frame loop. Confirm the option names against the installed Lenis README before use. On preference change or unmount: destroy Lenis, kill the triggers, revert the GSAP context and remove the ticker callback, so the accents return to fully drawn.
- [X] T064 [US2] Mount `<ScrollEffects />` in `app/(portfolio)/page.tsx` inside the published-content branch only, not in `EmptyState`, `app/(portfolio)/loading.tsx`, admin or sign-in. The page stays a server component and gains no new data read. Runs after T047 and T063.
- [X] T065 [P] [US3] In `components/portfolio/mobile-nav.tsx`, add `data-lenis-prevent` to `SheetContent` so scrolling inside the open Sheet stays native, and keep `window.location.hash` as the only navigation after close. Do not enable Lenis's anchor handling; the browser keeps handling fragments.
- [ ] T066 [US2] Validate the adopted effects against the reduced-motion and input rows in section 3 of `specs/009-ui-modernization-hero/quickstart.md` and record results in `specs/009-ui-modernization-hero/motion-verification.md`: only wheel and trackpad are smoothed; touch, keyboard, focus jumps, fragment jumps, find-in-page and Back and Forward are native; passive scrolling writes no history; nothing runs with reduced motion set before load or changed while open; blocking an effect chunk leaves content and links usable; no duplicate motion or stale handlers after navigating away and back; no serious or critical accessibility findings. A failed check sends that library to T070. (Carries T030.)

**Checkpoint**: All seven sources are in use in their assigned roles, or each omission is recorded.

---

## Phase 9: Polish and release gates

**Purpose**: Documentation, audits and the final gates across all stories.

- [X] T067 [P] Record the dependency decision in the Key Decisions table of `docs/Tech Stack.md` against `package.json`: each adopted source, its role, version or registry revision, licence and the link to `library-audit.md`. Remove any wording that describes the libraries as deferred. Confirm there is no duplicate runtime, content field or public data-contract change. (Carries T024.) Done 2026-12-04: Key Decisions table in `docs/Tech Stack.md` now lists each adopted source, role, version or revision, licence and the `library-audit.md` link; no wording describes the libraries as deferred; no duplicate runtime, content field or data-contract change.
- [X] T068 Check Gate P. Verify the photography amendment has merged in `.specify/memory/constitution.md` before changing the photo surface policy in section 8 of `docs/Design System.md`. Permit only the plain navy page background; keep neutral placeholders, alt text and the bans on accent surfaces, overlays and uniform crops. If it has not merged, leave the rule unchanged and report full feature release as blocked. (Carries T025.) Checked 2026-12-04: **Gate P not met.** `.specify/memory/constitution.md` is still v1.1.0 and Principle VI still forbids dark blue behind photographs (the motion amendment did not cover it). Section 8 of `docs/Design System.md` is unchanged. Full feature release is **blocked** until the photography amendment merges.
- [X] T069 [P] Audit SC-012 and record the result in `specs/009-ui-modernization-hero/library-audit.md`. Search `components/portfolio/` for colour literals (`#`, `rgb(`, `hsl(`, `oklch(`) and `components/portfolio/effects/` for timing literals; none should remain outside token definitions. Confirm buttons, badges, cards, the sheet, separators and inputs come from `components/ui/`, and that native links and the provider-managed sign-in controls are unchanged. Done 2026-12-04: see section 8 of `library-audit.md`. Replaced `#000` mask stops and moved all effect timing literals onto the `--effect-duration` and `--effect-ease` tokens.
- [X] T070 For every source that failed its audit row, T066 or Gate M, add an entry to the decision log in `docs/Tech Stack.md` with the failed check, the evidence and the owner's approval to drop or replace it, and remove that source's code and package so it does not ship in a degraded form (FR-044). An approved omission does not waive a constitution rule. Runs after T067 (same file). Done 2026-12-04: Aceternity Grid and React Bits SplitText recorded in the decision log in `docs/Tech Stack.md` with owner approval; `split-headline.tsx` rewritten as original code and the React Bits attribution removed. T066 browser results may still add entries.
- [ ] T071 Execute the release gates in `specs/009-ui-modernization-hero/quickstart.md`: targeted tests, `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` and `npm run build`. Repeat the matched five-run measurement against T032 (LCP at most 2.5 s, CLS below 0.1, neither above 110% of baseline). Review keyboard, forced colours, reduced motion, JavaScript disabled and all content states on the integrated page. Check SC-011 to SC-013 against `library-audit.md`. Obtain the owner's sign-off on the composition at desktop and phone sizes. Report each unmet gate explicitly; a partial release is not full sign-off (FR-045). (Carries T026.)

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: No dependencies. T033 then T034 share one file; T031, T032 and T035 can run alongside.
- **Foundational (Phase 2)**: Needs T033 and T034. Blocks the effect work in Phases 3 to 5.
- **User stories (Phases 3 to 7)**: Each depends only on Phase 2 and can be delivered independently, in priority order US1, US2, US3, US5, US4.
- **Gated engines (Phase 8)**: Needs T056, which needs the owner to open and merge the amendment drafted in T031. Also needs T044, T046 and T047, whose files it extends.
- **Polish (Phase 9)**: T067 and T069 can start once the unblocked stories are done. T071 runs last.

### Task dependencies

```text
T033 -> T034 -> T039, T042, T043, T049, T057 (a source must pass its audit row first)
T031 -> owner merges the amendment -> T056 -> T057 -> T059 to T066
T035 (owner decision) -> T047 -> T064
T036 -> T039 (package.json), T036 -> T044 (profile-intro.tsx)
T037 -> T038, T042, T043, T046, T049
T039 + T040 -> T043, T049
T041 + T042 + T043 -> T044 -> T045
T049 -> T051 -> T052
T046 -> T063 -> T064 -> T066
T060 -> T061; T044 + T059 + T061 -> T062
T067 -> T070; everything -> T071
```

### Files edited by more than one task (run in the order shown)

- `components/portfolio/profile-intro.tsx`: T036, T044, T062
- `app/(portfolio)/page.tsx`: T047, T055 (temporary), T064
- `package.json` and `package-lock.json`: T036, T039, T057
- `docs/Design System.md`: T038, T058, T068
- `docs/Tech Stack.md`: T067, T070
- `specs/009-ui-modernization-hero/library-audit.md`: T033, T034, T056, T060, T069
- `app/globals.css`: T037, then T053 only if a regression is found

---

## Parallel Examples

```text
# Setup
Task: "T031 Draft the motion-engine amendment"
Task: "T032 Capture the pre-change baseline"
Task: "T035 Record the no-JavaScript decision"

# User Story 1, once Phase 2 is complete
Task: "T041 Extend profile-intro.test.ts"
Task: "T042 Create effects/chart-grid.tsx"
Task: "T043 Create effects/border-beam.tsx"

# User Story 2
Task: "T046 Add the static accent rule to portfolio-section.tsx"
Task: "T047 Apply the no-JavaScript decision in page.tsx and loading.tsx"

# User Story 3
Task: "T049 Create effects/animated-background.tsx"
Task: "T050 Fix the header overflow in site-header.tsx"

# Phase 8, once T056 to T058 are complete
Task: "T059 Create effects/split-headline.tsx"
Task: "T060 Author effects/flight-motif.json"
Task: "T063 Create effects/scroll-effects.tsx"
Task: "T065 Add data-lenis-prevent in mobile-nav.tsx"
```

---

## Implementation Strategy

### MVP first (User Story 1, unblocked)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (T041 to T045).
3. Stop and validate the hero on its own: content from published records only, static with reduced motion, readable throughout.

### Incremental delivery

1. Phases 4 and 5 add the section accent, the no-JavaScript fix and the navigation indicator.
2. Phases 6 and 7 confirm admin behaviour and extensibility.
3. Phases 1 to 7 plus T067, T069 and T071 can ship as a partial release under FR-045, using Magic UI, Aceternity UI and Motion Primitives.
4. Phase 8 adds React Bits, GSAP, Lenis and Lottie once the amendment has merged.
5. Full sign-off needs all seven sources in use, or each omission recorded through T070.

### Keeping blocked work separable

- Commit Phase 8 separately from Phases 1 to 7, so a release can leave it out.
- The constitution amendments (T031 draft, and the photography draft) each go in their own pull request, not in the feature's pull request.

---

## Notes

- Three items need the owner rather than code: merging the motion amendment (Gate M), the no-JavaScript decision (T035), and the five-second review plus design sign-off (T045, T071).
- Tasks that need a browser session (T032, T045, T048, T052, T054, T055, T066, T071) must record what was actually run. Leave a task unchecked if a check could not be performed.
- No task adds a schema field, query, admin screen, hero photograph or future section.
