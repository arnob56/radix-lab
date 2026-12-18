import React, { useState } from 'react';
import type { Base, BitGroupBlock } from '../engine/types';
import { convertAllBases, toggleRegisterBit } from '../engine/radix';
import { BitRegisterStrip } from './BitRegisterStrip';
import { ArrowRightIcon, BoltIcon, CheckIcon, CopyIcon, SwapIcon } from './Icons';

const BASES: { base: Base; short: string; name: string }[] = [
  { base: 2, short: 'BIN (2)', name: 'Binary' },
  { base: 8, short: 'OCT (8)', name: 'Octal' },
  { base: 10, short: 'DEC (10)', name: 'Decimal' },
  { base: 16, short: 'HEX (16)', name: 'Hexadecimal' },
];

const PRECISIONS = [4, 8, 12, 16] as const;

interface BaseConversionViewProps {
  inputValue: string;
  fromBase: Base;
  toBase: Base;
  precision: number;
  onInputChange: (val: string) => void;
  onFromBaseChange: (base: Base) => void;
  onToBaseChange: (base: Base) => void;
  onSwapBases: () => void;
  onPrecisionChange: (prec: number) => void;
  onInspectComplement: (decimalVal: string) => void;
}

const GroupBlocksRow: React.FC<{ groups: BitGroupBlock[] }> = ({ groups }) => {
  const intGroups = groups.filter((g) => !g.isFractional);
  const fracGroups = groups.filter((g) => g.isFractional);

  return (
    <div className="group-grid">
      {intGroups.map((g, i) => (
        <div key={`ig-${i}`} className="group-card">
          <span className="group-weights">{g.weightsLabel}</span>
          <span className="group-bits">{g.bits}</span>
          <span className="group-arrow">{g.activeWeightsSum}</span>
          <span className="group-digit">{g.digit}</span>
        </div>
      ))}
      {fracGroups.length > 0 && (
        <>
          <div className="group-card-radix" aria-label="Radix point">
            .
          </div>
          {fracGroups.map((g, i) => (
            <div key={`fg-${i}`} className="group-card">
              <span className="group-weights">{g.weightsLabel}</span>
              <span className="group-bits">{g.bits}</span>
              <span className="group-arrow">{g.activeWeightsSum}</span>
              <span className="group-digit">{g.digit}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
};

export const BaseConversionView: React.FC<BaseConversionViewProps> = ({
  inputValue,
  fromBase,
  toBase,
  precision,
  onInputChange,
  onFromBaseChange,
  onToBaseChange,
  onSwapBases,
  onPrecisionChange,
  onInspectComplement,
}) => {
  const [copiedBase, setCopiedBase] = useState<Base | null>(null);
  const bundle = convertAllBases(inputValue, fromBase, toBase, precision);

  const handleCopyValue = (base: Base, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedBase(base);
    setTimeout(() => setCopiedBase((prev) => (prev === base ? null : prev)), 1500);
  };

  const handleBitToggle = (bitIndexFromLeft: number) => {
    if (!bundle.ok) return;
    const toggledBinUnsigned = toggleRegisterBit(bundle.register.unsignedBinary, bitIndexFromLeft);
    const signedBin = bundle.parsed.sign === -1 ? `-${toggledBinUnsigned}` : toggledBinUnsigned;
    if (fromBase === 2) {
      onInputChange(signedBin);
    } else {
      const reconv = convertAllBases(signedBin, 2, fromBase, Math.max(precision, 12));
      if (reconv.ok) {
        onInputChange(reconv.outputs[fromBase].formatted);
      }
    }
  };

  return (
    <>
      <section className="panel" aria-label="Base conversion controls and live readout">
        <div className="control-deck">
          <div>
            <div className="field-stack">
              <label htmlFor="radix-source-input" className="field-label">
                Input Value (Supports Integers, Radix Fractions like 25.625, and Negative Sign)
              </label>
              <input
                id="radix-source-input"
                type="text"
                className="field-input"
                value={inputValue}
                onChange={(e) => onInputChange(e.target.value)}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!bundle.ok}
                aria-describedby="radix-input-feedback"
                placeholder="Enter number (e.g. 25.625 or 2F.A)"
              />
              {!bundle.ok ? (
                <p id="radix-input-feedback" className="field-error" role="alert">
                  {bundle.error}
                </p>
              ) : (
                <p id="radix-input-feedback" className="field-meta">
                  Parsed Base-{fromBase} value:{' '}
                  <code>
                    {bundle.parsed.sign === -1 ? '-' : ''}
                    {bundle.parsed.intDigits}
                    {bundle.parsed.fracDigits ? `.${bundle.parsed.fracDigits}` : ''}
                  </code>
                  {bundle.parsed.fracNum > 0n && (
                    <>
                      {' '}
                      (exact rational fractional part:{' '}
                      <code>
                        {bundle.parsed.fracNum.toString()}/{bundle.parsed.fracDen.toString()}
                      </code>
                      )
                    </>
                  )}
                </p>
              )}
            </div>

            <div className="base-selector-row">
              <div className="field-stack">
                <span className="field-label">From Base</span>
                <div className="seg-group" role="group" aria-label="Source base">
                  {BASES.map((b) => (
                    <button
                      key={`from-${b.base}`}
                      type="button"
                      className="seg-btn"
                      aria-pressed={fromBase === b.base}
                      onClick={() => onFromBaseChange(b.base)}
                    >
                      {b.short}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-icon"
                onClick={onSwapBases}
                aria-label="Swap source and target bases"
                title="Swap source and target bases"
              >
                <SwapIcon size={16} />
              </button>

              <div className="field-stack">
                <span className="field-label">To Base (Walkthrough Target)</span>
                <div className="seg-group" role="group" aria-label="Target base">
                  {BASES.map((b) => (
                    <button
                      key={`to-${b.base}`}
                      type="button"
                      className="seg-btn"
                      aria-pressed={toBase === b.base}
                      onClick={() => onToBaseChange(b.base)}
                    >
                      {b.short}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="base-selector-row">
              <div className="field-stack">
                <span className="field-label">Fractional Radix Places</span>
                <div className="seg-group" role="group" aria-label="Fractional precision places">
                  {PRECISIONS.map((p) => (
                    <button
                      key={`prec-${p}`}
                      type="button"
                      className="seg-btn"
                      aria-pressed={precision === p}
                      onClick={() => onPrecisionChange(p)}
                    >
                      {p} digits
                    </button>
                  ))}
                </div>
              </div>

              {bundle.ok && bundle.parsed.sign === -1 && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onInspectComplement(bundle.outputs[10].formatted)}
                >
                  <span>Inspect {bundle.outputs[10].formatted} in 1&apos;s &amp; 2&apos;s Complement</span>
                  <ArrowRightIcon size={15} />
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="panel-head">
              <div>
                <h2 className="panel-title">Simultaneous 4-Base Readout</h2>
                <p className="panel-desc">
                  Select any row to focus its step-by-step derivation below.
                </p>
              </div>
            </div>

            <div className="readout-list">
              {BASES.map((b) => {
                const out = bundle.ok ? bundle.outputs[b.base] : null;
                const isTarget = toBase === b.base;
                return (
                  <div
                    key={`readout-${b.base}`}
                    className="readout-row"
                    data-active-target={isTarget ? 'true' : 'false'}
                  >
                    <div className="readout-base-tag">
                      <span className="readout-base-name">{b.name}</span>
                      <span className="readout-base-radix">Base {b.base}</span>
                    </div>

                    <div className="readout-value-col">
                      <div className="readout-value">{out ? out.formatted : '—'}</div>
                      {out && !out.terminates && out.cycleNotation && (
                        <span className="pill-tag">Repeating: {out.cycleNotation}</span>
                      )}
                    </div>

                    <div className="topbar-actions">
                      {!isTarget && (
                        <button
                          type="button"
                          className="chip-btn"
                          onClick={() => onToBaseChange(b.base)}
                        >
                          Show Steps
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-icon"
                        disabled={!out}
                        onClick={() => out && handleCopyValue(b.base, out.formatted)}
                        aria-label={`Copy ${b.name} value`}
                        title={`Copy ${b.name} value`}
                      >
                        {copiedBase === b.base ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {bundle.ok && (
        <>
          <BitRegisterStrip
            cells={bundle.register.cells}
            msb={bundle.register.msb}
            lsb={bundle.register.lsb}
            hasFraction={bundle.register.hasFraction}
            truncatedDisplay={bundle.register.truncatedDisplay}
            onToggleBit={handleBitToggle}
          />

          <div className="derivation-grid">
            {/* LEFT: Formal Mathematical Proof */}
            <section className="panel" aria-label="Standard Step-by-Step Process">
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">Standard Step-by-Step Process</h2>
                  <p className="panel-desc">{bundle.proof.summary}</p>
                </div>
                <span className="pill-tag">{bundle.proof.title}</span>
              </div>

              <div className="step-list">
                {bundle.parsed.sign === -1 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">Sign Handling</h3>
                      <span className="pill-tag">Signed Magnitude</span>
                    </div>
                    <p className="step-prose">
                      Positional base conversion converts the unsigned magnitude{' '}
                      <code>
                        {bundle.parsed.intDigits}
                        {bundle.parsed.fracDigits ? `.${bundle.parsed.fracDigits}` : ''}
                      </code>{' '}
                      and preserves the leading minus sign (<code>-</code>). For hardware signed bit
                      registers without a minus symbol, switch to{' '}
                      <strong>1&apos;s &amp; 2&apos;s Complement</strong> mode.
                    </p>
                  </div>
                )}

                {bundle.proof.positionalTerms.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        Stage 1: Positional Power Expansion (Base {fromBase} to Base 10)
                      </h3>
                      <span className="pill-tag">Sum of d_i x {fromBase}^i</span>
                    </div>
                    <p className="step-prose">
                      Multiply each digit by <code>{fromBase}^position</code> (positive powers left
                      of the radix point, negative powers right of the radix point) and add all
                      contributions:
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>Digit</th>
                            <th>Decimal Digit</th>
                            <th>Position Weight</th>
                            <th>Decimal Weight</th>
                            <th>Contribution</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bundle.proof.positionalTerms.map((t, idx) => (
                            <tr key={`pos-${idx}`}>
                              <td>{t.digitChar}</td>
                              <td>{t.digitValue}</td>
                              <td>
                                {t.base}^{t.power}
                              </td>
                              <td>{t.weightDecimal}</td>
                              <td className="proof-highlight">{t.termDecimal}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                      {bundle.proof.positionalTerms
                        .map((t) => `(${t.digitValue} x ${t.base}^${t.power})`)
                        .join(' + ')}{' '}
                      = <strong>{bundle.outputs[10].formatted.replace(/^-/, '')}</strong> (Base 10)
                    </div>
                  </div>
                )}

                {bundle.proof.intDivSteps.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bundle.proof.positionalTerms.length > 0 ? 'Stage 2A' : 'Stage 1'}: Integer
                        Part via Repeated Division by {toBase}
                      </h3>
                      <span className="pill-tag">Read Remainders Bottom-Up</span>
                    </div>
                    <p className="step-prose">
                      Divide the decimal integer{' '}
                      <code>{bundle.parsed.intValue.toString(10)}</code> repeatedly by{' '}
                      <code>{toBase}</code> until the quotient reaches <code>0</code>. The first
                      remainder becomes the integer <strong>LSB</strong> and the final remainder
                      becomes the <strong>MSB</strong>.
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>Step</th>
                            <th>Division</th>
                            <th>Quotient</th>
                            <th>Remainder (Dec)</th>
                            <th>Base-{toBase} Digit</th>
                            <th>Bit Role</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bundle.proof.intDivSteps.map((s) => (
                            <tr key={`div-${s.stepNumber}`}>
                              <td>{s.stepNumber}</td>
                              <td>
                                {s.dividend} / {s.divisor}
                              </td>
                              <td>{s.quotient}</td>
                              <td>{s.remainderDec}</td>
                              <td className="proof-highlight">{s.remainderDigit}</td>
                              <td>{s.roleNote ?? '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                      Reading remainders bottom-to-top: <strong>{bundle.outputs[toBase].intStr}</strong>{' '}
                      (Base {toBase})
                    </div>
                  </div>
                )}

                {bundle.proof.fracMultSteps.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bundle.proof.positionalTerms.length > 0 ? 'Stage 2B' : 'Stage 2'}:
                        Fractional Part via Repeated Multiplication by {toBase}
                      </h3>
                      <span className="pill-tag">Read Carries Top-Down</span>
                    </div>
                    <p className="step-prose">
                      Multiply the fractional remainder repeatedly by <code>{toBase}</code>. Record
                      each whole-number integer carry from top to bottom until the remaining
                      fraction reaches <code>0</code> (or repeats a previously seen remainder):
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>Step</th>
                            <th>Multiplication</th>
                            <th>Product</th>
                            <th>Integer Carry</th>
                            <th>Base-{toBase} Digit</th>
                            <th>Remaining Fraction</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bundle.proof.fracMultSteps.map((m) => (
                            <tr key={`mult-${m.stepNumber}`}>
                              <td>-{m.stepNumber}</td>
                              <td>
                                {m.inputFractionDec} x {m.multiplier}
                              </td>
                              <td>{m.productDec}</td>
                              <td>{m.carryDec}</td>
                              <td className="proof-highlight">{m.carryDigit}</td>
                              <td>
                                {m.remainderFractionDec}
                                {m.remainderFractionDec === '0' ? ' (Terminates)' : ''}
                                {m.repeatedCycleHit ? ' (Cycle repeats)' : ''}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                      Reading carries top-to-bottom: <strong>.{bundle.outputs[toBase].fracStr}</strong>
                      {!bundle.outputs[toBase].terminates && bundle.outputs[toBase].cycleNotation && (
                        <> (Exact repeating cycle: {bundle.outputs[toBase].cycleNotation})</>
                      )}
                    </div>
                  </div>
                )}

                <div className="step-block">
                  <div className="step-head">
                    <h3 className="step-title">Verified Result</h3>
                    <span
                      className={`pill-tag ${
                        bundle.outputs[toBase].terminates ? 'badge-ok' : ''
                      }`}
                    >
                      {bundle.outputs[toBase].terminates
                        ? 'Exact Representation'
                        : `Truncated to ${precision} places`}
                    </span>
                  </div>
                  <div className="formula-box">
                    <strong>{bundle.proof.finalAssembly}</strong>
                  </div>
                </div>
              </div>
            </section>

            {/* RIGHT: Fast Mental / Exam Shortcut Technique */}
            <section className="panel" aria-label="Fast Shortcut Technique">
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <BoltIcon size={17} />
                      <span>Shortcut Technique: {bundle.shortcut.title}</span>
                    </span>
                  </h2>
                  <p className="panel-desc">{bundle.shortcut.whyFaster}</p>
                </div>
                <span className="pill-tag">{bundle.shortcut.badge}</span>
              </div>

              <div className="step-list">
                <div className="step-block">
                  <div className="step-head">
                    <h3 className="step-title">How to Do It Fast by Hand</h3>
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
                    {bundle.shortcut.steps.map((stepText, idx) => (
                      <li key={`sc-step-${idx}`}>{stepText}</li>
                    ))}
                  </ol>
                </div>

                {bundle.shortcut.sourceGroups.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bundle.shortcut.kind === 'binary-bridge'
                          ? `Pass 1: Expand Base-${fromBase} Digits to Binary`
                          : 'Direct Bit-Block Mapping'}
                      </h3>
                      <span className="pill-tag">
                        {bundle.shortcut.kind === 'binary-bridge'
                          ? fromBase === 8
                            ? '4-2-1 Triads'
                            : '8-4-2-1 Nibbles'
                          : bundle.shortcut.groupWidth === 3
                            ? '4-2-1 Triads'
                            : '8-4-2-1 Nibbles'}
                      </span>
                    </div>
                    <GroupBlocksRow groups={bundle.shortcut.sourceGroups} />
                  </div>
                )}

                {bundle.shortcut.targetGroups && bundle.shortcut.targetGroups.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        Pass 2: Regroup Binary Stream Outward from Radix Point into Base {toBase}
                      </h3>
                      <span className="pill-tag">
                        {toBase === 8 ? '4-2-1 Triads' : '8-4-2-1 Nibbles'}
                      </span>
                    </div>
                    <GroupBlocksRow groups={bundle.shortcut.targetGroups} />
                  </div>
                )}

                {bundle.shortcut.powerWeights && bundle.shortcut.powerWeights.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">Active Power-of-Two Weight Strip</h3>
                      <span className="pill-tag">Sum 1-Bit Columns Only</span>
                    </div>
                    <div className="group-grid">
                      {bundle.shortcut.powerWeights.map((pw) => (
                        <div
                          key={`pw-${pw.power}`}
                          className="group-card"
                          style={{
                            opacity: pw.bit === '1' ? 1 : 0.45,
                          }}
                        >
                          <span className="group-weights">2^{pw.power}</span>
                          <span className="group-bits">{pw.bit}</span>
                          <span className="group-digit">
                            {pw.bit === '1' ? pw.weightStr : '0'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {bundle.shortcut.hornerSteps && bundle.shortcut.hornerSteps.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">Horner&apos;s Left-to-Right Multiply-Add Chain</h3>
                      <span className="pill-tag">No Large Exponents Needed</span>
                    </div>
                    <div className="formula-box">
                      {bundle.shortcut.hornerSteps.map((line, idx) => (
                        <div key={`horner-${idx}`}>{line}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
};
