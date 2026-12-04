# Quickstart: Validate the Portfolio Modernization

Use the [UI contract](./contracts/public-home.md) as the expected behavior and the [data model](./data-model.md) for fixture fields. These steps validate the implemented feature; running them on the planning checkout does not validate the proposed UI.

## 1. Set up and capture the baseline

- Use Node.js 22+ and the repository's npm lockfile. In a fresh checkout, run `npm ci`.
- Follow the [repository setup](../../README.md#getting-started) for `.env.local` and separate development Clerk/Convex environments. Use an allow-listed test administrator and synthetic test content; never change production content to run a scenario.
- Before UI changes, measure the current production homepage without mutating its content. Use a fixed mid-range mobile CPU/device profile, 390×844 viewport, typical 4G throttling, and five cold page loads. Record the URL, content state, tool/browser version, throttling settings, median LCP and median CLS. Compare against a production build of the feature with equivalent content and environment; if production is unavailable or not comparable, record that limitation and obtain a matched baseline before claiming SC-003.
- For interactive checks, run the following in separate terminals, then open `http://localhost:3000`:

```powershell
npx convex dev
```

```powershell
npm run dev
```

## 2. Run the existing quality gates

```powershell
npm test -- tests/unit/portfolio tests/convex
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Use the targeted run to iterate. Use the full gates before review. Start the production build with `npm run start` in place of `npm run dev` for local timing checks; use a production-mode preview for release comparisons.

## 3. Exercise published-content and navigation states

| Fixture or action | Expected result |
| --- | --- |
| Publish a profile with a typical prose bio, contact, experience, and four distinct published skills; include a fifth nonpublished skill and a duplicate skill label. | Hero shows the real name, headline, excerpt, two valid actions and the first three distinct published skills in order. Compare all personal claims to fixture values. Complete bio and section content remain available; the unpublished skill never appears. |
| Clear the published profile's email and links, and unpublish experience. Exercise each change independently and then both together. Unpublish other sections in turn; include a state with only one section. | Corresponding section links and hero actions disappear exactly when their targets do. Enumerate rendered internal destinations and confirm each resolves to one element. Future sections have no placeholder links. |
| Use no usable contact details, blank optional fields, and a legacy invalid profile link in a test fixture. | No placeholder or unsafe link; existing email handling remains intact. Do not bypass production validation to prepare a fixture. |
| Use long/unbroken names, long headlines, Markdown links/headings, and short or non-prose bios. | No overflow, clipped name/headline, broken excerpt, injected markup, or duplicate page-level `h1`. Full allowed Markdown remains available. |
| Unpublish the profile while leaving a section published, then remove all published content. | First: generic accessible heading with no personal hero; remaining sections still work. Second: themed empty state with no hero or dead links. Under network throttling the loading state remains readable. |
| Follow a direct hash; scroll across sections to the bottom; use Back/Forward and reload. Open the mobile menu by touch and keyboard, close with Escape and by selecting a destination. | Active state is correct and visible without relying on colour, passive scrolling does not add history, and the Sheet preserves focus trapping, focus return and destination navigation. |
| Disable JavaScript, block an effect chunk in browser devtools, and separately enable reduced motion before load and while the page is open. | Content, full bio and available anchors remain usable without enhancement. No non-essential animation, smoothing or scroll timelines run with reduced motion; the static composition remains visible. |
| Compare wheel and trackpad input with touch, keyboard, focus jumps, fragment jumps, find-in-page and Back/Forward. Repeat with the mobile Sheet, then navigate away and return. | Only wheel and trackpad are smoothed. Other inputs retain native behavior; no duplicate motion or stale handlers after returning, and no effect overrides the Sheet's focus management or writes history during passive scrolling. |
| Add a sample section in a disposable review change, following the shared wrapper and adding one page registration; remove the change after review. | Spacing, headings and anchor behavior match the existing sections. Content and nav appear or disappear together; no other section is edited. |

## 4. Review the release criteria

- **First impression (SC-001):** Show the fully published fixture to five reviewers for five seconds each. At least four can name the owner, describe the developer/computer-systems identity, and name one technical interest. Use published fixture copy that actually contains the relevant identity and interests; do not generate missing facts.
- **Responsive review (SC-002):** At 390×844, 768×1024, 1366×768 and 1920×1080 with the representative fixture, the name, headline, excerpt and primary action fit without scrolling. Also check 320 px and 2560 px widths, long-content fixtures, and zoom/reflow for no horizontal page overflow or clipped content. Long content may reflow below the first screen rather than be hidden.
- **Performance (SC-003):** Repeat the baseline procedure in production mode. Median LCP is at most 2.5 s, median CLS is below 0.1, and each is at most 110% of its matched baseline (a zero CLS baseline must remain zero). Keep the recorded samples with review evidence.
- **Accessibility (SC-004–005):** Scan the homepage and open mobile menu using a browser accessibility checker such as axe. Expect zero serious or critical findings. Verify rendered contrast pairs, including hover/focus/active states: 4.5:1 for normal text and 3:1 for large text and essential UI. Manually check keyboard order, skip link, visible focus, forced colours and reduced motion.
- **Admin (SC-007):** In development, sign in and exercise available create/edit/publish/archive actions for the existing portfolio content types, including existing validation errors, sign-in/sign-out and the unauthorized access flow. Check unchanged outcomes, status labels and contrast. Confirm there is no schema change and the existing tests still pass.
- **Owner review and dependency audit (SC-010–013):** Confirm the composition at desktop and phone sizes. Compare each effect against the [role map](./research.md), approved source and compatibility evidence; verify one owner per role, no off-token effects, and unchanged shared controls, native links and sign-in. Record any failed check and owner-approved omission; a partial release is not full sign-off. Verify merged governance before enabling affected motion or adopting the photography exception.
