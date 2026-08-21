import type { ExamQuestion } from "@/components/exams/exam-player-types"
import {
  QUESTION_BANK_CATEGORIES,
  QUESTION_BANK_UNCATEGORIZED,
} from "@/lib/answer-explanation"

export type ExamModuleCategory = "EST1" | "EST2" | "ACT1" | "ACT2"

export type PlannedExamModule = {
  key: ExamModuleCategory
  moduleNumber: 1 | 2
  category: ExamModuleCategory
  questions: ExamQuestion[]
}

export type PlannedExamSection = {
  id: string
  sectionNumber: number
  titleEn: string
  titleAr: string
  modules: PlannedExamModule[]
}

export type ExamModulePlan = {
  sections: PlannedExamSection[]
  totalModules: number
}

const MODULE_CATEGORIES: ExamModuleCategory[] = ["EST1", "EST2", "ACT1", "ACT2"]

const SECTION_DEFS: Array<{
  id: string
  sectionNumber: number
  titleEn: string
  titleAr: string
  moduleCategories: [ExamModuleCategory, ExamModuleCategory]
}> = [
  {
    id: "rw",
    sectionNumber: 1,
    titleEn: "Reading & Writing",
    titleAr: "القراءة والكتابة",
    moduleCategories: ["EST1", "EST2"],
  },
  {
    id: "math",
    sectionNumber: 2,
    titleEn: "Math",
    titleAr: "الرياضيات",
    moduleCategories: ["ACT1", "ACT2"],
  },
]

function normalizeCategory(cat?: string | null): string {
  const c = String(cat || "").trim().toUpperCase()
  if (!c) return QUESTION_BANK_UNCATEGORIZED
  if ((QUESTION_BANK_CATEGORIES as readonly string[]).includes(c)) return c
  return QUESTION_BANK_UNCATEGORIZED
}

export function groupQuestionsByCategory(questions: ExamQuestion[]): Map<string, ExamQuestion[]> {
  const map = new Map<string, ExamQuestion[]>()
  for (const cat of QUESTION_BANK_CATEGORIES) map.set(cat, [])
  map.set(QUESTION_BANK_UNCATEGORIZED, [])

  for (const q of questions) {
    const cat = normalizeCategory(q.category)
    if (!map.has(cat)) map.set(cat, [])
    map.get(cat)!.push(q)
  }
  return map
}

export function buildExamModulePlan(questions: ExamQuestion[]): ExamModulePlan | null {
  if (!questions.length) return null

  const byCat = groupQuestionsByCategory(questions)
  const hasModuleCategories = MODULE_CATEGORIES.some((c) => (byCat.get(c)?.length ?? 0) > 0)
  if (!hasModuleCategories) return null

  const sections: PlannedExamSection[] = []

  for (const def of SECTION_DEFS) {
    const modules: PlannedExamModule[] = []
    for (let i = 0; i < def.moduleCategories.length; i++) {
      const category = def.moduleCategories[i]
      const moduleQuestions = byCat.get(category) ?? []
      if (!moduleQuestions.length) continue
      modules.push({
        key: category,
        moduleNumber: (i + 1) as 1 | 2,
        category,
        questions: moduleQuestions,
      })
    }
    if (modules.length) {
      sections.push({
        id: def.id,
        sectionNumber: def.sectionNumber,
        titleEn: def.titleEn,
        titleAr: def.titleAr,
        modules,
      })
    }
  }

  if (!sections.length) return null

  const leftover = [
    ...(byCat.get("SAT") ?? []),
    ...(byCat.get(QUESTION_BANK_UNCATEGORIZED) ?? []),
  ]
  if (leftover.length) {
    const first = sections[0]?.modules[0]
    if (first) first.questions.push(...leftover)
    else return null
  }

  const totalModules = sections.reduce((n, s) => n + s.modules.length, 0)
  return { sections, totalModules }
}

export function findModuleInPlan(plan: ExamModulePlan, moduleKey: string): {
  section: PlannedExamSection
  module: PlannedExamModule
  sectionIndex: number
} | null {
  for (let si = 0; si < plan.sections.length; si++) {
    const section = plan.sections[si]
    const module = section.modules.find((m) => m.key === moduleKey)
    if (module) return { section, module, sectionIndex: si }
  }
  return null
}

export function isSectionUnlocked(
  sectionIndex: number,
  completedModules: Set<string>,
  plan: ExamModulePlan,
): boolean {
  if (sectionIndex <= 0) return true
  const prev = plan.sections[sectionIndex - 1]
  return prev.modules.every((m) => completedModules.has(m.key))
}

export function isModuleUnlocked(
  moduleKey: string,
  completedModules: Set<string>,
  plan: ExamModulePlan,
): boolean {
  const found = findModuleInPlan(plan, moduleKey)
  if (!found) return false
  if (!isSectionUnlocked(found.sectionIndex, completedModules, plan)) return false
  if (found.module.moduleNumber === 1) return true
  const module1 = found.section.modules.find((m) => m.moduleNumber === 1)
  return module1 ? completedModules.has(module1.key) : true
}

export function allModulesCompleted(completedModules: Set<string>, plan: ExamModulePlan): boolean {
  return plan.sections.every((s) => s.modules.every((m) => completedModules.has(m.key)))
}

export function moduleBreadcrumb(
  plan: ExamModulePlan,
  moduleKey: string,
  isAr: boolean,
): string {
  const found = findModuleInPlan(plan, moduleKey)
  if (!found) return ""
  const sectionTitle = isAr ? found.section.titleAr : found.section.titleEn
  const moduleLabel = isAr
    ? `الوحدة ${found.module.moduleNumber}`
    : `Module ${found.module.moduleNumber}`
  const sectionLabel = isAr
    ? `القسم ${found.section.sectionNumber}: ${sectionTitle}`
    : `Section ${found.section.sectionNumber}: ${sectionTitle}`
  return `${sectionLabel} — ${moduleLabel}`
}
