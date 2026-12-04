# Research: UI Modernization, Visual Identity, and Hero Section

## 1. Baseline and dependency choice (FR-001–004)

**Decision:** Plan all seven sources required by FR-040, pending governance and per-source evidence. shadcn/ui remains the shared foundation. Treat the existing GSAP underline as interim; do not extend or release it under this plan without the applicable approval.

**Rationale:** The manifest uses Node 22+, Next.js 16.4.6, React/React DOM 19.3.0, TypeScript 5, Tailwind 4.3.3, shadcn 4.23, Base UI 1.9, `tw-animate-css` 1.4, Lucide 1.73, Convex 1.50, Clerk 7.10, and React Markdown 10.1 with `remark-gfm` 4. Vitest and `convex-test` are already used for unit and backend tests. The shared UI provides buttons, badges, cards, and a modal sheet, so additions should target only effects that materially improve hero and section presentation rather than replacing foundation components. The current public page composes profile, experience, education, skills, certifications, contact, and footer; subsections already share `PortfolioSection`, entries share `entry.tsx`, and the loading and empty states are local to the portfolio route. The sign-in and admin routes already use the shared theme. The admin manages the existing five content types with publication state; the profile form already provides display name, headline, Markdown bio, optional location and email, and links. No production content needs to be inspected for this plan; use controlled published and unpublished fixtures for validation.

**Alternatives considered:** Namesake npm packages were not accepted as official component distributions. An all-CSS approach remains a static or partial-release fallback; it does not fulfill the revised scope. Avoid entire registries, duplicate runtime packages and imports that require bypassing peer dependency checks.

## 2. Visual direction and governance (FR-005–011, FR-017–018, FR-027–030, FR-033–035)

**Decision:** Keep the editorial composition with original chart ticks, flight arc and signal points. Layer restrained decorative effects without moving or hiding content. Reduce or drop enhancements at narrow widths; never add hero photography.

**Rationale:** The combination signals navigation, flight, and systems without turning the hero into an instrument panel or requiring biographical claims. Keep the existing Geist sans/mono pairing and shadcn foundation. Extend the existing global token mappings for navy, midnight surfaces, blue interaction, cyan accents, off-white, and muted blue-grey; retain the semantic status roles. Replace the existing literal Markdown link-hover colour with a documented role. Reuse shared type, spacing, shape, border, and motion scales. Use motion preference opt-ins, explicitly disable non-essential effects under reduced motion, and preserve native navigation behavior even where GSAP-powered scroll-linked accents are used. No second font family, parallax-heavy scenes, autoplayed distractions, or scroll-jacking.

**Alternatives considered:** A portrait or bird photo was rejected in clarification. Darkening the admin separately would break the one-theme rule. The current design doc's ban on decorative effects needs a narrow documented exception for static line art and the short accent; do not broaden it to gradients, glow, or richer motion. Navy behind existing/future photographs conflicts with constitution Principle VI; merge a separate amendment allowing only the plain navy page background, preserving neutral placeholders and the ban on accent/tinted backdrops and overlays. Do not rely on that exception before approval. Update the design system with the new palette and narrower photography wording as part of feature delivery.

## 3. Published content and copy (FR-012–016, FR-019, FR-032)

**Decision:** Build a server-side presentation from the existing published results. Use the existing Markdown pipeline for a plain-text excerpt of the first prose paragraph, bounded at a word boundary (target 140 characters, with a hard bound and ellipsis when cut). Preserve the complete biography below the hero using the existing Markdown rendering rules, avoiding a duplicate if the excerpt already represents the entire plain bio. Keep up to three distinct skill names in published index order (trim/case-insensitive deduplication), not category order. Use contact as the primary action and experience as the secondary in this release, both gated by rendered destinations; no replacement target if the intended destination is missing.

**Rationale:** `profile.getPublished` returns only the published `main` profile, `skills.listPublished` returns rows in the published sort-order index, and the page already reads all five content types. A Markdown-aware excerpt reads naturally without shipping link destinations, image markup, or raw HTML as hero copy. A bio with no usable prose does not justify inventing a summary; keep the complete safely rendered bio and omit the excerpt. A missing profile preserves the accessible generic title or empty state. Reuse the existing contact predicate, HTTPS profile link filter, and email obfuscation behavior. Move public Markdown headings below the page's unique `h1` while leaving the admin preview unchanged.

**Alternatives considered:** New hero fields, curated skill flags, independent reads for the hero, and hand-written personal copy would alter data contracts, add backend round trips, or allow claims not present in the published content. CSS line-clamping alone hides content visually without reducing the excerpt or addressing Markdown markup.

## 4. Rendering and navigation (FR-019–026, FR-031, FR-042, SC-013)

**Decision:** Owner decision for T035 is option **(a)**: move published reads for `/` into the prerendered shell using `"use cache"` plus explicit `cacheLife`, replacing the current `connection()`-based request-time streaming pattern for homepage content reads. Keep one ordered section-registration source, keep server rendering, and keep native anchor behavior/current-location semantics.

**Rationale:** Finding 2 in `us1-verification.md` confirms that the current request-time streaming path behind `app/(portfolio)/loading.tsx` does not swap to final content when JavaScript is disabled. The Next caching guide (`node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md`) supports cached prerendered data paths that are visible in the initial response, satisfying the no-JavaScript availability requirement. This preserves static-first delivery while keeping section visibility and navigation derivation from one authoritative registration set.

**Effect on publish latency:** Newly published homepage content is no longer request-fresh; visibility on `/` is delayed by up to the configured `cacheLife` window. The implementation task must set and document a concrete cache lifetime profile, and release notes must state this bounded publish-latency trade-off.

**Alternatives considered:** Option (b), keeping request-time streaming and relaxing FR-042/SC-013 through `/speckit-clarify`, was not selected by the owner. A CMS-managed registry, placeholder links, a route per section, CSS-only fragment state without scroll awareness, or rebuilding the homepage as a client application would either expand scope, miss behavior requirements, or add unnecessary client rendering.

## 5. Motion lifecycle and approval evidence (FR-028–031, FR-038–045)

**Decision:** Keep a static first render. Scope animation to effect elements and manage preference changes and cleanup at the public route boundary. Use one animation-frame source for Lenis and GSAP; preserve native handling of non-wheel input, and keep scrolling in the Sheet independent of page smoothing.

**Rationale:** An enhancement failure should not affect content, focus, fragment history, or ordinary browsing. Use native scrolling whenever enhancement is inactive. Stop timelines and remove listeners, triggers and inline animation state when preferences change or the route unmounts. Check native anchor, restoration and modal behavior on the integrated implementation, not just against upstream examples.

**Alternatives considered:** Reject a global smooth-scroll provider, full-page pinning, content gated by mount or intersection, passive scroll history writes, and parallel animation-frame loops.

For each exact source, record registry revision or package version, license and provenance, direct and transitive dependencies, framework/peer compatibility, published requirements, and reproducible validation evidence. Upstream documentation is not proof of compatibility with this repo. Confirm compatibility for the selected versions before adding them to the application, using published metadata and, where needed, a disposable fixture after any applicable governance approval. Then repeat typecheck/build, accessibility, native interaction, reduced-motion and matched performance checks on the integrated route. If a candidate cannot pass, keep it out, record the failure, and follow FR-044/045.

## 6. Official-source role map (FR-002–004, FR-040)

**Decision:** Use the following upstream entries as the first choices for validation. No package or source import is authorized by this table alone.

| Source | Assigned job and placement | Evidence to confirm before adoption |
| --- | --- | --- |
| [Magic UI Border Beam](https://magicui.design/docs/components/border-beam) | One short border accent around the hero's published-skills group; the existing badges supply the readable highlight. Omit the accent when skills are absent. | Check the free component's registry revision and license; adapt defaults to one pass and token colours. No marquee or duplicate headline motion. |
| [Aceternity Grid and Dot Backgrounds](https://ui.aceternity.com/components/grid-and-dot-backgrounds) | One static chart grid behind the existing hero artwork, not a second animated background. | Verify the selected free example's license and actual imports; reuse existing class utilities rather than installing every package listed in the generic example. |
| [React Bits SplitText](https://reactbits.dev/text-animations/split-text) | Subtle headline emphasis only; the original server-rendered headline remains readable and is the sole accessible text. | Verify the exact TypeScript variant, engine imports, and license for committing source to this repository. Reject any default that hides the actual headline, duplicates accessible text, or requires a second GSAP instance. |
| [Motion Primitives Animated Background](https://motion-primitives.com/docs/animated-background) | Animate the desktop current-section indicator around the existing native anchors. The current ID, static cue and Sheet behavior remain authoritative; use the same presentation pattern for eligible control feedback, not section scroll timelines. | Verify the component's license and Motion peer requirements; adapt the visual layer to the existing current ID rather than introducing competing selection state. |
| [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) | Scroll-linked progression of decorative section accents, with no visibility gating or pinning. Reconcile the interim underline. | Verify [GSAP license terms](https://gsap.com/community/standard-license/) and the installed version/plugin; if SplitText uses GSAP internally, deduplicate that runtime. |
| [Lenis](https://github.com/darkroomengineering/lenis) | Wheel/trackpad smoothing and synchronization with ScrollTrigger only. Use native scrolling everywhere else. | Verify release options for wheel smoothing, native touch, anchors, and the shared animation loop; test mixed input, focus jumps, history, and modal scrolling. |
| [lottie-web](https://github.com/airbnb/lottie-web) | Play an original decorative flight or signal motif once, with static art as the fallback. | Verify runtime and asset licensing, token colours, SVG player compatibility, disposal, and asset weight. No remote asset request, repeating loop, or required content inside the player. |

**Rationale:** These roles separate text, borders, background, control transitions, section scroll progress, input smoothing, and vector playback. Sharing a transitive Motion or GSAP runtime does not make two effects owners of the same responsibility; record one compatible resolved version per runtime.

**Alternatives considered:** Do not use competing headline reveals, multiple animated backgrounds, component-library replacements for links or Sheet, or two implementations of scroll progress. No paid templates or unofficial packages.
