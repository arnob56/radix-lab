import React, { useState } from 'react';
import type { BitCellDescriptor, BitWidth } from '../engine/types';
import {
  computeComplementFromDecimal,
  decodeBinaryRegister,
} from '../engine/complement';
import { exactPowerOfTwoDecimal } from '../engine/shortcuts';
import { toggleRegisterBit } from '../engine/radix';
import { BitRegisterStrip } from './BitRegisterStrip';
import { BoltIcon, CheckIcon, CopyIcon } from './Icons';

export type ComplementDirection = 'encode' | 'decode';

const BIT_WIDTHS: BitWidth[] = [4, 8, 16, 32];

const COMP_EXAMPLES: { label: string; val: string; width: BitWidth; frac: number }[] = [
  { label: '-42 (8-bit)', val: '-42', width: 8, frac: 0 },
  { label: '19 (Positive)', val: '19', width: 8, frac: 0 },
  { label: '-5.25 (Fraction)', val: '-5.25', width: 8, frac: 4 },
  { label: '-128 (8-bit limit)', val: '-128', width: 8, frac: 0 },
];

interface ComplementViewProps {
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
  const [copiedKey, setCopiedKey] = useState<'ones' | 'twos' | null>(null);
  const [solutionTab, setSolutionTab] = useState<'steps' | 'shortcut' | 'both'>('steps');

  const allowedFracOptions = bitWidth === 4 ? [0, 2] : bitWidth === 8 ? [0, 2, 4] : [0, 2, 4, 8];
  // Auto-enable 4 fractional bits when user types a decimal point even if fracBits was 0!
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
      <section className="panel" aria-label="1's and 2's complement calculator">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">1&apos;s &amp; 2&apos;s Complement Calculator</h2>
            <p className="panel-desc">
              Enter any positive or negative number to find its 1&apos;s and 2&apos;s complement
              step by step.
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
                {w}-bit
              </button>
            ))}
          </div>
        </div>

        {direction === 'encode' ? (
          <>
            <div className="field-stack">
              <label htmlFor="complement-dec-input" className="field-label">
                Enter a Decimal Number (for example -42, 19, or -5.25)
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
                placeholder="e.g. -42"
              />
              {!encoded.ok ? (
                <p className="field-error" role="alert">
                  {encoded.error}
                </p>
              ) : !encoded.twosValid ? (
                <p className="field-error" role="alert">
                  {encoded.twosOverflowReason}
                </p>
              ) : !encoded.onesValid ? (
                <p className="field-error" role="status">
                  <strong>Note on {encoded.formattedDecimal}:</strong> {encoded.onesOverflowReason}
                </p>
              ) : (
                <p className="field-meta">
                  Valid {bitWidth}-bit range: <code>{encoded.twosMinDec}</code> to{' '}
                  <code>+{encoded.twosMaxDec}</code> (2&apos;s complement)
                </p>
              )}
            </div>

            <div className="examples-row">
              <span className="examples-label">Try an example:</span>
              {COMP_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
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
                  {ex.label}
                </button>
              ))}
            </div>

            {/* 3 Clear Result Rows */}
            <div className="complement-answer-stack">
              <div className="complement-answer-row">
                <div>
                  <span className="complement-answer-title">
                    Positive Binary (|{encoded.ok ? encoded.formattedDecimal.replace(/^-/, '') : 'x'}| in {bitWidth} bits)
                  </span>
                  <div className="complement-answer-bits">
                    {encoded.ok ? spaceNibbles(encoded.formattedMagnitudeBits) : '—'}
                  </div>
                </div>
              </div>

              <div className="complement-answer-row">
                <div>
                  <span className="complement-answer-title">
                    1&apos;s Complement (Flip every 0 and 1)
                  </span>
                  <div className="complement-answer-bits">
                    {!encoded.ok
                      ? '—'
                      : encoded.onesValid && encoded.formattedOnesBits
                        ? spaceNibbles(encoded.formattedOnesBits)
                        : 'Overflow'}
                  </div>
                  {encoded.hasNegativeZeroNote && (
                    <span className="field-meta">
                      Note: In 1&apos;s complement, {spaceNibbles('1'.repeat(bitWidth))} also represents -0.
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
                    <span>{copiedKey === 'ones' ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>

              <div className="complement-answer-row" data-primary="true">
                <div>
                  <span className="complement-answer-title">
                    2&apos;s Complement (1&apos;s Complement + 1)
                  </span>
                  <div className="complement-answer-bits">
                    {!encoded.ok
                      ? '—'
                      : encoded.twosValid && encoded.formattedTwosBits
                        ? spaceNibbles(encoded.formattedTwosBits)
                        : 'Overflow'}
                  </div>
                  {encoded.ok && encoded.twosValid && encoded.twosHex && (
                    <span className="field-meta">Hexadecimal: 0x{encoded.twosHex}</span>
                  )}
                </div>

                {encoded.ok && encoded.twosValid && encoded.formattedTwosBits && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleCopy('twos', encoded.formattedTwosBits!)}
                  >
                    {copiedKey === 'twos' ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    <span>{copiedKey === 'twos' ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="field-stack">
              <label htmlFor="complement-bin-input" className="field-label">
                Enter a Binary String (0s and 1s) to Decode into Decimal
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
                  {decoded.error}
                </p>
              )}
            </div>

            <div className="complement-answer-stack">
              <div className="complement-answer-row">
                <div>
                  <span className="complement-answer-title">As Unsigned Binary</span>
                  <div className="complement-answer-bits">
                    {decoded.ok ? decoded.unsignedDec : '—'}
                  </div>
                </div>
              </div>
              <div className="complement-answer-row">
                <div>
                  <span className="complement-answer-title">As 1&apos;s Complement</span>
                  <div className="complement-answer-bits">
                    {decoded.ok ? decoded.onesComplementDec : '—'}
                  </div>
                </div>
              </div>
              <div className="complement-answer-row" data-primary="true">
                <div>
                  <span className="complement-answer-title">As 2&apos;s Complement (Standard Signed)</span>
                  <div className="complement-answer-bits">
                    {decoded.ok ? decoded.twosComplementDec : '—'}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        <details className="advanced-disclosure" open={direction === 'decode'}>
          <summary>More options (decode binary to decimal or change fraction bits)</summary>
          <div className="advanced-body">
            <div className="field-stack">
              <span className="field-label">Conversion Direction</span>
              <div className="seg-group" role="group" aria-label="Complement direction">
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={direction === 'encode'}
                  onClick={() => onDirectionChange('encode')}
                >
                  Decimal -&gt; Binary Complement
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={direction === 'decode'}
                  onClick={() => onDirectionChange('decode')}
                >
                  Binary -&gt; Signed Decimal
                </button>
              </div>
            </div>

            <div className="field-stack">
              <span className="field-label">Bits after the binary point (for fractions)</span>
              <div className="seg-group" role="group" aria-label="Fractional bits">
                {allowedFracOptions.map((f) => (
                  <button
                    key={`fb-${f}`}
                    type="button"
                    className="seg-btn"
                    aria-pressed={effectiveFracBits === f}
                    onClick={() => onFracBitsChange(f)}
                  >
                    {f === 0 ? 'None (Whole number)' : `${f} fraction bits`}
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
          title={`MSB (Sign Bit) & LSB Diagram (${displayWidth}-bit)`}
          subtitle="In 2's complement, the leftmost bit (MSB) has a negative value, while all other bits add positive value."
          cells={regModel.cells}
          msb={regModel.msb}
          lsb={regModel.lsb}
          hasFraction={effectiveFracBits > 0}
          isSignedTwos={true}
          onToggleBit={handleToggleRegisterBit}
        />
      )}

      {direction === 'encode' && encoded.ok && encoded.twosValid && (
        <section className="panel" aria-label="How to solve 1's and 2's complement">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">
                How to Find 1&apos;s &amp; 2&apos;s Complement of {encoded.formattedDecimal}
              </h2>
              <p className="panel-desc">
                Follow the 3 simple steps or use the fast right-to-left exam shortcut.
              </p>
            </div>

            <div className="seg-group" role="group" aria-label="Complement explanation style">
              <button
                type="button"
                className="seg-btn"
                aria-pressed={solutionTab === 'steps'}
                onClick={() => setSolutionTab('steps')}
              >
                Step-by-Step Explanation
              </button>
              <button
                type="button"
                className="seg-btn"
                aria-pressed={solutionTab === 'shortcut'}
                onClick={() => setSolutionTab('shortcut')}
              >
                <BoltIcon size={15} />
                <span>3-Second Shortcut</span>
              </button>
              <button
                type="button"
                className="seg-btn"
                aria-pressed={solutionTab === 'both'}
                onClick={() => setSolutionTab('both')}
              >
                Show Both
              </button>
            </div>
          </div>

          {(solutionTab === 'steps' || solutionTab === 'both') && (
            <div className="step-list">
              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">
                    Step 1: Write the positive value |{encoded.formattedDecimal.replace(/^-/, '')}| in {bitWidth} bits
                  </h3>
                </div>
                <p className="step-prose">
                  Convert <code>{encoded.formattedDecimal.replace(/^-/, '')}</code> to binary and pad
                  the left side with zeros so there are exactly <code>{bitWidth}</code> bits:
                </p>
                <div className="formula-box">
                  Positive {bitWidth}-bit binary = <strong>{spaceNibbles(encoded.formattedMagnitudeBits)}</strong>
                </div>
              </div>

              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">Step 2: Find 1&apos;s Complement (Flip every bit)</h3>
                </div>
                {!encoded.onesValid ? (
                  <p className="step-prose">{encoded.onesOverflowReason}</p>
                ) : encoded.isNegative ? (
                  <>
                    <p className="step-prose">
                      Because <code>{encoded.formattedDecimal}</code> is negative, change every{' '}
                      <code>0</code> to <code>1</code> and every <code>1</code> to <code>0</code>:
                    </p>
                    <div className="formula-box">
                      <div>Before flip : {spaceNibbles(encoded.formattedMagnitudeBits)}</div>
                      <div>
                        1&apos;s Comp    : <strong>{spaceNibbles(encoded.formattedOnesBits!)}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="step-prose">
                      Positive numbers do not flip! The 1&apos;s complement stays the same as Step 1:
                    </p>
                    <div className="formula-box">
                      1&apos;s Complement = <strong>{spaceNibbles(encoded.formattedOnesBits!)}</strong>
                    </div>
                  </>
                )}
              </div>

              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">
                    Step 3: Find 2&apos;s Complement (Add +1 to the rightmost bit)
                  </h3>
                </div>
                {encoded.isNegative && encoded.carryTrace ? (
                  <>
                    <p className="step-prose">
                      Take the flipped bits and add <code>1</code> to the last bit on the right (the
                      LSB):
                    </p>
                    <div className="formula-box">
                      <div>
                        Flipped bits :{' '}
                        {spaceNibbles(
                          encoded.magnitudeBits
                            .split('')
                            .map((b) => (b === '1' ? '0' : '1'))
                            .join(''),
                        )}
                      </div>
                      <div>
                        Add +1       : {spaceNibbles(`${'0'.repeat(bitWidth - 1)}1`)}
                      </div>
                      <div>
                        2&apos;s Comp     : <strong>{spaceNibbles(encoded.formattedTwosBits!)}</strong>
                      </div>
                    </div>

                    <details className="advanced-disclosure">
                      <summary>Show detailed bit-by-bit carry table</summary>
                      <div className="table-scroll" style={{ marginTop: 'var(--space-3)' }}>
                        <table className="proof-table">
                          <thead>
                            <tr>
                              <th>Bit</th>
                              <th>Flipped Bit</th>
                              <th>+1 Bit</th>
                              <th>Carry In</th>
                              <th>2&apos;s Result</th>
                              <th>Carry Out</th>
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
                    Positive numbers stay unchanged: 2&apos;s Complement ={' '}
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
                    Fast Shortcut: Scan Right-to-Left for the First &apos;1&apos;
                  </h3>
                  <span className="pill-tag">No carry addition needed</span>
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
                </ol>

                {encoded.shortcut && encoded.isNegative && (
                  <div className="group-grid" style={{ marginTop: 'var(--space-3)' }}>
                    {encoded.shortcut.flippedPrefix.length > 0 && (
                      <div className="group-card">
                        <span className="group-weights">Left side (FLIP bits)</span>
                        <span className="group-bits">
                          {encoded.magnitudeBits.slice(0, encoded.shortcut.flippedPrefix.length)}
                        </span>
                        <span className="group-arrow">becomes</span>
                        <span className="group-digit">{encoded.shortcut.flippedPrefix}</span>
                      </div>
                    )}
                    <div className="group-card">
                      <span className="group-weights">From first 1 to right (KEEP)</span>
                      <span className="group-bits">{encoded.shortcut.keptSuffix}</span>
                      <span className="group-arrow">stays</span>
                      <span className="group-digit">{encoded.shortcut.keptSuffix}</span>
                    </div>
                  </div>
                )}

                <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                  2&apos;s Complement Answer ={' '}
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
