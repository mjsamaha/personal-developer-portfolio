# US1 Verification Record (T011)

Date: 2026-12-04

Status: **Partially complete.** Everything that can be verified without human reviewers is done. The five-second first-impression review (SC-001) still needs five people, so T011 stays unchecked in [tasks.md](./tasks.md).

## Method

- Rendered HTML: [profile-intro.test.ts](../../tests/unit/portfolio/profile-intro.test.ts) renders the hero on the server and asserts on the markup.
- Browser: a temporary fixture route (since deleted) was loaded in the integrated browser against the running dev server, at six viewport sizes, with automated measurements of element bounds and computed styles.
- Live data: the real home page was loaded from the dev deployment and compared with the output of `npx convex run profile:getPublished`.
- Gates: `npm run lint`, `npm run typecheck`, `npm test` (14 files, 126 tests) and `npm run build` all pass.

## Results

| Check | Result |
| --- | --- |
| Initial HTML contains hero text, actions and links | Pass. The raw server response contains the name, headline, `href="#contact"` and exactly one hero `h1`. |
| Full, partial and sparse content | Pass. Technical interests, location, actions and the repeated bio all disappear cleanly when absent; no placeholder text or dead links. |
| Action gating | Pass. "Get in touch" appears only with a rendered contact section; "View experience" only with rendered experience; the other is not promoted. |
| Above the fold, with representative content | Pass at 390×844, 768×1024, 1366×768 and 1920×1080 (also 320×640 and 2560×1440). The primary action's bottom edge was at most 623px at 1366×768. |
| Horizontal overflow | None at any size with representative or sparse content. |
| Long content | Name, headline, location, excerpt and a very long skill name wrap inside the hero at 320px and above; the first action moves below the first screen, which the guide allows. |
| Reduced motion | Pass. With no preference the accent rule draws from 13% to full width; with `reduce` it is static and fully drawn, and no hero animation runs. |
| Heading structure | Pass. One `h1`; authored Markdown headings in the bio render one level lower at their original size (`##` becomes `h3`). Admin preview is unchanged because demotion is opt-in. |
| Live data comparison | Pass. Name, headline, bio and both HTTPS links match the published record exactly. The record has no location, skills or experience, and none are shown. The short bio equals its excerpt, so it is shown once. |
| Build | Pass. `/` remains a partial prerender (static shell plus streamed content). |

## Findings that need a decision or a later task

1. **Long names overflow the existing header at 320px (T018).** The header link is a single unbreakable word and pushes the menu button out of view. Not caused by the hero; the hero itself has no overflowing element.
2. **Streamed content needs JavaScript to become visible (pre-existing).** The hero is in the initial server response, but the home page streams behind a `loading.tsx` boundary, so with JavaScript disabled the browser would keep showing the loading state. This follows from the current `connection()` plus loading boundary pattern. FR-019 and the "JavaScript disabled" edge case should be revisited before release, for example by deciding whether that pattern is acceptable or needs a different approach.
3. **Loading state renders its own `h1`** ("Loading portfolio"), so the raw response briefly contains two. It is replaced once the content swaps in. Addressed under T013 when the loading state is restyled.

## Still to do

- Five-second first-impression review with five reviewers: at least four must name the owner, the developer/systems identity and one published interest. The live profile currently has no published skills, so the interest cannot be named from the page until skills are published.
