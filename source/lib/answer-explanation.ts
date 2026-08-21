export const QUESTION_BANK_CATEGORIES = ['SAT', 'EST1', 'EST2', 'ACT1', 'ACT2'] as const;
export type QuestionBankCategory = (typeof QUESTION_BANK_CATEGORIES)[number];

export const QUESTION_BANK_UNCATEGORIZED = '__uncategorized__' as const;

export const QUESTION_BANK_FOLDER_STYLES: Record<
  string,
  { bg: string; border: string; icon: string }
> = {
  SAT: { bg: 'bg-violet-50', border: 'border-violet-200', icon: 'text-violet-600' },
  EST1: { bg: 'bg-blue-50', border: 'border-blue-200', icon: 'text-blue-600' },
  EST2: { bg: 'bg-cyan-50', border: 'border-cyan-200', icon: 'text-cyan-600' },
  ACT1: { bg: 'bg-emerald-50', border: 'border-emerald-200', icon: 'text-emerald-600' },
  ACT2: { bg: 'bg-amber-50', border: 'border-amber-200', icon: 'text-amber-600' },
  [QUESTION_BANK_UNCATEGORIZED]: {
    bg: 'bg-slate-50',
    border: 'border-slate-200',
    icon: 'text-slate-500',
  },
};

export function isQuestionBankCategory(cat?: string | null): cat is QuestionBankCategory {
  return !!cat && (QUESTION_BANK_CATEGORIES as readonly string[]).includes(cat);
}

export type QuestionBankFolderItem = {
  id: string;
  question: string;
  questionAr?: string | null;
  category?: string | null;
};

export function groupItemsByQuestionBankCategory<T extends { category?: string | null }>(
  items: T[],
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const c of QUESTION_BANK_CATEGORIES) map.set(c, []);
  map.set(QUESTION_BANK_UNCATEGORIZED, []);
  for (const item of items) {
    const cat = item.category?.trim();
    if (isQuestionBankCategory(cat)) {
      map.get(cat)!.push(item);
    } else {
      map.get(QUESTION_BANK_UNCATEGORIZED)!.push(item);
    }
  }
  return map;
}

export function groupQuestionBankByCategory<T extends QuestionBankFolderItem>(
  items: T[],
): Map<string, T[]> {
  return groupItemsByQuestionBankCategory(items);
}

export const QUESTION_BANK_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type QuestionBankDifficulty = (typeof QUESTION_BANK_DIFFICULTIES)[number];

export type AnswerExplanationMode = 'text' | 'image' | 'pdf' | 'video_upload' | 'video_link';

export type AnswerExplanation = {
  mode: AnswerExplanationMode;
  text?: string;
  textAr?: string;
  url?: string;
};

export function serializeAnswerExplanation(explanation: AnswerExplanation | null | undefined): string | null {
  if (!explanation?.mode) return null;
  if (explanation.mode === 'text') {
    const text = (explanation.text || '').trim();
    const textAr = (explanation.textAr || '').trim();
    if (!text && !textAr) return null;
    return JSON.stringify({ mode: 'text', text, textAr });
  }
  const url = (explanation.url || '').trim();
  if (!url) return null;
  return JSON.stringify({ mode: explanation.mode, url });
}

/** Keeps selected mode while editing (e.g. quiz builder) before a file/url is attached. */
export function serializeAnswerExplanationDraft(
  explanation: AnswerExplanation | null | undefined,
): string | null {
  if (!explanation?.mode) return null;
  if (explanation.mode === 'text') {
    return JSON.stringify({
      mode: 'text',
      text: explanation.text ?? '',
      textAr: explanation.textAr ?? '',
    });
  }
  return JSON.stringify({
    mode: explanation.mode,
    url: explanation.url ?? '',
  });
}

export function parseAnswerExplanation(raw: string | null | undefined): AnswerExplanation | null {
  if (!raw?.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as AnswerExplanation;
    if (!parsed?.mode) return null;
    return parsed;
  } catch {
    return { mode: 'text', text: raw, textAr: raw };
  }
}
