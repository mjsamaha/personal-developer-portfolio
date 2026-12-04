# Governance PR Draft (T031)

This draft prepares a **separate governance PR** for the constitution amendment required by FR-040. It is intentionally not applied in this implementation slice.

## Proposed PR metadata

- **Target file**: `.specify/memory/constitution.md`
- **Section**: Technology & Delivery Constraints
- **Suggested title**: `Constitution MINOR: expand public-home motion engines with strict guardrails`
- **Type**: MINOR amendment (materially expanded allowed technology scope)

## Proposed rationale

Feature 009 assigns seven distinct visual responsibilities (FR-040) and requires three additional runtimes beyond Motion.dev for specific public-homepage-only behaviors:

- GSAP for scroll-linked decorative accents and headline emphasis
- Lenis for wheel and trackpad smoothing only
- lottie-web for one-shot decorative vector playback

The amendment keeps the existing accessibility and restraint posture while allowing this narrow expansion.

## Proposed wording change

Replace in **Technology & Delivery Constraints**:

> Icons: Phosphor or Lucide. Animations: Motion.dev.

With:

> Icons: Phosphor or Lucide.  
> Animations on the public homepage may use Motion.dev, GSAP (including ScrollTrigger and SplitText), Lenis, and lottie-web, each only for its documented feature role.  
> Motion and effects MUST remain minimal and MUST respect reduced-motion.

## Guardrails retained

- Keep the existing sentence unchanged: **"Motion MUST be minimal and respect reduced-motion."**
- Public homepage scope only (`/`); no admin/sign-in expansion.
- No parallax scenes.
- No pinning behavior.
- No autoplay looping decorative vectors.
- No scroll hijacking (touch, keyboard, focus, fragment jumps, and history remain native).

## Versioning note

- **Constitution bump**: `1.0.0` → `1.1.0` (**MINOR**)
- **Why MINOR**: this adds materially expanded permitted technology scope while preserving existing principles.

## Review checklist for governance PR

- [ ] Confirm this amendment is in its own PR (not the feature implementation PR).
- [ ] Confirm FR-040 is referenced in the PR rationale.
- [ ] Confirm only the technology allowance is expanded; no principle wording is loosened.
- [ ] Confirm retained guardrails explicitly include no parallax, no pinning, no autoplay loops, and no scroll hijacking.
- [ ] Confirm reduced-motion protections remain mandatory.

