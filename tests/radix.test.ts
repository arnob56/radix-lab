import { describe, it, expect } from 'vitest';
import {
  parseRadixInput,
  convertAllBases,
  toggleRegisterBit,
} from '../src/engine/radix';

describe('Exact Radix Conversion, Fractional Arithmetic, MSB/LSB & Shortcuts', () => {
  it('converts fractional decimal 25.625 across Binary, Octal, and Hexadecimal and back', () => {
    const fromDec = convertAllBases('25.625', 10, 2, 8);
    expect(fromDec.ok).toBe(true);
    if (!fromDec.ok) return;

    expect(fromDec.outputs[2].formatted).toBe('11001.101');
    expect(fromDec.outputs[8].formatted).toBe('31.5');
    expect(fromDec.outputs[10].formatted).toBe('25.625');
    expect(fromDec.outputs[16].formatted).toBe('19.A');
    expect(fromDec.outputs[2].terminates).toBe(true);

    // Reverse fractional conversions across all bases
    const binToHex = convertAllBases('11001.101', 2, 16, 8);
    expect(binToHex.ok && binToHex.outputs[16].formatted).toBe('19.A');

    const hexToOct = convertAllBases('2F.A', 16, 8, 8);
    expect(hexToOct.ok && hexToOct.outputs[8].formatted).toBe('57.5');
    expect(hexToOct.ok && hexToOct.outputs[10].formatted).toBe('47.625');

    const octToHex = convertAllBases('31.5', 8, 16, 8);
    expect(octToHex.ok && octToHex.outputs[16].formatted).toBe('19.A');
  });

  it('normalizes bare radix points, leading/trailing zeros, and -0 (Review Focus #1)', () => {
    const bareFrac = parseRadixInput('.625', 10);
    expect(bareFrac.ok).toBe(true);
    if (bareFrac.ok) {
      expect(bareFrac.intDigits).toBe('0');
      expect(bareFrac.fracDigits).toBe('625');
    }

    const trailingDot = convertAllBases('12.', 10, 2, 8);
    expect(trailingDot.ok && trailingDot.outputs[2].formatted).toBe('1100');

    const allZeros = convertAllBases('000.000', 2, 10, 8);
    expect(allZeros.ok && allZeros.outputs[10].formatted).toBe('0');

    const negZero = convertAllBases('-0', 10, 2, 8);
    expect(negZero.ok && negZero.outputs[2].formatted).toBe('0');

    const negFrac = convertAllBases('-25.625', 10, 16, 8);
    expect(negFrac.ok && negFrac.outputs[16].formatted).toBe('-19.A');
    expect(negFrac.ok && negFrac.outputs[2].formatted).toBe('-11001.101');
  });

  it('rejects invalid digits with exact offending character and position', () => {
    const badBin = parseRadixInput('10201', 2);
    expect(badBin.ok).toBe(false);
    if (!badBin.ok) {
      expect(badBin.invalidChar).toBe('2');
      expect(badBin.invalidIndex).toBe(2);
    }

    const badOct = parseRadixInput('38.4', 8);
    expect(badOct.ok).toBe(false);
    if (!badOct.ok) {
      expect(badOct.invalidChar).toBe('8');
    }
  });

  it('preserves exact >53-bit integer precision without IEEE-754 rounding (Review Focus #2)', () => {
    const u64Max = convertAllBases('FFFFFFFFFFFFFFFF', 16, 10, 8);
    expect(u64Max.ok).toBe(true);
    if (!u64Max.ok) return;
    expect(u64Max.outputs[10].formatted).toBe('18446744073709551615');
    expect(u64Max.register.msb.power).toBe(63);
    expect(u64Max.register.lsb.power).toBe(0);
  });

  it('detects non-terminating repeating fractions such as 0.1 base 10 -> base 2 (Review Focus #3)', () => {
    const res = convertAllBases('0.1', 10, 2, 8);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.outputs[2].terminates).toBe(false);
    expect(res.outputs[2].formatted).toBe('0.00011001');
    expect(res.outputs[2].cycleNotation).toBe('0.0(0011)');
    expect(res.proof.fracMultSteps.length).toBe(8);
  });

  it('identifies MSB, LSB, positional weights, and supports interactive bit toggling', () => {
    const fracBundle = convertAllBases('25.625', 10, 2, 8);
    expect(fracBundle.ok).toBe(true);
    if (!fracBundle.ok) return;

    expect(fracBundle.register.msb.bit).toBe('1');
    expect(fracBundle.register.msb.power).toBe(4);
    expect(fracBundle.register.lsb.bit).toBe('1');
    expect(fracBundle.register.lsb.power).toBe(-3);
    expect(fracBundle.register.intLsbPower).toBe(0);

    // Flipping MSB (index 0 of '11001.101') turns 11001.101 -> 01001.101 (9.625)
    const flipped = toggleRegisterBit('11001.101', 0);
    expect(flipped).toBe('01001.101');
    const recomputed = convertAllBases(flipped, 2, 10, 8);
    expect(recomputed.ok && recomputed.outputs[10].formatted).toBe('9.625');
  });

  it('builds pedagogical step-by-step proofs and tailored shortcut techniques for every pair', () => {
    // 1. Octal <-> Hex Binary Bridge shortcut
    const octHex = convertAllBases('57.5', 8, 16, 8);
    expect(octHex.ok).toBe(true);
    if (octHex.ok) {
      expect(octHex.shortcut.kind).toBe('binary-bridge');
      expect(octHex.shortcut.sourceGroups.length).toBeGreaterThan(0);
      expect(octHex.shortcut.targetGroups?.length).toBeGreaterThan(0);
    }

    // 2. Binary <-> Hex 8-4-2-1 nibble grouping
    const binHex = convertAllBases('101111.101', 2, 16, 8);
    expect(binHex.ok).toBe(true);
    if (binHex.ok) {
      expect(binHex.shortcut.kind).toBe('bit-grouping');
      expect(binHex.shortcut.groupWidth).toBe(4);
    }

    // 3. Binary <-> Octal 4-2-1 triad grouping
    const binOct = convertAllBases('101111.101', 2, 8, 8);
    expect(binOct.ok).toBe(true);
    if (binOct.ok) {
      expect(binOct.shortcut.kind).toBe('bit-grouping');
      expect(binOct.shortcut.groupWidth).toBe(3);
    }

    // 4. Decimal -> Binary division + multiplication steps & power-of-two weight shortcut
    const decBin = convertAllBases('25.625', 10, 2, 8);
    expect(decBin.ok).toBe(true);
    if (decBin.ok) {
      expect(decBin.proof.intDivSteps.length).toBe(5);
      expect(decBin.proof.fracMultSteps.length).toBe(3);
      expect(decBin.shortcut.kind).toBe('power-weights');
    }
  });

  it('prevents false Exact status on truncated fractions, preserves fromBase input, and aligns shortcuts & cycle hits', () => {
    // Issue #1: 0.001 (Base 16 -> Base 2) needs 12 bits; at precision=8 it is truncated so terminates must be false
    const hexSmall = convertAllBases('0.001', 16, 2, 8);
    expect(hexSmall.ok).toBe(true);
    if (hexSmall.ok) {
      expect(hexSmall.outputs[2].terminates).toBe(false);
      expect(hexSmall.outputs[16].formatted).toBe('0.001');
    }

    // Issue #1: fromBase self-readout must never truncate user's own Base-2 input
    const longBin = convertAllBases('0.000000001', 2, 10, 8);
    expect(longBin.ok).toBe(true);
    if (longBin.ok) {
      expect(longBin.outputs[2].formatted).toBe('0.000000001');
      expect(longBin.outputs[10].formatted).toBe('0.001953125');
      expect(longBin.shortcut.steps.join(' ')).not.toContain('No 1 bits are active');
    }

    // Issue #2: 0.1 (Base 10 -> Base 16, precision=8) shortcut digits must match displayed 8 hex digits 19999999
    const decToHexRepeat = convertAllBases('0.1', 10, 16, 8);
    expect(decToHexRepeat.ok).toBe(true);
    if (decToHexRepeat.ok) {
      const fracShortcutDigits = decToHexRepeat.shortcut.sourceGroups
        .filter((g) => g.isFractional)
        .map((g) => g.digit)
        .join('');
      expect(fracShortcutDigits).toBe('19999999');
    }

    // Issue #2: 0.123 (Base 8 -> Base 10, precision=8) shortcut must keep exact octal digits 123
    const octToDec = convertAllBases('0.123', 8, 10, 8);
    expect(octToDec.ok).toBe(true);
    if (octToDec.ok) {
      const fracOctDigits = octToDec.shortcut.sourceGroups
        .filter((g) => g.isFractional)
        .map((g) => g.digit)
        .join('');
      expect(fracOctDigits).toBe('123');
    }

    // Issue #3: repeatedCycleHit fires on 0.1 (Base 10 -> Base 2) when remainder first repeats
    const decToBinRepeat = convertAllBases('0.1', 10, 2, 8);
    expect(decToBinRepeat.ok).toBe(true);
    if (decToBinRepeat.ok) {
      expect(decToBinRepeat.proof.fracMultSteps.some((s) => s.repeatedCycleHit)).toBe(true);
    }

    // Issue #4: >24-bit input must not claim all weights are 0
    const huge = convertAllBases('FFFFFFFFFFFFFFFF', 16, 10, 8);
    const hugeBin = convertAllBases('1111111111111111111111111', 2, 10, 8);
    expect(huge.ok && hugeBin.ok).toBe(true);
    if (hugeBin.ok) {
      expect(hugeBin.shortcut.steps.join(' ')).not.toContain('No 1 bits are active');
    }

    // Issue #5: 2^-49 in Base 2 -> Base 10 still terminates cleanly in Decimal
    const deepDyadic = convertAllBases(`0.${'0'.repeat(48)}1`, 2, 10, 8);
    expect(deepDyadic.ok).toBe(true);
    if (deepDyadic.ok) {
      expect(deepDyadic.outputs[10].terminates).toBe(true);
      expect(deepDyadic.outputs[10].formatted.endsWith('5')).toBe(true);
    }

    // Issue #6: badge text for 2 -> 8 says "8 = 2^3" (never "2 = 2^3")
    const binToOct = convertAllBases('101111', 2, 8, 8);
    expect(binToOct.ok).toBe(true);
    if (binToOct.ok) {
      expect(binToOct.shortcut.badge).toContain('8 = 2^3');
    }

    // Issue #11: register for Base 16 input 0.19A keeps all 12 fractional bits so bit toggling loses zero precision
    const hexReg = convertAllBases('0.19A', 16, 2, 8);
    expect(hexReg.ok).toBe(true);
    if (hexReg.ok) {
      expect(hexReg.register.unsignedBinary).toBe('0.00011001101');
    }
  });
});
