# Pre-change Baseline Record (T032)

Date: 2026-12-04

## Context

This baseline targets commit `3bd86ce` (last commit before the redesign), per T032 and section 1 of [quickstart.md](./quickstart.md).

## Environment and commands run

- Temporary worktree: `C:\mjsamaha-dev\personal-developer-portfolio-prechange-3bd86ce`
- Source commit: `3bd86ce`
- `.env.local`: copied from the active workspace into the temporary worktree
- Commands:
  - `npm ci`
  - `npm run build`
  - `PORT=3101 npm run start`
- Server readiness check: `http://localhost:3101` returned HTTP 200
- Tool/runtime versions observed:
  - Next.js: `16.4.6` (from build/start output)
  - Node.js: `v22.19.0`
  - npm: `11.2.0`
  - Browser + throttling profile version metadata: pending (see limitation below)

## Content state

- Content data came from the environment configured by copied `.env.local`.
- No content was mutated in this task.
- Because browser-throttled runs were not executed here, fixture parity checks remain pending.

## Accessibility findings

- Automated accessibility scan for the five cold throttled loads: **Pending**
- Manual accessibility notes for those runs: **Pending**

## Limitation (no SC-003 claim)

The required throttled browser workflow (390×844 viewport, fixed mid-range mobile CPU profile, typical 4G throttling, five cold loads) was not executable in this session with reproducible devtools throttling controls.  
Per T032, run rows are left **Pending**, and this file does **not** claim SC-003.

## Five-run baseline table (required shape)

| Run | URL/Environment | Viewport | CPU profile | Network profile | LCP (s) | CLS | Accessibility findings | Notes |
|---|---|---|---|---|---:|---:|---|---|
| 1 | Pending | 390×844 | Pending | Pending | Pending | Pending | Pending | Pending |
| 2 | Pending | 390×844 | Pending | Pending | Pending | Pending | Pending | Pending |
| 3 | Pending | 390×844 | Pending | Pending | Pending | Pending | Pending | Pending |
| 4 | Pending | 390×844 | Pending | Pending | Pending | Pending | Pending | Pending |
| 5 | Pending | 390×844 | Pending | Pending | Pending | Pending | Pending | Pending |

## Medians

- Median LCP: Pending
- Median CLS: Pending

