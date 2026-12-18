# RadixLab Design System Kit

## 1. Visual Direction
**Archetype:** Braun / Precision Digital-Logic Hardware Instrument.

RadixLab replaces generic AI gradients, floating marketing cards, and emoji icons with the calm clarity of an engineering bench instrument:
- **Light Theme ("Laboratory Paper"):** Warm stone canvas (`--bg-canvas: #F5F3EE`), crisp white instrument surfaces (`--bg-surface: #FFFFFF`), recessed paper wells (`--bg-well: #ECE9E1`), and `1px` hairlines (`--border-hairline: #D6D2C9`).
- **Dark Theme ("Oscilloscope Graphite"):** Deep graphite canvas (`--bg-canvas: #0D0F10`), instrument slate surfaces (`--bg-surface: #15181A`), and subtle hairline borders (`--border-hairline: #2A2F33`).

## 2. Colour & State Architecture
- **Action Accent (`--accent-action`):** Signal Amber (`#9A4700` in Light, `#F59E0B` in Dark). Used strictly for interactive primary actions, radix-point markers, and highlighted result digits — calibrated to `>= 5.3:1` WCAG AA contrast in both themes and never shared with pass/fail status tokens.
- **MSB vs. LSB Structural Markers:**
  - **MSB (`--msb-accent` / `--msb-wash`):** Cobalt register accent paired with a `3px` top border (`border-top-width: var(--border-width-double)`) and explicit `MSB` pill badge.
  - **LSB (`--lsb-accent` / `--lsb-wash`):** Emerald register accent paired with a `3px` bottom border (`border-bottom-width: var(--border-width-double)`) and explicit `LSB` pill badge.
  - Both survive Windows Forced Colours / High Contrast mode through border thickness and explicit text labels.

## 3. Typography
- **UI & Headings (`--font-sans`):** `Space Grotesk` (sentence-case hierarchy, `-0.02em` heading tracking). `Inter` is explicitly excluded.
- **Registers, Equations & Tables (`--font-mono`):** `JetBrains Mono` with `font-variant-numeric: tabular-nums` so columns of remainders, carries, and bit indices align vertically without jitter.

## 4. Controls & Viewport Floor
- **Supported Viewport Floor:** `320px`. Wide `16-bit` and `32-bit` registers scroll horizontally inside `.bit-scroll-box` and `.table-scroll` (`position: relative; overflow-x: auto`) so the document viewport never overflows horizontally.
- **Button Roles & Geometry:**
  - `.btn-primary`: Primary group action (`8px` corners via `--radius-md`).
  - `.btn-secondary`: Secondary utilities (`Swap`, `Copy Permalink`, `Decode Toggle`).
  - `.btn-icon`: Fixed `44px x 44px` square icon-only controls requiring an explicit `aria-label`.
  - `.pill-tag`: Reserved exclusively for non-interactive status and structural badges (`MSB`, `LSB`, `Exact`, `Repeating`).

## 5. Non-CSS Literal Exceptions (`ui-design` Rule)
Surfaces incapable of reading CSS custom properties at load time:
- `index.html` `<meta name="theme-color" content="#F5F3EE">` mirrors `--bg-canvas` (Light default).
- `public/favicon.svg` uses fixed brand artwork colours (`#15181A`, `#F59E0B`, `#ECEAE4`) mirroring `--bg-surface`, `--accent-action`, and `--ink-primary` from the dark instrument set.
