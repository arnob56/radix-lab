import React from 'react';
import { CheckIcon, ChipIcon, LinkIcon, MoonIcon, SunIcon } from './Icons';

export type WorkbenchMode = 'conversion' | 'complement';

interface TopBarProps {
  mode: WorkbenchMode;
  theme: 'light' | 'dark';
  copiedLink: boolean;
  onModeChange: (mode: WorkbenchMode) => void;
  onToggleTheme: () => void;
  onCopyPermalink: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  theme,
  copiedLink,
  onModeChange,
  onToggleTheme,
  onCopyPermalink,
}) => {
  return (
    <>
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark">
            <ChipIcon size={20} />
          </span>
          <div>
            <h1 className="brand-title">RadixLab</h1>
            <p className="brand-subtitle">
              Simple step-by-step number base &amp; 1&apos;s / 2&apos;s complement converter
            </p>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCopyPermalink}
            aria-live="polite"
          >
            {copiedLink ? <CheckIcon size={15} /> : <LinkIcon size={15} />}
            <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to white theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to white theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          </button>
        </div>
      </header>

      <nav className="mode-tabs" aria-label="Choose calculator tool">
        <button
          type="button"
          className="mode-tab"
          aria-pressed={mode === 'conversion'}
          onClick={() => onModeChange('conversion')}
        >
          Number Base Converter
        </button>
        <button
          type="button"
          className="mode-tab"
          aria-pressed={mode === 'complement'}
          onClick={() => onModeChange('complement')}
        >
          1&apos;s &amp; 2&apos;s Complement
        </button>
      </nav>
    </>
  );
};
