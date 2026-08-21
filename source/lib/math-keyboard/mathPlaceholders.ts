const PLACEHOLDER = '□';

export type EditableSqrt = {
  type: 'sqrt';
  id: string;
  start: number;
  radicand: string;
  nth?: string;
};

export type EditableFrac = {
  type: 'frac';
  id: string;
  start: number;
  num: string;
  den: string;
};

export type EditableStructure = EditableSqrt | EditableFrac;

export function isPlaceholderChar(s: string): boolean {
  return s === PLACEHOLDER || s === '▢' || s.trim() === '';
}

export function replaceRange(
  value: string,
  start: number,
  end: number,
  replacement: string
): string {
  return value.slice(0, start) + replacement + value.slice(end);
}

export function replaceSqrtRadicand(
  value: string,
  structureStart: number,
  newRadicand: string
): string {
  const sqrtRe = /\\sqrt(?:\[([^\]]*)\])?\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = sqrtRe.exec(value)) !== null) {
    if (m.index === structureStart) {
      const nth = m[1] ? `[${m[1]}]` : '';
      const replacement = `\\sqrt${nth}{${newRadicand || PLACEHOLDER}}`;
      return value.slice(0, m.index) + replacement + value.slice(m.index + m[0].length);
    }
  }
  return value;
}

export function replaceFracParts(
  value: string,
  structureStart: number,
  num: string,
  den: string
): string {
  const fracRe = /\\frac\{([^{}]*)\}\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = fracRe.exec(value)) !== null) {
    if (m.index === structureStart) {
      const replacement = `\\frac{${num || PLACEHOLDER}}{${den || PLACEHOLDER}}`;
      return value.slice(0, m.index) + replacement + value.slice(m.index + m[0].length);
    }
  }
  return value;
}

/** Escape for KaTeX \\vphantom sizing */
export function latexPhantomContent(s: string): string {
  const t = (s || 'x').replace(/\\/g, '\\\\').replace(/[{}]/g, '');
  return t || 'x';
}
