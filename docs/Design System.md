# Design System

Personal Developer Portfolio · one theme, shared by every module and the admin portal


---

## 1. Principles

1. **One theme.** Dark only. No light mode, no toggle, no theme provider.
2. **The photos are the color.** The interface is neutral so photographs keep their true colors.
3. **One accent family.** Medium blue for interactive elements, deeper blue for selected and active surfaces, and cyan only as a subtle highlight. Nothing else competes.
4. **Shared across the whole app.** Public portal and admin portal use the same tokens. Admin differs by layout and density, not by color.
5. **Minimal.** Add a token, component, or font only when a feature needs it.

## 2. Decisions at a glance

|Area|Decision|
|---|---|
|Theme|Single dark theme, navy-first base with layered midnight surfaces|
|Accent|Medium blue (interactive), deep blue (selected surfaces), subtle cyan highlights|
|Warm colors|Semantic status only (published, review, error); not part of the brand|
|Fonts|Geist (UI, headings, body), Geist Mono (code), via `next/font`|
|Base color (shadcn)|Neutral|
|Radius|0.5rem for UI; 2px for photographs|
|Elevation|Borders and surface steps, no drop shadows|
|Motion|Effects are layered on shadcn/ui, render static first, and stay off under reduced motion|

---

## 3. Color tokens

### 3.1 Core palette

|Role|Value|shadcn variable|
|---|---|---|
|Page background (deep navy)|`#0B1323`|`--background`|
|Cards, panels (midnight blue)|`#101A2D`|`--card`|
|Popovers, dialogs, menus|`#13203A`|`--popover`|
|Secondary surface|`#13203A`|`--secondary`|
|Muted surface|`#13203A`|`--muted`|
|Divider and card borders|`#2A3F63`|`--border`|
|Form control borders|`#6C86AF`|`--input`|
|Main text (soft off-white)|`#E7EEFB`|`--foreground`|
|Secondary text, captions|`#A5B5D4`|`--muted-foreground`|
|**Primary (medium blue)**|`#5EA6F2`|`--primary`, `--ring`|
|Primary hover|`#86BDF7`|hover state of primary|
|Text on primary|`#08162D`|`--primary-foreground`|
|**Deep blue (selected and active surfaces)**|`#1D3354`|`--accent`|
|Text on deep blue|`#E7EEFB`|`--accent-foreground`|
|Cyan highlight|`#7ED9E9`|`--highlight`; decorative emphasis only (hero art, short accent rule), never text or status|

### 3.2 Semantic colors (status and feedback only)

|Meaning|Value|Used for|
|---|---|---|
|Success, published|`#5BBE8A`|Published badge, success messages|
|Warning, review|`#D9A441`|Review badge, warnings|
|Destructive, error|`#F26D6D`|Delete actions, validation errors (`--destructive`)|

Warm colors never appear as large fills, links, or branding.

### 3.3 Verified contrast

Text needs 4.5:1 (WCAG AA). Interface components and focus indicators need 3:1.

|Pair|Ratio|Result|
|---|---|---|
|Main text on background|15.9|Pass|
|Main text on card|14.9|Pass|
|Main text on popover|13.9|Pass|
|Secondary text on background|9.0|Pass|
|Secondary text on card|8.4|Pass|
|Secondary text on popover|7.8|Pass|
|Primary (medium blue) on background|7.3|Pass|
|Primary on card|6.8|Pass|
|Primary on deep blue|5.0|Pass|
|Text on primary button|7.1|Pass|
|Text on primary hover|9.5|Pass|
|Main text on deep blue|10.9|Pass|
|Secondary text on deep blue|6.1|Pass|
|Success green on card|7.6|Pass|
|Warning amber on card|7.7|Pass|
|Destructive red on card|6.0|Pass|
|Focus ring (primary) on background|7.3|Pass (3:1 needed)|
|Form control border on background, card, popover|5.0+|Pass (3:1 needed)|

Notes:

- `--border` (`#2A2A2F`) is only about 1.3:1 against the background. That is intentional for **decorative** dividers and card edges. It must never be the only thing that identifies an interactive control, which is why form controls use the lighter `--input`.
- Badge text on tinted backgrounds (section 9.3) should be re-checked when built.

---

## 4. CSS implementation

Define the palette once in `:root`. Put a static `dark` class on `<html>` so shadcn's built-in `dark:` variants apply as designed. There is no provider, no toggle, and no second set of values.

```css
/* app/globals.css  (variable names are shadcn's) */
:root {
  color-scheme: dark;

  --background: #0b1323;
  --foreground: #e7eefb;

  --card: #101a2d;
  --card-foreground: #e7eefb;

  --popover: #13203a;
  --popover-foreground: #e7eefb;

  --primary: #5ea6f2;
  --primary-foreground: #08162d;

  --secondary: #13203a;
  --secondary-foreground: #e7eefb;

  --muted: #13203a;
  --muted-foreground: #a5b5d4;

  --accent: #1d3354;
  --accent-foreground: #e7eefb;

  --destructive: #f26d6d;

  --border: #2a3f63;
  --input: #6c86af;
  --ring: #5ea6f2;

  --radius: 0.5rem;

  /* charts (admin dashboard) */
  --chart-1: #5ea6f2;
  --chart-2: #3c78c4;
  --chart-3: #8a94a6;
  --chart-4: #5bbe8a;
  --chart-5: #d9a441;

  /* sidebar (admin) */
  --sidebar: #101a2d;
  --sidebar-foreground: #e7eefb;
  --sidebar-primary: #5ea6f2;
  --sidebar-primary-foreground: #08162d;
  --sidebar-accent: #1d3354;
  --sidebar-accent-foreground: #e7eefb;
  --sidebar-border: #2a3f63;
  --sidebar-ring: #5ea6f2;

  /* semantic status (custom; register in the Tailwind theme) */
  --success: #5bbe8a;
  --warning: #d9a441;

  /* decorative emphasis only; register as --color-highlight in the Tailwind theme */
  --highlight: #7ed9e9;
}
```

```tsx
// app/layout.tsx (outline)
<html lang="en" className="dark">
  {/* no ThemeProvider, no toggle */}
  <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
```

Also add `<meta name="color-scheme" content="dark">` and `<meta name="theme-color" content="#0B1323">`.

Implementation notes (verify against the shadcn and Tailwind versions installed at Milestone 02):

- Hex values work in the variable block regardless of whether the shadcn version expects hex, HSL, or OKLCH. Convert only if the generated setup requires it.
- `--success` and `--warning` are not shadcn defaults. Register them in the Tailwind theme alongside the others so `text-success` and `bg-warning/10` work.
- Do not install a theme-switching library, and do not write `dark:`-only overrides that assume a light default.

---

## 5. Typography

### 5.1 Fonts

|Use|Font|
|---|---|
|UI, headings, body|Geist|
|Code, inline code, EXIF values if monospaced|Geist Mono|

Load both with `next/font` so they are self-hosted (no external requests). Give each a real fallback stack (system sans, system mono).

### 5.2 Scale

|Style|Size|Line height|Weight|Use|
|---|---|---|---|---|
|Display|40 to 60px|1.05 to 1.1|600|Home page hero name (40px mobile, 48px tablet, 60px desktop), page titles|
|H1|32px|1.2|600|Page and article titles|
|H2|24px|1.3|600|Section headings|
|H3|20px|1.35|600|Sub-sections|
|Body|16px|1.6|400|UI and general text|
|Reading body|17 to 18px|1.65|400|Articles and documentation|
|Small|14px|1.5|400|Captions, metadata, admin tables|
|Code|14px|1.6|400|Code blocks and inline code|

Rules:

- Headings use slightly tight letter spacing (about -0.01em). Body text uses default.
- Reading pages cap content width at roughly 65 to 72 characters (`max-w-prose` or about 68ch).
- Use tabular numerals (`tabular-nums`) for EXIF values, dates in tables, and counts.
- Never use pure white text. Main text is `#E7EEFB`.

---

## 6. Layout, spacing, shape

- **Spacing:** Tailwind's 4px base scale. Prefer a few consistent steps (4, 8, 12, 16, 24, 32, 48, 64).
- **Public page width:** content pages up to about 1200px. Reading pages narrow (section 5.2). Galleries use the full viewport width with consistent gutters.
- **Admin layout:** fixed left sidebar, content area to the right, no maximum width on data tables.
- **Radius:** `--radius` 0.5rem for UI components. Photographs 2px, or none.
- **Elevation:** no drop shadows. Separate surfaces with the background steps (`background`, `card`, `popover`) and `--border`.
- **Responsive:** mobile-first. Navigation collapses on small screens. Gallery columns step down with width.

---

## 7. Components (shadcn/ui)

Start with a small set at Milestone 05 and add components only when a feature needs one:

`button`, `input`, `textarea`, `label`, `select`, `form`, `card`, `badge`, `separator`, `dialog`, `dropdown-menu`, `tabs`, `table`, `skeleton`, `sidebar`, and a toast component.

Guidance:

- **Buttons:** primary (light blue fill, dark text) for the single main action per view. Secondary on `--secondary`. Outline uses `--input` border. Ghost for toolbars. Destructive only for delete, always behind a confirmation dialog.
- **Links:** `--primary` color. In reading content, underlined. Elsewhere, underline on hover and focus.
- **Focus:** 2px ring in `--ring` with a 2px offset, visible on every interactive element. Never remove it.
- **Forms:** label above field, errors in `--destructive` with text (not color alone), help text in muted.
- **Touch targets:** at least 40px high on interactive controls.
- **Do not restyle shadcn components per page.** Change tokens or the shared component file, not one-off classes.

### Effects layered on shadcn/ui (FR-034)

Decorative effects may be added only as individually copied components in `components/portfolio/effects/` for public pages. Shared controls and interaction ownership stay in shadcn/ui components and native anchors.

Rules:

- Effects use shared tokens only: `--effect-line`, `--effect-beam`, `--effect-duration`, and `--effect-ease`.
- First render is static server markup; effects can only enhance after hydration.
- With `prefers-reduced-motion: reduce`, decorative effects do not run.
- Effects add no focusable elements or extra keyboard stops.
- Keep at most one prominent background effect per viewport.
- Shared controls (buttons, badges, sheet/menu controls, form inputs) remain shadcn/ui.

---

## 8. Photography

- Photos sit on compliant neutral surfaces (not dark blue or accent surfaces). No frames, borders, shadows, rounded corners (beyond 2px), or color overlays.
- Keep original aspect ratios. Use a justified or masonry grid. Do not crop to uniform squares.
- Neutral placeholders while loading (`--card` or a neutral gray). Never a blue or colored placeholder.
- **Dark blue and the accent never appear behind or around a photo.** They live only in UI chrome (sidebar, selections, badges).
- The full-screen viewer uses `--background` (or marginally darker), with controls in neutral and the accent only for the active control.
- Captions and metadata go below the image in `--muted-foreground`, at the Small size.
- Every public image has alt text (required by the data model).
- Hover on a gallery item may lift opacity or scale slightly. No colored hover overlays.

---

## 9. Content and admin patterns

### 9.1 Documentation and articles

- Reading width and size per section 5.2.
- Code blocks: Shiki with a single dark theme chosen at Milestone 10 (candidate decision). Block background `--card`, 1px `--border`, `--radius`, horizontal scroll inside the block.
- Inline code: `--popover` background, mono font, small padding.
- Blockquotes: left border in `--border`, muted text.
- Tables scroll horizontally inside their own container.
- Mermaid diagrams: use Mermaid's base theme with theme variables mapped to these tokens (background, text, and a blue primary), so diagrams match the site.

### 9.2 Admin portal

- Same tokens and fonts as the public site.
- Density: Small size in tables, compact row height, but keep 40px touch targets on actions.
- The sidebar uses the sidebar tokens. The active item uses deep blue background with main text, and a primary-colored icon.
- Markdown editor: split pane (textarea left, live preview right) using the same reading styles as the public site, so the preview matches what visitors see.
- Destructive actions require a confirmation dialog that names the item.

### 9.3 Status badges

Badges always carry a text label, so meaning never depends on color alone.

|Status|Text color|Background|Border|
|---|---|---|---|
|Draft|`--muted-foreground`|`--popover`|`--border`|
|Review|`#D9A441`|`rgba(217, 164, 65, 0.12)`|`rgba(217, 164, 65, 0.35)`|
|Published|`#5BBE8A`|`rgba(91, 190, 138, 0.12)`|`rgba(91, 190, 138, 0.35)`|
|Archived|`--muted-foreground` at reduced emphasis|transparent|`--border`|

---

## 10. Motion

- Shared control transitions stay short (150 to 200ms) and use ease-out timing.
- Decorative effects use `--effect-duration` and `--effect-ease`; line work uses `--effect-line` and border accents use `--effect-beam`.
- Constitution amendment reference: `.specify/memory/constitution.md` v1.1.0 (Last Amended 2026-12-04) permits Motion.dev, GSAP, Lenis and lottie-web on the public homepage for documented roles only.
- GSAP is limited to headline emphasis and scroll-linked decorative accents.
- Lenis is limited to wheel/trackpad smoothing only; touch, keyboard, focus jumps, fragment jumps, find-in-page, and Back/Forward stay native.
- lottie-web is limited to one-shot decorative vector playback.
- First paint is static. Effects may only decorate already-visible content and never hide, delay, or replace readable text.
- No parallax, pinning, autoplay loops, or scroll-jacking. Gallery and page navigation stay simple.
- Respect `prefers-reduced-motion`: disable non-essential transitions and decorative animation.
- Keep no more than one prominent background effect in the same viewport.

## 11. Accessibility baseline

- Contrast meets the table in section 3.3.
- Semantic HTML, one `h1` per page, logical heading order.
- Everything usable by keyboard, with a visible focus ring.
- Images have meaningful alt text. Decorative images use empty alt.
- Color is never the only signal (badges have text, errors have text).
- Respect reduced motion.
- Declare `color-scheme: dark` so browser-rendered controls and scrollbars match.

## 12. Don'ts

- Don't add a light theme, a toggle, or a theme provider.
- Don't use yellow, amber, or red as a brand or accent color.
- Don't put dark blue or any tint behind or around photographs.
- Don't use pure white text or pure black backgrounds for page surfaces.
- Don't add drop shadows, gradients, glow effects, or decorative motion beyond the documented static chart-art treatment and one-shot underline accent.
- Don't use GSAP, Lenis, or lottie-web outside their documented roles on the public homepage.
- Don't smooth touch, keyboard, focus-jump, fragment-jump, find-in-page, or history navigation with Lenis.
- Don't add parallax scenes, pinned sections, autoplay looping vectors, or any effect that writes history during passive scrolling.
- Don't introduce a second font family. For effects only, individually copied components under `components/portfolio/effects/` are allowed on public pages when they follow section 7 and keep shared controls on shadcn/ui.
- Don't restyle individual shadcn components per page.

---

## 13. Milestone 05 checklist

1. Initialize shadcn/ui with the **Neutral** base color.
2. Replace the generated variables with the block in section 4.
3. Add `className="dark"` to `<html>`, plus the `color-scheme` and `theme-color` meta tags.
4. Confirm no theme provider or toggle was added.
5. Load Geist and Geist Mono with `next/font` and wire the CSS variables.
6. Register `--success` and `--warning` in the Tailwind theme.
7. Add the starter component set (section 7).
8. Build a single style-guide route (admin-only or dev-only) showing the tokens, type scale, buttons, form controls, badges, and a sample gallery card and article, to check everything in one place.
9. Re-check badge and tinted-surface contrast on the built components.

## 14. Open decisions

- Shiki theme for code blocks (pick one dark theme that suits the palette) and Mermaid variable mapping, decided at Milestone 10.
- Typography approach for Markdown content: the Tailwind typography plugin or hand-written styles.
- Logo or wordmark, favicon, and social/OG image style.
- Which photographs feature on the home page (affects the Display type treatment).
- Whether the style-guide route ships to production or stays dev-only.