import type {
  Base,
  BaseOutput,
  BitCellDescriptor,
  BitRegisterModel,
  ConversionBundle,
  FormalProof,
  FracMultiplicationStep,
  IntDivisionStep,
  ParsedRadixResult,
  PositionalTerm,
  ValidParsedRadix,
} from './types';
import { buildShortcutDerivation, exactPowerOfTwoDecimal } from './shortcuts';

const DIGITS = '0123456789ABCDEF';

const BASE_NAMES: Record<Base, string> = {
  2: 'Binary',
  8: 'Octal',
  10: 'Decimal',
  16: 'Hexadecimal',
};

const VALID_CHARSET_LABEL: Record<Base, string> = {
  2: '0 or 1',
  8: '0 through 7',
  10: '0 through 9',
  16: '0 through 9 and A through F',
};

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

/**
 * Because bases 2, 8, 10, and 16 only contain prime factors 2 and 5,
 * ANY finite rational fraction num/den from any of those bases has an
 * exact finite Decimal representation!
 */
export function rationalToExactDecimalString(num: bigint, den: bigint, maxDigits = 32): string {
  if (num === 0n) return '0';
  const intPart = num / den;
  let rem = num % den;
  if (rem === 0n) return intPart.toString(10);

  const digits: string[] = [];
  let count = 0;
  while (rem !== 0n && count < maxDigits) {
    rem *= 10n;
    const q = rem / den;
    digits.push(q.toString(10));
    rem = rem % den;
    count++;
  }
  return `${intPart.toString(10)}.${digits.join('')}`;
}

export function parseRadixInput(raw: string, base: Base): ParsedRadixResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      error: `Enter a ${BASE_NAMES[base]} (Base ${base}) value using digits ${VALID_CHARSET_LABEL[base]}.`,
    };
  }

  let cursor = 0;
  let sign: 1 | -1 = 1;
  if (trimmed[0] === '-' || trimmed[0] === '+') {
    if (trimmed[0] === '-') sign = -1;
    cursor = 1;
  }

  if (cursor >= trimmed.length) {
    return {
      ok: false,
      error: `Enter at least one digit after '${trimmed[0]}'.`,
    };
  }

  let seenDot = false;
  let rawIntDigits = '';
  let rawFracDigits = '';

  for (let i = cursor; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '.') {
      if (seenDot) {
        return {
          ok: false,
          error: `Multiple radix points ('.') found at position ${i + 1}. Use at most one radix point.`,
          invalidChar: '.',
          invalidIndex: i,
        };
      }
      seenDot = true;
      continue;
    }

    const upper = ch.toUpperCase();
    const val = DIGITS.indexOf(upper);
    if (val === -1 || val >= base) {
      return {
        ok: false,
        error: `Invalid character '${ch}' at position ${i + 1} for ${BASE_NAMES[base]} (Base ${base}). Allowed digits: ${VALID_CHARSET_LABEL[base]}.`,
        invalidChar: ch,
        invalidIndex: i,
      };
    }

    if (seenDot) {
      rawFracDigits += upper;
    } else {
      rawIntDigits += upper;
    }
  }

  if (rawIntDigits.length === 0 && rawFracDigits.length === 0) {
    return {
      ok: false,
      error: 'Enter at least one digit around the radix point (for example 0.625 or 12.0).',
    };
  }

  const intDigits = (rawIntDigits || '0').replace(/^0+(?=[0-9A-F])/, '');
  const fracDigits = rawFracDigits.replace(/0+$/, '');

  const bigBase = BigInt(base);
  let intValue = 0n;
  for (const ch of intDigits) {
    intValue = intValue * bigBase + BigInt(DIGITS.indexOf(ch));
  }

  let fracNum = 0n;
  let fracDen = 1n;
  if (fracDigits.length > 0) {
    for (const ch of fracDigits) {
      fracNum = fracNum * bigBase + BigInt(DIGITS.indexOf(ch));
      fracDen *= bigBase;
    }
    const g = gcd(fracNum, fracDen);
    fracNum /= g;
    fracDen /= g;
  }

  const isZero = intValue === 0n && fracNum === 0n;
  const effectiveSign: 1 | -1 = isZero ? 1 : sign;

  return {
    ok: true,
    raw,
    trimmed,
    base,
    sign: effectiveSign,
    rawIntDigits: rawIntDigits || '0',
    rawFracDigits,
    intDigits,
    fracDigits,
    hasRadixPoint: seenDot,
    intValue,
    fracNum,
    fracDen,
    isZero,
  };
}

function convertIntegerToBase(
  intValue: bigint,
  targetBase: Base,
): { intStr: string; steps: IntDivisionStep[] } {
  if (intValue === 0n) {
    return {
      intStr: '0',
      steps: [
        {
          stepNumber: 1,
          dividend: '0',
          divisor: targetBase,
          quotient: '0',
          remainderDec: 0,
          remainderDigit: '0',
          roleNote: 'MSB (last remainder)',
        },
      ],
    };
  }

  const b = BigInt(targetBase);
  const remainders: string[] = [];
  const steps: IntDivisionStep[] = [];
  let current = intValue;
  let stepNum = 1;

  while (current > 0n) {
    const q = current / b;
    const r = Number(current % b);
    const digit = DIGITS[r];
    remainders.push(digit);
    steps.push({
      stepNumber: stepNum++,
      dividend: current.toString(10),
      divisor: targetBase,
      quotient: q.toString(10),
      remainderDec: r,
      remainderDigit: digit,
    });
    current = q;
  }

  if (steps.length > 0) {
    steps[0].roleNote = 'LSB (first remainder)';
    steps[steps.length - 1].roleNote = 'MSB (last remainder)';
  }

  return {
    intStr: remainders.reverse().join(''),
    steps,
  };
}

function convertFractionToBase(
  fracNum: bigint,
  fracDen: bigint,
  targetBase: Base,
  maxFracDigits: number,
): {
  fracStr: string;
  terminates: boolean;
  cycleNotation?: string;
  cycleDigits?: string;
  steps: FracMultiplicationStep[];
} {
  if (fracNum === 0n) {
    return {
      fracStr: '',
      terminates: true,
      steps: [],
    };
  }

  // For Base 10 target, every Base 2/8/10/16 finite fraction terminates!
  // Allow enough precision in Base 10 when exact termination fits within 24 digits, or respect maxFracDigits for repeating targets.
  const b = BigInt(targetBase);
  const searchLimit = targetBase === 10 ? Math.max(maxFracDigits, 256) : Math.max(maxFracDigits, 48);
  const allDigits: string[] = [];
  const steps: FracMultiplicationStep[] = [];
  const seenRemainders = new Map<bigint, number>();

  let rem = fracNum;
  let terminates = false;
  let cycleStart: number | null = null;
  let cycleEnd: number | null = null;
  let markedCycleStep = false;

  for (let i = 0; i < searchLimit; i++) {
    if (rem === 0n) {
      terminates = true;
      break;
    }

    if (cycleStart === null && seenRemainders.has(rem)) {
      cycleStart = seenRemainders.get(rem)!;
      cycleEnd = i;
      if (i >= maxFracDigits) break;
    } else if (cycleStart === null) {
      seenRemainders.set(rem, i);
    }

    const inputDec = rationalToExactDecimalString(rem, fracDen, 24);
    const prodNum = rem * b;
    const carryBig = prodNum / fracDen;
    const carryDec = Number(carryBig);
    const carryDigit = DIGITS[carryDec];
    const nextRem = prodNum % fracDen;
    const productDec = rationalToExactDecimalString(prodNum, fracDen, 24);
    const nextRemDec = rationalToExactDecimalString(nextRem, fracDen, 24);

    allDigits.push(carryDigit);

    const closesCycleHere =
      !markedCycleStep && nextRem !== 0n && seenRemainders.has(nextRem);
    if (closesCycleHere) {
      markedCycleStep = true;
    }

    if (i < maxFracDigits) {
      steps.push({
        stepNumber: i + 1,
        inputFractionDec: inputDec,
        multiplier: targetBase,
        productDec,
        carryDec,
        carryDigit,
        remainderFractionDec: nextRemDec,
        repeatedCycleHit: closesCycleHere,
      });
    }

    rem = nextRem;
    if (rem === 0n) {
      terminates = true;
      break;
    }
    if (cycleStart !== null && i + 1 >= maxFracDigits) {
      break;
    }
  }

  // For Base 10 exact decimal display, keep exact digits if it terminated within searchLimit
  const displayLimit = targetBase === 10 && terminates ? allDigits.length : maxFracDigits;
  const fracStr = allDigits.slice(0, displayLimit).join('');
  const exactWithinDisplay = terminates && allDigits.length <= displayLimit;

  let cycleNotation: string | undefined;
  let cycleDigits: string | undefined;
  if (!terminates && cycleStart !== null && cycleEnd !== null) {
    const prefix = allDigits.slice(0, cycleStart).join('');
    cycleDigits = allDigits.slice(cycleStart, cycleEnd).join('');
    cycleNotation = `${prefix}(${cycleDigits})`;
  }

  return {
    fracStr,
    terminates: exactWithinDisplay,
    cycleNotation,
    cycleDigits,
    steps,
  };
}

function buildPositionalTerms(parsed: ValidParsedRadix): PositionalTerm[] {
  const terms: PositionalTerm[] = [];
  const intStr = parsed.rawIntDigits || '0';
  const fracStr = parsed.rawFracDigits;

  for (let i = 0; i < intStr.length; i++) {
    const ch = intStr[i];
    const dVal = DIGITS.indexOf(ch);
    const power = intStr.length - 1 - i;
    const weightBig = BigInt(parsed.base) ** BigInt(power);
    const termBig = BigInt(dVal) * weightBig;
    terms.push({
      digitChar: ch,
      digitValue: dVal,
      base: parsed.base,
      power,
      weightDecimal: weightBig.toString(10),
      termDecimal: termBig.toString(10),
    });
  }

  for (let j = 0; j < fracStr.length; j++) {
    const ch = fracStr[j];
    const dVal = DIGITS.indexOf(ch);
    const power = -(j + 1);
    const den = BigInt(parsed.base) ** BigInt(j + 1);
    const weightDecimal = rationalToExactDecimalString(1n, den, 24);
    const termDecimal = rationalToExactDecimalString(BigInt(dVal), den, 24);
    terms.push({
      digitChar: ch,
      digitValue: dVal,
      base: parsed.base,
      power,
      weightDecimal,
      termDecimal,
    });
  }

  return terms;
}

function buildBitRegister(parsed: ValidParsedRadix, binaryOut: BaseOutput): BitRegisterModel {
  let intBitsFull = binaryOut.intStr;
  let fracBitsFull = binaryOut.fracStr;

  if (parsed.base === 2) {
    intBitsFull = parsed.rawIntDigits;
    fracBitsFull = parsed.rawFracDigits;
  } else if (parsed.base === 8 || parsed.base === 16) {
    const w = parsed.base === 8 ? 3 : 4;
    intBitsFull =
      parsed.intDigits
        .split('')
        .map((d) => DIGITS.indexOf(d).toString(2).padStart(w, '0'))
        .join('')
        .replace(/^0+(?=\d)/, '') || '0';
    fracBitsFull = parsed.fracDigits
      .split('')
      .map((d) => DIGITS.indexOf(d).toString(2).padStart(w, '0'))
      .join('')
      .replace(/0+$/, '');
  }

  const MAX_CELLS = 32;
  let truncatedDisplay = false;
  let intBits = intBitsFull;
  let fracBits = fracBitsFull;

  if (intBits.length + fracBits.length > MAX_CELLS) {
    truncatedDisplay = true;
    // Always include true MSB and true LSB properties from the full representation, while slicing middle or capping display gracefully
    if (intBits.length >= MAX_CELLS) {
      intBits = intBits.slice(0, MAX_CELLS);
      fracBits = '';
    } else {
      fracBits = fracBits.slice(0, MAX_CELLS - intBits.length);
    }
  }

  const cells: BitCellDescriptor[] = [];
  let idx = 0;

  for (let i = 0; i < intBits.length; i++) {
    const power = intBitsFull.length - 1 - i;
    cells.push({
      indexFromLeft: idx++,
      bit: intBits[i] as '0' | '1',
      power,
      indexLabel: `b${power}`,
      weightExpr: `2^${power}`,
      weightDecimal: exactPowerOfTwoDecimal(power),
      isFractional: false,
      isMsb: false,
      isLsb: false,
      isIntUnit: power === 0,
    });
  }

  for (let j = 0; j < fracBits.length; j++) {
    const power = -(j + 1);
    cells.push({
      indexFromLeft: idx++,
      bit: fracBits[j] as '0' | '1',
      power,
      indexLabel: `b${power}`,
      weightExpr: `2^${power}`,
      weightDecimal: exactPowerOfTwoDecimal(power),
      isFractional: true,
      isMsb: false,
      isLsb: false,
      isIntUnit: false,
    });
  }

  const trueMsbPower = intBitsFull.length - 1;
  const trueLsbPower = fracBitsFull.length > 0 ? -fracBitsFull.length : 0;
  const trueMsbBit = intBitsFull[0] as '0' | '1';
  const trueLsbBit = (
    fracBitsFull.length > 0 ? fracBitsFull[fracBitsFull.length - 1] : intBitsFull[intBitsFull.length - 1]
  ) as '0' | '1';

  const msb: BitCellDescriptor = {
    indexFromLeft: 0,
    bit: trueMsbBit,
    power: trueMsbPower,
    indexLabel: `b${trueMsbPower}`,
    weightExpr: `2^${trueMsbPower}`,
    weightDecimal: exactPowerOfTwoDecimal(trueMsbPower),
    isFractional: false,
    isMsb: true,
    isLsb: intBitsFull.length + fracBitsFull.length === 1,
    isIntUnit: trueMsbPower === 0,
  };

  const lsb: BitCellDescriptor = {
    indexFromLeft: intBitsFull.length + fracBitsFull.length - 1,
    bit: trueLsbBit,
    power: trueLsbPower,
    indexLabel: `b${trueLsbPower}`,
    weightExpr: `2^${trueLsbPower}`,
    weightDecimal: exactPowerOfTwoDecimal(trueLsbPower),
    isFractional: trueLsbPower < 0,
    isMsb: intBitsFull.length + fracBitsFull.length === 1,
    isLsb: true,
    isIntUnit: trueLsbPower === 0,
  };

  if (cells.length > 0) {
    cells[0].isMsb = true;
    if (!truncatedDisplay) {
      cells[cells.length - 1].isLsb = true;
    }
  }

  const unsignedBinary = fracBitsFull.length > 0 ? `${intBitsFull}.${fracBitsFull}` : intBitsFull;

  return {
    binaryFormatted: binaryOut.formatted,
    unsignedBinary,
    cells,
    msb,
    lsb,
    intLsbPower: 0,
    hasFraction: fracBitsFull.length > 0,
    truncatedDisplay,
  };
}

export function toggleRegisterBit(unsignedBinary: string, bitIndexFromLeft: number): string {
  const chars = unsignedBinary.split('');
  let seenBits = 0;
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === '0' || chars[i] === '1') {
      if (seenBits === bitIndexFromLeft) {
        chars[i] = chars[i] === '1' ? '0' : '1';
        break;
      }
      seenBits++;
    }
  }
  return chars.join('');
}

export function convertAllBases(
  raw: string,
  fromBase: Base,
  toBase: Base,
  maxFracDigits = 8,
): ConversionBundle {
  const parsed = parseRadixInput(raw, fromBase);
  if (!parsed.ok) return parsed;

  const signPrefix: '' | '-' = parsed.sign === -1 ? '-' : '';
  const bases: Base[] = [2, 8, 10, 16];

  const outputs = {} as Record<Base, BaseOutput>;
  const divStepsByBase = {} as Record<Base, IntDivisionStep[]>;
  const multStepsByBase = {} as Record<Base, FracMultiplicationStep[]>;

  for (const b of bases) {
    if (b === fromBase) {
      const formattedUnsigned =
        parsed.fracDigits.length > 0
          ? `${parsed.intDigits}.${parsed.fracDigits}`
          : parsed.intDigits;
      divStepsByBase[b] = [];
      multStepsByBase[b] = [];
      outputs[b] = {
        base: b,
        signPrefix,
        intStr: parsed.intDigits,
        fracStr: parsed.fracDigits,
        formatted: `${signPrefix}${formattedUnsigned}`,
        terminates: true,
      };
      continue;
    }

    const intConv = convertIntegerToBase(parsed.intValue, b);
    const fracConv = convertFractionToBase(parsed.fracNum, parsed.fracDen, b, maxFracDigits);

    divStepsByBase[b] = intConv.steps;
    multStepsByBase[b] = fracConv.steps;

    const formattedUnsigned =
      fracConv.fracStr.length > 0 ? `${intConv.intStr}.${fracConv.fracStr}` : intConv.intStr;
    const cycleNotation = fracConv.cycleNotation
      ? `${signPrefix}${intConv.intStr}.${fracConv.cycleNotation}`
      : undefined;

    outputs[b] = {
      base: b,
      signPrefix,
      intStr: intConv.intStr,
      fracStr: fracConv.fracStr,
      formatted: `${signPrefix}${formattedUnsigned}`,
      terminates: fracConv.terminates,
      cycleNotation,
      cycleDigits: fracConv.cycleDigits,
    };
  }

  const positionalTerms = fromBase !== 10 ? buildPositionalTerms(parsed) : [];
  const targetOut = outputs[toBase];

  const proof: FormalProof = {
    title: `${BASE_NAMES[fromBase]} (Base ${fromBase}) -> ${BASE_NAMES[toBase]} (Base ${toBase})`,
    summary:
      fromBase === toBase
        ? `Canonical positional representation in Base ${fromBase}.`
        : fromBase === 10
          ? `Convert integer part (${parsed.intValue.toString(10)}) via repeated division by ${toBase}, and fractional part via repeated multiplication by ${toBase}.`
          : toBase === 10
            ? `Multiply each Base-${fromBase} digit by its positional weight (${fromBase}^n for integer places, ${fromBase}^-k for fractional places) and sum.`
            : `Stage 1 converts Base ${fromBase} to exact Decimal (${outputs[10].formatted}) via positional weights; Stage 2 converts Decimal to Base ${toBase} via division/multiplication.`,
    usesDecimalBridge: fromBase !== 10 && toBase !== 10 && fromBase !== toBase,
    decimalIntermediate: outputs[10].formatted,
    positionalTerms,
    intDivSteps: toBase !== 10 && fromBase !== toBase ? divStepsByBase[toBase] : [],
    fracMultSteps: toBase !== 10 && fromBase !== toBase ? multStepsByBase[toBase] : [],
    finalAssembly: `${parsed.trimmed} (Base ${fromBase}) = ${targetOut.formatted} (Base ${toBase})${
      targetOut.cycleNotation ? ` [exact repeating: ${targetOut.cycleNotation}]` : ''
    }`,
  };

  const register = buildBitRegister(parsed, outputs[2]);
  const shortcut = buildShortcutDerivation(parsed, fromBase, toBase, targetOut, outputs[2]);

  return {
    ok: true,
    parsed,
    fromBase,
    toBase,
    maxFracDigits,
    outputs,
    register,
    proof,
    shortcut,
  };
}
