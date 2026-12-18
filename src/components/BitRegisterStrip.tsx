import React from 'react';
import type { BitCellDescriptor } from '../engine/types';
import type { Language } from '../i18n/bangla';

interface BitRegisterStripProps {
  lang?: Language;
  title?: string;
  subtitle?: string;
  cells: BitCellDescriptor[];
  msb: BitCellDescriptor;
  lsb: BitCellDescriptor;
  hasFraction: boolean;
  isSignedTwos?: boolean;
  truncatedDisplay?: boolean;
  onToggleBit?: (bitIndexFromLeft: number) => void;
}

function friendlyWeight(cell: BitCellDescriptor, isSignedMsb: boolean): string {
  const prefix = isSignedMsb ? '-' : '';
  if (cell.power >= -4 && cell.power <= 12) {
    return `${prefix}${cell.weightDecimal}`;
  }
  return `${prefix}2^${cell.power}`;
}

export const BitRegisterStrip: React.FC<BitRegisterStripProps> = ({
  lang = 'en',
  title,
  subtitle,
  cells,
  msb,
  lsb,
  hasFraction,
  isSignedTwos = false,
  truncatedDisplay = false,
  onToggleBit,
}) => {
  const bn = lang === 'bn';
  const resolvedTitle = title ?? (bn ? 'MSB ও LSB বিট চিত্র' : 'MSB & LSB Bit Diagram');
  const resolvedSubtitle =
    subtitle ??
    (bn
      ? 'নিচের যেকোনো 0 বা 1 ঘরে ক্লিক করে বিট পরিবর্তন করে দেখুন সংখ্যার মান কীভাবে বদলায়।'
      : 'Tap any 0 or 1 box below to flip that bit and see how the number changes.');

  const intCells = cells.filter((c) => !c.isFractional);
  const fracCells = cells.filter((c) => c.isFractional);

  return (
    <section className="panel" aria-label={resolvedTitle}>
      <div className="panel-head">
        <div>
          <h2 className="panel-title">{resolvedTitle}</h2>
          <p className="panel-desc">{resolvedSubtitle}</p>
        </div>
        <div className="topbar-actions">
          <span className="pill-tag badge-msb">
            MSB = {msb.bit} ({bn ? 'স্থানীয় মান' : 'value'}{' '}
            {isSignedMsos(isSignedTwos, msb.weightDecimal)})
          </span>
          <span className="pill-tag badge-lsb">
            LSB = {lsb.bit} ({bn ? 'স্থানীয় মান' : 'value'} {lsb.weightDecimal})
          </span>
        </div>
      </div>

      <div className="bit-scroll-box">
        <div className="bit-tape" role="group" aria-label="Interactive binary bits">
          {intCells.map((cell, idx) => {
            const remainingRight = intCells.length - 1 - idx;
            const addNibbleDivider = remainingRight > 0 && remainingRight % 4 === 0;
            const signedMsb = isSignedTwos && cell.isMsb;

            return (
              <React.Fragment key={`int-${cell.power}-${cell.indexFromLeft}`}>
                <button
                  type="button"
                  className="bit-cell"
                  data-bit={cell.bit}
                  data-role-msb={cell.isMsb ? 'true' : undefined}
                  data-role-lsb={cell.isLsb ? 'true' : undefined}
                  onClick={() => onToggleBit?.(cell.indexFromLeft)}
                  disabled={!onToggleBit}
                  aria-label={`Bit position ${cell.power}, value ${cell.bit}, place value ${
                    signedMsb ? `-${cell.weightDecimal}` : cell.weightDecimal
                  }${cell.isMsb ? ', Most Significant Bit' : ''}${
                    cell.isLsb ? ', Least Significant Bit' : ''
                  }`}
                >
                  <span className="bit-index">
                    {cell.isMsb && cell.isLsb
                      ? 'MSB/LSB'
                      : cell.isMsb
                        ? 'MSB'
                        : cell.isLsb
                          ? 'LSB'
                          : `2^${cell.power}`}
                  </span>
                  <span className="bit-digit">{cell.bit}</span>
                  <span className="bit-weight">{friendlyWeight(cell, signedMsb)}</span>
                </button>
                {addNibbleDivider && <span className="bit-nibble-sep" aria-hidden="true" />}
              </React.Fragment>
            );
          })}

          {fracCells.length > 0 && (
            <>
              <div className="bit-radix-point" aria-label="Radix point">
                .
              </div>
              {fracCells.map((cell, idx) => {
                const addNibbleDivider = idx < fracCells.length - 1 && (idx + 1) % 4 === 0;
                return (
                  <React.Fragment key={`frac-${cell.power}-${cell.indexFromLeft}`}>
                    <button
                      type="button"
                      className="bit-cell"
                      data-bit={cell.bit}
                      data-role-lsb={cell.isLsb ? 'true' : undefined}
                      onClick={() => onToggleBit?.(cell.indexFromLeft)}
                      disabled={!onToggleBit}
                      aria-label={`Fractional bit position ${cell.power}, value ${
                        cell.bit
                      }, place value ${cell.weightDecimal}${
                        cell.isLsb ? ', Least Significant Bit' : ''
                      }`}
                    >
                      <span className="bit-index">{cell.isLsb ? 'LSB' : `2^${cell.power}`}</span>
                      <span className="bit-digit">{cell.bit}</span>
                      <span className="bit-weight">{friendlyWeight(cell, false)}</span>
                    </button>
                    {addNibbleDivider && <span className="bit-nibble-sep" aria-hidden="true" />}
                  </React.Fragment>
                );
              })}
            </>
          )}
        </div>
      </div>

      {truncatedDisplay && (
        <p className="field-meta">
          {bn
            ? 'পড়ার সুবিধার জন্য প্রথম ৩২টি বিট দেখানো হচ্ছে; ওপরের MSB ও LSB ব্যাজে প্রকৃত প্রান্তিক বিট দেখানো হয়েছে।'
            : 'Showing the first 32 bits for readability; the MSB and LSB badges above show the true outermost bits.'}
        </p>
      )}

      <div className="msb-lsb-legend">
        <div className="legend-item">
          <span className="pill-tag badge-msb">MSB</span>
          <div>
            {bn ? (
              <>
                <strong>সর্বোচ্চ গুরুত্বের বিট (বাম প্রান্তের MSB):</strong> এই বিটটির স্থানীয় মান
                সবচেয়ে বেশি (
                <code>{isSignedTwos ? `-${msb.weightDecimal}` : msb.weightDecimal}</code>)।{' '}
                {isSignedTwos
                  ? '২-এর পরিপূরক পদ্ধতিতে MSB চিহ্ন বিট (Sign Bit) হিসেবে কাজ করে — 1 হলে সংখ্যাটি ঋণাত্মক এবং 0 হলে ধনাত্মক।'
                  : 'এই বিটটি পরিবর্তন করলে সংখ্যার মানের সবচেয়ে বড় পরিবর্তন ঘটে।'}
              </>
            ) : (
              <>
                <strong>Most Significant Bit (Leftmost):</strong> Has the largest place value (
                <code>{isSignedTwos ? `-${msb.weightDecimal}` : msb.weightDecimal}</code>).{' '}
                {isSignedTwos
                  ? "In 2's complement, MSB is also the Sign Bit (1 means negative, 0 means positive)."
                  : 'Changing this bit changes the total more than any other bit.'}
              </>
            )}
          </div>
        </div>

        <div className="legend-item">
          <span className="pill-tag badge-lsb">LSB</span>
          <div>
            {bn ? (
              <>
                <strong>সর্বনিম্ন গুরুত্বের বিট (ডান প্রান্তের LSB):</strong> এই বিটটির স্থানীয় মান
                সবচেয়ে কম (<code>{lsb.weightDecimal}</code>)।{' '}
                {hasFraction
                  ? 'এখানে ভগ্নাংশ থাকায় এটি সবচেয়ে ক্ষুদ্র ভগ্নাংশের ঘর নির্দেশ করছে, আর বিন্দুর ঠিক বামের ঘরটি (মান 1) হলো পূর্ণসংখ্যার এককের ঘর।'
                  : 'পূর্ণসংখ্যার ক্ষেত্রে সর্বডানের এই LSB বিট দেখেই বোঝা যায় সংখ্যাটি জোড় (0) নাকি বিজোড় (1)।'}
              </>
            ) : (
              <>
                <strong>Least Significant Bit (Rightmost):</strong> Has the smallest place value (
                <code>{lsb.weightDecimal}</code>).{' '}
                {hasFraction
                  ? 'Here it represents the smallest fraction step, while the bit just left of the dot (value 1) is the ones place.'
                  : 'For whole numbers, LSB tells you if the number is even (0) or odd (1).'}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

function isSignedMsos(isSigned: boolean, dec: string): string {
  return isSigned ? `-${dec}` : dec;
}
