import React, { useState } from 'react';
import type { Base, BitGroupBlock } from '../engine/types';
import { convertAllBases, toggleRegisterBit } from '../engine/radix';
import {
  BN_BASE_FULL,
  BN_BASE_NAME,
  buildShortcutBangla,
  formatDivisionRoleBn,
  formatRadixErrorBn,
  toBnDigits,
  type Language,
} from '../i18n/bangla';
import { BitRegisterStrip } from './BitRegisterStrip';
import { ArrowRightIcon, BoltIcon, CheckIcon, CopyIcon, SwapIcon } from './Icons';

const BASES: {
  base: Base;
  labelEn: string;
  labelBn: string;
  nameEn: string;
  nameBn: string;
  hintEn: string;
  hintBn: string;
}[] = [
  {
    base: 10,
    labelEn: 'Decimal (Base 10)',
    labelBn: BN_BASE_FULL[10],
    nameEn: 'Decimal',
    nameBn: BN_BASE_NAME[10],
    hintEn: 'e.g. 25.625',
    hintBn: 'যেমন: 25.625',
  },
  {
    base: 2,
    labelEn: 'Binary (Base 2)',
    labelBn: BN_BASE_FULL[2],
    nameEn: 'Binary',
    nameBn: BN_BASE_NAME[2],
    hintEn: 'e.g. 11001.101',
    hintBn: 'যেমন: 11001.101',
  },
  {
    base: 8,
    labelEn: 'Octal (Base 8)',
    labelBn: BN_BASE_FULL[8],
    nameEn: 'Octal',
    nameBn: BN_BASE_NAME[8],
    hintEn: 'e.g. 31.5',
    hintBn: 'যেমন: 31.5',
  },
  {
    base: 16,
    labelEn: 'Hexadecimal (Base 16)',
    labelBn: BN_BASE_FULL[16],
    nameEn: 'Hexadecimal',
    nameBn: BN_BASE_NAME[16],
    hintEn: 'e.g. 2F.A',
    hintBn: 'যেমন: 2F.A',
  },
];

const QUICK_EXAMPLES: {
  labelEn: string;
  labelBn: string;
  val: string;
  from: Base;
  to: Base;
}[] = [
  { labelEn: '25.625 (Dec -> Bin)', labelBn: '25.625 (দশমিক -> বাইনারি)', val: '25.625', from: 10, to: 2 },
  { labelEn: '101101.101 (Bin -> Hex)', labelBn: '101101.101 (বাইনারি -> হেক্সা)', val: '101101.101', from: 2, to: 16 },
  { labelEn: '2F.A (Hex -> Oct)', labelBn: '2F.A (হেক্সা -> অক্টাল)', val: '2F.A', from: 16, to: 8 },
  { labelEn: '0.1 (Repeating fraction)', labelBn: '0.1 (পৌনঃপুনিক ভগ্নাংশ)', val: '0.1', from: 10, to: 2 },
];

const PRECISIONS = [4, 8, 12, 16] as const;

type SolutionTab = 'steps' | 'shortcut' | 'both';

interface BaseConversionViewProps {
  lang?: Language;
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

const GroupBlocksRow: React.FC<{ groups: BitGroupBlock[]; bn: boolean }> = ({ groups, bn }) => {
  const intGroups = groups.filter((g) => !g.isFractional);
  const fracGroups = groups.filter((g) => g.isFractional);

  return (
    <div className="group-grid">
      {intGroups.map((g, i) => (
        <div key={`ig-${i}`} className="group-card">
          <span className="group-weights">{bn ? `মান ${g.weightsLabel}` : `Weights ${g.weightsLabel}`}</span>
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
              <span className="group-weights">{bn ? `মান ${g.weightsLabel}` : `Weights ${g.weightsLabel}`}</span>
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
  lang = 'en',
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
  const bn = lang === 'bn';
  const [copiedBase, setCopiedBase] = useState<Base | 'hero' | null>(null);
  const [solutionTab, setSolutionTab] = useState<SolutionTab>('steps');

  const bundle = convertAllBases(inputValue, fromBase, toBase, precision);
  const fromMeta = BASES.find((b) => b.base === fromBase)!;
  const toMeta = BASES.find((b) => b.base === toBase)!;
  const fromName = bn ? fromMeta.nameBn : fromMeta.nameEn;
  const toName = bn ? toMeta.nameBn : toMeta.nameEn;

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

  const bnShortcut = bundle.ok && bn ? buildShortcutBangla(bundle) : null;

  return (
    <>
      {/* 1. Simple, Clean Converter Card */}
      <section className="panel" aria-label={bn ? 'সংখ্যা পদ্ধতি রূপান্তর' : 'Number base converter'}>
        <div className="converter-picker-grid">
          <div className="field-stack">
            <label htmlFor="from-base-select" className="field-label">
              {bn ? 'কোন পদ্ধতি থেকে রূপান্তর করবেন' : 'Convert From'}
            </label>
            <select
              id="from-base-select"
              className="base-select"
              value={fromBase}
              onChange={(e) => onFromBaseChange(Number(e.target.value) as Base)}
            >
              {BASES.map((b) => (
                <option key={`opt-from-${b.base}`} value={b.base}>
                  {bn ? b.labelBn : b.labelEn}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onSwapBases}
            aria-label={bn ? 'উৎস ও গন্তব্য পদ্ধতি অদলবদল করুন' : 'Swap From and To bases'}
            title={bn ? 'উৎস ও গন্তব্য পদ্ধতি অদলবদল করুন' : 'Swap From and To bases'}
          >
            <SwapIcon size={17} />
          </button>

          <div className="field-stack">
            <label htmlFor="to-base-select" className="field-label">
              {bn ? 'কোন পদ্ধতিতে রূপান্তর করবেন' : 'Convert To'}
            </label>
            <select
              id="to-base-select"
              className="base-select"
              value={toBase}
              onChange={(e) => onToBaseChange(Number(e.target.value) as Base)}
            >
              {BASES.map((b) => (
                <option key={`opt-to-${b.base}`} value={b.base}>
                  {bn ? b.labelBn : b.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-stack">
          <label htmlFor="radix-source-input" className="field-label">
            {bn
              ? `${fromName} সংখ্যাটি লিখুন (পূর্ণসংখ্যা অথবা দশমিক বিন্দুসহ ভগ্নাংশ)`
              : `Enter ${fromMeta.nameEn} Number (whole numbers or fractions)`}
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
            placeholder={bn ? fromMeta.hintBn : fromMeta.hintEn}
          />
          {!bundle.ok && (
            <p id="radix-input-feedback" className="field-error" role="alert">
              {bn ? formatRadixErrorBn(bundle, fromBase) : bundle.error}
            </p>
          )}
        </div>

        <div className="examples-row">
          <span className="examples-label">{bn ? 'উদাহরণ দেখুন:' : 'Try an example:'}</span>
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.labelEn}
              type="button"
              className="chip-btn"
              aria-pressed={inputValue === ex.val && fromBase === ex.from && toBase === ex.to}
              onClick={() => {
                onInputChange(ex.val);
                onFromBaseChange(ex.from);
                onToBaseChange(ex.to);
              }}
            >
              {bn ? ex.labelBn : ex.labelEn}
            </button>
          ))}
        </div>

        {bundle.ok && (
          <>
            {/* Big Clear Result Banner */}
            <div className="hero-answer-box" aria-live="polite">
              <div>
                <span className="hero-answer-label">
                  {bn
                    ? `${toName} ফলাফল (ভিত্তি ${toBnDigits(toBase)})`
                    : `${toMeta.nameEn} Result (Base ${toBase})`}
                </span>
                <div className="hero-answer-value">{bundle.outputs[toBase].formatted}</div>
                {!bundle.outputs[toBase].terminates && bundle.outputs[toBase].cycleNotation && (
                  <span className="field-meta">
                    {bn ? 'পৌনঃপুনিক (বারবার আসে): ' : 'Repeating pattern: '}
                    <code>{bundle.outputs[toBase].cycleNotation}</code>
                  </span>
                )}
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleCopy('hero', bundle.outputs[toBase].formatted)}
              >
                {copiedBase === 'hero' ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                <span>
                  {bn
                    ? copiedBase === 'hero'
                      ? 'কপি হয়েছে'
                      : 'উত্তর কপি করুন'
                    : copiedBase === 'hero'
                      ? 'Copied'
                      : 'Copy Result'}
                </span>
              </button>
            </div>

            {/* Clean 4-Base Overview */}
            <div className="all-bases-grid" aria-label={bn ? '৪টি সংখ্যা পদ্ধতির মান' : 'All 4 number bases'}>
              {BASES.map((b) => {
                const out = bundle.outputs[b.base];
                const bLabel = bn ? b.labelBn : `${b.nameEn} (Base ${b.base})`;
                const bName = bn ? b.nameBn : b.nameEn;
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
                      <span className="base-mini-title">{bLabel}</span>
                      <span className="base-mini-val">{out.formatted}</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
                      onClick={() => handleCopy(b.base, out.formatted)}
                      aria-label={bn ? `${bName} মান কপি করুন` : `Copy ${b.nameEn} value`}
                      title={bn ? `${bName} মান কপি করুন` : `Copy ${b.nameEn} value`}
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
                    {bn
                      ? `১-এর ও ২-এর পরিপূরকে ${bundle.outputs[10].formatted}-এর মান দেখুন`
                      : `See ${bundle.outputs[10].formatted} in 1's & 2's Complement`}
                  </span>
                  <ArrowRightIcon size={15} />
                </button>
              </div>
            )}

            <details className="advanced-disclosure">
              <summary>
                {bn
                  ? `আরও সেটিংস (ভগ্নাংশের ঘর সংখ্যা: ${toBnDigits(precision)})`
                  : `More settings (fraction digits: ${precision})`}
              </summary>
              <div className="advanced-body">
                <div className="field-stack">
                  <span className="field-label">
                    {bn
                      ? 'দশমিক বিন্দুর পরে ভগ্নাংশের কয়টি অঙ্ক দেখানো হবে'
                      : 'Digits shown after the point for fractions'}
                  </span>
                  <div className="seg-group" role="group" aria-label="Fractional precision places">
                    {PRECISIONS.map((p) => (
                      <button
                        key={`prec-${p}`}
                        type="button"
                        className="seg-btn"
                        aria-pressed={precision === p}
                        onClick={() => onPrecisionChange(p)}
                      >
                        {bn ? `${toBnDigits(p)} ঘর` : `${p} digits`}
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
            lang={lang}
            cells={bundle.register.cells}
            msb={bundle.register.msb}
            lsb={bundle.register.lsb}
            hasFraction={bundle.register.hasFraction}
            truncatedDisplay={bundle.register.truncatedDisplay}
            onToggleBit={handleBitToggle}
          />

          {/* 3. Calm Tabbed Solution Card: Step-by-Step vs. Fast Shortcut */}
          <section className="panel" aria-label={bn ? 'রূপান্তরের নিয়ম ও ব্যাখ্যা' : 'How to solve this conversion'}>
            <div className="panel-head">
              <div>
                <h2 className="panel-title">
                  {bn
                    ? `${bundle.parsed.trimmed}-কে ${fromName} থেকে ${toName} পদ্ধতিতে রূপান্তরের নিয়ম`
                    : `How to Convert ${bundle.parsed.trimmed} (${fromMeta.nameEn} to ${toMeta.nameEn})`}
                </h2>
                <p className="panel-desc">
                  {bn
                    ? 'বইয়ের নিয়মে ধাপে ধাপে সমাধান অথবা পরীক্ষায় দ্রুত করার শর্টকাট নিয়ম দেখে নিন।'
                    : 'Choose the standard classroom method or the fast exam shortcut.'}
                </p>
              </div>

              <div className="seg-group" role="group" aria-label="Explanation style">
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
                  <span>{bn ? 'সহজ শর্টকাট নিয়ম' : 'Fast Shortcut'}</span>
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
                {bundle.proof.positionalTerms.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bn
                          ? `ধাপ ১: প্রতিটি ${fromName} অঙ্ককে তার স্থানীয় মান (${fromBase}^n) দিয়ে গুণ করে দশমিকে রূপান্তর`
                          : `Step 1: Multiply each ${fromMeta.nameEn} digit by its place value (${fromBase}^n)`}
                      </h3>
                      <span className="pill-tag">
                        {bn ? 'স্থানীয় মান পদ্ধতি' : 'Convert to Decimal'}
                      </span>
                    </div>
                    <p className="step-prose">
                      {bn ? (
                        <>
                          বিন্দুর বাম দিকের পূর্ণাংশের অঙ্কগুলোর স্থানীয় ঘাত ডান থেকে বামে{' '}
                          <code>0, 1, 2...</code> করে বাড়ে এবং বিন্দুর ডান দিকের ভগ্নাংশের অঙ্কগুলোর
                          ঘাত বাম থেকে ডানে <code>-1, -2...</code> করে কমে। প্রতিটি অঙ্ককে তার স্থানীয়
                          মান দিয়ে গুণ করে যোগ করি:
                        </>
                      ) : (
                        <>
                          Digits left of the dot use positive powers (
                          <code>{fromBase}^0, {fromBase}^1...</code>). Digits right of the dot use
                          negative powers (<code>{fromBase}^-1, {fromBase}^-2...</code>). Add all the
                          results together:
                        </>
                      )}
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>{bn ? 'অঙ্ক' : 'Digit'}</th>
                            <th>{bn ? 'দশমিক মান' : 'Value'}</th>
                            <th>{bn ? 'স্থানীয় ঘাত' : 'Place Power'}</th>
                            <th>{bn ? 'স্থানীয় মান' : 'Place Worth'}</th>
                            <th>{bn ? 'গুণফল' : 'Digit x Worth'}</th>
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
                      {bn ? 'মোট যোগফল = ' : 'Total = '}
                      {bundle.proof.positionalTerms.map((t) => t.termDecimal).join(' + ')} ={' '}
                      <strong>{bundle.outputs[10].formatted.replace(/^-/, '')}</strong>{' '}
                      {bn ? '(দশমিক)' : '(in Decimal)'}
                    </div>
                  </div>
                )}

                {bundle.proof.intDivSteps.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bn
                          ? `${
                              bundle.proof.positionalTerms.length > 0 ? 'ধাপ ২' : 'ধাপ ১'
                            }: পূর্ণাংশকে (${bundle.parsed.intValue.toString(10)}) বারবার ${toBase} দিয়ে ভাগ`
                          : `${
                              bundle.proof.positionalTerms.length > 0 ? 'Step 2' : 'Step 1'
                            }: Divide the whole number (${bundle.parsed.intValue.toString(
                              10,
                            )}) repeatedly by ${toBase}`}
                      </h3>
                      <span className="pill-tag">
                        {bn ? 'ভাগশেষ নিচ থেকে ওপরে ↑' : 'Read remainders bottom to top'}
                      </span>
                    </div>
                    <p className="step-prose">
                      {bn ? (
                        <>
                          পূর্ণাংশটিকে বারবার ভিত্তি <code>{toBase}</code> দিয়ে ভাগ করে প্রতি ধাপের{' '}
                          <strong>ভাগফল</strong> ও <strong>ভাগশেষ</strong> লিখি যতক্ষণ না ভাগফল{' '}
                          <code>0</code> হয়। এরপর ভাগশেষগুলোকে{' '}
                          <strong>নিচ থেকে ওপরে (MSB থেকে LSB ক্রমে)</strong> সাজিয়ে লিখলেই পূর্ণাংশের{' '}
                          {toName} মান পাওয়া যায় (এখানে পূর্ণাংশ ও স্থানীয় মান উভয় নিয়মই রক্ষিত হয়েছে):
                        </>
                      ) : (
                        <>
                          Keep dividing the quotient by <code>{toBase}</code> until you reach{' '}
                          <code>0</code>. Write down each remainder, then read the remainders from{' '}
                          <strong>bottom (MSB) to top (LSB)</strong>:
                        </>
                      )}
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>{bn ? `${toBase} দিয়ে ভাগ` : `Divide by ${toBase}`}</th>
                            <th>{bn ? 'ভাগফল' : 'New Quotient'}</th>
                            <th>{bn ? 'ভাগশেষ' : 'Remainder'}</th>
                            <th>{bn ? `${toName} অঙ্ক` : `${toMeta.nameEn} Digit`}</th>
                            <th>{bn ? 'অবস্থান' : 'Position'}</th>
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
                              <td>{bn ? formatDivisionRoleBn(s.roleNote) : (s.roleNote ?? '')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                      {bn
                        ? 'পূর্ণাংশের মান (ভাগশেষ নিচ থেকে ওপরে সাজিয়ে): '
                        : 'Whole-number part (reading bottom-up): '}
                      <strong>{bundle.outputs[toBase].intStr}</strong>
                    </div>
                  </div>
                )}

                {bundle.proof.fracMultSteps.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bn
                          ? `${
                              bundle.proof.positionalTerms.length > 0 ? 'ধাপ ৩' : 'ধাপ ২'
                            }: ভগ্নাংশকে বারবার ${toBase} দিয়ে গুণ`
                          : `${
                              bundle.proof.positionalTerms.length > 0 ? 'Step 3' : 'Step 2'
                            }: Multiply the fraction part repeatedly by ${toBase}`}
                      </h3>
                      <span className="pill-tag">
                        {bn ? 'পূর্ণাংশ ওপর থেকে নিচে ↓' : 'Read carries top to bottom'}
                      </span>
                    </div>
                    <p className="step-prose">
                      {bn ? (
                        <>
                          দশমিক বিন্দুর পরের <strong>ভগ্নাংশটিকে</strong> প্রতি ধাপে ভিত্তি{' '}
                          <code>{toBase}</code> দিয়ে গুণ করি। গুণফলের বিন্দুর আগের পূর্ণ অঙ্কটি আলাদা
                          করে রাখি এবং অবশিষ্ট ভগ্নাংশকে আবার <code>{toBase}</code> দিয়ে গুণ করি। প্রাপ্ত
                          পূর্ণ অঙ্কগুলো <strong>ওপর থেকে নিচে</strong> সাজিয়ে লিখলেই ভগ্নাংশের উত্তর পাওয়া
                          যায়:
                        </>
                      ) : (
                        <>
                          Multiply the fraction by <code>{toBase}</code> at each line. The whole
                          number before the dot becomes your next digit (read from{' '}
                          <strong>top to bottom</strong>), and the leftover fraction continues to the
                          next line:
                        </>
                      )}
                    </p>
                    <div className="table-scroll">
                      <table className="proof-table">
                        <thead>
                          <tr>
                            <th>{bn ? `${toBase} দিয়ে গুণ` : `Multiply by ${toBase}`}</th>
                            <th>{bn ? 'গুণফল' : 'Result'}</th>
                            <th>{bn ? 'গৃহীত পূর্ণ অঙ্ক' : 'Digit Taken'}</th>
                            <th>{bn ? 'অবশিষ্ট ভগ্নাংশ' : 'Leftover Fraction'}</th>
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
                                {m.remainderFractionDec === '0'
                                  ? bn
                                    ? ' (মিলে গেছে)'
                                    : ' (Done!)'
                                  : ''}
                                {m.repeatedCycleHit
                                  ? bn
                                    ? ' (একই মানের পুনরাবৃত্তি)'
                                    : ' (Pattern repeats)'
                                  : ''}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="formula-box" style={{ marginTop: 'var(--space-3)' }}>
                      {bn
                        ? 'ভগ্নাংশের মান (ওপর থেকে নিচে সাজিয়ে): '
                        : 'Fractional part (reading top-down): '}
                      <strong>.{bundle.outputs[toBase].fracStr}</strong>
                    </div>
                  </div>
                )}

                <div className="step-block">
                  <div className="step-head">
                    <h3 className="step-title">{bn ? 'চূড়ান্ত ফলাফল' : 'Final Answer'}</h3>
                    <span
                      className={`pill-tag ${
                        bundle.outputs[toBase].terminates ? 'badge-ok' : ''
                      }`}
                    >
                      {bundle.outputs[toBase].terminates
                        ? bn
                          ? 'নির্ভুল মান'
                          : 'Exact Answer'
                        : bn
                          ? `${toBnDigits(precision)} ঘর পর্যন্ত নেওয়া হয়েছে`
                          : `Truncated to ${precision} digits`}
                    </span>
                  </div>
                  <div className="formula-box">
                    <strong>
                      {bn
                        ? `(${bundle.parsed.trimmed})_${fromBase} = (${bundle.outputs[toBase].formatted})_${toBase}`
                        : bundle.proof.finalAssembly}
                    </strong>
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
                      {bn
                        ? `সহজ শর্টকাট নিয়ম: ${bnShortcut!.title}`
                        : `Fast Shortcut: ${bundle.shortcut.title}`}
                    </h3>
                    <span className="pill-tag">
                      {bn ? bnShortcut!.badge : bundle.shortcut.badge}
                    </span>
                  </div>
                  <p className="step-prose">
                    {bn ? bnShortcut!.whyFaster : bundle.shortcut.whyFaster}
                  </p>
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
                    {(bn ? bnShortcut!.steps : bundle.shortcut.steps).map((stepText, idx) => (
                      <li key={`sc-step-${idx}`}>{stepText}</li>
                    ))}
                  </ol>
                </div>

                {bundle.shortcut.sourceGroups.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bundle.shortcut.kind === 'binary-bridge'
                          ? bn
                            ? `১. প্রতিটি ${fromName} অঙ্ককে বাইনারি গ্রুপে ভাঙুন`
                            : `1. Convert each Base-${fromBase} digit into Binary blocks`
                          : bn
                            ? 'বিটগুলো গ্রুপ করে প্রতিটি ঘরের মান যোগ করুন'
                            : 'Group bits and add the weights in each box'}
                      </h3>
                    </div>
                    <GroupBlocksRow groups={bundle.shortcut.sourceGroups} bn={bn} />
                  </div>
                )}

                {bundle.shortcut.targetGroups && bundle.shortcut.targetGroups.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bn
                          ? `২. বিটগুলোকে নতুন করে ${
                              toBase === 8 ? '৩-বিট (4-2-1)' : '৪-বিট (8-4-2-1)'
                            } গ্রুপে সাজিয়ে ${toName} অঙ্ক লিখুন`
                          : `2. Re-group the bits into ${
                              toBase === 8 ? '3-bit (4-2-1)' : '4-bit (8-4-2-1)'
                            } boxes for ${toMeta.nameEn}`}
                      </h3>
                    </div>
                    <GroupBlocksRow groups={bundle.shortcut.targetGroups} bn={bn} />
                  </div>
                )}

                {bundle.shortcut.powerWeights && bundle.shortcut.powerWeights.length > 0 && (
                  <div className="step-block">
                    <div className="step-head">
                      <h3 className="step-title">
                        {bn
                          ? 'যে ঘরগুলোতে 1 আছে শুধু সেই স্থানীয় মানগুলো যোগ করুন'
                          : 'Add only the boxes where the bit is 1'}
                      </h3>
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
                      <h3 className="step-title">
                        {bn ? 'পর্যায়ক্রমিক গুণ ও যোগের ধাপ' : 'Quick Multiply-and-Add Chain'}
                      </h3>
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
