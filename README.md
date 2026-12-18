# RadixLab — Precision Number System & Complement Workbench

An interactive digital-logic workbench for integer and fractional positional base conversions (**Binary**, **Octal**, **Decimal**, **Hexadecimal**), explicit **MSB / LSB** bit-register anatomy, **1's Complement** & **2's Complement** derivations, and side-by-side **Standard Mathematical Proofs vs. Fast Mental Shortcuts**.

## Capabilities

- **Exact Bidirectional Base Conversions (`2 <-> 8 <-> 10 <-> 16`):**
  - Arbitrary-precision `BigInt` integer engine (`> 2^53 - 1` safe, zero IEEE-754 float drift).
  - Exact rational `BigInt` (`num / den`) fractional engine supporting radix-point inputs (e.g. `25.625`, `2F.A`, `101101.101`) with automatic **repeating-cycle detection** (e.g. `0.1_10 -> 0.0(0011)_2`).
  - Simultaneous 4-base live readout with one-click step focus and clipboard copy.
- **Interactive MSB & LSB Bit Register:**
  - Displays bit index (`b_n ... b_0 . b_-1 ... b_-k`), positional power-of-two weights, and structural **MSB** (Most Significant Bit) and **LSB** (Least Significant Bit) markers.
  - Click any bit cell to toggle `0 <-> 1` live and watch all four bases and proofs update immediately.
- **1's Complement & 2's Complement Inspector:**
  - Configurable `4-bit`, `8-bit`, `16-bit`, and `32-bit` registers plus fixed-point fractional `Qm.n` support (e.g. `-5.25` in `Q4.4`).
  - Handles and explains the classic asymmetric boundary (`-2^(N-1)`, such as `-128` in 8-bit, which is valid in 2's complement `10000000` while overflowing 1's complement `[-127, +127]`) and `+/-0` in 1's complement.
  - Bidirectional: encode signed decimal to complements, or decode any raw binary pattern simultaneously as Unsigned, 1's Complement, and 2's Complement.
- **Side-by-Side Formal Proof & Fast Shortcut Techniques:**
  - `Binary <-> Octal`: `4-2-1` 3-bit triad grouping outward from the radix point.
  - `Binary <-> Hexadecimal`: `8-4-2-1` 4-bit nibble grouping outward from the radix point.
  - `Octal <-> Hexadecimal`: **Binary Bridge** regrouping (`3-bit -> bit stream -> 4-bit`), skipping Decimal intermediate math.
  - `Binary <-> Decimal`: Direct active power-of-two weight summation/subtraction.
  - `Octal/Hex <-> Decimal`: Horner's left-to-right nested multiply-add scheme & binary-chunking.
  - `2's Complement`: **Right-to-Left First-`1` Scan** alongside formal bitwise inversion + ripple-carry `+1` addition table.

## Design System (`design/`)

Built on a 3-file hardware-instrument token kit inspired by Dieter Rams / Braun bench equipment:
- `design/tokens.css` — Single source of raw colour, typography (`Space Grotesk` + `JetBrains Mono`), spacing, radius, and motion tokens across **Laboratory Paper** (Light) and **Oscilloscope Graphite** (Dark) themes.
- `design/kit.css` — Composed strictly from custom properties (`0` raw colour literals, verified by Vitest).
- `design/README.md` — Design contract, button roles, forced-colours accessibility notes, and `320px` mobile floor specification.

## Local Development

```bash
npm install
npm test          # Run Vitest unit, CSS-kit invariant, and UI integrity suite
npm run dev       # Start Vite local dev server
npm run build     # Type-check (tsc -b) and produce production bundle in dist/
```
