/** Arabic decimal separator (Eastern Arabic) */
export const ARABIC_DECIMAL = '٫';

const BAR_CHARS = /^[─―‐‾]+$/;

/** Mirrored radical for RTL Arabic math (√ tick on the right) */
export function formatRadicalSign(nth = ''): string {
  return `${nth}√`;
}

/** KaTeX LaTeX for roots, e.g. \\sqrt{٠٫٨٣} or \\sqrt[3]{س} */
export function latexRoot(radicand: string, nth = ''): string {
  const r = radicand.trim();
  if (nth === '∛') return `\\sqrt[3]{${r}}`;
  if (nth === '∜') return `\\sqrt[4]{${r}}`;
  const numericNth = nth.replace(/[^0-9]/g, '');
  if (numericNth) return `\\sqrt[${numericNth}]{${r}}`;
  if (nth) return `\\sqrt[${nth}]{${r}}`;
  return `\\sqrt{${r}}`;
}

export function rootBlockToLatex(block: ArabicRootBlock): string {
  return latexRoot(block.radicand, block.nth);
}

export function fractionBlockToLatex(block: ArabicFractionBlock): string {
  return `\\frac{${block.num}}{${block.den}}`;
}

/** Insert for visual editor — stored as LaTeX, shown only as KaTeX shape */
export function katexBlockRoot(radicand: string, nth = ''): string {
  return latexRoot(radicand || '□', nth);
}

export function katexBlockFrac(num: string, den: string): string {
  return `\\frac{${num || '□'}}{${den || '□'}}`;
}

/**
 * Legacy Unicode root layout (still parsed for old saved content).
 * New inserts use KaTeX via katexBlockRoot / latexRoot.
 */
export function horizontalRoot(radicand: string, nth = ''): string {
  return katexBlockRoot(radicand, nth);
}

/** Multi-line fraction (numerator, bar, denominator) — standard Arabic school layout */
export function horizontalFraction(num: string, den: string): string {
  const width = Math.max(num.length, den.length);
  const bar = '─'.repeat(width);
  return `${num}\n${bar}\n${den}`;
}

export type ArabicRootBlock = {
  type: 'root';
  radicand: string;
  nth: string;
  sign: string;
};

export type ArabicFractionBlock = {
  type: 'fraction';
  num: string;
  den: string;
};

export type ArabicTextBlock = {
  type: 'text';
  lines: string[];
};

export type ArabicMathBlock = ArabicRootBlock | ArabicFractionBlock | ArabicTextBlock;

function parseBarLine(line: string): { bar: string; nth: string; sign: string } | null {
  const m = line.match(/^([─―‐‾]+)(∛|∜|ⁿ|[⁰¹²³⁴⁵⁶⁷⁸⁹n]*)?(√)\s*$/);
  if (!m) return null;
  return { bar: m[1], nth: m[2] || '', sign: m[3] };
}

/** Split stored math text into renderable Arabic blocks (new + legacy root formats) */
export function parseArabicMathBlocks(content: string): ArabicMathBlock[] {
  const lines = content.split('\n');
  const blocks: ArabicMathBlock[] = [];
  let textBuf: string[] = [];

  const flushText = () => {
    if (textBuf.length) {
      blocks.push({ type: 'text', lines: [...textBuf] });
      textBuf = [];
    }
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const next = lines[i + 1];
    const third = lines[i + 2];

    // Legacy: √ / ─ / radicand
    if (
      line.match(/^(∛|∜|ⁿ|[⁰¹²³⁴⁵⁶⁷⁸⁹n]*)?√\s*$/) &&
      next &&
      BAR_CHARS.test(next.replace(/√|∛|∜/g, '')) &&
      third !== undefined
    ) {
      flushText();
      const nth = line.replace(/√/g, '').trim();
      blocks.push({
        type: 'root',
        radicand: third,
        nth,
        sign: '√',
      });
      i += 3;
      continue;
    }

    // Arabic RTL: radicand / ───√
    if (next) {
      const bar = parseBarLine(next);
      if (bar && line.trim()) {
        flushText();
        blocks.push({
          type: 'root',
          radicand: line,
          nth: bar.nth,
          sign: '√',
        });
        i += 2;
        continue;
      }
    }

    // Fraction: num / bar / den
    if (next && third && BAR_CHARS.test(next) && !parseBarLine(next)) {
      flushText();
      blocks.push({ type: 'fraction', num: line, den: third });
      i += 3;
      continue;
    }

    textBuf.push(line);
    i += 1;
  }

  flushText();
  return blocks;
}
