# Feature Specification: UI Modernization, Visual Identity, and Hero Section

**Feature Branch**: `009-ui-modernization-hero`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Personal Developer Portfolio — UI Modernization and Visual Identity. Modernize the existing portfolio into a visually distinctive, premium, professionally art-directed developer portfolio. Establish a dark navy-blue visual identity (deep navy background, midnight/dark blue surfaces, medium blue interactive elements, light blue and subtle cyan accents, soft off-white primary text, muted blue-grey secondary text) as a centralized design token system. Subtly weave in the owner's personal brand: Naval Reserve communications and navigation, bird photography and nature, and computer science/systems. Keep shadcn/ui as the foundation and selectively adopt animation/effect libraries (Magic UI, Aceternity UI, React Bits, Motion Primitives, GSAP, Lenis, Lottie) after a dependency and compatibility audit, avoiding duplicate animation solutions and respecting reduced motion. Primary implementation scope: a striking, responsive hero section driven only by existing admin-managed content (no invented personal details), plus modernized navigation prepared for future sections (About, Experience, Technical Skills, Projects, Photography, Articles, Contact) without broken links. Design the page architecture so future sections slot in without a redesign. Preserve existing architecture, admin functionality, data contracts, accessibility, and performance; changes must be incremental and reviewable."

## Clarifications

### Session 2026-12-04

- Q: Under a navy background, where do photographs sit? → A: Directly on the navy background; amend the "no blue behind photos" rule (FR-011).
- Q: Should the hero include a photograph or portrait? → A: No; purely graphical motifs using existing content only, no new data fields (FR-018).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - First impression from the hero (Priority: P1)

A visitor (recruiter, hiring manager, fellow engineer) opens the portfolio home page. Within the first screen they understand who the owner is, that they are a software developer and computer systems enthusiast, what their technical interests are, and what to do next (view work or get in touch). The hero looks distinctive and polished, with restrained motion and subtle visual cues to naval communications/navigation, birds and observation, and computer science.

**Why this priority**: The hero is the primary implementation scope and the first thing every visitor sees; it carries most of the portfolio's impression value.

**Independent Test**: With a published profile in place, load the home page on desktop and mobile and confirm the hero shows the owner's name, headline, a short introduction, technical interests (when published), and working primary/secondary calls to action, all sourced from admin-managed content.

**Acceptance Scenarios**:

1. **Given** a published profile with a display name, headline, and bio, **When** a visitor loads the home page, **Then** the hero shows the display name as the page's single top-level heading, the headline as the introductory statement, and a concise introduction drawn from the bio, all above the fold on a 1366×768 laptop and a 390×844 phone.
2. **Given** published skills exist, **When** the hero renders, **Then** it presents a short, highlighted selection of the owner's technical interests drawn from those published skills, and nothing that is not published.
3. **Given** published contact details exist, **When** the visitor activates the primary call to action, **Then** they are taken to the contact section; **Given** published experience or other work content exists, **When** they activate the secondary call to action, **Then** they are taken to that content.
4. **Given** a call to action's destination does not exist (no published content for it), **When** the hero renders, **Then** that call to action is not shown, and no link in the hero leads to a missing destination.
5. **Given** the profile has no location or no links, **When** the hero renders, **Then** the layout remains balanced with no empty labels, placeholder text, or invented values.
6. **Given** the visitor's system requests reduced motion, **When** the hero renders, **Then** all non-essential animation (animated text, animated backgrounds, entrance effects) is disabled or replaced by a static equivalent and all content is immediately visible and readable.

---

### User Story 2 - Cohesive navy visual identity across the public site (Priority: P1)

A visitor browsing the whole home page (hero, experience, education, skills, certifications, contact, footer) experiences one coherent dark navy-blue visual identity: consistent colour, typography, spacing, borders, radii, and interaction states, with deliberate hierarchy rather than a recoloured template.

**Why this priority**: The visual foundation is what every current and future section builds on; without it the hero would clash with the rest of the page.

**Independent Test**: Review every existing public section after the change and confirm all colours come from the shared token set, text contrast meets WCAG AA, and interactive states (hover, focus, active) look and behave consistently.

**Acceptance Scenarios**:

1. **Given** the new identity is applied, **When** any public page is viewed, **Then** the background, surfaces, borders, text, accents, and interactive states all come from a single centrally defined set of design tokens, with no one-off colour values in individual sections.
2. **Given** any text/background pairing on the public site, **When** contrast is measured, **Then** body text meets at least 4.5:1 and large text and essential UI elements meet at least 3:1.
3. **Given** a keyboard user tabs through the page, **When** each interactive element receives focus, **Then** a clearly visible focus indicator appears and the tab order follows the visual order.
4. **Given** existing sections (experience, education, skills, certifications, contact, footer), **When** viewed after the change, **Then** they display the same published content as before, re-composed for the new hierarchy, spacing, and typography, with no loss of information.

---

### User Story 3 - Modernized navigation ready for future sections (Priority: P2)

A visitor uses the site header (and mobile menu) to jump to sections. Navigation looks and behaves consistently with the new identity, highlights where they are, and only offers destinations that currently exist. As future sections (About, Projects, Photography, Articles) are delivered, they appear in navigation without redesigning it.

**Why this priority**: Navigation is needed for the hero to feel complete and to prepare for future modules, but the page is usable without its modernization.

**Independent Test**: Load the home page with varying sets of published content and confirm the navigation lists only sections that render, every link resolves, the mobile menu works by touch and keyboard, and adding a future section requires only registering it, not restyling navigation.

**Acceptance Scenarios**:

1. **Given** only some sections have published content, **When** the navigation renders, **Then** it lists only those sections, in page order, and every entry scrolls to or opens an existing destination.
2. **Given** a future destination (About, Projects, Photography, Articles) does not yet exist, **When** the navigation renders, **Then** that destination is not shown as a link (no dead links, no "coming soon" links).
3. **Given** a visitor scrolls through the page, **When** a section is in view, **Then** the corresponding navigation entry is indicated as current using more than colour alone.
4. **Given** a phone-sized viewport, **When** the visitor opens the menu, **Then** it is operable by touch and keyboard, traps focus while open, closes on Escape or selection, and returns focus to the menu button.

---

### User Story 4 - Extensible page architecture for future sections (Priority: P3)

The site owner (as developer) adds a new home-page section in a later feature (e.g., About, Projects showcase, Bird Photography, Articles) and it fits the established layout, spacing rhythm, heading treatment, motion conventions, and navigation without redesigning existing sections.

**Why this priority**: This protects future work but delivers no direct visitor value on its own.

**Independent Test**: Add a sample section using the shared section pattern in a review environment and confirm it inherits layout, typography, spacing, motion, and navigation registration with no changes to other sections.

**Acceptance Scenarios**:

1. **Given** the shared section pattern, **When** a new section is added, **Then** it automatically follows the same heading hierarchy, spacing, width constraints, and reveal behaviour as existing sections.
2. **Given** a new section is registered for navigation, **When** it has published content, **Then** it appears in navigation in page order; **When** it has none, **Then** neither the section nor its navigation entry appears.

---

### User Story 5 - Admin portal unaffected and visually consistent (Priority: P2)

The administrator signs in and manages profile, experience, education, skills, and certifications exactly as before. The admin portal inherits the updated colour tokens (one shared dark theme) but its workflows, layout, and behaviour are unchanged.

**Why this priority**: Preserving existing content management is a hard requirement; regressions here would block the owner from maintaining the site.

**Independent Test**: Run through every existing admin create/edit/publish flow after the change and confirm identical behaviour, readable contrast, and no layout breakage.

**Acceptance Scenarios**:

1. **Given** the new tokens are applied, **When** the administrator uses any existing admin screen, **Then** every workflow behaves as before and all text and controls meet the same contrast requirements as the public site.
2. **Given** status badges and validation messages, **When** displayed, **Then** semantic status colours (success, warning, error) remain distinct from the brand blues and always carry a text label.

---

### Edge Cases

- **No published content at all**: the existing "nothing published yet" state is restyled to the new identity and still renders without a hero, animations, or navigation links to missing sections.
- **Profile not published but other sections are**: the page renders without a personal hero (no invented name or introduction), keeps an accessible top-level heading, and navigation still works.
- **Very long or very short content**: long display names, headlines, or bios wrap gracefully without overflow or clipped animation; very short bios do not leave the hero looking empty.
- **No published skills**: the technical-interests element is omitted rather than filled with placeholder or invented technologies.
- **Unsafe or invalid profile links**: continue to be filtered out exactly as today; the hero never renders a link that the existing safety rules would reject.
- **JavaScript disabled or slow to load**: all hero and section content is present and readable in the initial server-rendered page; animation is purely an enhancement.
- **Reduced motion requested**: animated text, backgrounds, marquees, number tickers, smooth scrolling, and scroll-driven effects are disabled or made static.
- **Low-powered devices / small screens**: decorative effects are reduced or removed on small viewports and when they would harm responsiveness; core content is never hidden behind an effect.
- **Anchor links and keyboard scrolling with smooth scrolling enabled**: in-page anchors, browser back/forward, Page Up/Down, Space, and find-in-page continue to work normally and land on the correct section.
- **Ultra-wide and very narrow viewports (≥2560 px, ≤320 px)**: compositions remain balanced; no horizontal scrolling.
- **High-contrast / forced-colours modes**: text, focus indicators, and controls stay visible.

## Requirements *(mandatory)*

### Functional Requirements

**Discovery and audit**

- **FR-001**: Before any change, the work MUST produce a recorded audit of the existing public UI, admin-managed content available to the home page, current dependencies and their versions, and reusable components/conventions, plus a proposed design direction and the list of files/components to be modified.
- **FR-002**: Every new third-party library or component source MUST have a written, concrete need and a confirmed compatibility check against the current framework and UI runtime versions before adoption; libraries without a demonstrated need MUST NOT be added.
- **FR-003**: No two adopted libraries MAY serve the same purpose (e.g., two general animation engines or two smooth-scroll solutions); overlapping candidates MUST be resolved to one choice with the reason recorded.
- **FR-004**: Effects from external component collections MUST be brought in individually (only the specific components used), never as an entire collection.

**Visual identity and design tokens**

- **FR-005**: The site MUST use a single dark navy-blue palette consisting of: deep navy primary background; dark/midnight blue secondary surfaces; medium blue for interactive elements and emphasis; light blue and subtle cyan for highlights and accents; soft off-white primary text (never pure white); and muted blue-grey secondary text.
- **FR-006**: All colours, typography, spacing, radii, border treatments, shadows/elevation (if any), and motion durations/easings MUST be defined once in a central token set and consumed everywhere through those tokens; individual sections MUST NOT hard-code visual values.
- **FR-007**: Semantic status colours (success/published, warning/review, error/destructive) MUST remain visually distinct from the brand blues and continue to be used only for status and feedback.
- **FR-008**: The visual language MUST avoid excessive gradients, glow, glassmorphism, and purple-leaning SaaS aesthetics; any gradient or glow used MUST be subtle and purposeful, and its use documented in the design system.
- **FR-009**: Typography MUST establish a clear, intentional hierarchy (display, headings, body, captions, code) with a defined scale and pairing; any font change MUST be self-hosted and documented in the design system.
- **FR-010**: Subtle brand motifs inspired by naval communications and navigation (e.g., chart grids, bearings, signal patterns), birds/flight/observation, and computer systems/networking MUST inform graphical elements and compositions; motifs MUST be decorative only, hidden from assistive technology, and MUST NOT read as a military-themed or overtly technical-imagery site.
- **FR-011**: Photographs MAY sit directly on the navy page background. The existing "no dark blue or accent behind or around photographs" rule MUST be amended accordingly in the design system and constitution; all other photography rules (no frames, colour overlays, tinted hover overlays, or uniform cropping; neutral loading placeholders; required alt text) remain in force.

**Hero section**

- **FR-012**: The home page MUST open with a responsive hero that presents, from published admin-managed content only: the owner's display name (as the page's single top-level heading), the headline as a distinctive introductory statement, and a concise introduction derived from the bio.
- **FR-013**: The hero MUST communicate the owner's technical interests using a short selection from published skills; when no skills are published, this element MUST be omitted.
- **FR-014**: The hero MUST provide a primary and a secondary call to action whose targets are existing, published destinations (e.g., contact, experience); a call to action without a valid destination MUST NOT render.
- **FR-015**: The hero MAY show location and selected profile links when published; absent values MUST NOT leave empty labels or placeholders.
- **FR-016**: The hero MUST NOT display any personal detail, achievement, employer, credential, statistic, or biographical claim that is not present in published admin-managed content. Animated counters or tickers MAY only display values computed from published content.
- **FR-017**: The hero MUST include a designed background composition and subtle animated text that support, not compete with, the content; the text content MUST be fully readable at every moment of any animation.
- **FR-018**: Hero imagery MUST be limited to graphical/illustrative brand motifs (e.g., chart grids, flight lines, signal patterns); the hero MUST NOT include photographs or portraits, and no new admin-managed image field is added in this feature.
- **FR-019**: All hero text and calls to action MUST be present in the initial server-rendered page; interactivity and animation MUST be layered on as enhancement only.

**Navigation**

- **FR-020**: The site header and mobile menu MUST be restyled to the new identity and remain keyboard- and touch-operable, with visible focus states.
- **FR-021**: Navigation MUST list only destinations that currently render, in page order, and MUST be structured so future destinations (About, Experience, Technical Skills, Projects, Photography, Articles, Contact) can be registered without redesigning navigation.
- **FR-022**: Navigation MUST indicate the current section using a cue that does not rely on colour alone.
- **FR-023**: Navigation MUST NOT contain links to non-existent pages or sections.

**Page architecture and existing sections**

- **FR-024**: Existing public sections (experience, education, skills, certifications, contact, footer, and the empty state) MUST be re-composed to the new hierarchy, spacing, and typography while showing exactly the same published content as before.
- **FR-025**: A shared section pattern (heading treatment, spacing rhythm, width constraints, reveal behaviour, navigation registration) MUST be established and used by every home-page section so future sections can be added without altering existing ones.
- **FR-026**: Future sections (About, Projects, Photography, Articles, expanded Experience/Skills) MUST NOT be implemented in this feature beyond what is needed to establish the shared pattern.

**Motion and interaction**

- **FR-027**: Motion MUST be subtle and purposeful: entrance/reveal effects, hover/focus feedback, and scroll-linked effects MUST NOT delay access to content or obscure it.
- **FR-028**: When the visitor requests reduced motion, all non-essential animation, including smooth scrolling and scroll-driven effects, MUST be disabled or replaced with static equivalents.
- **FR-029**: If smooth scrolling is adopted, native scrolling behaviours (keyboard scrolling, in-page anchors, back/forward restoration, find-in-page, assistive technology) MUST continue to work, and scroll position MUST never be locked or hijacked.
- **FR-030**: Lightweight vector animations, if used, MUST be decorative, small, non-looping by default or pausable, and hidden from assistive technology.
- **FR-031**: Interactive or animated parts MUST be isolated so that the rest of each page remains server-rendered and does not require client-side code to display content.

**Preservation and governance**

- **FR-032**: All existing admin functionality, content management workflows, public data contracts, and published-only visibility rules MUST behave exactly as before; this feature MUST NOT change any stored data shape.
- **FR-033**: The admin portal MUST inherit the updated shared tokens (single shared dark theme) without layout or workflow changes, and MUST meet the same contrast requirements.
- **FR-034**: The design system documentation MUST be updated in the same change to describe the new palette, typography, motion rules, motifs, and any adopted libraries; any rule this feature changes (palette, font family limit, single component library, motion limits, "no gradients/effects", photography surface) MUST be amended there with its rationale.
- **FR-035**: Where this feature conflicts with a project constitution MUST rule (approved animation library, "motion MUST be minimal", colour/photography rules), the constitution MUST be amended through its governance process before implementation relies on the change.

### Constraints & Governance Dependencies

The current project rules restrict several things this feature asks for. Each item below must be resolved (amended or honoured) during planning:

- **Palette**: the documented palette is a neutral charcoal with blue accents; it becomes a navy-based palette (design-system update).
- **Typography**: the design system allows a single font family; a new pairing requires amending that rule.
- **Component libraries**: the design system forbids a second component library; adopting effects from external collections must be framed as individual components layered on the existing foundation, with the rule amended accordingly.
- **Animation library**: the constitution names one animation library; adding further engines (for scroll timelines, smooth scrolling, vector animations) requires an amendment and a recorded need per FR-002.
- **Motion limits**: current rules prohibit parallax, autoplay, and scroll-jacking and require minimal motion; any scroll-driven storytelling or smooth scrolling must be reconciled with these rules (FR-027 to FR-029).
- **Photography**: current rules forbid dark blue or accent behind or around photos; per FR-011 this is amended so photos may sit directly on the navy background (constitution Principle VI and design-system section 8/12 amendment).

### Key Entities

No new stored entities. The feature consumes existing published content:

- **Profile**: display name, headline, bio, optional location, optional email, links. Source of the hero's identity, introduction, and calls to action.
- **Skills (published)**: source of the hero's technical-interest highlights.
- **Experiences, Education, Certifications (published)**: existing sections and possible secondary call-to-action destinations.
- **Section navigation entry** (presentation concept, not stored): identifier, label, order, and whether the section currently renders.
- **Design token set** (presentation concept, not stored): central definitions of colour, type, spacing, radii, borders, and motion.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a 5-second first-impression test, at least 4 of 5 reviewers can correctly state the owner's name, that they are a software developer/computer systems enthusiast, and one technical interest.
- **SC-002**: The hero's name, headline, introduction, and primary call to action are visible without scrolling on 390×844, 768×1024, 1366×768, and 1920×1080 viewports.
- **SC-003**: The home page's main content appears within 2.5 seconds and layout shift stays below 0.1 on a mid-range mobile device over a typical 4G connection, and is no worse than the pre-change baseline by more than 10%.
- **SC-004**: Automated accessibility checks report zero serious or critical issues on the home page, and 100% of text/background pairings meet WCAG AA contrast.
- **SC-005**: With reduced motion requested, 0 non-essential animations run, and all content is visible immediately.
- **SC-006**: 100% of navigation links and calls to action resolve to an existing destination across all combinations of published/unpublished sections tested.
- **SC-007**: 100% of existing admin workflows and existing automated tests pass unchanged after the feature; no stored data shapes change.
- **SC-008**: 0 personal facts appear on the public page that are not present in published admin-managed content (verified by comparing rendered text to stored content).
- **SC-009**: A new sample section can be added using the shared section pattern by touching only the new section and its navigation registration (no edits to other sections).
- **SC-010**: In a design review, the owner confirms the result reads as a distinct, professionally art-directed portfolio (not a recoloured template) and that naval, bird/nature, and computer-science influences are perceptible but understated.
- **SC-011**: Every adopted library has a recorded need and compatibility check, and no two adopted libraries serve the same purpose.

## Assumptions

- The existing admin-managed profile (display name, headline, bio, location, email, links) and published skills provide enough content for the initial hero; no new content fields are added in this feature.
- "Technical interests" in the hero are derived from published skills; the selection rule (e.g., first few by admin-defined order) is decided during planning.
- One shared dark theme continues to serve both the public site and the admin portal; the admin portal inherits new tokens but is not redesigned.
- Existing public section components are re-composed rather than rewritten from scratch where practical, preserving their content logic, link-safety rules, and published-only behaviour.
- The specific libraries named in the request (Magic UI, Aceternity UI, React Bits, Motion Primitives, GSAP, Lenis, Lottie) are candidates; the final subset is decided in planning per FR-002 and FR-003. Any third-party animation or vector asset used must have a license compatible with a public personal site.
- Navigation remains a single-page, in-page section navigation for now; dedicated routes for future modules (projects, photography, articles) are introduced by their own features.
- Performance baselines (SC-003) are measured on the current production home page before changes begin.
- Related features: Photography Portfolio (005), Project Showcase (003), and Articles (007) will consume the visual foundation and section pattern defined here.
