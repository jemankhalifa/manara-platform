import {
  fractionBlockToLatex,
  parseArabicMathBlocks,
  rootBlockToLatex,
  type ArabicMathBlock,
} from "@/lib/math-keyboard/arabicMathLayout"

export type MathSegment =
  | { type: 'text'; content: string; start?: number; end?: number }
  | { type: 'math'; math: string; display: boolean; start?: number; end?: number }
  | {
      type: 'sqrt';
      start: number;
      end: number;
      radicand: string;
      nth?: string;
    }
  | {
      type: 'frac';
      start: number;
      end: number;
      num: string;
      den: string;
    };

function hasLegacyMathBlocks(blocks: ArabicMathBlock[]): boolean {
  return blocks.some((b) => b.type === 'root' || b.type === 'fraction');
}

function blocksToSegments(blocks: ArabicMathBlock[]): MathSegment[] {
  const segments: MathSegment[] = [];

  for (const block of blocks) {
    if (block.type === 'root') {
      segments.push({
        type: 'math',
        math: rootBlockToLatex(block),
        display: true,
      });
      continue;
    }
    if (block.type === 'fraction') {
      segments.push({
        type: 'math',
        math: fractionBlockToLatex(block),
        display: true,
      });
      continue;
    }
    const text = block.lines.join('\n');
    if (text) segments.push(...parseLatexDelimiters(text));
  }

  return segments;
}

/** Split text chunk by $$ (block) and $ (inline) LaTeX delimiters */
export function parseLatexDelimiters(text: string): MathSegment[] {
  const segments: MathSegment[] = [];
  const pattern = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const plain = text.slice(lastIndex, match.index);
      if (plain) segments.push({ type: 'text', content: plain });
    }

    const raw = match[0];
    const isBlock = raw.startsWith('$$');
    const inner = isBlock ? raw.slice(2, -2).trim() : raw.slice(1, -1).trim();
    if (inner) {
      segments.push({ type: 'math', math: inner, display: isBlock });
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    const rest = text.slice(lastIndex);
    if (rest) segments.push({ type: 'text', content: rest });
  }

  return segments.length ? segments : text ? [{ type: 'text', content: text }] : [];
}

function textHasLatexDelimiters(text: string): boolean {
  return /\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/.test(text);
}

function textHasBareLatex(text: string): boolean {
  return /\\sqrt(?:\[[^\]]*\])?\{|\\frac\{/.test(text);
}

/** Strip orphan $$ lines left from older saves */
export function stripOrphanDelimiters(text: string): string {
  return text
    .replace(/^\s*\$\$\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const BARE_LATEX_RE =
  /\\frac\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\\sqrt(?:\[[^\]]*\])?\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g;

function parseBareLatexWithOffsets(text: string): MathSegment[] {
  const segments: MathSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(BARE_LATEX_RE.source, 'g');

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const plain = text.slice(lastIndex, match.index);
      if (plain.trim()) {
        segments.push({
          type: 'text',
          content: plain,
          start: lastIndex,
          end: match.index,
        });
      }
    }

    const raw = match[0];
    const sqrtM = raw.match(/^\\sqrt(?:\[([^\]]*)\])?\{([^{}]*)\}$/);
    if (sqrtM) {
      segments.push({
        type: 'sqrt',
        start: match.index,
        end: match.index + raw.length,
        nth: sqrtM[1],
        radicand: sqrtM[2],
      });
    } else {
      const fracM = raw.match(/^\\frac\{([^{}]*)\}\{([^{}]*)\}$/);
      if (fracM) {
        segments.push({
          type: 'frac',
          start: match.index,
          end: match.index + raw.length,
          num: fracM[1],
          den: fracM[2],
        });
      } else {
        segments.push({
          type: 'math',
          math: raw,
          display: true,
          start: match.index,
          end: match.index + raw.length,
        });
      }
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    const rest = text.slice(lastIndex);
    if (rest.trim()) {
      segments.push({
        type: 'text',
        content: rest,
        start: lastIndex,
        end: text.length,
      });
    }
  }

  return segments;
}

/** Read-only segments for student display */
export function contentToMathSegments(content: string): MathSegment[] {
  const trimmed = stripOrphanDelimiters(content.trim());
  if (!trimmed) return [];

  const blocks = parseArabicMathBlocks(trimmed);
  if (hasLegacyMathBlocks(blocks)) {
    return blocksToSegments(blocks);
  }

  if (textHasLatexDelimiters(trimmed)) {
    const fromDelim = parseLatexDelimiters(trimmed);
    if (fromDelim.some((s) => s.type === 'math')) return fromDelim;
  }

  if (textHasBareLatex(trimmed)) {
    const fromBare = parseBareLatexWithOffsets(trimmed);
    if (fromBare.length) return fromBare;
  }

  return [{ type: 'text', content: trimmed, start: 0, end: trimmed.length }];
}
