import React from 'react';
import type { Language } from '../i18n/bangla';
import { CheckIcon, ChipIcon, LinkIcon, MoonIcon, SunIcon } from './Icons';

export type WorkbenchMode = 'conversion' | 'complement';

interface TopBarProps {
  lang: Language;
  mode: WorkbenchMode;
  theme: 'light' | 'dark';
  copiedLink: boolean;
  onLangChange: (lang: Language) => void;
  onModeChange: (mode: WorkbenchMode) => void;
  onToggleTheme: () => void;
  onCopyPermalink: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  lang,
  mode,
  theme,
  copiedLink,
  onLangChange,
  onModeChange,
  onToggleTheme,
  onCopyPermalink,
}) => {
  const bn = lang === 'bn';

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
              {bn
                ? 'ধাপে ধাপে সংখ্যা পদ্ধতি রূপান্তর এবং ১-এর ও ২-এর পরিপূরক নির্ণয়'
                : "Simple step-by-step number base & 1's / 2's complement converter"}
            </p>
          </div>
        </div>

        <div className="topbar-actions">
          <div className="seg-group" role="group" aria-label="Language selection">
            <button
              type="button"
              className="seg-btn"
              aria-pressed={lang === 'en'}
              onClick={() => onLangChange('en')}
            >
              English
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={lang === 'bn'}
              onClick={() => onLangChange('bn')}
            >
              বাংলা
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCopyPermalink}
            aria-live="polite"
          >
            {copiedLink ? <CheckIcon size={15} /> : <LinkIcon size={15} />}
            <span>
              {bn
                ? copiedLink
                  ? 'লিংক কপি হয়েছে'
                  : 'শেয়ার'
                : copiedLink
                  ? 'Link Copied'
                  : 'Share'}
            </span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onToggleTheme}
            aria-label={
              bn
                ? theme === 'dark'
                  ? 'সাদা থিমে ফিরুন'
                  : 'ডার্ক থিম চালু করুন'
                : theme === 'dark'
                  ? 'Switch to white theme'
                  : 'Switch to dark theme'
            }
            title={
              bn
                ? theme === 'dark'
                  ? 'সাদা থিমে ফিরুন'
                  : 'ডার্ক থিম চালু করুন'
                : theme === 'dark'
                  ? 'Switch to white theme'
                  : 'Switch to dark theme'
            }
          >
            {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          </button>
        </div>
      </header>

      <nav className="mode-tabs" aria-label={bn ? 'ক্যালকুলেটর নির্বাচন' : 'Choose calculator tool'}>
        <button
          type="button"
          className="mode-tab"
          aria-pressed={mode === 'conversion'}
          onClick={() => onModeChange('conversion')}
        >
          {bn ? 'সংখ্যা পদ্ধতি রূপান্তর' : 'Number Base Converter'}
        </button>
        <button
          type="button"
          className="mode-tab"
          aria-pressed={mode === 'complement'}
          onClick={() => onModeChange('complement')}
        >
          {bn ? '১-এর ও ২-এর পরিপূরক' : "1's & 2's Complement"}
        </button>
      </nav>
    </>
  );
};
