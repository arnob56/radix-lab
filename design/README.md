# RadixLab Design System Kit

## 1. Visual Direction
**Archetype:** Clean White Interactive Textbook & Digital-Logic Solver.

- **Default Light Theme:** Pure white canvas (`--bg-canvas: #FFFFFF`), clean white cards (`--bg-surface: #FFFFFF`), soft slate wells (`--bg-well: #F8FAFC`), and subtle hairlines (`--border-hairline: #E2E8F0`). Always loads in Light mode by default regardless of OS dark-mode setting unless explicitly toggled by the user.
- **Optional Dark Theme:** Clean deep slate (`--bg-canvas: #0F1419`, `--bg-surface: #161D24`).

## 2. Typography
- **English UI & Explanations (`--font-sans`):** `Plus Jakarta Sans` — warm, open humanist proportions for effortless reading.
- **Bangla UI & Explanations (`--font-bangla`):** **Bijoy 52 `SutonnyOMJ`** (`/fonts/SutonnyOMJ.ttf`, Unicode OpenType edition of classic Bijoy SutonnyMJ) with dedicated optical font-size and line-height scaling under `html[data-lang="bn"]`.
- **Numbers, Binary Bits & Equations (`--font-mono`):** `IBM Plex Mono` with `font-variant-numeric: tabular-nums`.

## 3. Colour & Accessibility
- **Primary Accent (`--accent-action`):** Deep Academic Teal (`#0F766E` in Light, `#2DD4BF` in Dark), calibrated to `>= 5.4:1` WCAG AA contrast against white surfaces (zero generic AI purple/indigo gradients).
- **MSB & LSB Structural Markers:**
  - **MSB (`--msb-accent`):** Blue (`#1D4ED8`) with `3px` top border and explicit `MSB` label.
  - **LSB (`--lsb-accent`):** Warm Amber (`#B45309`) with `3px` bottom border and explicit `LSB` label.

## 4. Layout & UX Simplicity
- **Single-Column Guided Flow (`max-width: 54rem`):** Eliminates competing side-by-side panels. Users move naturally from (1) Input & Instant Answer -> (2) Visual MSB/LSB Bit Boxes -> (3) Tabbed `Step-by-Step Explanation` or `Fast Shortcut`.
- **Supported Viewport Floor:** `320px` with `44px` minimum touch targets.

## 5. Non-CSS Literal Exceptions
- `index.html` `<meta name="theme-color" content="#FFFFFF">` mirrors `--bg-canvas`.
- `public/favicon.svg` uses standalone brand icon vector colours.
