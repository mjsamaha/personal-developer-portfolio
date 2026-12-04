# Library Audit (T033, T034)

Date fetched: 2026-12-04

## 1) Copy-in sources from research section 6 (T033)

| Source | Official page | Documented install command | Registry item / repository revision (date fetched) | License file and terms relevant to committing source in this repo | Files it writes | Imports / package dependencies | React 19.3.0 + Next 16.4.6 + Tailwind 4.3.3 compatibility | SplitText imports GSAP |
|---|---|---|---|---|---|---|---|---|
| Magic UI Border Beam | https://magicui.design/docs/components/border-beam | `npx shadcn@latest add https://magicui.design/r/border-beam.json` (registry endpoint audited directly) | Registry item `border-beam` from `https://magicui.design/r/border-beam.json` (fetched 2026-12-04) | `magicuidesign/magicui` `LICENSE.md` is MIT; permits copy/modify/distribute with notice retained. | `registry/magicui/border-beam.tsx` (installed into project component path by shadcn) | Imports `motion/react` and local `@/lib/utils`; dependency: `motion` | Compatible: uses React client component + `motion/react`; no Next-incompatible APIs; Tailwind utility classes only. | N/A |
| Aceternity Grid and Dot Backgrounds | https://ui.aceternity.com/components/grid-and-dot-backgrounds | `npm i motion clsx tailwind-merge` and manual util/component copy from docs | No registry item documented on page; source is docs examples page (fetched 2026-12-04) | https://ui.aceternity.com/licence allows end-product usage but forbids re-distributing item/source files (even modified) or selling derivative templates/marketplace items. | At minimum, docs say to add `lib/utils.ts`; component files are copied manually from docs examples. | Dependencies documented on page: `motion`, `clsx`, `tailwind-merge`; util exports `cn`. | Technically compatible with current stack if copied; licensing terms are restrictive for source redistribution in a public repo. | N/A |
| React Bits SplitText (TS + Tailwind) | https://reactbits.dev/text-animations/split-text | `npx shadcn@latest add @react-bits/SplitText-TS-TW` | Registry item `SplitText-TS-TW` from `https://reactbits.dev/r/SplitText-TS-TW.json` (fetched 2026-12-04) | `DavidHDev/react-bits` `LICENSE.md` is MIT + Commons Clause style restriction: allows usage in applications, but forbids selling/sublicensing/redistributing components themselves as components/tooling/templates. | `SplitText/SplitText.tsx` | Imports `react`, `gsap`, `gsap/ScrollTrigger`, `gsap/SplitText`, `@gsap/react`; deps: `gsap@^3.13.0`, `@gsap/react@^2.1.2` | Technically compatible with React 19 and Next client components; requires GSAP runtime and client execution. | **Yes** (`gsap`, `gsap/ScrollTrigger`, `gsap/SplitText`) |
| Motion Primitives Animated Background | https://motion-primitives.com/docs/animated-background | `npx motion-primitives@latest add animated-background` | Repository file `components/core/animated-background.tsx` at `ibelick/motion-primitives` commit `120f64f6ca60348e251f929e9c81f11ccbe45eda` (fetched 2026-12-04) | `ibelick/motion-primitives` `LICENCE.md` is MIT; permits source reuse with notice retained. | `components/core/animated-background.tsx` (installed/copied component) | Imports `motion/react`, `react` hooks, and local `@/lib/utils` (`cn`) | Compatible: React client component using `motion/react`; no Next-specific blockers; Tailwind class usage only. | N/A |

## 2) Runtime package audit (T034)

`npm view <package> version license peerDependencies dependencies` was used for package metadata; README/docs were used for install usage and behavior notes.

| Package | Exact version to install | Install command | npm metadata summary | README/docs compatibility notes | License / terms | Pass/Fail |
|---|---:|---|---|---|---|---|
| `motion` | `15.0.1` | `npm install motion@15.0.1` | License `MIT`; peer deps include `react`/`react-dom` `^18 || ^19`; dependency `framer-motion@15.0.1` | Motion docs show React import path `motion/react`; aligns with React 19 and Next client components. | MIT (per npm metadata) | **Pass** |
| `gsap` | `3.15.1` | `npm install gsap@3.15.1` | License: standard no-charge GSAP license URL on npm; export map allows subpath imports (`./*`) | GSAP docs and README state npm package includes plugins and import patterns (e.g., `gsap/ScrollTrigger`, `gsap/SplitText`), with plugin registration required. | Non-MIT GSAP Standard License (Webflow terms; permitted use with restrictions on prohibited competitive visual builder uses). | **Pass** (license accepted for this use; governance gate still required) |
| `lenis` | `1.3.30` | `npm install lenis@1.3.30` | License `MIT`; no runtime deps listed; peer deps include framework adapters (`react >=17`, `vue >=3`) | README lists `npm i lenis`, native-scroll model, and wheel/trackpad smoothing pattern compatible with current UX constraints. | MIT | **Pass** |
| `lottie-web` | `5.13.0` | `npm install lottie-web@5.13.0` | License `MIT`; no peer/dependency requirements in npm metadata output | README documents npm install and browser player APIs; usable in client-only decorative component. | MIT | **Pass** |

### GSAP plugin presence check

- `npm view gsap exports --json` confirms wildcard subpath exports (`"./*"`) in v3.15.1.
- GSAP docs/README explicitly document `import ScrollTrigger from "gsap/ScrollTrigger"` and `import { SplitText } from "gsap/SplitText"` for npm usage.

## 3) Ownership table — one source and one visual responsibility per effect

| Effect responsibility | Owner source/runtime | Result | Reason |
|---|---|---|---|
| Border accent | Magic UI Border Beam + `motion` | **Pass** | Clear single owner; MIT licensing; technical compatibility is straightforward. |
| Static background | Aceternity Grid/Dot | **Fail** | Aceternity license forbids redistributing source/item files; this repo commits copied source. |
| Headline emphasis | React Bits SplitText + `gsap` | **Fail** | React Bits license forbids redistributing components themselves; copied source in this public repo is a redistribution risk. Also imports GSAP by design. |
| Control transition | Motion Primitives Animated Background + `motion` | **Pass** | Single owner, MIT source license, compatible React/Tailwind implementation. |
| Scroll-linked accent | `gsap` + `gsap/ScrollTrigger` | **Pass** | Runtime and plugin ship in audited GSAP version; usage remains governance-gated (Gate M). |
| Wheel smoothing | `lenis` | **Pass** | Single-purpose runtime, MIT license, aligns with native-scroll constraints. |
| Vector playback | `lottie-web` | **Pass** | Single-purpose runtime, MIT license, supports one-shot decorative playback pattern. |

## 4) Source gate summary for this feature

- **Allowed to proceed (source gate):** Magic UI Border Beam, Motion Primitives Animated Background, Motion runtime, GSAP runtime/plugins, Lenis runtime, lottie-web runtime.
- **Blocked by license terms for source commit in this repository:** Aceternity Grid/Dot source copy, React Bits SplitText source copy.
- Governance Gate M was rechecked after the amendment merge (see section 6).


## 5) Deviation: static background

Aceternity Grid/Dot stays **fail** (licence). The static chart grid is instead an original CSS implementation (components/portfolio/effects/chart-grid.tsx): two linear-gradients on `--effect-line` with a radial mask. No third-party source or dependency is added.

## 6) Gate M check (T056)

- Checked default branch: `origin/main`.
- Constitution file on default branch: `.specify/memory/constitution.md`.
- Constitution version: **1.1.0**.
- Technology & Delivery Constraints state that public-home animations may use Motion.dev, GSAP (including ScrollTrigger and SplitText), Lenis, and lottie-web.
- Required amendment status for GSAP, Lenis and lottie-web: **merged**.
- Amendment reference on default branch: commit `da65218` (repository history does not expose a PR number in commit metadata).

**Result:** Gate M is **open** for Phase 8 implementation.

## 7) Original flight motif metadata (T060)

- File: `components/portfolio/effects/flight-motif.json`
- Authorship: original vector animation JSON authored in-repo on 2026-12-04 for this feature.
- Canvas: 480x480.
- Size: 5,329 bytes.
- Contents check: shape layers only; no image assets, expressions, or remote references.

