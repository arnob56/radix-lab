import React, { useEffect, useState } from 'react';
import type { Base, BitWidth } from './engine/types';
import { autoSelectComplementRegister } from './engine/complement';
import type { Language } from './i18n/bangla';
import { TopBar, type WorkbenchMode } from './components/TopBar';
import { BaseConversionView } from './components/BaseConversionView';
import { ComplementView, type ComplementDirection } from './components/ComplementView';

interface UrlState {
  lang: Language;
  mode: WorkbenchMode;
  val: string;
  fromBase: Base;
  toBase: Base;
  precision: number;
  compDir: ComplementDirection;
  compDec: string;
  compBin: string;
  bitWidth: BitWidth;
  fracBits: number;
}

function parseBaseParam(raw: string | null, fallback: Base): Base {
  const n = Number(raw);
  return n === 2 || n === 8 || n === 10 || n === 16 ? n : fallback;
}

function parseWidthParam(raw: string | null, fallback: BitWidth): BitWidth {
  const n = Number(raw);
  return n === 4 || n === 8 || n === 16 || n === 32 ? n : fallback;
}

function readInitialUrlState(): UrlState {
  if (typeof window === 'undefined') {
    return {
      lang: 'en',
      mode: 'conversion',
      val: '25.625',
      fromBase: 10,
      toBase: 2,
      precision: 8,
      compDir: 'encode',
      compDec: '-42',
      compBin: '11010110',
      bitWidth: 8,
      fracBits: 0,
    };
  }

  const p = new URLSearchParams(window.location.search);
  const urlLang = p.get('lang');
  let savedLang: Language = 'en';
  try {
    if (localStorage.getItem('radixlab-lang') === 'bn') savedLang = 'bn';
  } catch {
    // storage unavailable
  }
  const lang: Language = urlLang === 'bn' ? 'bn' : urlLang === 'en' ? 'en' : savedLang;

  const mode: WorkbenchMode = p.get('mode') === 'complement' ? 'complement' : 'conversion';
  const precRaw = Number(p.get('prec'));
  const precision = [4, 8, 12, 16].includes(precRaw) ? precRaw : 8;
  const fracRaw = Number(p.get('frac'));
  const fracBits = [0, 2, 4, 8].includes(fracRaw) ? fracRaw : 0;

  return {
    lang,
    mode,
    val: p.get('val') ?? '25.625',
    fromBase: parseBaseParam(p.get('from'), 10),
    toBase: parseBaseParam(p.get('to'), 2),
    precision,
    compDir: p.get('dir') === 'decode' ? 'decode' : 'encode',
    compDec: mode === 'complement' && p.get('val') ? p.get('val')! : '-42',
    compBin: p.get('bin') ?? '11010110',
    bitWidth: parseWidthParam(p.get('width'), 8),
    fracBits,
  };
}

function readInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const attr = document.documentElement.getAttribute('data-theme');
  return attr === 'dark' ? 'dark' : 'light';
}

export const App: React.FC = () => {
  const [initial] = useState<UrlState>(readInitialUrlState);
  const [lang, setLang] = useState<Language>(initial.lang);
  const [mode, setMode] = useState<WorkbenchMode>(initial.mode);
  const [inputValue, setInputValue] = useState<string>(initial.val);
  const [fromBase, setFromBase] = useState<Base>(initial.fromBase);
  const [toBase, setToBase] = useState<Base>(initial.toBase);
  const [precision, setPrecision] = useState<number>(initial.precision);

  const [compDir, setCompDir] = useState<ComplementDirection>(initial.compDir);
  const [compDec, setCompDec] = useState<string>(initial.compDec);
  const [compBin, setCompBin] = useState<string>(initial.compBin);
  const [bitWidth, setBitWidth] = useState<BitWidth>(initial.bitWidth);
  const [fracBits, setFracBits] = useState<number>(initial.fracBits);

  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-lang', lang);
      document.documentElement.lang = lang;
    }
    try {
      localStorage.setItem('radixlab-lang', lang);
    } catch {
      // storage unavailable
    }
  }, [lang]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams();
    p.set('lang', lang);
    p.set('mode', mode);
    if (mode === 'conversion') {
      p.set('val', inputValue);
      p.set('from', String(fromBase));
      p.set('to', String(toBase));
      p.set('prec', String(precision));
    } else {
      p.set('dir', compDir);
      p.set('val', compDec);
      p.set('bin', compBin);
      p.set('width', String(bitWidth));
      p.set('frac', String(fracBits));
    }
    const nextUrl = `${window.location.pathname}?${p.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [lang, mode, inputValue, fromBase, toBase, precision, compDir, compDec, compBin, bitWidth, fracBits]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('radixlab-theme-v2', next);
    } catch {
      // storage unavailable
    }
  };

  const handleCopyPermalink = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleSwapBases = () => {
    setFromBase(toBase);
    setToBase(fromBase);
  };

  const handleInspectComplement = (decimalVal: string) => {
    const picked = autoSelectComplementRegister(decimalVal, bitWidth, fracBits);
    setMode('complement');
    setCompDir('encode');
    setCompDec(decimalVal);
    setBitWidth(picked.bitWidth);
    setFracBits(picked.fracBits);
  };

  return (
    <div className="app-shell">
      <TopBar
        lang={lang}
        mode={mode}
        theme={theme}
        copiedLink={copiedLink}
        onLangChange={setLang}
        onModeChange={setMode}
        onToggleTheme={handleToggleTheme}
        onCopyPermalink={handleCopyPermalink}
      />

      <main style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        {mode === 'conversion' ? (
          <BaseConversionView
            lang={lang}
            inputValue={inputValue}
            fromBase={fromBase}
            toBase={toBase}
            precision={precision}
            onInputChange={setInputValue}
            onFromBaseChange={setFromBase}
            onToBaseChange={setToBase}
            onSwapBases={handleSwapBases}
            onPrecisionChange={setPrecision}
            onInspectComplement={handleInspectComplement}
          />
        ) : (
          <ComplementView
            lang={lang}
            direction={compDir}
            decimalInput={compDec}
            binaryInput={compBin}
            bitWidth={bitWidth}
            fracBits={fracBits}
            onDirectionChange={setCompDir}
            onDecimalChange={setCompDec}
            onBinaryChange={setCompBin}
            onBitWidthChange={setBitWidth}
            onFracBitsChange={setFracBits}
          />
        )}
      </main>
    </div>
  );
};
