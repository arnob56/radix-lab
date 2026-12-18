import React, { useEffect, useState } from 'react';
import type { Base, BitWidth } from './engine/types';
import { autoSelectComplementRegister } from './engine/complement';
import { SPECIMEN_PRESETS, TopBar, type SpecimenPreset, type WorkbenchMode } from './components/TopBar';
import { BaseConversionView } from './components/BaseConversionView';
import { ComplementView, type ComplementDirection } from './components/ComplementView';

interface UrlState {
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
  const mode: WorkbenchMode = p.get('mode') === 'complement' ? 'complement' : 'conversion';
  const precRaw = Number(p.get('prec'));
  const precision = [4, 8, 12, 16].includes(precRaw) ? precRaw : 8;
  const fracRaw = Number(p.get('frac'));
  const fracBits = [0, 2, 4, 8].includes(fracRaw) ? fracRaw : 0;

  return {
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
  if (attr === 'light' || attr === 'dark') return attr;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const App: React.FC = () => {
  const [initial] = useState<UrlState>(readInitialUrlState);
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
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams();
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
  }, [mode, inputValue, fromBase, toBase, precision, compDir, compDec, compBin, bitWidth, fracBits]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('radixlab-theme', next);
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

  const handleSelectPreset = (preset: SpecimenPreset) => {
    setMode(preset.mode);
    if (preset.mode === 'conversion') {
      setInputValue(preset.val);
      if (preset.fromBase) setFromBase(preset.fromBase);
      if (preset.toBase) setToBase(preset.toBase);
    } else {
      setCompDir('encode');
      setCompDec(preset.val);
      if (preset.bitWidth) setBitWidth(preset.bitWidth);
      if (preset.fracBits !== undefined) setFracBits(preset.fracBits);
    }
  };

  const handleInspectComplement = (decimalVal: string) => {
    const picked = autoSelectComplementRegister(decimalVal, bitWidth, fracBits);
    setMode('complement');
    setCompDir('encode');
    setCompDec(decimalVal);
    setBitWidth(picked.bitWidth);
    setFracBits(picked.fracBits);
  };

  const activePreset = SPECIMEN_PRESETS.find((p) =>
    p.mode === 'conversion'
      ? mode === 'conversion' &&
        p.val === inputValue &&
        p.fromBase === fromBase &&
        p.toBase === toBase
      : mode === 'complement' &&
        compDir === 'encode' &&
        p.val === compDec &&
        p.bitWidth === bitWidth &&
        p.fracBits === fracBits,
  );

  return (
    <div className="app-shell">
      <TopBar
        mode={mode}
        theme={theme}
        copiedLink={copiedLink}
        activePresetId={activePreset?.id}
        onModeChange={setMode}
        onToggleTheme={handleToggleTheme}
        onCopyPermalink={handleCopyPermalink}
        onSelectPreset={handleSelectPreset}
      />

      <main style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        {mode === 'conversion' ? (
          <BaseConversionView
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
