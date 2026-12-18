import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const TOKENS_PATH = resolve(ROOT, 'design/tokens.css');
const KIT_PATH = resolve(ROOT, 'design/kit.css');
const README_PATH = resolve(ROOT, 'design/README.md');

function extractVarsFromBlock(css: string, blockHeaderRegex: RegExp): Map<string, string> {
  const match = blockHeaderRegex.exec(css);
  if (!match) return new Map();
  const startBrace = css.indexOf('{', match.index);
  let depth = 0;
  let endBrace = -1;
  for (let i = startBrace; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') {
      depth--;
      if (depth === 0) {
        endBrace = i;
        break;
      }
    }
  }
  const body = css.slice(startBrace + 1, endBrace);
  const vars = new Map<string, string>();
  const varRegex = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m: RegExpExecArray | null;
  while ((m = varRegex.exec(body)) !== null) {
    vars.set(m[1], m[2].trim());
  }
  return vars;
}

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

describe('Design System Kit invariants (ui-design + anti-slop-design)', () => {
  it('declares matching token sets in light, explicit dark, and media-query dark blocks', () => {
    const tokens = readFileSync(TOKENS_PATH, 'utf8');
    const lightVars = extractVarsFromBlock(tokens, /:root,\s*:root\[data-theme="light"\]/);
    const darkExplicitVars = extractVarsFromBlock(tokens, /:root\[data-theme="dark"\]/);
    const mediaBlockMatch = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{([\s\S]*?\}\s*)\}/m.exec(tokens);
    expect(mediaBlockMatch).not.toBeNull();
    const darkMediaVars = extractVarsFromBlock(mediaBlockMatch![1], /:root:not\(\[data-theme\]\)/);

    const requiredPaletteKeys = [
      '--bg-canvas',
      '--bg-surface',
      '--bg-well',
      '--ink-primary',
      '--ink-secondary',
      '--ink-muted',
      '--border-hairline',
      '--border-strong',
      '--accent-action',
      '--accent-action-hover',
      '--accent-action-ink',
      '--accent-wash',
      '--msb-accent',
      '--msb-wash',
      '--lsb-accent',
      '--lsb-wash',
      '--state-danger',
      '--state-danger-wash',
      '--state-ok',
      '--state-ok-wash',
      '--shadow-panel',
    ];

    for (const key of requiredPaletteKeys) {
      expect(lightVars.has(key), `Missing ${key} in light tokens`).toBe(true);
      expect(darkExplicitVars.has(key), `Missing ${key} in dark tokens`).toBe(true);
      expect(darkMediaVars.get(key), `Drift on ${key} between explicit dark and prefers-color-scheme dark`).toBe(
        darkExplicitVars.get(key),
      );
    }

    const requiredScaleKeys = [
      '--font-sans',
      '--font-mono',
      '--radius-sm',
      '--radius-md',
      '--radius-lg',
      '--radius-pill',
      '--space-1',
      '--space-2',
      '--space-3',
      '--space-4',
      '--space-6',
      '--space-8',
      '--control-height',
      '--duration-fast',
      '--ease-out',
    ];
    for (const key of requiredScaleKeys) {
      expect(lightVars.has(key), `Missing scale token ${key}`).toBe(true);
    }
  });

  it('forbids raw color literals in kit.css and enforces root wrap, focus ring, and reduced motion', () => {
    const kit = readFileSync(KIT_PATH, 'utf8');
    const strippedComments = kit.replace(/\/\*[\s\S]*?\*\//g, '');

    expect(strippedComments).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(strippedComments).not.toMatch(/\brgba?\s*\(/i);
    expect(strippedComments).not.toMatch(/\bhsla?\s*\(/i);
    expect(strippedComments).not.toMatch(/\boklch\s*\(/i);

    expect(strippedComments).toContain('overflow-wrap: anywhere');
    expect(strippedComments).toContain(':focus-visible');
    expect(strippedComments).toContain('prefers-reduced-motion: reduce');
  });

  it('bans Inter font and emojis across all 3 design kit files', () => {
    const tokens = readFileSync(TOKENS_PATH, 'utf8');
    const kit = readFileSync(KIT_PATH, 'utf8');
    const readme = readFileSync(README_PATH, 'utf8');

    expect(tokens).not.toMatch(/\bInter\b/i);
    expect(kit).not.toMatch(/\bInter\b/i);
    expect(EMOJI_REGEX.test(tokens)).toBe(false);
    expect(EMOJI_REGEX.test(kit)).toBe(false);
    expect(EMOJI_REGEX.test(readme)).toBe(false);
    expect(readme).toContain('theme-color');
    expect(readme).toContain('favicon.svg');
  });
});
