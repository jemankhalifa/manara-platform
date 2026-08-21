export interface MathSymbolItem {
  value: string;
  title?: string;
  /** Palette preview: stacked numerator / horizontal bar / denominator */
  fraction?: { num: string; den: string };
  /** Palette preview: √ with horizontal vinculum over radicand */
  root?: { radicand: string; nth?: string };
}

export interface MathSymbolGroup {
  id: string;
  label: string;
  symbols: MathSymbolItem[];
}

import {
  horizontalFraction,
  horizontalRoot,
  katexBlockFrac,
  katexBlockRoot,
  ARABIC_DECIMAL,
} from "@/lib/math-keyboard/arabicMathLayout"

export { horizontalFraction, horizontalRoot, katexBlockFrac, katexBlockRoot, ARABIC_DECIMAL };

function sym(value: string, title?: string): MathSymbolItem {
  return { value, title };
}

function fracSym(num: string, den: string, title?: string): MathSymbolItem {
  return {
    value: katexBlockFrac(num, den),
    title,
    fraction: { num, den },
  };
}

function rootSym(radicand: string, title?: string, nth = ''): MathSymbolItem {
  return {
    value: horizontalRoot(radicand, nth),
    title,
    root: { radicand, nth: nth || undefined },
  };
}

export const arabicMathSymbolGroups: MathSymbolGroup[] = [
  // ──────── عمليات ────────
  {
    id: 'operations',
    label: 'عمليات',
    symbols: [
      sym('+', 'جمع'),
      sym('−', 'طرح'),
      sym('–', 'شرطة'),
      sym('×', 'ضرب'),
      sym('·', 'ضرب نقطة'),
      sym('÷', 'قسمة'),
      fracSym('□', '□', 'كسر أفقي'),
      sym('/'),
      sym('±'),
      sym('∓'),
      sym('∗'),
      sym('∘'),
      sym('⊕'),
      sym('⊗'),
      sym('⊖'),
      sym('∸'),
      sym('∙'),
      sym('⋅'),
      rootSym('□', 'جذر فارغ'),
      sym('√'),
      sym('∛'),
      sym('∜'),
      sym('∝'),
      sym('∴'),
      sym('∵'),
      sym('∎'),
      sym('٪', 'بالمائة'),
      sym('‰'),
      sym('°'),
    ],
  },
  // ──────── مقارنة ────────
  {
    id: 'compare',
    label: 'مقارنة',
    symbols: [
      sym('='),
      sym('≠'),
      sym('≈'),
      sym('≡'),
      sym('≢'),
      sym('<'),
      sym('>'),
      sym('≤'),
      sym('≥'),
      sym('≪'),
      sym('≫'),
      sym('≲'),
      sym('≳'),
      sym('∼'),
      sym('≃'),
      sym('≅'),
      sym('∝'),
      sym('∈'),
      sym('∉'),
      sym('∋'),
      sym('⊂'),
      sym('⊃'),
      sym('⊆'),
      sym('⊇'),
      sym('∪'),
      sym('∩'),
      sym('∅'),
    ],
  },
  // ──────── أقواس ────────
  {
    id: 'brackets',
    label: 'أقواس',
    symbols: [
      sym('( )', 'أقواس'),
      sym('[ ]', 'أقواس مربعة'),
      sym('{ }', 'أقواس معقوفة'),
      sym('| |', 'قيمة مطلقة'),
      sym('‖ ‖', 'norm'),
      sym('⌈ ⌉'),
      sym('⌊ ⌋'),
      sym('⟨ ⟩'),
      sym('⟮ ⟯'),
      sym('⟦ ⟧'),
    ],
  },
  // ──────── أسس ────────
  {
    id: 'powers',
    label: 'أسس',
    symbols: [
      sym('⁰'),
      sym('¹'),
      sym('²'),
      sym('³'),
      sym('⁴'),
      sym('⁵'),
      sym('⁶'),
      sym('⁷'),
      sym('⁸'),
      sym('⁹'),
      sym('ⁿ'),
      sym('ⁱ'),
      sym('ˣ'),
      sym('ʸ'),
      sym('^'),
      sym('( )²', 'تربيع'),
      sym('( )³', 'تكعيب'),
      sym('( )ⁿ', 'أس'),
      rootSym('( )', 'جذر تربيعي'),
      rootSym('( )', 'جذر تكعيبي', '∛'),
      rootSym('( )', 'جذر من الدرجة', 'ⁿ'),
    ],
  },
  // ──────── جذور ────────
  {
    id: 'roots',
    label: 'جذور',
    symbols: [
      rootSym('□', 'جذر فارغ'),
      rootSym('٠٫٨٣', 'جذر ٠٫٨٣'),
      rootSym('٠٫٥', 'جذر ٠٫٥'),
      rootSym('٢', 'جذر ٢'),
      rootSym('٣', 'جذر ٣'),
      rootSym('٤', 'جذر ٤'),
      rootSym('٥', 'جذر ٥'),
      rootSym('٩', 'جذر ٩'),
      rootSym('١٦', 'جذر ١٦'),
      rootSym('٢٥', 'جذر ٢٥'),
      rootSym('س', 'جذر س'),
      rootSym('ص', 'جذر ص'),
      rootSym('ع', 'جذر ع'),
      rootSym('س + ص', 'جذر مجموع'),
      rootSym('س² + ٢', 'جذر تعبير'),
      rootSym('س² + ص²', 'جذر مجموع مربعات'),
      rootSym('□ + □'),
      rootSym('( )', 'جذر قوس'),
      rootSym('□', 'جذر تكعيبي', '∛'),
      rootSym('□', 'جذر رابع', '∜'),
      rootSym('□', 'جذر نوني', 'ⁿ'),
      fracSym('□', '□', 'كسر داخل جذر'),
    ],
  },
  // ──────── أسفل ────────
  {
    id: 'subscripts',
    label: 'أسفل',
    symbols: [
      sym('₀'),
      sym('₁'),
      sym('₂'),
      sym('₃'),
      sym('₄'),
      sym('₅'),
      sym('₆'),
      sym('₇'),
      sym('₈'),
      sym('₉'),
      sym('ₐ'),
      sym('ₑ'),
      sym('ₕ'),
      sym('ₖ'),
      sym('ₗ'),
      sym('ₘ'),
      sym('ₙ'),
      sym('ₒ'),
      sym('ₚ'),
      sym('ₛ'),
      sym('ₜ'),
      sym('ₓ'),
      sym('_'),
      sym('( )ₙ', 'أسفل'),
    ],
  },
  // ──────── كسور (Arabic-Indic digits first) ────────
  {
    id: 'fractions',
    label: 'كسور',
    symbols: [
      fracSym('١', '٢', 'نصف'),
      fracSym('١', '٣', 'ثلث'),
      fracSym('٢', '٣', 'ثلثان'),
      fracSym('١', '٤', 'ربع'),
      fracSym('٣', '٤', 'ثلاثة أرباع'),
      fracSym('١', '٥', 'خُمس'),
      fracSym('٢', '٥'),
      fracSym('٣', '٥'),
      fracSym('٤', '٥'),
      fracSym('١', '٦', 'سُدس'),
      fracSym('٥', '٦'),
      fracSym('١', '٨', 'ثُمن'),
      fracSym('٣', '٨'),
      fracSym('٥', '٨'),
      fracSym('٧', '٨'),
      fracSym('١', '١٠', 'عُشر'),
      fracSym('١', '١٠٠', 'واحد من مائة'),
      fracSym('س', 'ص', 'كسر متغيرات'),
      fracSym('س', '٢', 'س على ٢'),
      fracSym('١', 'س', '١ على س'),
      fracSym('( )', '( )', 'كسر أقواس'),
      fracSym('□', '□', 'كسر فارغ'),
    ],
  },
  // ──────── أرقام هندية ────────
  {
    id: 'digits_ar',
    label: 'أرقام هندية',
    symbols: [
      sym('٠', 'صفر'),
      sym('١', 'واحد'),
      sym('٢', 'اثنان'),
      sym('٣', 'ثلاثة'),
      sym('٤', 'أربعة'),
      sym('٥', 'خمسة'),
      sym('٦', 'ستة'),
      sym('٧', 'سبعة'),
      sym('٨', 'ثمانية'),
      sym('٩', 'تسعة'),
      sym('٫', 'فاصلة عشرية'),
      sym('٬', 'فاصلة آلاف'),
      sym('٪', 'بالمائة'),
    ],
  },
  // ──────── أرقام غربية ────────
  {
    id: 'digits',
    label: 'أرقام غربية',
    symbols: [
      sym('0'),
      sym('1'),
      sym('2'),
      sym('3'),
      sym('4'),
      sym('5'),
      sym('6'),
      sym('7'),
      sym('8'),
      sym('9'),
      sym('.', 'نقطة عشرية'),
      sym(',', 'فاصلة'),
    ],
  },
  // ──────── متغيرات عربية ────────
  {
    id: 'arabic_vars',
    label: 'متغيرات',
    symbols: [
      sym('س'),
      sym('ص'),
      sym('ع'),
      sym('ن'),
      sym('م'),
      sym('ك'),
      sym('ل'),
      sym('أ'),
      sym('ب'),
      sym('ج'),
      sym('د'),
      sym('ه'),
      sym('و'),
      sym('ز'),
      sym('ر'),
      sym('ش'),
      sym('ت'),
      sym('ف'),
      sym('ق'),
      sym('ط'),
      sym('ي'),
      sym('ث'),
      sym('ح'),
      sym('خ'),
      sym('ذ'),
      sym('ض'),
      sym('ظ'),
      sym('غ'),
      sym('x'),
      sym('y'),
      sym('z'),
      sym('a'),
      sym('b'),
      sym('c'),
      sym('n'),
      sym('m'),
      sym('t'),
    ],
  },
  // ──────── يونانية ────────
  {
    id: 'greek',
    label: 'يونانية',
    symbols: [
      sym('α'),
      sym('β'),
      sym('γ'),
      sym('δ'),
      sym('ε'),
      sym('ζ'),
      sym('η'),
      sym('θ'),
      sym('ι'),
      sym('κ'),
      sym('λ'),
      sym('μ'),
      sym('ν'),
      sym('ξ'),
      sym('ο'),
      sym('π'),
      sym('ρ'),
      sym('σ'),
      sym('ς'),
      sym('τ'),
      sym('υ'),
      sym('φ'),
      sym('χ'),
      sym('ψ'),
      sym('ω'),
      sym('Γ'),
      sym('Δ'),
      sym('Θ'),
      sym('Λ'),
      sym('Ξ'),
      sym('Π'),
      sym('Σ'),
      sym('Φ'),
      sym('Ψ'),
      sym('Ω'),
    ],
  },
  // ──────── هندسة ────────
  {
    id: 'geometry',
    label: 'هندسة',
    symbols: [
      sym('∠'),
      sym('⊥'),
      sym('∥'),
      sym('△'),
      sym('▵'),
      sym('▽'),
      sym('□'),
      sym('▭'),
      sym('○'),
      sym('●'),
      sym('◎'),
      sym('⊙'),
      sym('◯'),
      sym('▱'),
      sym('∟'),
      sym('≅'),
      sym('∼'),
      sym('π'),
      sym('τ'),
      sym('φ'),
      sym('∠أ ب ج', 'زاوية'),
    ],
  },
  // ──────── أسهم ────────
  {
    id: 'arrows',
    label: 'أسهم',
    symbols: [
      sym('→'),
      sym('←'),
      sym('↑'),
      sym('↓'),
      sym('↔'),
      sym('↕'),
      sym('⇒'),
      sym('⇐'),
      sym('⇔'),
      sym('⇌'),
      sym('↦'),
      sym('⟶'),
      sym('⟵'),
      sym('⟷'),
    ],
  },
  // ──────── منطق ────────
  {
    id: 'logic',
    label: 'منطق',
    symbols: [
      sym('∀'),
      sym('∃'),
      sym('∄'),
      sym('¬'),
      sym('∧'),
      sym('∨'),
      sym('⊻'),
      sym('⊢'),
      sym('⊨'),
      sym('⊤'),
      sym('⊥'),
      sym('∴'),
      sym('∵'),
    ],
  },
  // ──────── تفاضل ────────
  {
    id: 'calculus',
    label: 'تفاضل',
    symbols: [
      sym('∞'),
      sym('∂'),
      sym('∇'),
      sym('∫'),
      sym('∬'),
      sym('∭'),
      sym('∮'),
      sym('∑'),
      sym('∏'),
      sym('∐'),
      sym('نهــا', 'نهاية'),
      sym('نهــا←', 'نهاية'),
      sym('د', 'تفاضل'),
      sym('دس', 'تفاضل س'),
      sym('دص', 'تفاضل ص'),
      sym('Δ'),
      sym('∆'),
      sym('∑( )', 'مجموع'),
      sym('∫( )', 'تكامل'),
      sym('نهــا( )', 'نهاية'),
      fracSym('د', 'دس', 'مشتقة'),
      fracSym('∂', '∂س', 'جزئية'),
    ],
  },
  // ──────── مثلثات ────────
  {
    id: 'trig',
    label: 'مثلثات',
    symbols: [
      sym('جا', 'جيب'),
      sym('جتا', 'جيب تمام'),
      sym('ظا', 'ظل'),
      sym('ظتا', 'ظل تمام'),
      sym('قا', 'قاطع'),
      sym('قتا', 'قاطع تمام'),
      sym('جا⁻¹', 'جيب عكسي'),
      sym('جتا⁻¹', 'جيب تمام عكسي'),
      sym('ظا⁻¹', 'ظل عكسي'),
      sym('جا( )', 'جيب قوس'),
      sym('جتا( )', 'جيب تمام قوس'),
      sym('ظا( )', 'ظل قوس'),
      sym('جا²( )', 'جيب تربيع'),
      sym('جتا²( )', 'جيب تمام تربيع'),
      sym('sin'),
      sym('cos'),
      sym('tan'),
    ],
  },
  // ──────── مصفوفات ────────
  {
    id: 'matrices',
    label: 'مصفوفات',
    symbols: [
      sym('[ ]', 'مصفوفة'),
      sym('[  ]', 'صف'),
      sym('( )', 'عمود'),
      sym('│ │', 'محدد'),
      sym('محدد', 'determinant'),
      sym('أثر', 'trace'),
      sym('ᵀ', 'منقول'),
      sym('⁻¹', 'معكوس'),
      sym('٢×٢', 'مصفوفة ٢×٢'),
      sym('٣×٣', 'مصفوفة ٣×٣'),
      sym('[أ ب ; ج د]', 'مصفوفة ٢×٢'),
      sym('[ ]ₙ', 'مصفوفة ن'),
    ],
  },
  // ──────── كيمياء ────────
  {
    id: 'chemistry',
    label: 'كيمياء',
    symbols: [
      sym('→'),
      sym('⇌'),
      sym('↑'),
      sym('↓'),
      sym('Δ'),
      sym('H₂O'),
      sym('CO₂'),
      sym('O₂'),
      sym('N₂'),
      sym('H⁺'),
      sym('OH⁻'),
      sym('e⁻'),
      sym('pH'),
      sym('pKa'),
      sym('mol'),
      sym('M', 'مولارية'),
    ],
  },
  // ──────── بنية / قوالب عربية ────────
  {
    id: 'structures',
    label: 'قوالب',
    symbols: [
      sym('( )'),
      sym('[ ]'),
      sym('{ }'),
      sym('| |'),
      rootSym('( )', 'جذر'),
      sym('( )²'),
      sym('( )³'),
      fracSym('( )', '( )', 'كسر'),
      sym('□ + □'),
      sym('□ − □'),
      sym('□ × □'),
      sym('□ ÷ □'),
      sym('□ = □'),
      sym('□ < □'),
      sym('□ ≤ □'),
      sym('س² + س + □', 'معادلة تربيعية'),
      sym('أ س² + ب س + ج', 'تربيعية'),
      sym('ص = م س + ب', 'خط مستقيم'),
      sym('ق = ك × ت', 'قوة'),
      sym('ط = ك ج²', 'طاقة'),
      sym('أ² + ب² = ج²', 'فيثاغورث'),
      rootSym('أ² + ب²', 'جذر مجموع مربعات'),
    ],
  },
];

/** Flat list for search across all tabs */
export function getAllMathSymbols(): MathSymbolItem[] {
  const seen = new Set<string>();
  const out: MathSymbolItem[] = [];
  for (const group of arabicMathSymbolGroups) {
    for (const item of group.symbols) {
      const key = `${item.value}|${item.title ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export function filterMathSymbols(query: string): MathSymbolItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return getAllMathSymbols();
  return getAllMathSymbols().filter(
    (item) =>
      item.value.toLowerCase().includes(q) ||
      (item.title?.toLowerCase().includes(q) ?? false)
  );
}
