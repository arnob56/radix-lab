import React from 'react';
import type { BitCellDescriptor, BitWidth } from '../engine/types';
import {
  computeComplementFromDecimal,
  decodeBinaryRegister,
} from '../engine/complement';
import { exactPowerOfTwoDecimal } from '../engine/shortcuts';
import { toggleRegisterBit } from '../engine/radix';
import { BitRegisterStrip } from './BitRegisterStrip';
import { BoltIcon } from './Icons';

export type ComplementDirection = 'encode' | 'decode';

const BIT_WIDTHS: BitWidth[] = [4, 8, 16, 32];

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
  const allowedFracOptions = bitWidth === 4 ? [0, 2] : bitWidth === 8 ? [0, 2, 4] : [0, 2, 4, 8];
  const effectiveFracBits = allowedFracOptions.includes(fracBits) ? fracBits : 0;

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
  const qFormat = `Q${displayWidth - effectiveFracBits}.${effectiveFracBits}`;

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
      <section className="panel" aria-label="1's and 2's complement configuration">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">1&apos;s &amp; 2&apos;s Complement Register Inspector</h2>
            <p className="panel-desc">
              Derive signed hardware representations across 4/8/16/32-bit registers (including{' '}
              <code>{qFormat}</code> fixed-point fractional binary) or decode any raw bit pattern.
            </p>
          </div>

          <div className="seg-group" role="group" aria-label="Complement direction">
            <button
              type="button"
              className="seg-btn"
              aria-pressed={direction === 'encode'}
              onClick={() => onDirectionChange('encode')}
            >
              Signed Decimal -&gt; Complement
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={direction === 'decode'}
              onClick={() => onDirectionChange('decode')}
            >
              Binary Pattern -&gt; Decode
            </button>
          </div>
        </div>

        <div className="control-deck">
          <div>
            {direction === 'encode' ? (
              <div className="field-stack">
                <label htmlFor="complement-dec-input" className="field-label">
                  Signed Decimal Value (e.g. -42, +19, -128{effectiveFracBits > 0 ? ', -5.25' : ''})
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
                    <strong>Asymmetric Boundary Note:</strong> {encoded.onesOverflowReason}
                  </p>
                ) : (
                  <p className="field-meta">
                    Format: <code>{qFormat}</code> · 2&apos;s Complement Range:{' '}
                    <code>
                      [{encoded.twosMinDec}, +{encoded.twosMaxDec}]
                    </code>{' '}
                    · 1&apos;s Complement Range:{' '}
                    <code>
                      [{encoded.onesMinDec}, +{encoded.onesMaxDec}]
                    </code>
                  </p>
                )}
              </div>
            ) : (
              <div className="field-stack">
                <label htmlFor="complement-bin-input" className="field-label">
                  Raw Binary Register Pattern (0 and 1 bits)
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
                {!decoded.ok ? (
                  <p className="field-error" role="alert">
                    {decoded.error}
                  </p>
                ) : (
                  <p className="field-meta">
                    Interpreting {decoded.width}-bit pattern (<code>{qFormat}</code>) across
                    Unsigned, 1&apos;s Complement, and 2&apos;s Complement simultaneously.
                  </p>
                )}
              </div>
            )}

            <div className="base-selector-row">
              <div className="field-stack">
                <span className="field-label">Register Width</span>
                <div className="seg-group" role="group" aria-label="Register bit width">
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

              <div className="field-stack">
                <span className="field-label">Fixed-Point Fractional Bits</span>
                <div className="seg-group" role="group" aria-label="Fractional fixed-point bits">
                  {allowedFracOptions.map((f) => (
                    <button
                      key={`fb-${f}`}
                      type="button"
                      className="seg-btn"
                      aria-pressed={effectiveFracBits === f}
                      onClick={() => onFracBitsChange(f)}
                    >
                      {f === 0 ? '0 (Integer)' : `${f} frac`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Summary Tiles */}
          <div>
            {direction === 'encode' ? (
              <div className="complement-summary-grid">
                <div className="summary-tile">
                  <span className="summary-tile-label">Unsigned Magnitude |x|</span>
                  <span className="summary-tile-value">
                    {encoded.ok ? encoded.formattedMagnitudeBits : '—'}
                  </span>
                  <span className="field-meta">Padded to {bitWidth} bits</span>
                </div>

                <div className="summary-tile">
                  <span className="summary-tile-label">1&apos;s Complement</span>
                  <span className="summary-tile-value">
                    {!encoded.ok
                      ? '—'
                      : encoded.onesValid && encoded.formattedOnesBits
                        ? encoded.formattedOnesBits
                        : 'Overflow'}
                  </span>
                  <span className="field-meta">
                    {!encoded.ok
                      ? 'Awaiting valid input'
                      : encoded.hasNegativeZeroNote
                        ? `Note: ${'1'.repeat(bitWidth)} is -0`
                        : encoded.onesValid
                          ? 'Bitwise invert if negative'
                          : `Range [${encoded.onesMinDec}, +${encoded.onesMaxDec}]`}
                  </span>
                </div>

                <div className="summary-tile">
                  <span className="summary-tile-label">2&apos;s Complement</span>
                  <span className="summary-tile-value">
                    {!encoded.ok
                      ? '—'
                      : encoded.twosValid && encoded.formattedTwosBits
                        ? encoded.formattedTwosBits
                        : 'Overflow'}
                  </span>
                  <span className="field-meta">
                    {!encoded.ok
                      ? 'Awaiting valid input'
                      : encoded.twosValid && encoded.twosHex
                        ? `Hex: 0x${encoded.twosHex}`
                        : `Range [${encoded.twosMinDec}, +${encoded.twosMaxDec}]`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="complement-summary-grid">
                <div className="summary-tile">
                  <span className="summary-tile-label">As Unsigned Integer</span>
                  <span className="summary-tile-value">
                    {decoded.ok ? decoded.unsignedDec : '—'}
                  </span>
                  <span className="field-meta">All bits carry positive weight</span>
                </div>

                <div className="summary-tile">
                  <span className="summary-tile-label">As 1&apos;s Complement</span>
                  <span className="summary-tile-value">
                    {decoded.ok ? decoded.onesComplementDec : '—'}
                  </span>
                  <span className="field-meta">
                    {decoded.isOnesNegativeZero ? 'All-ones represents negative zero (-0)' : 'MSB = sign, invert if 1'}
                  </span>
                </div>

                <div className="summary-tile">
                  <span className="summary-tile-label">As 2&apos;s Complement</span>
                  <span className="summary-tile-value">
                    {decoded.ok ? decoded.twosComplementDec : '—'}
                  </span>
                  <span className="field-meta">Standard CPU signed value</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {((direction === 'encode' && encoded.ok && encoded.twosValid) ||
        (direction === 'decode' && decoded.ok)) && (
        <BitRegisterStrip
          title={`Signed ${displayWidth}-Bit 2's Complement Register (${qFormat})`}
          subtitle="MSB carries negative sign weight (-2^(N-1)); all remaining bits carry positive positional weights. Click any bit to toggle."
          cells={regModel.cells}
          msb={regModel.msb}
          lsb={regModel.lsb}
          hasFraction={effectiveFracBits > 0}
          isSignedTwos={true}
          onToggleBit={handleToggleRegisterBit}
        />
      )}

      {direction === 'encode' && encoded.ok && encoded.twosValid && (
        <div className="derivation-grid">
          {/* LEFT: Formal 1's and 2's Complement Derivation */}
          <section className="panel" aria-label="Standard Complement Step-by-Step Process">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">Standard Step-by-Step Process</h2>
                <p className="panel-desc">
                  Formal digital-logic derivation of {bitWidth}-bit 1&apos;s and 2&apos;s complement
                  for <code>{encoded.formattedDecimal}</code>.
                </p>
              </div>
              <span className="pill-tag">{bitWidth}-Bit Signed Proof</span>
            </div>

            <div className="step-list">
              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">
                    Step 1: Magnitude |{encoded.formattedDecimal}| in {bitWidth}-Bit Binary
                  </h3>
                  <span className="pill-tag">{qFormat}</span>
                </div>
                <p className="step-prose">
                  {encoded.isFixedPoint ? (
                    <>
                      Multiply <code>|{encoded.formattedDecimal}|</code> by{' '}
                      <code>2^{effectiveFracBits}</code> to obtain integer scaled units (
                      <code>{(encoded.scaledValue < 0n ? -encoded.scaledValue : encoded.scaledValue).toString()}</code>
                      ), write in binary, and pad on the left with zeros to fill all{' '}
                      <code>{bitWidth}</code> bits:
                    </>
                  ) : (
                    <>
                      Convert the unsigned magnitude{' '}
                      <code>{encoded.formattedDecimal.replace(/^-/, '')}</code> to binary and pad on
                      the left with zeros to fill all <code>{bitWidth}</code> register bits:
                    </>
                  )}
                </p>
                <div className="formula-box">
                  |{encoded.formattedDecimal}| -&gt; <strong>{encoded.formattedMagnitudeBits}</strong>
                </div>
              </div>

              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">Step 2: 1&apos;s Complement (Bitwise Inversion)</h3>
                  <span className={`pill-tag ${encoded.onesValid ? '' : 'badge-danger'}`}>
                    {encoded.onesValid ? 'Invert 0 <-> 1' : '1s Range Overflow'}
                  </span>
                </div>
                {!encoded.onesValid ? (
                  <p className="step-prose">{encoded.onesOverflowReason}</p>
                ) : encoded.isNegative ? (
                  <>
                    <p className="step-prose">
                      Because the input is negative, flip every bit of the {bitWidth}-bit magnitude
                      (<code>0 -&gt; 1</code> and <code>1 -&gt; 0</code>):
                    </p>
                    <div className="formula-box">
                      <div>Magnitude : {encoded.formattedMagnitudeBits}</div>
                      <div>
                        1&apos;s Comp  : <strong>{encoded.formattedOnesBits}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="step-prose">
                      Because the input is non-negative (sign bit <code>MSB = 0</code>), 1&apos;s
                      complement is identical to the padded magnitude.
                      {encoded.hasNegativeZeroNote &&
                        ` (Note: 1's complement also has a second zero representation ${'1'.repeat(
                          bitWidth,
                        )} for -0.)`}
                    </p>
                    <div className="formula-box">
                      1&apos;s Complement = <strong>{encoded.formattedOnesBits}</strong>
                    </div>
                  </>
                )}
              </div>

              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">
                    Step 3: 2&apos;s Complement (Add +1 ULP to LSB of 1&apos;s Complement)
                  </h3>
                  <span className="pill-tag">Ripple-Carry Addition</span>
                </div>
                {encoded.isNegative && encoded.carryTrace ? (
                  <>
                    <p className="step-prose">
                      Invert the {bitWidth}-bit pattern and add <code>1</code> to the Least
                      Significant Bit (weight <code>{encoded.lsbWeightDec}</code>), propagating any
                      carries right-to-left:
                    </p>
                    <div className="formula-box" style={{ marginBottom: 'var(--space-3)' }}>
                      <div>Carry-In  : {encoded.carryRowString}</div>
                      <div>Inverted  : {encoded.magnitudeBits.split('').map((b) => (b === '1' ? '0' : '1')).join('')}</div>
                      <div>Add +1 LSB: {'0'.repeat(bitWidth - 1)}1</div>
                      <div>
                        2&apos;s Comp  : <strong>{encoded.twosBits}</strong>
                        {encoded.isFixedPoint ? ` (${encoded.formattedTwosBits})` : ''}
                      </div>
                    </div>

                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>Bit</th>
                            <th>1&apos;s Bit</th>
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
                                b{c.power}
                                {idx === 0 ? ' (MSB)' : idx === encoded.carryTrace!.length - 1 ? ' (LSB)' : ''}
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
                  </>
                ) : (
                  <div className="formula-box">
                    Non-negative value: 2&apos;s Complement ={' '}
                    <strong>{encoded.formattedTwosBits}</strong> (Hex <code>0x{encoded.twosHex}</code>)
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* RIGHT: 2's Complement Right-to-Left First-1 Shortcut */}
          <section className="panel" aria-label="2's Complement Shortcut Technique">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <BoltIcon size={17} />
                    <span>Shortcut: Right-to-Left First-&apos;1&apos; Scan</span>
                  </span>
                </h2>
                <p className="panel-desc">
                  Compute 2&apos;s complement mentally in a single pass without inverting twice or
                  tracking ripple carries.
                </p>
              </div>
              <span className="pill-tag">Exam / Whiteboard Trick</span>
            </div>

            <div className="step-list">
              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">The 3-Second Rule (For Negative Numbers)</h3>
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
                  <li>Write the {bitWidth}-bit positive binary magnitude.</li>
                  <li>
                    Scan from the <strong>LSB (rightmost bit)</strong> toward the left until you hit
                    the <strong>very first 1</strong>.
                  </li>
                  <li>
                    <strong>Keep</strong> all bits from the LSB up to and including that first{' '}
                    <code>1</code> unchanged.
                  </li>
                  <li>
                    <strong>Flip</strong> every remaining bit to the left of that first{' '}
                    <code>1</code>.
                  </li>
                </ol>
              </div>

              {encoded.shortcut && (
                <div className="step-block">
                  <div className="step-head">
                    <h3 className="step-title">Applied to {encoded.formattedDecimal}</h3>
                  </div>
                  <p className="step-prose">{encoded.shortcut.explanation}</p>

                  {encoded.isNegative && (
                    <div className="group-grid">
                      {encoded.shortcut.flippedPrefix.length > 0 && (
                        <div className="group-card">
                          <span className="group-weights">Left of First 1 (FLIP)</span>
                          <span className="group-bits">
                            {encoded.magnitudeBits.slice(0, encoded.shortcut.flippedPrefix.length)}
                          </span>
                          <span className="group-arrow">Invert 0 &lt;-&gt; 1</span>
                          <span className="group-digit">{encoded.shortcut.flippedPrefix}</span>
                        </div>
                      )}

                      <div className="group-card">
                        <span className="group-weights">First 1 Through LSB (KEEP)</span>
                        <span className="group-bits">{encoded.shortcut.keptSuffix}</span>
                        <span className="group-arrow">Copy unchanged</span>
                        <span className="group-digit">{encoded.shortcut.keptSuffix}</span>
                      </div>
                    </div>
                  )}

                  <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                    Combined 2&apos;s Complement: <strong>{encoded.formattedTwosBits}</strong>
                  </div>
                </div>
              )}

              <div className="step-block">
                <div className="step-head">
                  <h3 className="step-title">Why This Shortcut Always Works</h3>
                </div>
                <p className="step-prose">
                  Trailing <code>0</code>s on the right of the magnitude invert to trailing{' '}
                  <code>1</code>s in 1&apos;s complement, and the first <code>1</code> inverts to{' '}
                  <code>0</code>. Adding <code>+1</code> ripples a carry across all those trailing{' '}
                  <code>1</code>s (turning them back to <code>0</code>) and stops at that{' '}
                  <code>0</code> (turning it back into <code>1</code>) — leaving everything from the
                  first <code>1</code> rightward identical to the original magnitude!
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {direction === 'decode' && decoded.ok && (
        <section className="panel" aria-label="Binary register decoding explanation">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Step-by-Step Signed Register Decoding</h2>
              <p className="panel-desc">
                How hardware interprets <code>{decoded.formattedBits}</code> under each convention:
              </p>
            </div>
          </div>

          <div className="step-list">
            <div className="step-block">
              <div className="step-head">
                <h3 className="step-title">2&apos;s Complement Sign-Weight Formula</h3>
                <span className="pill-tag badge-msb">MSB = {decoded.msb}</span>
              </div>
              <p className="step-prose">
                In 2&apos;s complement, the MSB carries negative weight while all lower bits carry
                positive weight:
              </p>
              <div className="formula-box">
                <strong>{decoded.twosExpansionFormula}</strong>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
};
