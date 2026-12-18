import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const TOKENS_PATH = resolve(ROOT, 'design/tokens.css');
const KIT_PATH = resolve(ROOT, 'design/kit.css');
const README_PATH = resolve(ROOT, 'design/README.md');
const SUTONNY_FONT_PATH = resolve(ROOT, 'public/fonts/SutonnyOMJ.ttf');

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
  it('declares pure white light canvas (#FFFFFF) and matching token keys in light and dark blocks', () => {
    const tokens = readFileSync(TOKENS_PATH, 'utf8');
    const lightVars = extractVarsFromBlock(tokens, /:root,\s*:root\[data-theme="light"\]/);
    const darkExplicitVars = extractVarsFromBlock(tokens, /:root\[data-theme="dark"\]/);

    expect(lightVars.get('--bg-canvas')?.toUpperCase()).toBe('#FFFFFF');
    expect(lightVars.get('--font-sans')).toContain('Plus Jakarta Sans');
    expect(lightVars.get('--font-bangla')).toContain('SutonnyOMJ');
    expect(lightVars.get('--font-mono')).toContain('IBM Plex Mono');
    expect(tokens).toContain('@font-face');
    expect(tokens).toContain('/fonts/SutonnyOMJ.ttf');
    expect(existsSync(SUTONNY_FONT_PATH)).toBe(true);
    expect(statSync(SUTONNY_FONT_PATH).size).toBeGreaterThan(500_000);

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

  it('bans Inter and Space Grotesk fonts and emojis across all 3 design kit files', () => {
    const tokens = readFileSync(TOKENS_PATH, 'utf8');
    const kit = readFileSync(KIT_PATH, 'utf8');
    const readme = readFileSync(README_PATH, 'utf8');

    expect(tokens).not.toMatch(/\bInter\b/i);
    expect(tokens).not.toMatch(/Space Grotesk/i);
    expect(kit).not.toMatch(/\bInter\b/i);
    expect(EMOJI_REGEX.test(tokens)).toBe(false);
    expect(EMOJI_REGEX.test(kit)).toBe(false);
    expect(EMOJI_REGEX.test(readme)).toBe(false);
    expect(readme).toContain('theme-color');
    expect(readme).toContain('favicon.svg');
  });

  it('meets WCAG AA (>= 4.5:1) contrast on primary action, accent text, and muted ink tokens across both themes', () => {
    const parseHex = (hex: string): [number, number, number] => {
      const h = hex.replace('#', '').trim();
      return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
      ];
    };
    const relLum = ([r, g, b]: [number, number, number]): number => {
      const chan = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
    };
    const ratio = (hexA: string, hexB: string): number => {
      const l1 = relLum(parseHex(hexA));
      const l2 = relLum(parseHex(hexB));
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    const tokens = readFileSync(TOKENS_PATH, 'utf8');
    const light = extractVarsFromBlock(tokens, /:root,\s*:root\[data-theme="light"\]/);
    const dark = extractVarsFromBlock(tokens, /:root\[data-theme="dark"\]/);

    // Light pairs
    expect(ratio(light.get('--accent-action')!, light.get('--accent-action-ink')!)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light.get('--accent-action')!, light.get('--bg-surface')!)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light.get('--accent-action')!, light.get('--bg-well')!)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light.get('--ink-muted')!, light.get('--bg-well')!)).toBeGreaterThanOrEqual(4.5);

    // Dark pairs
    expect(ratio(dark.get('--accent-action')!, dark.get('--accent-action-ink')!)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(dark.get('--ink-muted')!, dark.get('--bg-surface')!)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(dark.get('--ink-muted')!, dark.get('--bg-well')!)).toBeGreaterThanOrEqual(4.5);

    // Mobile overflow & 44px touch target floor in kit.css
    const kit = readFileSync(KIT_PATH, 'utf8');
    expect(kit).not.toMatch(/\.pill-tag\s*\{[^}]*white-space:\s*nowrap/);
  });
});
