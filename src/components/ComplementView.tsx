import React, { useState } from 'react';
import type { BitCellDescriptor, BitWidth } from '../engine/types';
import {
  computeComplementFromDecimal,
  decodeBinaryRegister,
} from '../engine/complement';
import { exactPowerOfTwoDecimal } from '../engine/shortcuts';
import { toggleRegisterBit } from '../engine/radix';
import {
  formatComplementValidationBn,
  toBnDigits,
  type Language,
} from '../i18n/bangla';
import { BitRegisterStrip } from './BitRegisterStrip';
import { BoltIcon, CheckIcon, CopyIcon } from './Icons';

export type ComplementDirection = 'encode' | 'decode';

const BIT_WIDTHS: BitWidth[] = [4, 8, 16, 32];

const COMP_EXAMPLES: {
  labelEn: string;
  labelBn: string;
  val: string;
  width: BitWidth;
  frac: number;
}[] = [
  { labelEn: '-42 (8-bit)', labelBn: '-42 (৮-বিট)', val: '-42', width: 8, frac: 0 },
  { labelEn: '19 (Positive)', labelBn: '19 (ধনাত্মক)', val: '19', width: 8, frac: 0 },
  { labelEn: '-5.25 (Fraction)', labelBn: '-5.25 (ভগ্নাংশ)', val: '-5.25', width: 8, frac: 4 },
  { labelEn: '-128 (8-bit limit)', labelBn: '-128 (৮-বিট সীমা)', val: '-128', width: 8, frac: 0 },
];

interface ComplementViewProps {
  lang?: Language;
  direction: ComplementDirection;
  decimalInput: string;
  binaryInput: string;
  bitWidth: BitWidth;
  fracBits: number;
  onDirectionChange: (dir: ComplementDirection) => void;
  onDecimalChange: (val: string) => void;
  onBinaryChange: (val: string) => void;
  onBitWidthChange: (w: BitWidth) => void;
  onFracBitsChange: (f: number) => void;
}

function spaceNibbles(formattedBits: string): string {
  const [intPart, fracPart] = formattedBits.split('.');
  const spacedInt = intPart.replace(/\B(?=(\d{4})+(?!\d))/g, ' ');
  if (!fracPart) return spacedInt;
  const spacedFrac = fracPart.replace(/(\d{4})(?=\d)/g, '$1 ');
  return `${spacedInt}.${spacedFrac}`;
}

function buildComplementCells(bits: string, fracBits: number): {
  cells: BitCellDescriptor[];
  msb: BitCellDescriptor;
  lsb: BitCellDescriptor;
} {
  const n = bits.length;
  const intCount = n - fracBits;
  const cells: BitCellDescriptor[] = [];

  for (let i = 0; i < n; i++) {
    const power = intCount - 1 - i;
    cells.push({
      indexFromLeft: i,
      bit: bits[i] as '0' | '1',
      power,
      indexLabel: `b${power}`,
      weightExpr: `2^${power}`,
      weightDecimal: exactPowerOfTwoDecimal(power),
      isFractional: power < 0,
      isMsb: i === 0,
      isLsb: i === n - 1,
      isIntUnit: power === 0,
    });
  }

  return {
    cells,
    msb: cells[0],
    lsb: cells[cells.length - 1],
  };
}

export const ComplementView: React.FC<ComplementViewProps> = ({
  lang = 'en',
  direction,
  decimalInput,
  binaryInput,
  bitWidth,
  fracBits,
  onDirectionChange,
  onDecimalChange,
  onBinaryChange,
  onBitWidthChange,
  onFracBitsChange,
}) => {
  const bn = lang === 'bn';
  const [copiedKey, setCopiedKey] = useState<'ones' | 'twos' | null>(null);
  const [solutionTab, setSolutionTab] = useState<'steps' | 'shortcut' | 'both'>('steps');

  const allowedFracOptions = bitWidth === 4 ? [0, 2] : bitWidth === 8 ? [0, 2, 4] : [0, 2, 4, 8];
  const autoFrac =
    direction === 'encode' && decimalInput.includes('.') && fracBits === 0
      ? bitWidth === 4
        ? 2
        : 4
      : fracBits;
  const effectiveFracBits = allowedFracOptions.includes(autoFrac) ? autoFrac : 0;

  const encoded = computeComplementFromDecimal(decimalInput, bitWidth, effectiveFracBits);
  const decoded = decodeBinaryRegister(binaryInput, bitWidth, effectiveFracBits);

  const activeBitsForRegister =
    direction === 'encode'
      ? encoded.ok && encoded.twosValid && encoded.twosBits
        ? encoded.twosBits
        : encoded.magnitudeBits.slice(0, bitWidth).padStart(bitWidth, '0')
      : decoded.ok
        ? decoded.cleanedBits
        : '0'.repeat(bitWidth);

  const regModel = buildComplementCells(activeBitsForRegister, effectiveFracBits);
  const displayWidth = direction === 'decode' && decoded.ok ? decoded.width : bitWidth;

  const handleCopy = (key: 'ones' | 'twos', text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  const handleToggleRegisterBit = (bitIndexFromLeft: number) => {
    const nextBits = toggleRegisterBit(activeBitsForRegister, bitIndexFromLeft);
    if (direction === 'decode') {
      onBinaryChange(nextBits);
    } else {
      const decRes = decodeBinaryRegister(nextBits, bitWidth, effectiveFracBits);
      if (decRes.ok) {
        onDecimalChange(decRes.twosComplementDec);
      }
    }
  };

  return (
    <>
      {/* 1. Simple, Clean Complement Input & Answers Card */}
      <section
        className="panel"
        aria-label={bn ? '১-এর পরিপূরক ও ২-এর পরিপূরক নির্ণয়' : "1's and 2's complement calculator"}
      >
        <div className="panel-head">
          <div>
            <h2 className="panel-title">
              {bn ? '১-এর পরিপূরক ও ২-এর পরিপূরক নির্ণয়' : "1's & 2's Complement Calculator"}
            </h2>
            <p className="panel-desc">
              {bn
                ? 'যেকোনো ধনাত্মক বা ঋণাত্মক সংখ্যা লিখে তার ১-এর পরিপূরক ও ২-এর পরিপূরক ধাপে ধাপে বের করুন।'
                : "Enter any positive or negative number to find its 1's and 2's complement step by step."}
            </p>
          </div>

          <div className="seg-group" role="group" aria-label="Bit size">
            {BIT_WIDTHS.map((w) => (
              <button
                key={`bw-${w}`}
                type="button"
                className="seg-btn"
                aria-pressed={bitWidth === w}
                onClick={() => onBitWidthChange(w)}
              >
                {bn ? `${toBnDigits(w)}-বিট` : `${w}-bit`}
              </button>
            ))}
          </div>
        </div>

        {direction === 'encode' ? (
          <>
            <div className="field-stack">
              <label htmlFor="complement-dec-input" className="field-label">
                {bn
                  ? 'একটি দশমিক সংখ্যা লিখুন (যেমন: -42, 19 বা -5.25)'
                  : 'Enter a Decimal Number (for example -42, 19, or -5.25)'}
              </label>
              <input
                id="complement-dec-input"
                type="text"
                className="field-input"
                value={decimalInput}
                onChange={(e) => onDecimalChange(e.target.value)}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!encoded.ok || !encoded.twosValid}
                placeholder={bn ? 'যেমন: -42' : 'e.g. -42'}
              />
              {!encoded.ok ? (
                <p className="field-error" role="alert">
                  {bn ? formatComplementValidationBn(encoded, bitWidth) : encoded.error}
                </p>
              ) : !encoded.twosValid ? (
                <p className="field-error" role="alert">
                  {bn ? formatComplementValidationBn(encoded, bitWidth) : encoded.twosOverflowReason}
                </p>
              ) : !encoded.onesValid ? (
                <p className="field-error" role="status">
                  <strong>
                    {bn ? `${encoded.formattedDecimal} সম্পর্কে বিশেষ নোট:` : `Note on ${encoded.formattedDecimal}:`}
                  </strong>{' '}
                  {bn ? formatComplementValidationBn(encoded, bitWidth) : encoded.onesOverflowReason}
                </p>
              ) : (
                <p className="field-meta">
                  {bn ? (
                    <>
                      {toBnDigits(bitWidth)}-বিট রেজিস্টারের ধারণক্ষমতা:{' '}
                      <code>{encoded.twosMinDec}</code> থেকে <code>+{encoded.twosMaxDec}</code>{' '}
                      পর্যন্ত (২-এর পরিপূরক)
                    </>
                  ) : (
                    <>
                      Valid {bitWidth}-bit range: <code>{encoded.twosMinDec}</code> to{' '}
                      <code>+{encoded.twosMaxDec}</code> (2&apos;s complement)
                    </>
                  )}
                </p>
              )}
            </div>

            <div className="examples-row">
              <span className="examples-label">{bn ? 'উদাহরণ দেখুন:' : 'Try an example:'}</span>
              {COMP_EXAMPLES.map((ex) => (
                <button
                  key={ex.labelEn}
                  type="button"
                  className="chip-btn"
                  aria-pressed={
                    decimalInput === ex.val && bitWidth === ex.width && effectiveFracBits === ex.frac
                  }
                  onClick={() => {
                    onDecimalChange(ex.val);
                    onBitWidthChange(ex.width);
                    onFracBitsChange(ex.frac);
                  }}
                >
                  {bn ? ex.labelBn : ex.labelEn}
                </button>
              ))}
            </div>

            {/* 3 Clear Result Rows */}
            <div className="complement-answer-stack">
              <div className="complement-answer-row">
                <div>
                  <span className="complement-answer-title">
                    {bn
                      ? `ধনাত্মক মানের বাইনারি (|${
                          encoded.ok ? encoded.formattedDecimal.replace(/^-/, '') : 'x'
                        }| — ${toBnDigits(bitWidth)} বিটে)`
                      : `Positive Binary (|${
                          encoded.ok ? encoded.formattedDecimal.replace(/^-/, '') : 'x'
                        }| in ${bitWidth} bits)`}
                  </span>
                  <div className="complement-answer-bits">
                    {encoded.ok ? spaceNibbles(encoded.formattedMagnitudeBits) : '—'}
                  </div>
                </div>
              </div>

              <div className="complement-answer-row">
                <div>
                  <span className="complement-answer-title">
                    {bn
                      ? '১-এর পরিপূরক (সবগুলো বিট উল্টে দিয়ে)'
                      : "1's Complement (Flip every 0 and 1)"}
                  </span>
                  <div className="complement-answer-bits">
                    {!encoded.ok
                      ? '—'
                      : encoded.onesValid && encoded.formattedOnesBits
                        ? spaceNibbles(encoded.formattedOnesBits)
                        : bn
                          ? 'সীমার বাইরে (Overflow)'
                          : 'Overflow'}
                  </div>
                  {encoded.hasNegativeZeroNote && (
                    <span className="field-meta">
                      {bn
                        ? `উল্লেখ্য: ১-এর পরিপূরকে ${spaceNibbles('1'.repeat(bitWidth))} দিয়ে ঋণাত্মক শূন্য (-0) বোঝানো হয়।`
                        : `Note: In 1's complement, ${spaceNibbles('1'.repeat(bitWidth))} also represents -0.`}
                    </span>
                  )}
                </div>

                {encoded.ok && encoded.onesValid && encoded.formattedOnesBits && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleCopy('ones', encoded.formattedOnesBits!)}
                  >
                    {copiedKey === 'ones' ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    <span>
                      {bn
                        ? copiedKey === 'ones'
                          ? 'কপি হয়েছে'
                          : 'কপি'
                        : copiedKey === 'ones'
                          ? 'Copied'
                          : 'Copy'}
                    </span>
                  </button>
                )}
              </div>

              <div className="complement-answer-row" data-primary="true">
                <div>
                  <span className="complement-answer-title">
                    {bn
                      ? '২-এর পরিপূরক (১-এর পরিপূরকের সাথে ১ যোগ)'
                      : "2's Complement (1's Complement + 1)"}
                  </span>
                  <div className="complement-answer-bits">
                    {!encoded.ok
                      ? '—'
                      : encoded.twosValid && encoded.formattedTwosBits
                        ? spaceNibbles(encoded.formattedTwosBits)
                        : bn
                          ? 'সীমার বাইরে (Overflow)'
                          : 'Overflow'}
                  </div>
                  {encoded.ok && encoded.twosValid && encoded.twosHex && (
                    <span className="field-meta">
                      {bn ? `হেক্সাডেসিমেল মান: 0x${encoded.twosHex}` : `Hexadecimal: 0x${encoded.twosHex}`}
                    </span>
                  )}
                </div>

                {encoded.ok && encoded.twosValid && encoded.formattedTwosBits && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleCopy('twos', encoded.formattedTwosBits!)}
                  >
                    {copiedKey === 'twos' ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    <span>
                      {bn
                        ? copiedKey === 'twos'
                          ? 'কপি হয়েছে'
                          : 'কপি'
                        : copiedKey === 'twos'
                          ? 'Copied'
                          : 'Copy'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="field-stack">
              <label htmlFor="complement-bin-input" className="field-label">
                {bn
                  ? 'দশমিক মান বের করতে একটি বাইনারি বিট প্যাটার্ন (0 ও 1) লিখুন'
                  : 'Enter a Binary String (0s and 1s) to Decode into Decimal'}
              </label>
              <input
                id="complement-bin-input"
                type="text"
                className="field-input"
                value={binaryInput}
                onChange={(e) => onBinaryChange(e.target.value)}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!decoded.ok}
              />
              {!decoded.ok && (
                <p className="field-error" role="alert">
                  {bn
                    ? 'অনুগ্রহ করে শুধুমাত্র 0 এবং 1 ব্যবহার করে একটি বাইনারি বিট প্যাটার্ন লিখুন।'
                    : decoded.error}
                </p>
              )}
            </div>

            <div className="complement-answer-stack">
              <div className="complement-answer-row">
                <div>
                  <span className="complement-answer-title">
                    {bn ? 'চিহ্নবিহীন ধনাত্মক সংখ্যা হিসেবে (Unsigned)' : 'As Unsigned Binary'}
                  </span>
                  <div className="complement-answer-bits">
                    {decoded.ok ? decoded.unsignedDec : '—'}
                  </div>
                </div>
              </div>
              <div className="complement-answer-row">
                <div>
                  <span className="complement-answer-title">
                    {bn ? '১-এর পরিপূরক হিসেবে' : "As 1's Complement"}
                  </span>
                  <div className="complement-answer-bits">
                    {decoded.ok ? decoded.onesComplementDec : '—'}
                  </div>
                </div>
              </div>
              <div className="complement-answer-row" data-primary="true">
                <div>
                  <span className="complement-answer-title">
                    {bn ? '২-এর পরিপূরক হিসেবে (প্রমিত ঋণাত্মক/ধনাত্মক মান)' : "As 2's Complement (Standard Signed)"}
                  </span>
                  <div className="complement-answer-bits">
                    {decoded.ok ? decoded.twosComplementDec : '—'}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        <details className="advanced-disclosure" open={direction === 'decode'}>
          <summary>
            {bn
              ? 'আরও অপশন (বাইনারি থেকে দশমিকে রূপান্তর বা ভগ্নাংশ বিট পরিবর্তন)'
              : 'More options (decode binary to decimal or change fraction bits)'}
          </summary>
          <div className="advanced-body">
            <div className="field-stack">
              <span className="field-label">{bn ? 'রূপান্তরের দিক' : 'Conversion Direction'}</span>
              <div className="seg-group" role="group" aria-label="Complement direction">
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={direction === 'encode'}
                  onClick={() => onDirectionChange('encode')}
                >
                  {bn ? 'দশমিক -> পরিপূরক নির্ণয়' : 'Decimal -> Binary Complement'}
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={direction === 'decode'}
                  onClick={() => onDirectionChange('decode')}
                >
                  {bn ? 'বাইনারি -> দশমিক মান নির্ণয়' : 'Binary -> Signed Decimal'}
                </button>
              </div>
            </div>

            <div className="field-stack">
              <span className="field-label">
                {bn ? 'বিন্দুর পর ভগ্নাংশ বিটের সংখ্যা' : 'Bits after the binary point (for fractions)'}
              </span>
              <div className="seg-group" role="group" aria-label="Fractional bits">
                {allowedFracOptions.map((f) => (
                  <button
                    key={`fb-${f}`}
                    type="button"
                    className="seg-btn"
                    aria-pressed={effectiveFracBits === f}
                    onClick={() => onFracBitsChange(f)}
                  >
                    {f === 0
                      ? bn
                        ? 'নেই (পূর্ণসংখ্যা)'
                        : 'None (Whole number)'
                      : bn
                        ? `${toBnDigits(f)}টি ভগ্নাংশ বিট`
                        : `${f} fraction bits`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </details>
      </section>

      {((direction === 'encode' && encoded.ok && encoded.twosValid) ||
        (direction === 'decode' && decoded.ok)) && (
        <BitRegisterStrip
          lang={lang}
          title={
            bn
              ? `MSB (চিহ্ন বিট) ও LSB বিট চিত্র (${toBnDigits(displayWidth)}-বিট)`
              : `MSB (Sign Bit) & LSB Diagram (${displayWidth}-bit)`
          }
          subtitle={
            bn
              ? '২-এর পরিপূরক পদ্ধতিতে সর্ববামের বিটটি (MSB) ঋণাত্মক চিহ্ন বিট হিসেবে কাজ করে এবং বাকি বিটগুলোর স্থানীয় মান ধনাত্মক হয়।'
              : "In 2's complement, the leftmost bit (MSB) has a negative value, while all other bits add positive value."
          }
          cells={regModel.cells}
          msb={regModel.msb}
          lsb={regModel.lsb}
          hasFraction={effectiveFracBits > 0}
          isSignedTwos={true}
          onToggleBit={handleToggleRegisterBit}
        />
      )}

      {direction === 'encode' && encoded.ok && encoded.twosValid && (
        <section
          className="panel"
          aria-label={
            bn ? '১-এর ও ২-এর পরিপূরক নির্ণয়ের নিয়ম' : "How to solve 1's and 2's complement"
          }
        >
          <div className="panel-head">
            <div>
              <h2 className="panel-title">
                {bn
                  ? `${encoded.formattedDecimal}-এর ১-এর পরিপূরক ও ২-এর পরিপূরক নির্ণয়ের নিয়ম`
                  : `How to Find 1's & 2's Complement of ${encoded.formattedDecimal}`}
              </h2>
              <p className="panel-desc">
                {bn
                  ? 'সহজ ৩টি ধাপে অথবা ডান দিক থেকে প্রথম 1 খোঁজার শর্টকাট নিয়মে সমাধান দেখুন।'
                  : 'Follow the 3 simple steps or use the fast right-to-left exam shortcut.'}
              </p>
            </div>

            <div className="seg-group" role="group" aria-label="Complement explanation style">
              <button
                type="button"
                className="seg-btn"
                aria-pressed={solutionTab === 'steps'}
                onClick={() => setSolutionTab('steps')}
              >
                {bn ? 'ধাপে ধাপে সমাধান' : 'Step-by-Step Explanation'}
              </button>
              <button
                type="button"
                className="seg-btn"
                aria-pressed={solutionTab === 'shortcut'}
                onClick={() => setSolutionTab('shortcut')}
              >
                <BoltIcon size={15} />
                <span>{bn ? '৩ সেকেন্ডের শর্টকাট' : '3-Second Shortcut'}</span>
              </button>
              <button
                type="button"
                className="seg-btn"
                aria-pressed={solutionTab === 'both'}
                onClick={() => setSolutionTab('both')}
              >
                {bn ? 'দুটিই একসাথে' : 'Show Both'}
              </button>
            </div>
          </div>

          {(solutionTab === 'steps' || solutionTab === 'both') && (
            <div className="step-list">
              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">
                    {bn
                      ? `ধাপ ১: সংখ্যাটির ধনাত্মক মান |${encoded.formattedDecimal.replace(
                          /^-/,
                          '',
                        )}|-কে ${toBnDigits(bitWidth)}-বিট বাইনারিতে সাজানো`
                      : `Step 1: Write the positive value |${encoded.formattedDecimal.replace(
                          /^-/,
                          '',
                        )}| in ${bitWidth} bits`}
                  </h3>
                </div>
                <p className="step-prose">
                  {bn ? (
                    <>
                      প্রথমে <code>{encoded.formattedDecimal.replace(/^-/, '')}</code>-এর বাইনারি মান
                      লিখে বাম পাশে প্রয়োজনীয় সংখ্যক <code>0</code> বসিয়ে মোট{' '}
                      <code>{toBnDigits(bitWidth)}</code> বিট পূর্ণ করি:
                    </>
                  ) : (
                    <>
                      Convert <code>{encoded.formattedDecimal.replace(/^-/, '')}</code> to binary and
                      pad the left side with zeros so there are exactly <code>{bitWidth}</code> bits:
                    </>
                  )}
                </p>
                <div className="formula-box">
                  {bn
                    ? `${toBnDigits(bitWidth)}-বিট ধনাত্মক বাইনারি = `
                    : `Positive ${bitWidth}-bit binary = `}
                  <strong>{spaceNibbles(encoded.formattedMagnitudeBits)}</strong>
                </div>
              </div>

              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">
                    {bn
                      ? 'ধাপ ২: ১-এর পরিপূরক নির্ণয় (সব বিট উল্টে দেওয়া)'
                      : "Step 2: Find 1's Complement (Flip every bit)"}
                  </h3>
                </div>
                {!encoded.onesValid ? (
                  <p className="step-prose">
                    {bn ? formatComplementValidationBn(encoded, bitWidth) : encoded.onesOverflowReason}
                  </p>
                ) : encoded.isNegative ? (
                  <>
                    <p className="step-prose">
                      {bn ? (
                        <>
                          যেহেতু <code>{encoded.formattedDecimal}</code> একটি ঋণাত্মক সংখ্যা, তাই ধাপ
                          ১-এর প্রতিটি বিট উল্টে দিই (<code>0</code> থাকলে <code>1</code> এবং{' '}
                          <code>1</code> থাকলে <code>0</code> বসাই):
                        </>
                      ) : (
                        <>
                          Because <code>{encoded.formattedDecimal}</code> is negative, change every{' '}
                          <code>0</code> to <code>1</code> and every <code>1</code> to <code>0</code>:
                        </>
                      )}
                    </p>
                    <div className="formula-box">
                      <div>
                        {bn ? 'প্রকৃত মান   : ' : 'Before flip : '}
                        {spaceNibbles(encoded.formattedMagnitudeBits)}
                      </div>
                      <div>
                        {bn ? '১-এর পরিপূরক : ' : "1's Comp    : "}
                        <strong>{spaceNibbles(encoded.formattedOnesBits!)}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="step-prose">
                      {bn
                        ? 'ধনাত্মক সংখ্যার ক্ষেত্রে বিট উল্টানোর প্রয়োজন নেই; ধাপ ১-এর বাইনারি মানই সরাসরি ১-এর পরিপূরক:'
                        : "Positive numbers do not flip! The 1's complement stays the same as Step 1:"}
                    </p>
                    <div className="formula-box">
                      {bn ? '১-এর পরিপূরক = ' : "1's Complement = "}
                      <strong>{spaceNibbles(encoded.formattedOnesBits!)}</strong>
                    </div>
                  </>
                )}
              </div>

              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">
                    {bn
                      ? 'ধাপ ৩: ২-এর পরিপূরক নির্ণয় (সর্বডানের বিটে ১ যোগ করা)'
                      : "Step 3: Find 2's Complement (Add +1 to the rightmost bit)"}
                  </h3>
                </div>
                {encoded.isNegative && encoded.carryTrace ? (
                  <>
                    <p className="step-prose">
                      {bn ? (
                        <>
                          ১-এর পরিপূরক (উল্টানো বিটগুলো)-এর সাথে সর্বডানের ঘরে (LSB-তে){' '}
                          <code>1</code> যোগ করলেই ২-এর পরিপূরক পাওয়া যায়:
                        </>
                      ) : (
                        <>
                          Take the flipped bits and add <code>1</code> to the last bit on the right
                          (the LSB):
                        </>
                      )}
                    </p>
                    <div className="formula-box">
                      <div>
                        {bn ? 'উল্টানো বিট  : ' : 'Flipped bits : '}
                        {spaceNibbles(
                          encoded.magnitudeBits
                            .split('')
                            .map((b) => (b === '1' ? '0' : '1'))
                            .join(''),
                        )}
                      </div>
                      <div>
                        {bn ? 'যোগ (+১)     : ' : 'Add +1       : '}
                        {spaceNibbles(`${'0'.repeat(bitWidth - 1)}1`)}
                      </div>
                      <div>
                        {bn ? '২-এর পরিপূরক : ' : "2's Comp     : "}
                        <strong>{spaceNibbles(encoded.formattedTwosBits!)}</strong>
                      </div>
                    </div>

                    <details className="advanced-disclosure">
                      <summary>
                        {bn
                          ? 'প্রতি বিটের যোগ ও হাতে থাকা ক্যারি (Carry) ছক দেখুন'
                          : 'Show detailed bit-by-bit carry table'}
                      </summary>
                      <div className="table-scroll" style={{ marginTop: 'var(--space-3)' }}>
                        <table className="proof-table">
                          <thead>
                            <tr>
                              <th>{bn ? 'বিট ঘর' : 'Bit'}</th>
                              <th>{bn ? 'উল্টানো বিট' : 'Flipped Bit'}</th>
                              <th>{bn ? '+১ বিট' : '+1 Bit'}</th>
                              <th>{bn ? 'আগত ক্যারি' : 'Carry In'}</th>
                              <th>{bn ? 'যোগফল বিট' : "2's Result"}</th>
                              <th>{bn ? 'পরবর্তী ক্যারি' : 'Carry Out'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {encoded.carryTrace.map((c, idx) => (
                              <tr key={`carry-${idx}`}>
                                <td>
                                  2^{c.power}
                                  {idx === 0
                                    ? ' (MSB)'
                                    : idx === encoded.carryTrace!.length - 1
                                      ? ' (LSB)'
                                      : ''}
                                </td>
                                <td>{c.onesBit}</td>
                                <td>{c.addBit}</td>
                                <td>{c.carryIn}</td>
                                <td className="proof-highlight">{c.resultBit}</td>
                                <td>{c.carryOut}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  </>
                ) : (
                  <div className="formula-box">
                    {bn
                      ? 'ধনাত্মক সংখ্যার মান অপরিবর্তিত থাকে: ২-এর পরিপূরক = '
                      : "Positive numbers stay unchanged: 2's Complement = "}
                    <strong>{spaceNibbles(encoded.formattedTwosBits!)}</strong>
                  </div>
                )}
              </div>
            </div>
          )}

          {(solutionTab === 'shortcut' || solutionTab === 'both') && (
            <div
              className="step-list"
              style={solutionTab === 'both' ? { marginTop: 'var(--space-5)' } : undefined}
            >
              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">
                    {bn
                      ? "সহজ শর্টকাট নিয়ম: ডান দিক থেকে প্রথম '1' খুঁজে বের করার কৌশল"
                      : "Fast Shortcut: Scan Right-to-Left for the First '1'"}
                  </h3>
                  <span className="pill-tag">
                    {bn ? 'আলাদা যোগ করার প্রয়োজন নেই' : 'No carry addition needed'}
                  </span>
                </div>
                <ol
                  style={{
                    margin: 0,
                    paddingLeft: 'var(--space-5)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-2)',
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  {bn ? (
                    <>
                      <li>প্রথমে ধাপ ১-এর ধনাত্মক বাইনারি সংখ্যাটি নিন।</li>
                      <li>
                        <strong>ডান প্রান্ত (LSB)</strong> থেকে বাম দিকে তাকাতে থাকুন যতক্ষণ না{' '}
                        <strong>প্রথম 1</strong> চোখে পড়ে।
                      </li>
                      <li>
                        ডান দিক থেকে ওই প্রথম <code>1</code> পর্যন্ত বিটগুলো যা আছে ঠিক তা-ই{' '}
                        <strong>অপরিবর্তিত রাখুন</strong>।
                      </li>
                      <li>
                        প্রথম <code>1</code>-এর বাম পাশের বাকি সব বিট <strong>উল্টে দিন</strong> (
                        <code>0</code> কে <code>1</code> এবং <code>1</code> কে <code>0</code> করুন)।
                      </li>
                    </>
                  ) : (
                    <>
                      <li>Start with the positive binary number from Step 1.</li>
                      <li>
                        Read from the <strong>right side (LSB)</strong> toward the left until you see
                        the <strong>first 1</strong>.
                      </li>
                      <li>
                        <strong>Keep</strong> everything from the right edge up to and including that
                        first <code>1</code>.
                      </li>
                      <li>
                        <strong>Flip</strong> all remaining bits to the left of that <code>1</code>.
                      </li>
                    </>
                  )}
                </ol>

                {encoded.shortcut && encoded.isNegative && (
                  <div className="group-grid" style={{ marginTop: 'var(--space-3)' }}>
                    {encoded.shortcut.flippedPrefix.length > 0 && (
                      <div className="group-card">
                        <span className="group-weights">
                          {bn ? 'বাম অংশ (বিট উল্টে যাবে)' : 'Left side (FLIP bits)'}
                        </span>
                        <span className="group-bits">
                          {encoded.magnitudeBits.slice(0, encoded.shortcut.flippedPrefix.length)}
                        </span>
                        <span className="group-arrow">{bn ? 'উল্টে হলো' : 'becomes'}</span>
                        <span className="group-digit">{encoded.shortcut.flippedPrefix}</span>
                      </div>
                    )}
                    <div className="group-card">
                      <span className="group-weights">
                        {bn ? 'প্রথম 1 থেকে ডান প্রান্ত (ঠিক থাকবে)' : 'From first 1 to right (KEEP)'}
                      </span>
                      <span className="group-bits">{encoded.shortcut.keptSuffix}</span>
                      <span className="group-arrow">{bn ? 'অপরিবর্তিত' : 'stays'}</span>
                      <span className="group-digit">{encoded.shortcut.keptSuffix}</span>
                    </div>
                  </div>
                )}

                <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                  {bn ? '২-এর পরিপূরক ফলাফল = ' : "2's Complement Answer = "}
                  <strong>{spaceNibbles(encoded.formattedTwosBits!)}</strong>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
};
