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
});
