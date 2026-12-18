import React, { useState } from 'react';
import type { Base, BitGroupBlock } from '../engine/types';
import { convertAllBases, toggleRegisterBit } from '../engine/radix';
import { BitRegisterStrip } from './BitRegisterStrip';
import { ArrowRightIcon, BoltIcon, CheckIcon, CopyIcon, SwapIcon } from './Icons';

const BASES: { base: Base; label: string; name: string; hint: string }[] = [
  { base: 10, label: 'Decimal (Base 10)', name: 'Decimal', hint: 'e.g. 25.625' },
  { base: 2, label: 'Binary (Base 2)', name: 'Binary', hint: 'e.g. 11001.101' },
  { base: 8, label: 'Octal (Base 8)', name: 'Octal', hint: 'e.g. 31.5' },
  { base: 16, label: 'Hexadecimal (Base 16)', name: 'Hexadecimal', hint: 'e.g. 2F.A' },
];

const QUICK_EXAMPLES: { label: string; val: string; from: Base; to: Base }[] = [
  { label: '25.625 (Dec -> Bin)', val: '25.625', from: 10, to: 2 },
  { label: '101101.101 (Bin -> Hex)', val: '101101.101', from: 2, to: 16 },
  { label: '2F.A (Hex -> Oct)', val: '2F.A', from: 16, to: 8 },
  { label: '0.1 (Repeating fraction)', val: '0.1', from: 10, to: 2 },
];

const PRECISIONS = [4, 8, 12, 16] as const;

type SolutionTab = 'steps' | 'shortcut' | 'both';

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
          <span className="group-weights">Weights {g.weightsLabel}</span>
          <span className="group-bits">{g.bits}</span>
          <span className="group-arrow">{g.activeWeightsSum}</span>
          <span className="group-digit">{g.digit}</span>
        </div>
      ))}
      {fracGroups.length > 0 && (
        <>
          <div className="group-card-radix" aria-label="Decimal point">
            .
          </div>
          {fracGroups.map((g, i) => (
            <div key={`fg-${i}`} className="group-card">
              <span className="group-weights">Weights {g.weightsLabel}</span>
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
  const [copiedBase, setCopiedBase] = useState<Base | 'hero' | null>(null);
  const [solutionTab, setSolutionTab] = useState<SolutionTab>('steps');

  const bundle = convertAllBases(inputValue, fromBase, toBase, precision);
  const fromMeta = BASES.find((b) => b.base === fromBase)!;
  const toMeta = BASES.find((b) => b.base === toBase)!;

  const handleCopy = (key: Base | 'hero', text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedBase(key);
    setTimeout(() => setCopiedBase((prev) => (prev === key ? null : prev)), 1500);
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
      {/* 1. Simple, Clean Converter Card */}
      <section className="panel" aria-label="Number base converter">
        <div className="converter-picker-grid">
          <div className="field-stack">
            <label htmlFor="from-base-select" className="field-label">
              Convert From
            </label>
            <select
              id="from-base-select"
              className="base-select"
              value={fromBase}
              onChange={(e) => onFromBaseChange(Number(e.target.value) as Base)}
            >
              {BASES.map((b) => (
                <option key={`opt-from-${b.base}`} value={b.base}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onSwapBases}
            aria-label="Swap From and To bases"
            title="Swap From and To bases"
          >
            <SwapIcon size={17} />
          </button>

          <div className="field-stack">
            <label htmlFor="to-base-select" className="field-label">
              Convert To
            </label>
            <select
              id="to-base-select"
              className="base-select"
              value={toBase}
              onChange={(e) => onToBaseChange(Number(e.target.value) as Base)}
            >
              {BASES.map((b) => (
                <option key={`opt-to-${b.base}`} value={b.base}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-stack">
          <label htmlFor="radix-source-input" className="field-label">
            Enter {fromMeta.name} Number (whole numbers or fractions)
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
            placeholder={fromMeta.hint}
          />
          {!bundle.ok && (
            <p id="radix-input-feedback" className="field-error" role="alert">
              {bundle.error}
            </p>
          )}
        </div>

        <div className="examples-row">
          <span className="examples-label">Try an example:</span>
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              className="chip-btn"
              aria-pressed={
                inputValue === ex.val && fromBase === ex.from && toBase === ex.to
              }
              onClick={() => {
                onInputChange(ex.val);
                onFromBaseChange(ex.from);
                onToBaseChange(ex.to);
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>

        {bundle.ok && (
          <>
            {/* Big Clear Result Banner */}
            <div className="hero-answer-box" aria-live="polite">
              <div>
                <span className="hero-answer-label">
                  {toMeta.name} Result (Base {toBase})
                </span>
                <div className="hero-answer-value">{bundle.outputs[toBase].formatted}</div>
                {!bundle.outputs[toBase].terminates && bundle.outputs[toBase].cycleNotation && (
                  <span className="field-meta">
                    Repeating pattern: <code>{bundle.outputs[toBase].cycleNotation}</code>
                  </span>
                )}
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleCopy('hero', bundle.outputs[toBase].formatted)}
              >
                {copiedBase === 'hero' ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                <span>{copiedBase === 'hero' ? 'Copied' : 'Copy Result'}</span>
              </button>
            </div>

            {/* Clean 4-Base Overview */}
            <div className="all-bases-grid" aria-label="All 4 number bases">
              {BASES.map((b) => {
                const out = bundle.outputs[b.base];
                return (
                  <div
                    key={`mini-${b.base}`}
                    className="base-mini-card"
                    data-active={toBase === b.base ? 'true' : 'false'}
                  >
                    <button
                      type="button"
                      className="base-mini-select"
                      onClick={() => onToBaseChange(b.base)}
                    >
                      <span className="base-mini-title">
                        {b.name} (Base {b.base})
                      </span>
                      <span className="base-mini-val">{out.formatted}</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
                      onClick={() => handleCopy(b.base, out.formatted)}
                      aria-label={`Copy ${b.name} value`}
                      title={`Copy ${b.name} value`}
                    >
                      {copiedBase === b.base ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    </button>
                  </div>
                );
              })}
            </div>

            {bundle.parsed.sign === -1 && (
              <div style={{ marginTop: 'var(--space-4)' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onInspectComplement(bundle.outputs[10].formatted)}
                >
                  <span>
                    See {bundle.outputs[10].formatted} in 1&apos;s &amp; 2&apos;s Complement
                  </span>
                  <ArrowRightIcon size={15} />
                </button>
              </div>
            )}

            <details className="advanced-disclosure">
              <summary>More settings (fraction digits: {precision})</summary>
              <div className="advanced-body">
                <div className="field-stack">
                  <span className="field-label">Digits shown after the point for fractions</span>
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
              </div>
            </details>
          </>
        )}
      </section>

      {bundle.ok && (
        <>
          {/* 2. MSB & LSB Interactive Bit Boxes */}
          <BitRegisterStrip
            cells={bundle.register.cells}
            msb={bundle.register.msb}
            lsb={bundle.register.lsb}
            hasFraction={bundle.register.hasFraction}
            truncatedDisplay={bundle.register.truncatedDisplay}
            onToggleBit={handleBitToggle}
          />

          {/* 3. Calm Tabbed Solution Card: Step-by-Step vs. Fast Shortcut */}
          <section className="panel" aria-label="How to solve this conversion">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">
                  How to Convert {bundle.parsed.trimmed} ({fromMeta.name} to {toMeta.name})
                </h2>
                <p className="panel-desc">
                  Choose the standard classroom method or the fast exam shortcut.
                </p>
              </div>

              <div className="seg-group" role="group" aria-label="Explanation style">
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
                  <span>Fast Shortcut</span>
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
                {bundle.proof.positionalTerms.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        Step 1: Multiply each {fromMeta.name} digit by its place value ({fromBase}^n)
                      </h3>
                      <span className="pill-tag">Convert to Decimal</span>
                    </div>
                    <p className="step-prose">
                      Digits left of the dot use positive powers (<code>{fromBase}^0, {fromBase}^1...</code>).
                      Digits right of the dot use negative powers (<code>{fromBase}^-1, {fromBase}^-2...</code>).
                      Add all the results together:
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>Digit</th>
                            <th>Value</th>
                            <th>Place Power</th>
                            <th>Place Worth</th>
                            <th>Digit x Worth</th>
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
                      Total ={' '}
                      {bundle.proof.positionalTerms.map((t) => t.termDecimal).join(' + ')} ={' '}
                      <strong>{bundle.outputs[10].formatted.replace(/^-/, '')}</strong> (in Decimal)
                    </div>
                  </div>
                )}

                {bundle.proof.intDivSteps.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bundle.proof.positionalTerms.length > 0 ? 'Step 2' : 'Step 1'}: Divide the
                        whole number ({bundle.parsed.intValue.toString(10)}) repeatedly by {toBase}
                      </h3>
                      <span className="pill-tag">Read remainders bottom to top</span>
                    </div>
                    <p className="step-prose">
                      Keep dividing the quotient by <code>{toBase}</code> until you reach{' '}
                      <code>0</code>. Write down each remainder, then read the remainders from{' '}
                      <strong>bottom (MSB) to top (LSB)</strong>:
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>Divide by {toBase}</th>
                            <th>New Quotient</th>
                            <th>Remainder</th>
                            <th>{toMeta.name} Digit</th>
                            <th>Position</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bundle.proof.intDivSteps.map((s) => (
                            <tr key={`div-${s.stepNumber}`}>
                              <td>
                                {s.dividend} ÷ {s.divisor}
                              </td>
                              <td>{s.quotient}</td>
                              <td>{s.remainderDec}</td>
                              <td className="proof-highlight">{s.remainderDigit}</td>
                              <td>{s.roleNote ?? ''}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                      Whole-number part (reading bottom-up):{' '}
                      <strong>{bundle.outputs[toBase].intStr}</strong>
                    </div>
                  </div>
                )}

                {bundle.proof.fracMultSteps.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bundle.proof.positionalTerms.length > 0 ? 'Step 3' : 'Step 2'}: Multiply
                        the fraction part repeatedly by {toBase}
                      </h3>
                      <span className="pill-tag">Read carries top to bottom</span>
                    </div>
                    <p className="step-prose">
                      Multiply the fraction by <code>{toBase}</code> at each line. The whole number
                      before the dot becomes your next digit (read from <strong>top to bottom</strong>),
                      and the leftover fraction continues to the next line:
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>Multiply by {toBase}</th>
                            <th>Result</th>
                            <th>Digit Taken</th>
                            <th>Leftover Fraction</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bundle.proof.fracMultSteps.map((m) => (
                            <tr key={`mult-${m.stepNumber}`}>
                              <td>
                                {m.inputFractionDec} × {m.multiplier}
                              </td>
                              <td>{m.productDec}</td>
                              <td className="proof-highlight">{m.carryDigit}</td>
                              <td>
                                {m.remainderFractionDec}
                                {m.remainderFractionDec === '0' ? ' (Done!)' : ''}
                                {m.repeatedCycleHit ? ' (Pattern repeats)' : ''}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                      Fractional part (reading top-down):{' '}
                      <strong>.{bundle.outputs[toBase].fracStr}</strong>
                    </div>
                  </div>
                )}

                <div className="step-block">
                  <div className="step-head">
                    <h3 className="step-title">Final Answer</h3>
                    <span
                      className={`pill-tag ${
                        bundle.outputs[toBase].terminates ? 'badge-ok' : ''
                      }`}
                    >
                      {bundle.outputs[toBase].terminates
                        ? 'Exact Answer'
                        : `Truncated to ${precision} digits`}
                    </span>
                  </div>
                  <div className="formula-box">
                    <strong>{bundle.proof.finalAssembly}</strong>
                  </div>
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
                      Fast Shortcut: {bundle.shortcut.title}
                    </h3>
                    <span className="pill-tag">{bundle.shortcut.badge}</span>
                  </div>
                  <p className="step-prose">{bundle.shortcut.whyFaster}</p>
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
                          ? `1. Convert each Base-${fromBase} digit into Binary blocks`
                          : 'Group bits and add the weights in each box'}
                      </h3>
                    </div>
                    <GroupBlocksRow groups={bundle.shortcut.sourceGroups} />
                  </div>
                )}

                {bundle.shortcut.targetGroups && bundle.shortcut.targetGroups.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        2. Re-group the bits into {toBase === 8 ? '3-bit (4-2-1)' : '4-bit (8-4-2-1)'} boxes for {toMeta.name}
                      </h3>
                    </div>
                    <GroupBlocksRow groups={bundle.shortcut.targetGroups} />
                  </div>
                )}

                {bundle.shortcut.powerWeights && bundle.shortcut.powerWeights.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">Add only the boxes where the bit is 1</h3>
                    </div>
                    <div className="group-grid">
                      {bundle.shortcut.powerWeights.map((pw) => (
                        <div
                          key={`pw-${pw.power}`}
                          className="group-card"
                          style={{ opacity: pw.bit === '1' ? 1 : 0.42 }}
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
                      <h3 className="step-title">Quick Multiply-and-Add Chain</h3>
                    </div>
                    <div className="formula-box">
                      {bundle.shortcut.hornerSteps.map((line, idx) => (
                        <div key={`horner-${idx}`}>{line}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
};
