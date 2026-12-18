# RadixLab — Precision Number System & Complement Workbench
**Date:** 2026-12-18
**Owner:** Abrar Shahrier Arnab (`arnob56`)
**Target Repository:** `https://github.com/arnob56/radix-lab`
**Live Deployment:** Netlify (via connected Netlify plugin linked to `arnob56`)

---

## 1. Intent & Why

Students, educators, and developers working with digital logic need more than an opaque calculator that spits out a converted string. They need to **see why** each digit lands where it does:
- How integer and **fractional** values convert across **Binary (Base 2)**, **Octal (Base 8)**, **Decimal (Base 10)**, and **Hexadecimal (Base 16)** in every direction.
- Which bit is the **MSB (Most Significant Bit)** and which is the **LSB (Least Significant Bit)**, along with positional weights (`2ⁿ … 2⁰ . 2⁻¹ … 2⁻ᵏ`) and interactive bit toggling.
- How **1's Complement** and **2's Complement** work step by step across standard register sizes (`4-bit`, `8-bit`, `16-bit`, `32-bit`), including fixed-point fractional binary when a radix point is entered, sign-bit inspection, and overflow detection.
- How **fast human shortcut techniques** (`4-2-1` octal triads, `8-4-2-1` hex nibbles, binary-bridge base jumping, active power-of-two summing, and the right-to-left first-`1` 2's complement scan) reach the exact same answer in seconds without tedious intermediate decimal arithmetic.

The interface must look and feel like a **precision hardware logic instrument** (inspired by Dieter Rams / Braun instruments and digital logic analyzers) — never generic AI SaaS purple gradients, emojis, or marketing fluff.

---

## 2. User Jobs Map (`ui-design` Contract)

| User Job (in plain words) | Screen / Surface | Screen's One Question | Primary Action |
| :--- | :--- | :--- | :--- |
| Convert an integer or fractional number between Binary, Octal, Decimal, and Hexadecimal and learn both the formal method and the shortcut | **Base Conversion Workbench** (Mode 1) | *"What does this value equal in my target base, and how do I derive it step by step or by shortcut?"* | Type/edit input value & select `From Base → To Base` pair |
| Locate MSB and LSB, inspect positional bit weights, or flip individual bits to observe value changes | **Interactive Bit Register Strip** (Pinned inside Workbench) | *"Which bit is MSB vs. LSB, what weight does each bit carry, and how does toggling a bit change the number?"* | Click any bit cell to toggle `0 ↔ 1` (or hover/focus to inspect weight) |
| Compute 1's Complement and 2's Complement for signed values or binary patterns at a chosen register width | **1's & 2's Complement Inspector** (Mode 2) | *"How is this number represented in N-bit 1's and 2's complement, is it within range, and how do the `+1` carry proof and first-`1` shortcut work?"* | Enter signed value / binary string & select bit-width (`4 / 8 / 16 / 32-bit`) |
| Test classic edge cases (fractions, repeating fractions, negative boundaries) or share a derivation link | **Top Specimen Bar & URL Sync** | *"Can I load a worked edge case or share a link to this exact derivation?"* | Pick a specimen preset chip or click **Copy Permalink** |

---

## 3. Goals, Non-Goals & Anti-Goals

### Goals
1. **All-Direction Base Conversion (Integer + Fractional):**
   - Full bidirectional matrix across Base `2`, `8`, `10`, `16` (simultaneous 4-base live readout + focused `From → To` pedagogical walkthrough).
   - Exact arbitrary-length integer math via `BigInt` and exact rational/string arithmetic for fractional parts (zero native JS `Number` / `IEEE-754` precision bugs).
   - Configurable fractional precision (`4`, `8`, `12`, or `16` radix digits; default `8`) with exact termination detection vs. repeating/non-terminating fraction indicator (e.g., `0.1₁₀ → 0.000110011…₂` showing exact cycle or truncation mark).
2. **Explicit MSB & LSB Bitwise Anatomy:**
   - Visual bit-tape showing bit index (`bₙ₋₁ … b₀` and fractional `b₋₁ … b₋ₖ` when present), binary value, and power-of-2 weight (`2⁷`, `2⁶`, …, `2⁻¹`).
   - Explicit, high-contrast structural badges for **MSB** (leftmost highest-weight bit / sign bit in signed complement mode) and **LSB** (rightmost lowest-weight bit in the active register; when fractional bits exist, clearly labels both the rightmost bit `LSB (2⁻ᵏ)` and marks the radix point separating integer unit bit `2⁰` from fractional bits).
3. **1's Complement & 2's Complement Engine:**
   - Supports `4-bit`, `8-bit`, `16-bit`, and `32-bit` registers.
   - Accepts either **Signed Decimal** (e.g., `-42`, `+19`, `-128`, or fixed-point `-5.25` when fractional precision `Q(N-F).F` is enabled with `4` fractional bits) or **Raw Binary Pattern** (e.g., `11010110`) to decode back to signed decimal.
   - Displays valid representable ranges (`-(2^(N-1) - 1)` to `+(2^(N-1) - 1)` with `±0` note for 1's complement; `-2^(N-1)` to `+(2^(N-1) - 1)` for 2's complement — noting asymmetric `-2^(N-1)` edge case where 2's complement exists even though 1's complement overflows!).
   - Shows step-by-step magnitude padding, bitwise inversion (`0↔1`) for 1's complement, explicit ripple-carry row (`+ 1` at LSB) for 2's complement, AND the **Right-to-Left First-`1` Shortcut**.
4. **Side-by-Side Formal Proof vs. Shortcut Technique:**
   - Every conversion pair renders:
     - **Standard Mathematical Process:** Positional expansion (`∑ dᵢ × Bⁱ`), repeated integer division table (quotient + remainder read bottom-up `↑`), and repeated fractional multiplication table (integer carry read top-down `↓`).
     - **Shortcut Technique:**
       - `2 ↔ 8`: `4-2-1` 3-bit triad grouping outward from the radix point (`← integer | fraction →`) with zero-padding highlighted.
       - `2 ↔ 16`: `8-4-2-1` 4-bit nibble grouping outward from the radix point.
       - `8 ↔ 16`: **Binary Bridge** shortcut (Octal → 3-bit triads → regroup around radix point into 4-bit nibbles → Hex, bypassing Decimal entirely).
       - `2 ↔ 10`: Direct positional weight summation (`128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 | .5 | .25 | .125`) by subtracting/toggling active powers of 2.
       - `8 ↔ 10` & `16 ↔ 10`: Horner's method / Binary-chunk shortcut comparison (`Hex → 4-bit Binary → powers` or nested `((dₙ × B) + dₙ₋₁) × B …`).
       - `2's Complement`: Scan right-to-left from LSB, copy bits unchanged up to and including the **first `1`**, invert all bits to the left.
5. **Crafted Design Kit & Live Deployment:**
   - 3-file design kit (`design/tokens.css`, `design/kit.css`, `design/README.md`) with Light & Dark themes, zero raw literals outside `tokens.css`, automated unit tests verifying math + CSS kit invariants, pushed to `github.com/arnob56/radix-lab`, and published live via Netlify.

### Non-Goals
- IEEE-754 32/64-bit floating-point sign/exponent/mantissa packing (distinct from radix-point base conversion and fixed-point complements).
- Arbitrary bases outside `{2, 8, 10, 16}` (e.g., Base 7 or Base 36).
- Backend server, database, or user login.

### Anti-Goals (Explicit Failures to Prevent)
- Generic AI aesthetics: purple/indigo radial glows, centered SaaS hero copy, fake telemetry badges, raw emojis anywhere in UI/copy, or `Inter` typography.
- Silent precision loss on large integers (`> 2⁵³ - 1`) or decimal fractions (`0.1`, `0.625`).
- Displaying an answer without showing intermediate arithmetic steps and plain-English reasoning.

---

## 4. Constraints

- **Workspace Isolation:** `C:\Users\User` contains an unrelated parent `.git` directory. The project MUST live in `c:\Users\User\Downloads\Documents\radix-lab` with its own `git init` so parent directory files are never staged or touched.
- **GitHub Target:** Push clean commit history on `main` branch to `https://github.com/arnob56/radix-lab` using stored Git Credential Manager credentials for `arnob56` (creating the public repository via GitHub API / git credential token if it does not yet exist).
- **Live Hosting via Plugins:** Deploy production build via the connected **Netlify MCP plugin** (`arnob56` account) and verify the live URL in the browser.
- **Accessibility & Responsiveness:** Supported viewport floor `320px`, `44×44px` minimum interactive touch targets, visible `:focus-visible` rings, forced-colors safe borders, and `prefers-reduced-motion` support.

---

## 5. Approaches Considered & Owner Decision

1. **Approach A — Precision Digital-Logic Workbench (Selected by Owner):**
   - Vite + React + TypeScript static SPA with pure exact string/`BigInt` radix math engine, live 4-base readout, interactive MSB/LSB bit register strip, side-by-side Standard Proof vs. Shortcut Technique panels, and dedicated 1's/2's Complement mode.
   - *Why chosen:* Zero-latency (`0ms`) reactive updates, full mathematical fidelity, shareable URL state, zero backend failure points, and instant Netlify CDN deployment.
2. **Approach B — Multi-Route Study Portal (Rejected):**
   - Next.js multi-page site splitting conversions, complements, and shortcuts onto separate URLs. Rejected because jumping across routes breaks the flow of inspecting a single number's base equivalents, MSB/LSB bits, formal derivation, and shortcut together.
3. **Approach C — Computational Scratchpad / Notebook (Rejected):**
   - Append-only cell notebook. Rejected as primary paradigm because live bit-flipping and instant base synchronization feel clumsier in stacked static cells (a compact recent-history strip in Approach A captures quick recall without clutter).

---

## 6. Architecture, Math Engine & Design System Decisions

### 6.1 Decided by Owner
- **Architecture:** Approach A (Vite + React + TypeScript SPA).
- **Fractional Numbers:** Supported across base conversions (and fixed-point fractional option when radix point is entered).
- **MSB & LSB Display:** Explicitly labeled and explained on the bit register.
- **Shortcut Techniques:** Explicitly presented alongside standard step-by-step proofs.
- **UI & Palette:** Non-generic, skill-driven design system (no AI purple/indigo palette or generic card slop).
- **Delivery:** Push full project to GitHub (`arnob56`) and publish live using connected plugins.

### 6.2 Builder Calls (Explicitly Settled for Review)

1. **Exact Math Representation (Zero Float Drift):**
   - Parse every input string into `{ sign: 1 | -1, intDigits: string, fracDigits: string, base: 2 | 8 | 10 | 16 }` with per-character validation highlighting invalid digits inline (e.g., typing `8` in Octal or `2` in Binary points out the exact invalid character and valid digit set `{0..7}`).
   - **Integer part:** Exact `BigInt` value `I = ∑ dᵢ × BigInt(base)ⁱ`.
   - **Fractional part:** Exact rational fraction `num / den` using `BigInt` (`den = BigInt(base) ** BigInt(k)`), simplified by `gcd(num, den)`.
     - Converting `num / den` to target base `B`: at each step `t = 1..maxFracDigits`, multiply `rem = rem * BigInt(B)`, digit `q = rem / den`, next `rem = rem % den`.
     - Track visited remainders `Map<bigint, number>`: if `rem === 0n`, the fraction **terminates** cleanly; if `rem` repeats at index `start`, the engine detects the exact **repeating radix cycle** (e.g., `0.0(0011)₂`) while capping step-table display to `maxFracDigits` (selectable `4 / 8 / 12 / 16`, default `8`) so tables remain readable.
   - **Negative numbers in Base Conversion mode:** Signed prefix `-` is accepted (e.g., `-25.625₁₀ = -11001.101₂ = -31.5₈ = -19.A₁₆`), showing magnitude conversion steps plus an inline one-click bridge button *"Inspect `-25.625` in 1's & 2's Complement"* that switches directly to Mode 2 with that input loaded.

2. **1's & 2's Complement Rules (Integer + Fixed-Point Fractional):**
   - Register widths: `4-bit`, `8-bit`, `16-bit`, `32-bit` (default `8-bit`).
   - When input is an integer (e.g., `-42`), all `N` bits are integer bits (`Q(N).0`).
   - When input contains a radix point (e.g., `-5.25`), the register automatically uses fixed-point format with configurable fractional bits `F` (default `4` fractional bits for `8/16/32-bit`, `2` for `4-bit`), scaling by `2^F` and visually placing the radix point on the `N`-bit register between bit `b₀` (`2⁰`) and `b₋₁` (`2⁻¹`).
   - **Edge case `-2^(N-1)` (e.g., `-128` in 8-bit):**
     - Valid in **2's Complement** (`10000000₂`), **Overflow in 1's Complement** (whose negative floor is `-127`, because `10000000₂` in 1's complement represents `-127` and `11111111₂` represents `-0`). The UI explicitly explains this classic digital-logic asymmetry!
   - **Decode direction:** Users can switch input mode between **Signed Decimal → Complement** and **Binary Register → Signed Meaning** (interpreting any `N`-bit pattern simultaneously as Unsigned, 1's Complement, and 2's Complement).

3. **Design System Kit (`design/tokens.css`, `design/kit.css`, `design/README.md`):**
   - **Aesthetic Archetype:** *Braun / Precision Hardware Logic Instrument* — tactile flat surfaces, crisp 1px hairlines, tabular monospace data tracks, zero glowing blobs.
   - **Typography (Google Fonts loaded cleanly with fallback metrics):**
     - UI & Headings: `'Space Grotesk'` (geometric technical character, sentence-case headings, tight `-0.02em` tracking).
     - Registers, Proofs & Equations: `'JetBrains Mono'` with `font-variant-numeric: tabular-nums` and slashed zero.
   - **Dual Calibrated Palettes (`data-theme="light"` & `data-theme="dark"` + system preference fallback):**
     - *Light ("Laboratory Paper"):* Canvas `#F5F3EE` (warm stone), Surface `#FFFFFF`, Elevated/Well `#ECE9E1`, Ink `#171614`, Secondary Ink `#57534E`, Hairline `#D6D2C9`.
     - *Dark ("Oscilloscope Graphite"):* Canvas `#0D0F10`, Surface `#15181A`, Elevated/Well `#1C2023`, Ink `#ECEAE4`, Secondary Ink `#9A9890`, Hairline `#2A2F33`.
     - *Action Accent (distinct from state hues per `ui-design`):* Signal Amber / Burnt Ochre (`#C25E00` in Light for ≥4.5:1 white-text contrast; `#F59E0B` with dark `#111315` ink in Dark).
     - *Semantic Bit Marker Tokens (with distinct border + badge labels, never color alone):*
       - **MSB Marker:** Cobalt Register Tag (`MSB · Sign / 2ⁿ⁻¹`, solid 2px top bar + pill tag).
       - **LSB Marker:** Teal/Emerald Register Tag (`LSB · 2⁰` or `LSB · 2⁻ᶠ`, dashed/double bottom bar + pill tag).
       - **Overflow / Invalid Digit:** Vermilion Alert (`#B91C1C` / `#F87171`) inline beneath field.
   - **Layout Structure:**
     - **Top Bar:** Brand mark (`RadixLab`), Mode Switcher (`Base Conversion` | `1's & 2's Complement`), Specimen Quick-Load chips (`25.625₁₀`, `101101.101₂`, `2F.A₁₆`, `-42 (8-bit)`, `-128 Edge`), Copy Permalink, Theme Toggle (`Light / Dark`).
     - **Primary Control Deck:** Input field with live digit validation + Source Base (`2 / 8 / 10 / 16`) + Swap (`⇄`) + Target Base (`2 / 8 / 10 / 16`) + Fractional Precision selector (`4 / 8 / 12 / 16 places`), paired with a compact **4-Base Simultaneous Readout Strip** (click any row to set as Target Base or copy value).
     - **Interactive Bit Register Strip:** Horizontal scrollable/wrapping grouped nibble cells showing bit index, clickable `0/1` toggle, positional weight (`2ᵏ`), **MSB** badge on leftmost bit, radix point divider (`.`), and **LSB** badge on rightmost bit + plain-English MSB/LSB summary line.
     - **Two-Column Derivation Deck (`minmax(0, 1.15fr) minmax(0, 0.85fr)` on desktop, single-column stack `< 960px`):**
       - *Left Column — Standard Step-by-Step Process:* Numbered arithmetic stages (Part A: Integer conversion table, Part B: Fractional conversion table, Part C: Combined result & verification equation).
       - *Right Column — Fast Shortcut Technique:* Visual bit-grouping blocks (`8-4-2-1` / `4-2-1` / Binary Bridge / First-`1` Complement scan) showing how to get the same result mentally on an exam or whiteboard.

---

## 7. Left to the Builder

- Exact component file breakdown inside `src/` (`src/engine/`, `src/components/`, `design/`).
- Specimen presets wording and copy polish (following `ui-design` and `anti-slop-design` rules: concrete engineering prose, zero filler adjectives).
- Automated test suite structure (`vitest` covering integer/fractional conversions, repeating fractions, MSB/LSB indices, 1's/2's complement boundary values, and `tokens.css` / `kit.css` design-system invariants).
- GitHub repo creation via REST API using stored `arnob56` credential + Netlify site creation and production deploy via Netlify plugin tools.
