# US3 Verification Record (T049–T052)

Date: 2026-12-04

Status: **Partially complete.** T049–T051 are implemented. T052 stays unchecked: the browser and assistive-technology checks below have not been run.

## Implemented

- `AnimatedBackground` (`components/portfolio/effects/animated-background.tsx`) is controlled only: it takes `currentId`, keeps no hover or click state, and draws one `bg-muted` indicator that slides between links using the shared timing tokens. It is `aria-hidden`. Children keep their element, attributes and focus behaviour; with `useMotionAllowed()` false it renders them unchanged, so the server markup and reduced-motion view are the static cue (underline, weight, `aria-current="location"`).
- `section-nav.tsx` wraps the desktop links in it. No current section means no indicator. The mobile Sheet list is untouched.
- `site-header.tsx` gives the name link `min-w-0 truncate`; the section nav and the menu button are `shrink-0`, so a long name cannot push the menu out of view. The link text, skip link and `#top` are unchanged.
- The timing-token reader moved to `effects/effect-timing.ts` and is shared with `BorderBeam`.

## Gates

`npm run typecheck`, ESLint on `components/portfolio`, Prettier and `npm test` (14 files, 131 tests) pass.

## Still to do for T052

Desktop and phone: follow every rendered destination; deep-link and reload; scroll past the last section; Back and Forward; Escape; keyboard and touch; focus returns to the menu trigger; fragment jumps clear the header; no hidden or future links; the open menu passes an accessibility scan; a long name at 320 px; indicator slides and stays on the link matching `aria-current`; indicator absent under reduced motion.
