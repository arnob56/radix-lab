import React from 'react';
import type { Base, BitWidth } from '../engine/types';
import { CheckIcon, ChipIcon, LinkIcon, MoonIcon, SunIcon } from './Icons';

export type WorkbenchMode = 'conversion' | 'complement';

export interface SpecimenPreset {
  id: string;
  label: string;
  mode: WorkbenchMode;
  val: string;
  fromBase?: Base;
  toBase?: Base;
  bitWidth?: BitWidth;
  fracBits?: number;
}

export const SPECIMEN_PRESETS: SpecimenPreset[] = [
  {
    id: 'dec-frac',
    label: '25.625 (10 -> 2)',
    mode: 'conversion',
    val: '25.625',
    fromBase: 10,
    toBase: 2,
  },
  {
    id: 'hex-oct-bridge',
    label: '2F.A (16 -> 8)',
    mode: 'conversion',
    val: '2F.A',
    fromBase: 16,
    toBase: 8,
  },
  {
    id: 'bin-hex-nibble',
    label: '101101.101 (2 -> 16)',
    mode: 'conversion',
    val: '101101.101',
    fromBase: 2,
    toBase: 16,
  },
  {
    id: 'repeating-frac',
    label: '0.1 (Repeating 2)',
    mode: 'conversion',
    val: '0.1',
    fromBase: 10,
    toBase: 2,
  },
  {
    id: 'comp-neg42',
    label: '-42 (8-bit 1s/2s)',
    mode: 'complement',
    val: '-42',
    bitWidth: 8,
    fracBits: 0,
  },
  {
    id: 'comp-fixed',
    label: '-5.25 (Q4.4 Fixed)',
    mode: 'complement',
    val: '-5.25',
    bitWidth: 8,
    fracBits: 4,
  },
  {
    id: 'comp-edge128',
    label: '-128 (8-bit Edge)',
    mode: 'complement',
    val: '-128',
    bitWidth: 8,
    fracBits: 0,
  },
];

interface TopBarProps {
  mode: WorkbenchMode;
  theme: 'light' | 'dark';
  copiedLink: boolean;
  activePresetId?: string;
  onModeChange: (mode: WorkbenchMode) => void;
  onToggleTheme: () => void;
  onCopyPermalink: () => void;
  onSelectPreset: (preset: SpecimenPreset) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  theme,
  copiedLink,
  activePresetId,
  onModeChange,
  onToggleTheme,
  onCopyPermalink,
  onSelectPreset,
}) => {
  return (
    <header className="topbar">
      <div className="topbar-main">
        <div className="brand-lockup">
          <span className="brand-mark">
            <ChipIcon size={18} />
          </span>
          <div>
            <h1 className="brand-title">RadixLab</h1>
            <p className="brand-subtitle">
              Positional Radix · Fractional Proofs · MSB/LSB · 1&apos;s &amp; 2&apos;s Complement
            </p>
          </div>
        </div>

        <nav className="topbar-actions" aria-label="Workbench mode and utilities">
          <div className="seg-group" role="group" aria-label="Calculation mode">
            <button
              type="button"
              className="seg-btn"
              aria-pressed={mode === 'conversion'}
              onClick={() => onModeChange('conversion')}
            >
              Base Conversion
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={mode === 'complement'}
              onClick={() => onModeChange('complement')}
            >
              1&apos;s &amp; 2&apos;s Complement
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCopyPermalink}
            aria-live="polite"
          >
            {copiedLink ? <CheckIcon size={15} /> : <LinkIcon size={15} />}
            <span>{copiedLink ? 'Link Copied' : 'Share Link'}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          </button>
        </nav>
      </div>

      <div className="specimen-bar" role="region" aria-label="Worked digital-logic specimens">
        <span className="specimen-label">Specimens:</span>
        {SPECIMEN_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="chip-btn"
            aria-pressed={activePresetId === preset.id}
            onClick={() => onSelectPreset(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </header>
  );
};
