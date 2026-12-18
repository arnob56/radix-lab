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

function compactWeight(cell: BitCellDescriptor, isSignedMsb: boolean): string {
  const prefix = isSignedMsb ? '-' : '';
  if (cell.power >= -4 && cell.power <= 10) {
    return `${prefix}${cell.weightDecimal}`;
  }
  return `${prefix}2^${cell.power}`;
}

export const BitRegisterStrip: React.FC<BitRegisterStripProps> = ({
  title = 'Interactive Bit Register (MSB & LSB Anatomy)',
  subtitle = 'Click any bit cell to toggle 0 and 1 directly and observe the positional weight shift.',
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
            MSB: {msb.bit} ({isSignedTwos ? `-${msb.weightDecimal}` : msb.weightExpr})
          </span>
          <span className="pill-tag badge-lsb">
            LSB: {lsb.bit} ({lsb.weightExpr})
          </span>
        </div>
      </div>

      <div className="bit-scroll-box">
        <div className="bit-tape" role="group" aria-label="Binary bit cells">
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
                  aria-label={`Bit ${cell.indexLabel}, value ${cell.bit}, weight ${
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
                          : cell.indexLabel}
                  </span>
                  <span className="bit-digit">{cell.bit}</span>
                  <span className="bit-weight">{compactWeight(cell, signedMsb)}</span>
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
                const addNibbleDivider =
                  idx < fracCells.length - 1 && (idx + 1) % 4 === 0;
                return (
                  <React.Fragment key={`frac-${cell.power}-${cell.indexFromLeft}`}>
                    <button
                      type="button"
                      className="bit-cell"
                      data-bit={cell.bit}
                      data-role-lsb={cell.isLsb ? 'true' : undefined}
                      onClick={() => onToggleBit?.(cell.indexFromLeft)}
                      disabled={!onToggleBit}
                      aria-label={`Fractional bit ${cell.indexLabel}, value ${cell.bit}, weight ${
                        cell.weightDecimal
                      }${cell.isLsb ? ', Least Significant Bit' : ''}`}
                    >
                      <span className="bit-index">{cell.isLsb ? 'LSB' : cell.indexLabel}</span>
                      <span className="bit-digit">{cell.bit}</span>
                      <span className="bit-weight">{compactWeight(cell, false)}</span>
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
          Showing the top 32 register bits for compact inspection; true MSB ({msb.weightExpr}) and
          true LSB ({lsb.weightExpr}) badges above reflect the full value.
        </p>
      )}

      <div className="msb-lsb-legend">
        <div className="legend-item">
          <span className="pill-tag badge-msb">MSB</span>
          <div>
            <strong>Most Significant Bit ({msb.indexLabel}):</strong> Leftmost bit (currently{' '}
            <code>{msb.bit}</code>) carrying weight{' '}
            <code>
              {isSignedTwos ? `-${msb.weightExpr} = -${msb.weightDecimal}` : `${msb.weightExpr} = ${msb.weightDecimal}`}
            </code>
            .{' '}
            {isSignedTwos
              ? 'In signed 2\'s complement, MSB acts as the negative sign-weight bit (1 = negative, 0 = non-negative).'
              : 'Flipping the MSB causes the single largest change in numerical value.'}
          </div>
        </div>

        <div className="legend-item">
          <span className="pill-tag badge-lsb">LSB</span>
          <div>
            <strong>Least Significant Bit ({lsb.indexLabel}):</strong> Rightmost bit (currently{' '}
            <code>{lsb.bit}</code>) carrying the smallest positional step{' '}
            <code>
              {lsb.weightExpr} = {lsb.weightDecimal}
            </code>
            .{' '}
            {hasFraction
              ? 'Because fractional bits are present, LSB marks the finest fractional resolution while bit b0 (weight 2^0 = 1, just left of the radix point) is the integer unit bit.'
              : 'For integers (weight 2^0 = 1), LSB immediately determines parity (0 = even, 1 = odd).'}
          </div>
        </div>
      </div>
    </section>
  );
};
