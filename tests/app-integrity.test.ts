import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BaseConversionView } from '../src/components/BaseConversionView';
import { ComplementView } from '../src/components/ComplementView';

const SRC_DIR = resolve(__dirname, '../src');
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

function listTsxFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...listTsxFiles(full));
    } else if (full.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out;
}

describe('UI Component Anti-Slop & Accessibility Integrity', () => {
  it('enforces zero hex color literals, zero emojis, and aria-labels on icon-only buttons across all TSX files', () => {
    const files = listTsxFiles(SRC_DIR);
    expect(files.length).toBeGreaterThanOrEqual(5);

    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      expect(src, `Raw hex literal found in ${file}`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(EMOJI_REGEX.test(src), `Emoji found in ${file}`).toBe(false);

      // Every button using .btn-icon must include aria-label
      const iconButtonMatches = src.match(/<button[\s\S]*?btn-icon[\s\S]*?>/g) ?? [];
      for (const btnTag of iconButtonMatches) {
        expect(btnTag, `btn-icon missing aria-label in ${file}`).toContain('aria-label=');
      }
    }
  });

  it('renders BaseConversionView with 4-base readout, MSB/LSB markers, formal proof, and shortcut', () => {
    const html = renderToStaticMarkup(
      React.createElement(BaseConversionView, {
        inputValue: '25.625',
        fromBase: 10,
        toBase: 2,
        precision: 8,
        onInputChange: () => {},
        onFromBaseChange: () => {},
        onToBaseChange: () => {},
        onSwapBases: () => {},
        onPrecisionChange: () => {},
        onInspectComplement: () => {},
      }),
    );

    expect(html).toContain('11001.101');
    expect(html).toContain('31.5');
    expect(html).toContain('19.A');
    expect(html).toContain('MSB');
    expect(html).toContain('LSB');
    expect(html).toContain('Standard Step-by-Step Process');
    expect(html).toContain('Shortcut');
  });

  it('renders ComplementView with 1s overflow note and valid 2s complement on asymmetric -128 edge case', () => {
    const html = renderToStaticMarkup(
      React.createElement(ComplementView, {
        direction: 'encode',
        decimalInput: '-128',
        binaryInput: '11010110',
        bitWidth: 8,
        fracBits: 0,
        onDirectionChange: () => {},
        onDecimalChange: () => {},
        onBinaryChange: () => {},
        onBitWidthChange: () => {},
        onFracBitsChange: () => {},
      }),
    );

    expect(html).toContain('10000000');
    expect(html).toContain('-127');
    expect(html).toContain('MSB');
    expect(html).toContain('LSB');
  });

  it('shows dash instead of Overflow on invalid complement input, uses decoded width in heading, and labels truncated fractions accurately', () => {
    const invalidCompHtml = renderToStaticMarkup(
      React.createElement(ComplementView, {
        direction: 'encode',
        decimalInput: 'abc',
        binaryInput: '11010110',
        bitWidth: 8,
        fracBits: 0,
        onDirectionChange: () => {},
        onDecimalChange: () => {},
        onBinaryChange: () => {},
        onBitWidthChange: () => {},
        onFracBitsChange: () => {},
      }),
    );
    expect(invalidCompHtml).not.toContain('>Overflow<');

    const wideDecodeHtml = renderToStaticMarkup(
      React.createElement(ComplementView, {
        direction: 'decode',
        decimalInput: '-42',
        binaryInput: '101101010',
        bitWidth: 8,
        fracBits: 0,
        onDirectionChange: () => {},
        onDecimalChange: () => {},
        onBinaryChange: () => {},
        onBitWidthChange: () => {},
        onFracBitsChange: () => {},
      }),
    );
    expect(wideDecodeHtml).toContain('Signed 9-Bit');

    const truncatedBaseHtml = renderToStaticMarkup(
      React.createElement(BaseConversionView, {
        inputValue: '0.1',
        fromBase: 10,
        toBase: 2,
        precision: 8,
        onInputChange: () => {},
        onFromBaseChange: () => {},
        onToBaseChange: () => {},
        onSwapBases: () => {},
        onPrecisionChange: () => {},
        onInspectComplement: () => {},
      }),
    );
    expect(truncatedBaseHtml).toContain('Truncated to 8 places');
    expect(truncatedBaseHtml).not.toContain('Rounded to 8 places');
  });
});
