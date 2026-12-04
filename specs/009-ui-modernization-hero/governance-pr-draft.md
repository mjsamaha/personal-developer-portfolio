# Governance PR Draft (T003)

This draft prepares a **separate governance PR** for the constitution amendment required by FR-011. It is intentionally not applied in this implementation slice.

## Proposed PR metadata

- **Target file**: [.specify/memory/constitution.md](C:/mjsamaha-dev/personal-developer-portfolio/.specify/memory/constitution.md)
- **Principle**: VI. Frontend, Design, and Accessibility
- **Suggested title**: `Constitution PATCH: allow plain navy page background behind photos`
- **Type**: PATCH amendment (clarification/targeted exception)

## Proposed rationale

Feature 009 establishes a navy-first visual foundation while preserving photography safeguards. The current text forbids dark blue behind photos in all contexts. This amendment narrows that restriction to permit only the plain navy page background while preserving neutral placeholders and the existing prohibitions on accent/tinted backdrops and overlays.

## Proposed wording change

Replace:

> Accent and dark blue MUST NOT appear behind or around photographs; placeholders are neutral.

With:

> Accent, tinted blue backdrops, and color overlays MUST NOT appear behind or around photographs.  
> A plain navy page background is allowed when photographs are displayed without frames, glow, tint, or color overlays.  
> Placeholders remain neutral.

## Guardrails retained

- No change to “single dark theme” rule.
- No change to accessibility baseline or reduced-motion requirements.
- No hero photo added by feature 009.
- No schema or media storage contract changes.

## Review checklist for governance PR

- [ ] Confirm amendment is in its own PR.
- [ ] Confirm wording is specific to photography background policy only.
- [ ] Confirm no accidental broadening to gradients/glow/glassmorphism.
- [ ] Confirm [docs/Design System.md](C:/mjsamaha-dev/personal-developer-portfolio/docs/Design%20System.md) remains aligned and still preserves neutral placeholders and no overlay/tint guidance.
- [ ] Confirm implementation PR references governance PR status before T025.
