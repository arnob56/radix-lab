import type {
  BitWidth,
  CarryBitTrace,
  ComplementResult,
  FirstOneShortcut,
  RegisterDecodeResult,
} from './types';
import { parseRadixInput, rationalToExactDecimalString } from './radix';
import { exactPowerOfTwoDecimal } from './shortcuts';

function formatFixedPointBits(bits: string, fracBits: number): string {
  if (fracBits <= 0 || fracBits >= bits.length) return bits;
  const splitAt = bits.length - fracBits;
  return `${bits.slice(0, splitAt)}.${bits.slice(splitAt)}`;
}

function scaledToDecimalString(scaled: bigint, fracBits: number): string {
  if (scaled === 0n) return '0';
  const neg = scaled < 0n;
  const abs = neg ? -scaled : scaled;
  const den = 1n << BigInt(fracBits);
  const str = rationalToExactDecimalString(abs, den, 24);
  return neg ? `-${str}` : str;
}

function invertBits(bits: string): string {
  let out = '';
  for (let i = 0; i < bits.length; i++) {
    out += bits[i] === '1' ? '0' : '1';
  }
  return out;
}

function bitsToHex(bits: string): string {
  const paddedLen = Math.ceil(bits.length / 4) * 4;
  const padded = bits.padStart(paddedLen, '0');
  let hex = '';
  for (let i = 0; i < padded.length; i += 4) {
    hex += parseInt(padded.slice(i, i + 4), 2).toString(16).toUpperCase();
  }
  return hex;
}

export function computeComplementFromDecimal(
  raw: string,
  width: BitWidth,
  explicitFracBits?: number,
): ComplementResult {
  const parsed = parseRadixInput(raw, 10);
  const defaultFrac =
    explicitFracBits !== undefined
      ? explicitFracBits
      : parsed.ok && parsed.fracDigits.length > 0
        ? width === 4
          ? 2
          : 4
        : 0;

  const lsbPower = -defaultFrac;
  const msbPower = width - 1 - defaultFrac;
  const lsbWeightDec = exactPowerOfTwoDecimal(lsbPower);
  const msbWeightDec = `-${exactPowerOfTwoDecimal(msbPower)}`;

  const half = 1n << BigInt(width - 1);
  const twosMinScaled = -half;
  const twosMaxScaled = half - 1n;
  const onesMinScaled = -(half - 1n);
  const onesMaxScaled = half - 1n;

  const twosMinDec = scaledToDecimalString(twosMinScaled, defaultFrac);
  const twosMaxDec = scaledToDecimalString(twosMaxScaled, defaultFrac);
  const onesMinDec = scaledToDecimalString(onesMinScaled, defaultFrac);
  const onesMaxDec = scaledToDecimalString(onesMaxScaled, defaultFrac);

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
      rawInput: raw,
      width,
      fracBits: defaultFrac,
      isFixedPoint: defaultFrac > 0,
      isNegative: false,
      isZero: false,
      formattedDecimal: '',
      scaledValue: 0n,
      twosMinDec,
      twosMaxDec,
      onesMinDec,
      onesMaxDec,
      magnitudeFitsUnsigned: false,
      onesValid: false,
      twosValid: false,
      magnitudeBits: '0'.repeat(width),
      formattedMagnitudeBits: formatFixedPointBits('0'.repeat(width), defaultFrac),
      hasNegativeZeroNote: false,
      lsbWeightDec,
      msbWeightDec,
    };
  }

  const scale = 1n << BigInt(defaultFrac);
  // Exact scaled numerator: (intValue * fracDen + fracNum) * scale / fracDen
  const totalNum = (parsed.intValue * parsed.fracDen + parsed.fracNum) * scale;
  if (totalNum % parsed.fracDen !== 0n) {
    return {
      ok: false,
      error: `Fractional part does not terminate within ${defaultFrac} binary fractional bits (step size ${lsbWeightDec}). Use dyadic fractions (such as .5, .25, .125, .625) or increase fractional bits.`,
      rawInput: raw,
      width,
      fracBits: defaultFrac,
      isFixedPoint: defaultFrac > 0,
      isNegative: parsed.sign === -1,
      isZero: false,
      formattedDecimal: '',
      scaledValue: 0n,
      twosMinDec,
      twosMaxDec,
      onesMinDec,
      onesMaxDec,
      magnitudeFitsUnsigned: false,
      onesValid: false,
      twosValid: false,
      magnitudeBits: '0'.repeat(width),
      formattedMagnitudeBits: formatFixedPointBits('0'.repeat(width), defaultFrac),
      hasNegativeZeroNote: false,
      lsbWeightDec,
      msbWeightDec,
    };
  }

  const absScaled = totalNum / parsed.fracDen;
  const scaledValue = parsed.sign === -1 ? -absScaled : absScaled;
  const isNegative = scaledValue < 0n;
  const isZero = scaledValue === 0n;
  const formattedDecimal = scaledToDecimalString(scaledValue, defaultFrac);

  const maxUnsigned = (1n << BigInt(width)) - 1n;
  const magnitudeFitsUnsigned = absScaled <= maxUnsigned;
  const rawMagStr = absScaled.toString(2);
  const magnitudeBits =
    rawMagStr.length <= width ? rawMagStr.padStart(width, '0') : rawMagStr;
  const formattedMagnitudeBits = formatFixedPointBits(magnitudeBits, defaultFrac);

  const onesValid = scaledValue >= onesMinScaled && scaledValue <= onesMaxScaled;
  const twosValid = scaledValue >= twosMinScaled && scaledValue <= twosMaxScaled;

  let onesOverflowReason: string | undefined;
  if (!onesValid) {
    if (twosValid && scaledValue === twosMinScaled) {
      onesOverflowReason = `${width}-bit 1's complement spans ${onesMinDec} to +${onesMaxDec} (because ${'1'.repeat(
        width,
      )} represents -0). ${formattedDecimal} fits in 2's complement (${'1' + '0'.repeat(
        width - 1,
      )}) but overflows 1's complement by 1 LSB unit.`;
    } else {
      onesOverflowReason = `${formattedDecimal} is outside the ${width}-bit 1's complement range [${onesMinDec}, +${onesMaxDec}]. Select a wider register (16-bit or 32-bit).`;
    }
  }

  let twosOverflowReason: string | undefined;
  if (!twosValid) {
    twosOverflowReason = `${formattedDecimal} is outside the ${width}-bit 2's complement range [${twosMinDec}, +${twosMaxDec}]. Select a wider register (16-bit or 32-bit).`;
  }

  let onesBits: string | undefined;
  let formattedOnesBits: string | undefined;
  if (onesValid) {
    onesBits = isNegative ? invertBits(magnitudeBits) : magnitudeBits;
    formattedOnesBits = formatFixedPointBits(onesBits, defaultFrac);
  }

  let twosBits: string | undefined;
  let formattedTwosBits: string | undefined;
  let twosHex: string | undefined;
  let carryTrace: CarryBitTrace[] | undefined;
  let carryRowString: string | undefined;
  let shortcut: FirstOneShortcut | undefined;
  let msbSignBit: '0' | '1' | undefined;

  if (twosValid) {
    if (!isNegative) {
      twosBits = magnitudeBits;
      const lastOne = magnitudeBits.lastIndexOf('1');
      if (lastOne === -1) {
        shortcut = {
          firstOneIndexFromRight: -1,
          keptSuffix: magnitudeBits,
          flippedPrefix: '',
          explanation:
            'Value is 0: all bits are 0, so no inversion is needed (2\'s complement has a single unique zero).',
        };
      } else {
        shortcut = {
          firstOneIndexFromRight: width - 1 - lastOne,
          keptSuffix: magnitudeBits,
          flippedPrefix: '',
          explanation:
            'Value is positive (MSB sign bit = 0): both 1\'s and 2\'s complement equal the padded binary magnitude directly.',
        };
      }
    } else {
      // Negative 2's complement: invert magnitudeBits + 1 at LSB
      const inverted = invertBits(magnitudeBits);
      const traceRev: CarryBitTrace[] = [];
      let carry: 0 | 1 = 0;
      const resChars: ('0' | '1')[] = [];
      const carryChars: ('0' | '1')[] = [];

      for (let i = width - 1; i >= 0; i--) {
        const addBit: '0' | '1' = i === width - 1 ? '1' : '0';
        const carryIn: '0' | '1' = carry === 1 ? '1' : '0';
        const oBit = inverted[i] as '0' | '1';
        const sum: number = (oBit === '1' ? 1 : 0) + (addBit === '1' ? 1 : 0) + carry;
        const rBit: '0' | '1' = sum % 2 === 1 ? '1' : '0';
        const cOut: '0' | '1' = sum >= 2 ? '1' : '0';
        carry = sum >= 2 ? 1 : 0;

        resChars.unshift(rBit);
        carryChars.unshift(carryIn);
        traceRev.unshift({
          bitIndex: width - 1 - i,
          power: width - 1 - i - defaultFrac,
          onesBit: oBit,
          addBit,
          carryIn,
          resultBit: rBit,
          carryOut: cOut,
        });
      }

      twosBits = resChars.join('');
      carryTrace = traceRev;
      carryRowString = carryChars.join('');

      const lastOne = magnitudeBits.lastIndexOf('1');
      const idxFromRight = lastOne === -1 ? -1 : width - 1 - lastOne;
      const keptSuffix = lastOne === -1 ? magnitudeBits : magnitudeBits.slice(lastOne);
      const flippedPrefix = lastOne <= 0 ? '' : invertBits(magnitudeBits.slice(0, lastOne));

      shortcut = {
        firstOneIndexFromRight: idxFromRight,
        keptSuffix,
        flippedPrefix,
        explanation:
          lastOne === 0
            ? `Scan |${formattedDecimal}| (${formattedMagnitudeBits}) from LSB right-to-left: the first '1' is already at the MSB, so keep '${keptSuffix}' unchanged.`
            : `Scan |${formattedDecimal}| (${formattedMagnitudeBits}) from LSB right-to-left: keep '${keptSuffix}' up to and including the first '1' (bit position ${idxFromRight}), then flip every remaining bit on the left ('${magnitudeBits.slice(
                0,
                lastOne,
              )}' -> '${flippedPrefix}').`,
      };
    }

    formattedTwosBits = formatFixedPointBits(twosBits, defaultFrac);
    twosHex = bitsToHex(twosBits);
    msbSignBit = twosBits[0] as '0' | '1';
  }

  return {
    ok: true,
    rawInput: raw,
    width,
    fracBits: defaultFrac,
    isFixedPoint: defaultFrac > 0,
    isNegative,
    isZero,
    formattedDecimal,
    scaledValue,
    twosMinDec,
    twosMaxDec,
    onesMinDec,
    onesMaxDec,
    magnitudeFitsUnsigned,
    onesValid,
    onesOverflowReason,
    twosValid,
    twosOverflowReason,
    magnitudeBits,
    formattedMagnitudeBits,
    onesBits,
    formattedOnesBits,
    hasNegativeZeroNote: isZero,
    twosBits,
    formattedTwosBits,
    twosHex,
    carryTrace,
    carryRowString,
    shortcut,
    msbSignBit,
    msbWeightDec,
    lsbWeightDec,
  };
}

export function decodeBinaryRegister(
  rawBits: string,
  targetWidth?: BitWidth,
  fracBits = 0,
): RegisterDecodeResult {
  const stripped = rawBits.trim().replace(/[\s_.]/g, '');
  if (stripped.length === 0) {
    return {
      ok: false,
      error: 'Enter a binary register pattern containing 0 and 1 bits.',
      cleanedBits: '',
      formattedBits: '',
      width: 0,
      fracBits,
      msb: '0',
      lsb: '0',
      unsignedDec: '0',
      onesComplementDec: '0',
      isOnesNegativeZero: false,
      twosComplementDec: '0',
      twosExpansionFormula: '',
    };
  }

  for (let i = 0; i < stripped.length; i++) {
    if (stripped[i] !== '0' && stripped[i] !== '1') {
      return {
        ok: false,
        error: `Invalid bit '${stripped[i]}' at position ${i + 1}. Only '0' and '1' are allowed.`,
        cleanedBits: '',
        formattedBits: '',
        width: 0,
        fracBits,
        msb: '0',
        lsb: '0',
        unsignedDec: '0',
        onesComplementDec: '0',
        isOnesNegativeZero: false,
        twosComplementDec: '0',
        twosExpansionFormula: '',
      };
    }
  }

  const cleanedBits =
    targetWidth && stripped.length < targetWidth
      ? stripped.padStart(targetWidth, '0')
      : stripped;
  const n = cleanedBits.length;
  const msb = cleanedBits[0] as '0' | '1';
  const lsb = cleanedBits[n - 1] as '0' | '1';

  let unsignedScaled = 0n;
  for (const b of cleanedBits) {
    unsignedScaled = (unsignedScaled << 1n) + (b === '1' ? 1n : 0n);
  }

  const unsignedDec = scaledToDecimalString(unsignedScaled, fracBits);

  // 1's complement interpretation
  const allOnes = (1n << BigInt(n)) - 1n;
  let onesComplementDec: string;
  let isOnesNegativeZero = false;
  if (msb === '0') {
    onesComplementDec = unsignedDec;
  } else if (unsignedScaled === allOnes) {
    isOnesNegativeZero = true;
    onesComplementDec = '-0';
  } else {
    const invMag = allOnes - unsignedScaled;
    onesComplementDec = scaledToDecimalString(-invMag, fracBits);
  }

  // 2's complement interpretation: -MSB * 2^(n-1) + lower bits
  const signWeight = 1n << BigInt(n - 1);
  const twosScaled = msb === '1' ? unsignedScaled - (1n << BigInt(n)) : unsignedScaled;
  const twosComplementDec = scaledToDecimalString(twosScaled, fracBits);

  const lowerScaled = msb === '1' ? unsignedScaled - signWeight : unsignedScaled;
  const msbDec = scaledToDecimalString(msb === '1' ? -signWeight : 0n, fracBits);
  const lowerDec = scaledToDecimalString(lowerScaled, fracBits);
  const twosExpansionFormula =
    msb === '1'
      ? `${msbDec} (MSB sign weight) + ${lowerDec} (remaining bits) = ${twosComplementDec}`
      : `0 (MSB sign bit = 0) + ${lowerDec} = ${twosComplementDec}`;

  return {
    ok: true,
    cleanedBits,
    formattedBits: formatFixedPointBits(cleanedBits, fracBits),
    width: n,
    fracBits,
    msb,
    lsb,
    unsignedDec,
    onesComplementDec,
    isOnesNegativeZero,
    twosComplementDec,
    twosExpansionFormula,
  };
}

export function autoSelectComplementRegister(
  rawDecimal: string,
  currentWidth: BitWidth,
  currentFracBits: number,
): { bitWidth: BitWidth; fracBits: number } {
  const currentCheck = computeComplementFromDecimal(rawDecimal, currentWidth, currentFracBits);
  if (currentCheck.ok && currentCheck.twosValid) {
    return { bitWidth: currentWidth, fracBits: currentFracBits };
  }

  const candidateWidths: BitWidth[] = [8, 16, 32];
  for (const w of candidateWidths) {
    if (w < currentWidth) continue;
    const allowedFrac = w === 8 ? [0, 2, 4] : [0, 2, 4, 8];
    for (const f of allowedFrac) {
      const check = computeComplementFromDecimal(rawDecimal, w, f);
      if (check.ok && check.twosValid) {
        return { bitWidth: w, fracBits: f };
      }
    }
  }

  const hasDot = rawDecimal.includes('.');
  return {
    bitWidth: 32,
    fracBits: hasDot ? 8 : 0,
  };
}
