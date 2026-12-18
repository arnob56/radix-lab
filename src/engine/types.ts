export type Base = 2 | 8 | 10 | 16;
export type BitWidth = 4 | 8 | 16 | 32;

export interface InvalidParsedRadix {
  ok: false;
  error: string;
  invalidChar?: string;
  invalidIndex?: number;
}

export interface ValidParsedRadix {
  ok: true;
  raw: string;
  trimmed: string;
  base: Base;
  sign: 1 | -1;
  rawIntDigits: string;
  rawFracDigits: string;
  intDigits: string;
  fracDigits: string;
  hasRadixPoint: boolean;
  intValue: bigint;
  fracNum: bigint;
  fracDen: bigint;
  isZero: boolean;
}

export type ParsedRadixResult = ValidParsedRadix | InvalidParsedRadix;

export interface BaseOutput {
  base: Base;
  signPrefix: '' | '-';
  intStr: string;
  fracStr: string;
  formatted: string;
  terminates: boolean;
  cycleNotation?: string;
  cycleDigits?: string;
}

export interface PositionalTerm {
  digitChar: string;
  digitValue: number;
  base: Base;
  power: number;
  weightDecimal: string;
  termDecimal: string;
}

export interface IntDivisionStep {
  stepNumber: number;
  dividend: string;
  divisor: Base;
  quotient: string;
  remainderDec: number;
  remainderDigit: string;
  roleNote?: 'LSB (first remainder)' | 'MSB (last remainder)';
}

export interface FracMultiplicationStep {
  stepNumber: number;
  inputFractionDec: string;
  multiplier: Base;
  productDec: string;
  carryDec: number;
  carryDigit: string;
  remainderFractionDec: string;
  repeatedCycleHit?: boolean;
}

export interface FormalProof {
  title: string;
  summary: string;
  usesDecimalBridge: boolean;
  decimalIntermediate?: string;
  positionalTerms: PositionalTerm[];
  intDivSteps: IntDivisionStep[];
  fracMultSteps: FracMultiplicationStep[];
  finalAssembly: string;
}

export interface BitGroupBlock {
  bits: string;
  paddedCount: number;
  paddingSide: 'left' | 'right' | 'none';
  weightsLabel: string;
  activeWeightsSum: string;
  digit: string;
  isFractional: boolean;
}

export interface PowerWeightItem {
  power: number;
  bit: '0' | '1';
  weightStr: string;
}

export interface ShortcutDerivation {
  kind: 'bit-grouping' | 'binary-bridge' | 'power-weights' | 'horner-nested' | 'identity';
  title: string;
  badge: string;
  whyFaster: string;
  steps: string[];
  groupWidth?: 3 | 4;
  sourceGroups: BitGroupBlock[];
  targetGroups?: BitGroupBlock[];
  powerWeights?: PowerWeightItem[];
  hornerSteps?: string[];
}

export interface BitCellDescriptor {
  indexFromLeft: number;
  bit: '0' | '1';
  power: number;
  indexLabel: string;
  weightExpr: string;
  weightDecimal: string;
  isFractional: boolean;
  isMsb: boolean;
  isLsb: boolean;
  isIntUnit: boolean;
}

export interface BitRegisterModel {
  binaryFormatted: string;
  unsignedBinary: string;
  cells: BitCellDescriptor[];
  msb: BitCellDescriptor;
  lsb: BitCellDescriptor;
  intLsbPower: number;
  hasFraction: boolean;
  truncatedDisplay: boolean;
}

export interface ValidConversionBundle {
  ok: true;
  parsed: ValidParsedRadix;
  fromBase: Base;
  toBase: Base;
  maxFracDigits: number;
  outputs: Record<Base, BaseOutput>;
  register: BitRegisterModel;
  proof: FormalProof;
  shortcut: ShortcutDerivation;
}

export type ConversionBundle = ValidConversionBundle | InvalidParsedRadix;

export interface CarryBitTrace {
  bitIndex: number;
  power: number;
  onesBit: '0' | '1';
  addBit: '0' | '1';
  carryIn: '0' | '1';
  resultBit: '0' | '1';
  carryOut: '0' | '1';
}

export interface FirstOneShortcut {
  firstOneIndexFromRight: number;
  keptSuffix: string;
  flippedPrefix: string;
  explanation: string;
}

export interface ComplementResult {
  ok: boolean;
  error?: string;
  rawInput: string;
  width: BitWidth;
  fracBits: number;
  isFixedPoint: boolean;
  isNegative: boolean;
  isZero: boolean;
  formattedDecimal: string;
  scaledValue: bigint;
  twosMinDec: string;
  twosMaxDec: string;
  onesMinDec: string;
  onesMaxDec: string;
  magnitudeFitsUnsigned: boolean;
  onesValid: boolean;
  onesOverflowReason?: string;
  twosValid: boolean;
  twosOverflowReason?: string;
  magnitudeBits: string;
  formattedMagnitudeBits: string;
  onesBits?: string;
  formattedOnesBits?: string;
  hasNegativeZeroNote: boolean;
  twosBits?: string;
  formattedTwosBits?: string;
  twosHex?: string;
  carryTrace?: CarryBitTrace[];
  carryRowString?: string;
  shortcut?: FirstOneShortcut;
  msbSignBit?: '0' | '1';
  msbWeightDec?: string;
  lsbWeightDec: string;
}

export interface RegisterDecodeResult {
  ok: boolean;
  error?: string;
  cleanedBits: string;
  formattedBits: string;
  width: number;
  fracBits: number;
  msb: '0' | '1';
  lsb: '0' | '1';
  unsignedDec: string;
  onesComplementDec: string;
  isOnesNegativeZero: boolean;
  twosComplementDec: string;
  twosExpansionFormula: string;
}
