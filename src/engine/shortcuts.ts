import type {
  Base,
  BaseOutput,
  BitGroupBlock,
  PowerWeightItem,
  ShortcutDerivation,
  ValidParsedRadix,
} from './types';

const DIGITS = '0123456789ABCDEF';

function digitToFixedBits(digitChar: string, width: 3 | 4): string {
  const val = DIGITS.indexOf(digitChar.toUpperCase());
  return val.toString(2).padStart(width, '0');
}

function buildBitGroups(
  intBitsRaw: string,
  fracBitsRaw: string,
  width: 3 | 4,
): BitGroupBlock[] {
  const weights = width === 3 ? [4, 2, 1] : [8, 4, 2, 1];
  const weightsLabel = width === 3 ? '4-2-1' : '8-4-2-1';
  const groups: BitGroupBlock[] = [];

  const cleanInt = intBitsRaw.replace(/^0+(?=\d)/, '') || '0';
  const intRem = cleanInt.length % width;
  const intPad = intRem === 0 ? 0 : width - intRem;
  const paddedInt = '0'.repeat(intPad) + cleanInt;

  for (let i = 0; i < paddedInt.length; i += width) {
    const chunk = paddedInt.slice(i, i + width);
    let val = 0;
    const active: number[] = [];
    for (let j = 0; j < width; j++) {
      if (chunk[j] === '1') {
        val += weights[j];
        active.push(weights[j]);
      }
    }
    groups.push({
      bits: chunk,
      paddedCount: i === 0 ? intPad : 0,
      paddingSide: i === 0 && intPad > 0 ? 'left' : 'none',
      weightsLabel,
      activeWeightsSum: active.length > 0 ? active.join(' + ') + ` = ${val}` : '0',
      digit: DIGITS[val],
      isFractional: false,
    });
  }

  if (fracBitsRaw.length > 0) {
    const fracRem = fracBitsRaw.length % width;
    const fracPad = fracRem === 0 ? 0 : width - fracRem;
    const paddedFrac = fracBitsRaw + '0'.repeat(fracPad);

    for (let i = 0; i < paddedFrac.length; i += width) {
      const chunk = paddedFrac.slice(i, i + width);
      let val = 0;
      const active: number[] = [];
      for (let j = 0; j < width; j++) {
        if (chunk[j] === '1') {
          val += weights[j];
          active.push(weights[j]);
        }
      }
      const isLast = i + width === paddedFrac.length;
      groups.push({
        bits: chunk,
        paddedCount: isLast ? fracPad : 0,
        paddingSide: isLast && fracPad > 0 ? 'right' : 'none',
        weightsLabel,
        activeWeightsSum: active.length > 0 ? active.join(' + ') + ` = ${val}` : '0',
        digit: DIGITS[val],
        isFractional: true,
      });
    }
  }

  return groups;
}

export function exactPowerOfTwoDecimal(power: number): string {
  if (power >= 0) {
    return (1n << BigInt(power)).toString(10);
  }
  const k = -power;
  const num = 5n ** BigInt(k);
  const raw = num.toString(10).padStart(k, '0');
  return `0.${raw}`;
}

export function buildShortcutDerivation(
  parsed: ValidParsedRadix,
  fromBase: Base,
  toBase: Base,
  convertedTarget: BaseOutput,
  binaryOutput: BaseOutput,
): ShortcutDerivation {
  if (fromBase === toBase) {
    return {
      kind: 'identity',
      title: `Base ${fromBase} Canonical Normalization`,
      badge: 'Direct Place-Value Check',
      whyFaster: 'Source and target bases are identical, so only leading integer zeros and trailing fractional zeros are normalized.',
      steps: [
        `Strip redundant leading zeros from the integer part (${parsed.rawIntDigits || '0'} -> ${convertedTarget.intStr}).`,
        parsed.hasRadixPoint
          ? `Normalize fractional digits (${parsed.rawFracDigits || '0'} -> ${convertedTarget.fracStr || 'none'}).`
          : 'No fractional part present.',
      ],
      sourceGroups: [],
    };
  }

  // Case 1: Binary <-> Octal (3-bit 4-2-1 grouping) or Binary <-> Hex (4-bit 8-4-2-1 grouping)
  if (
    (fromBase === 2 && (toBase === 8 || toBase === 16)) ||
    ((fromBase === 8 || fromBase === 16) && toBase === 2)
  ) {
    const partnerBase = fromBase === 2 ? toBase : fromBase;
    const width: 3 | 4 = partnerBase === 8 ? 3 : 4;
    const codeLabel = width === 3 ? '4-2-1 Triad' : '8-4-2-1 Nibble';

    let intBits = parsed.base === 2 ? parsed.intDigits : binaryOutput.intStr;
    let fracBits =
      parsed.base === 2
        ? convertedTarget.terminates
          ? parsed.fracDigits
          : parsed.fracDigits.slice(0, width * convertedTarget.fracStr.length)
        : binaryOutput.fracStr;

    if (fromBase !== 2) {
      intBits = parsed.intDigits
        .split('')
        .map((d) => digitToFixedBits(d, width))
        .join('');
      fracBits = parsed.fracDigits
        .split('')
        .map((d) => digitToFixedBits(d, width))
        .join('');
    }

    const groups = buildBitGroups(intBits, fracBits, width);
    const steps =
      fromBase === 2
        ? [
            `Because ${partnerBase} = 2^${width}, every Base-${partnerBase} digit maps to exactly ${width} binary bits.`,
            `Group integer bits in blocks of ${width} moving LEFT from the radix point (pad left with 0s if needed).`,
            fracBits.length > 0
              ? `Group fractional bits in blocks of ${width} moving RIGHT from the radix point (pad right with 0s if needed).`
              : 'No fractional bits to group.',
            `Add the ${width === 3 ? '4-2-1' : '8-4-2-1'} weights inside each block to read the Base-${partnerBase} digits directly — zero division required.`,
          ]
        : [
            `Because ${fromBase} = 2^${width}, expand each Base-${fromBase} digit independently into its ${width}-bit ${width === 3 ? '4-2-1' : '8-4-2-1'} binary pattern.`,
            'Keep the radix point in the exact same position between integer and fractional blocks.',
            'Trim outer leading integer zeros and trailing fractional zeros for the clean binary result.',
          ];

    return {
      kind: 'bit-grouping',
      title: `${codeLabel} Grouping Shortcut`,
      badge: `${partnerBase} = 2^${width} -> Direct ${width}-Bit Map`,
      whyFaster: `Bypasses Base-10 conversion completely because Base ${partnerBase} is a power of 2 (2^${width}).`,
      steps,
      groupWidth: width,
      sourceGroups: groups,
    };
  }

  // Case 2: Octal <-> Hexadecimal via Binary Bridge
  if ((fromBase === 8 && toBase === 16) || (fromBase === 16 && toBase === 8)) {
    const srcWidth: 3 | 4 = fromBase === 8 ? 3 : 4;
    const dstWidth: 3 | 4 = toBase === 8 ? 3 : 4;

    const expandedIntBits = parsed.intDigits
      .split('')
      .map((d) => digitToFixedBits(d, srcWidth))
      .join('');
    const expandedFracBits = parsed.fracDigits
      .split('')
      .map((d) => digitToFixedBits(d, srcWidth))
      .join('');

    const sourceGroups: BitGroupBlock[] = [
      ...parsed.intDigits.split('').map((d) => ({
        bits: digitToFixedBits(d, srcWidth),
        paddedCount: 0,
        paddingSide: 'none' as const,
        weightsLabel: srcWidth === 3 ? '4-2-1' : '8-4-2-1',
        activeWeightsSum: `${d} (Base ${fromBase})`,
        digit: d,
        isFractional: false,
      })),
      ...parsed.fracDigits.split('').map((d) => ({
        bits: digitToFixedBits(d, srcWidth),
        paddedCount: 0,
        paddingSide: 'none' as const,
        weightsLabel: srcWidth === 3 ? '4-2-1' : '8-4-2-1',
        activeWeightsSum: `.${d} (Base ${fromBase})`,
        digit: d,
        isFractional: true,
      })),
    ];

    const targetGroups = buildBitGroups(expandedIntBits, expandedFracBits, dstWidth);

    return {
      kind: 'binary-bridge',
      title: 'Binary Bridge Regrouping Shortcut',
      badge: `${srcWidth}-Bit -> Binary Stream -> ${dstWidth}-Bit`,
      whyFaster:
        'Converting Octal <-> Hex through Decimal requires large power multiplications and long division. Bridging via Binary takes only 3-bit and 4-bit mental lookups.',
      steps: [
        `Step A: Expand each Base-${fromBase} digit into its ${srcWidth}-bit binary group (${srcWidth === 3 ? '4-2-1' : '8-4-2-1'}).`,
        `Step B: Join the bits around the radix point, then re-slice outward from the radix point into ${dstWidth}-bit groups (left for integer, right for fraction).`,
        `Step C: Read each ${dstWidth}-bit group using ${dstWidth === 3 ? '4-2-1' : '8-4-2-1'} weights to get Base-${toBase} immediately.`,
      ],
      groupWidth: dstWidth,
      sourceGroups,
      targetGroups,
    };
  }

  // Case 3: Binary <-> Decimal via Direct Power-of-Two Weight Table
  if ((fromBase === 2 && toBase === 10) || (fromBase === 10 && toBase === 2)) {
    const intBits = fromBase === 2 ? parsed.intDigits : binaryOutput.intStr;
    const fracBits = fromBase === 2 ? parsed.fracDigits : binaryOutput.fracStr;
    const totalLen = intBits.length + fracBits.length;
    const totalActiveOnes = (intBits + fracBits).split('').filter((c) => c === '1').length;
    const powerWeights: PowerWeightItem[] = [];

    if (totalLen <= 24) {
      for (let i = 0; i < intBits.length; i++) {
        const p = intBits.length - 1 - i;
        powerWeights.push({
          power: p,
          bit: intBits[i] as '0' | '1',
          weightStr: exactPowerOfTwoDecimal(p),
        });
      }
      for (let j = 0; j < fracBits.length; j++) {
        const p = -(j + 1);
        powerWeights.push({
          power: p,
          bit: fracBits[j] as '0' | '1',
          weightStr: exactPowerOfTwoDecimal(p),
        });
      }
    }

    const activeWeights = powerWeights.filter((w) => w.bit === '1').map((w) => w.weightStr);
    const activeSummary =
      activeWeights.length > 0
        ? `${activeWeights.join(' + ')}${fromBase === 10 && !binaryOutput.terminates ? ' + ...' : ''}`
        : totalActiveOnes > 0
          ? `${totalActiveOnes} active 1-bit weights summed across ${totalLen} bit positions (see Stage 1 positional table for full breakdown)`
          : '';

    return {
      kind: 'power-weights',
      title: 'Direct Power-of-Two Weight Subtraction / Sum',
      badge: '128 · 64 · 32 · 16 · 8 · 4 · 2 · 1 · .5 · .25',
      whyFaster:
        fromBase === 10
          ? 'For everyday numbers, greedily subtracting the largest powers of 2 that fit (e.g. 16 + 8 + 1 + 0.5 + 0.125 = 25.625) avoids writing a full division table.'
          : 'Write powers of 2 under each bit and add only the columns where the bit equals 1 — ignore every 0 bit.',
      steps:
        fromBase === 10
          ? [
              'List descending powers of 2 up to your number (... 64, 32, 16, 8, 4, 2, 1, 0.5, 0.25, 0.125).',
              'Mark 1 under the largest power that fits, subtract it, and repeat with the remainder.',
              activeSummary ? `Active weights used: ${activeSummary}.` : 'All weights are 0.',
            ]
          : [
              'Label integer bits right-to-left with 1, 2, 4, 8, 16, 32... and fractional bits left-to-right with 0.5, 0.25, 0.125...',
              'Cross out every column holding a 0.',
              activeSummary
                ? `Sum only the active 1-bit weights: ${activeSummary}.`
                : 'No 1 bits are active; total is 0.',
            ],
      sourceGroups: [],
      powerWeights,
    };
  }

  // Case 4: Octal <-> Decimal or Hex <-> Decimal (Horner's Method + Binary-Chunk Hybrid)
  const nonDecBase: 8 | 16 = fromBase === 10 ? (toBase as 8 | 16) : (fromBase as 8 | 16);
  const hornerSteps: string[] = [];

  if (fromBase !== 10 && parsed.intDigits.length > 1) {
    let acc = BigInt(DIGITS.indexOf(parsed.intDigits[0]));
    for (let i = 1; i < parsed.intDigits.length; i++) {
      const d = DIGITS.indexOf(parsed.intDigits[i]);
      const next = acc * BigInt(fromBase) + BigInt(d);
      hornerSteps.push(`${acc.toString()} x ${fromBase} + ${d} (${parsed.intDigits[i]}) = ${next.toString()}`);
      acc = next;
    }
  }

  const nonDecWidth: 3 | 4 = nonDecBase === 16 ? 4 : 3;
  const nonDecIntDigits = fromBase !== 10 ? parsed.intDigits : convertedTarget.intStr;
  const nonDecFracDigits = fromBase !== 10 ? parsed.fracDigits : convertedTarget.fracStr;
  const nonDecIntBits = nonDecIntDigits
    .split('')
    .map((d) => digitToFixedBits(d, nonDecWidth))
    .join('');
  const nonDecFracBits = nonDecFracDigits
    .split('')
    .map((d) => digitToFixedBits(d, nonDecWidth))
    .join('');

  return {
    kind: 'horner-nested',
    title:
      fromBase !== 10
        ? `Horner's Nested Multiply-Add & Binary-Chunk Trick`
        : `Binary-Chunk Shortcut (Decimal -> Binary -> Base ${nonDecBase})`,
    badge: nonDecBase === 16 ? 'Nibble Bridge / Horner' : 'Triad Bridge / Horner',
    whyFaster:
      fromBase !== 10
        ? `Horner's scheme evaluates left-to-right using only x${fromBase} and addition — you never have to memorize large exponents like ${fromBase}^4 or ${fromBase}^5.`
        : `Instead of dividing by ${nonDecBase} with large remainders, decompose into powers of 2 first and group by ${nonDecBase === 16 ? '4 (8-4-2-1)' : '3 (4-2-1)'} bits.`,
    steps:
      fromBase !== 10
        ? [
            `Start with the leftmost integer digit (${parsed.intDigits[0]}).`,
            `Repeatedly multiply the running total by ${fromBase} and add the next digit to the right.`,
            parsed.fracDigits.length > 0
              ? `For fractional digits (.${parsed.fracDigits}), expand to ${nonDecBase === 16 ? '4-bit nibbles' : '3-bit triads'} and sum powers of 2 (0.5, 0.25, 0.125...).`
              : `Alternatively, expand each digit to ${nonDecBase === 16 ? '4 bits' : '3 bits'} and sum powers of 2.`,
          ]
        : [
            'Convert the Decimal number quickly into Binary using power-of-two weights (64, 32, 16, 8, 4, 2, 1, .5, .25, .125).',
            `Group the resulting binary bits around the radix point into blocks of ${nonDecBase === 16 ? '4 (8-4-2-1 nibbles)' : '3 (4-2-1 triads)'}.`,
            `Read off the Base-${nonDecBase} digits (${convertedTarget.formatted}) without doing long division by ${nonDecBase}.`,
          ],
    sourceGroups: buildBitGroups(nonDecIntBits, nonDecFracBits, nonDecWidth),
    hornerSteps,
  };
}
