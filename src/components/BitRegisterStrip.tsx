import React from 'react';
import type { BitCellDescriptor } from '../engine/types';

interface BitRegisterStripProps {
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
  title = 'MSB & LSB Bit Diagram',
  subtitle = 'Tap any 0 or 1 box below to flip that bit and see how the number changes.',
  cells,
  msb,
  lsb,
  hasFraction,
  isSignedTwos = false,
  truncatedDisplay = false,
  onToggleBit,
}) => {
  const intCells = cells.filter((c) => !c.isFractional);
  const fracCells = cells.filter((c) => c.isFractional);

  return (
    <section className="panel" aria-label={title}>
      <div className="panel-head">
        <div>
          <h2 className="panel-title">{title}</h2>
          <p className="panel-desc">{subtitle}</p>
        </div>
        <div className="topbar-actions">
          <span className="pill-tag badge-msb">
            MSB = {msb.bit} (value {isSignedTwos ? `-${msb.weightDecimal}` : msb.weightDecimal})
          </span>
          <span className="pill-tag badge-lsb">
            LSB = {lsb.bit} (value {lsb.weightDecimal})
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
              <div className="bit-radix-point" aria-label="Decimal point">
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
          Showing the first 32 bits for readability; the MSB and LSB badges above show the true
          outermost bits.
        </p>
      )}

      <div className="msb-lsb-legend">
        <div className="legend-item">
          <span className="pill-tag badge-msb">MSB</span>
          <div>
            <strong>Most Significant Bit (Leftmost):</strong> Has the largest place value (
            <code>{isSignedTwos ? `-${msb.weightDecimal}` : msb.weightDecimal}</code>).{' '}
            {isSignedTwos
              ? 'In 2\'s complement, MSB is also the Sign Bit (1 means negative, 0 means positive).'
              : 'Changing this bit changes the total more than any other bit.'}
          </div>
        </div>

        <div className="legend-item">
          <span className="pill-tag badge-lsb">LSB</span>
          <div>
            <strong>Least Significant Bit (Rightmost):</strong> Has the smallest place value (
            <code>{lsb.weightDecimal}</code>).{' '}
            {hasFraction
              ? 'Here it represents the smallest fraction step, while the bit just left of the dot (value 1) is the ones place.'
              : 'For whole numbers, LSB tells you if the number is even (0) or odd (1).'}
          </div>
        </div>
      </div>
    </section>
  );
};
