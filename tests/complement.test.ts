import { describe, it, expect } from 'vitest';
import {
  autoSelectComplementRegister,
  computeComplementFromDecimal,
  decodeBinaryRegister,
} from '../src/engine/complement';

describe("1's Complement & 2's Complement Engine (Integer + Fixed-Point + First-1 Shortcut)", () => {
  it('computes 8-bit 1s and 2s complement for -42 with carry trace and first-1 shortcut', () => {
    const res = computeComplementFromDecimal('-42', 8);
    expect(res.ok).toBe(true);
    expect(res.onesValid).toBe(true);
    expect(res.twosValid).toBe(true);
    expect(res.magnitudeBits).toBe('00101010');
    expect(res.onesBits).toBe('11010101');
    expect(res.twosBits).toBe('11010110');
    expect(res.twosHex).toBe('D6');
    expect(res.msbSignBit).toBe('1');
    expect(res.msbWeightDec).toBe('-128');

    // First-1 shortcut from right on magnitude '00101010':
    // rightmost 1 is at index 1 from right (suffix '10' kept, prefix '001010' flipped -> '110101')
    expect(res.shortcut?.firstOneIndexFromRight).toBe(1);
    expect(res.shortcut?.keptSuffix).toBe('10');
    expect(res.shortcut?.flippedPrefix).toBe('110101');
    expect(`${res.shortcut?.flippedPrefix}${res.shortcut?.keptSuffix}`).toBe('11010110');
  });

  it('computes positive numbers identically across magnitude, 1s, and 2s complement', () => {
    const res = computeComplementFromDecimal('19', 8);
    expect(res.ok).toBe(true);
    expect(res.magnitudeBits).toBe('00010011');
    expect(res.onesBits).toBe('00010011');
    expect(res.twosBits).toBe('00010011');
    expect(res.msbSignBit).toBe('0');
  });

  it('handles fixed-point fractional complements such as -5.25 in 8-bit Q4.4', () => {
    const res = computeComplementFromDecimal('-5.25', 8, 4);
    expect(res.ok).toBe(true);
    expect(res.isFixedPoint).toBe(true);
    // 5.25 = 0101.0100 -> 1s: 1010.1011 -> 2s: 1010.1100
    expect(res.formattedMagnitudeBits).toBe('0101.0100');
    expect(res.formattedOnesBits).toBe('1010.1011');
    expect(res.formattedTwosBits).toBe('1010.1100');
  });

  it('handles asymmetric 2s complement minimum -128 in 8-bit while flagging 1s overflow (Review Focus #4)', () => {
    const res = computeComplementFromDecimal('-128', 8);
    expect(res.ok).toBe(true);
    expect(res.twosValid).toBe(true);
    expect(res.twosBits).toBe('10000000');
    expect(res.onesValid).toBe(false);
    expect(res.onesOverflowReason).toContain('-127');

    // +128 overflows both 1s and 2s complement in 8-bit
    const posOverflow = computeComplementFromDecimal('128', 8);
    expect(posOverflow.ok).toBe(true);
    expect(posOverflow.onesValid).toBe(false);
    expect(posOverflow.twosValid).toBe(false);
  });

  it('handles 0 without out-of-bounds index in first-1 shortcut and notes +/-0 in 1s complement (Review Focus #5)', () => {
    const res = computeComplementFromDecimal('0', 8);
    expect(res.ok).toBe(true);
    expect(res.twosBits).toBe('00000000');
    expect(res.onesBits).toBe('00000000');
    expect(res.hasNegativeZeroNote).toBe(true);
    expect(res.shortcut?.firstOneIndexFromRight).toBe(-1);
    expect(res.shortcut?.keptSuffix).toBe('00000000');
    expect(res.shortcut?.flippedPrefix).toBe('');
  });

  it('decodes raw binary patterns into Unsigned, 1s Complement, and 2s Complement simultaneously', () => {
    const decoded = decodeBinaryRegister('11010110', 8, 0);
    expect(decoded.ok).toBe(true);
    expect(decoded.unsignedDec).toBe('214');
    expect(decoded.onesComplementDec).toBe('-41');
    expect(decoded.twosComplementDec).toBe('-42');

    const negZero = decodeBinaryRegister('11111111', 8, 0);
    expect(negZero.ok).toBe(true);
    expect(negZero.isOnesNegativeZero).toBe(true);
    expect(negZero.onesComplementDec).toBe('-0');
    expect(negZero.twosComplementDec).toBe('-1');
  });

  it('auto-selects a valid register width and fractional bit count when bridging negative values like -25.625', () => {
    const picked = autoSelectComplementRegister('-25.625', 8, 0);
    expect(picked.bitWidth).toBe(16);
    expect(picked.fracBits).toBe(4);
    const verified = computeComplementFromDecimal('-25.625', picked.bitWidth, picked.fracBits);
    expect(verified.ok && verified.twosValid).toBe(true);
  });
});
