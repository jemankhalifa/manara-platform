"use client"

import { useEffect, useMemo, useState } from "react"
import { Reorder, useDragControls } from "framer-motion"
import {
  Plus,
  Trash2,
  GripVertical,
  Clock,
  Target,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  ListOrdered,
  FileDown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  defaultMultipleChoiceOptions,
  deserializeManualQuestion,
  serializeManualQuestion,
  type ManualQuestionDraft,
} from "@/components/admin/mathapex-manual-question-fields"
import { QuestionBankQuestionFormSection } from "@/components/admin/question-bank-question-form-section"
import {
  parseAnswerExplanation,
  serializeAnswerExplanation,
  serializeAnswerExplanationDraft,
  type AnswerExplanation,
} from "@/lib/answer-explanation"
import { type PlatformUploadScope } from "@/lib/upload-platform-file"
import { downloadQuestionsCsv, questionBankItemToExportRow } from "@/lib/mathapex-export-questions"
import {
  normalizeQuizQuestionsOrder,
  finalizeQuizQuestionsOrder,
} from "@/lib/quiz-question-order"

export const QUIZ_DIFFICULTY_ORDER: Record<string, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
}

export function sortQuizQuestionsByDifficulty(questions: QuizQuestion[]): QuizQuestion[] {
  return [...questions]
    .map((q, index) => ({ q, index }))
    .sort((a, b) => {
      const ra = QUIZ_DIFFICULTY_ORDER[a.q.difficulty || "medium"] ?? 1
      const rb = QUIZ_DIFFICULTY_ORDER[b.q.difficulty || "medium"] ?? 1
      if (ra !== rb) return ra - rb
      return a.index - b.index
    })
    .map(({ q }) => q)
}

function moveQuestionInList(questions: QuizQuestion[], id: string, direction: -1 | 1): QuizQuestion[] {
  const idx = questions.findIndex((q) => q.id === id)
  const target = idx + direction
  if (idx < 0 || target < 0 || target >= questions.length) return questions
  const next = [...questions]
  const [item] = next.splice(idx, 1)
  next.splice(target, 0, item)
  return next
}

type QuizType = "multiple_choice" | "true_false" | "multi_select" | "short_answer" | "multiple_short_answer"

interface QuizOption {
  id: string
  text: string
  textAr?: string
  image?: string
  isCorrect: boolean
}

export interface QuizQuestion {
  id: string
  type: QuizType
  question: string
  questionAr?: string
  questionImageUrl?: string
  /** UI-only: keep image editor open before an image is uploaded */
  questionMode?: "text" | "image"
  options: QuizOption[]
  explanation?: string
  category?: string
  difficulty?: string
  answerExplanation?: string
  correctAnswerText?: string
  /** Display order for students (0-based, matches builder list) */
  order?: number
}

interface QuizSettings {
  passingScore: number
  requiredToContinue: boolean
  timeLimit: number
  timeLimitEnabled: boolean
  /** Max full quiz attempts. 0 = unlimited when retakeUntilPass is off. */
  maxAttempts: number
  /** If true, student may retake until they reach passingScore (then locked). */
  retakeUntilPass: boolean
  randomizeQuestions: boolean
  randomizeOptions: boolean
  /** @deprecated Reference sheet is fixed platform-wide for all student exams */
  referenceUrl?: string | null
  /** @deprecated */
  referenceType?: "pdf" | "image" | null
}

interface QuizBuilderProps {
  questions: QuizQuestion[]
  settings: QuizSettings
  onQuestionsChange: (questions: QuizQuestion[]) => void
  onSettingsChange: (settings: QuizSettings) => void
  uploadScope?: PlatformUploadScope
  isAr?: boolean
  /** Hide outer heading when embedded in course content modal */
  embedded?: boolean
  /** Enable drag/arrow reorder (MathApex tenant only). */
  questionReorderEnabled?: boolean
}

function resolveQuizType(type: string): QuizType {
  if (
    type === "true_false" ||
    type === "multi_select" ||
    type === "short_answer" ||
    type === "multiple_short_answer"
  ) {
    return type
  }
  return "multiple_choice"
}

function quizTypeLabel(type: string, isAr: boolean) {
  const resolved = resolveQuizType(type)
  if (resolved === "true_false") return isAr ? "صح / خطأ" : "True / False"
  if (resolved === "multi_select") return isAr ? "اختيار متعدد" : "Multi select"
  if (resolved === "short_answer") return isAr ? "إجابة قصيرة" : "Short answer"
  if (resolved === "multiple_short_answer") return isAr ? "إجابات قصيرة متعددة" : "Multiple short answers"
  return isAr ? "اختيار واحد" : "Multiple choice"
}

function generateId() {
  return Math.random().toString(36).substring(2, 10)
}

export function createEmptyQuizQuestion(): QuizQuestion {
  return {
    id: generateId(),
    type: "multiple_choice",
    question: "",
    questionMode: "text",
    options: defaultMultipleChoiceOptions(),
    difficulty: "medium",
  }
}

export function sanitizeQuizQuestionsForStorage(questions: QuizQuestion[]): QuizQuestion[] {
  return questions.map((q) => {
    const parsed = parseAnswerExplanation(q.answerExplanation)
    const stored = serializeAnswerExplanation(parsed)
    return {
      ...q,
      answerExplanation: stored ?? undefined,
    }
  })
}

export function ensureQuizQuestions(questions: unknown): QuizQuestion[] {
  if (Array.isArray(questions) && questions.length > 0) {
    return normalizeQuizQuestionsOrder(questions as QuizQuestion[])
  }
  return [createEmptyQuizQuestion()]
}

export const DEFAULT_QUIZ_SETTINGS: QuizSettings = {
  passingScore: 70,
  requiredToContinue: false,
  timeLimit: 30,
  timeLimitEnabled: false,
  maxAttempts: 1,
  retakeUntilPass: false,
  randomizeQuestions: false,
  randomizeOptions: false,
  referenceUrl: null,
  referenceType: null,
}

export function ensureQuizSettings(raw: unknown): QuizSettings {
  const s = raw && typeof raw === "object" ? (raw as Partial<QuizSettings>) : {}
  const hasMax = Object.prototype.hasOwnProperty.call(s, "maxAttempts")
  const maxAttemptsRaw = Number(s.maxAttempts)
  return {
    ...DEFAULT_QUIZ_SETTINGS,
    ...s,
    passingScore: Math.min(100, Math.max(0, Number(s.passingScore ?? DEFAULT_QUIZ_SETTINGS.passingScore) || 70)),
    maxAttempts: hasMax && Number.isFinite(maxAttemptsRaw)
      ? Math.max(0, Math.floor(maxAttemptsRaw))
      : 0, // legacy quizzes without the field stay unlimited until teacher sets a value
    retakeUntilPass: Boolean(s.retakeUntilPass),
    randomizeQuestions: Boolean(s.randomizeQuestions),
    randomizeOptions: Boolean(s.randomizeOptions),
    requiredToContinue: Boolean(s.requiredToContinue),
    timeLimitEnabled: Boolean(s.timeLimitEnabled),
    timeLimit: Math.max(1, Number(s.timeLimit) || DEFAULT_QUIZ_SETTINGS.timeLimit),
  }
}

function createEmptyQuestion(): QuizQuestion {
  return createEmptyQuizQuestion()
}

function isImageQuestionPlaceholder(text?: string | null): boolean {
  const t = (text || "").trim()
  return t === "[صورة]" || t === "[image]" || t === "Question"
}

function quizQuestionToDeserializeInput(q: QuizQuestion) {
  // Prefer explicit questionMode. Only fall back to URL/placeholder heuristics for
  // legacy rows that never stored questionMode (otherwise Text↔Image snap-back).
  const explicitMode = q.questionMode === "image" || q.questionMode === "text" ? q.questionMode : null
  const hasRealImageUrl = typeof q.questionImageUrl === "string" && q.questionImageUrl.trim() !== ""
  const imageMode =
    explicitMode === "image" ||
    (explicitMode == null && (hasRealImageUrl || isImageQuestionPlaceholder(q.question)))
      ? ("image" as const)
      : ("text" as const)
  if (q.type === "short_answer") {
    const answerText = q.correctAnswerText || q.options.find((o) => o.isCorrect)?.textAr || q.options.find((o) => o.isCorrect)?.text || ""
    return {
      question: q.question,
      questionAr: q.questionAr,
      questionImageUrl: q.questionImageUrl ?? (imageMode === "image" ? "" : null),
      questionMode: imageMode,
      type: "short_answer",
      options: JSON.stringify([{ id: "ans", text: answerText, textAr: answerText, isCorrect: true }]),
    }
  }
  if (q.type === "multiple_short_answer") {
    const answers = (q.options.length
      ? q.options
      : q.correctAnswerText
        ? [{ id: "msa_0", text: q.correctAnswerText, textAr: q.correctAnswerText, isCorrect: true }]
        : []
    ).map((o, i) => ({
      id: o.id || `msa_${i}`,
      text: o.textAr || o.text || "",
      textAr: o.textAr || o.text || "",
      isCorrect: true,
    }))
    return {
      question: q.question,
      questionAr: q.questionAr,
      questionImageUrl: q.questionImageUrl ?? (imageMode === "image" ? "" : null),
      questionMode: imageMode,
      type: "multiple_short_answer",
      options: JSON.stringify(answers),
    }
  }
  return {
    question: q.question,
    questionAr: q.questionAr,
    questionImageUrl: q.questionImageUrl ?? (imageMode === "image" ? "" : null),
    questionMode: imageMode,
    type: q.type === "multi_select" ? "multiple_choice" : q.type,
    options: JSON.stringify(
      q.options.map((o) => ({
        id: o.id,
        text: o.textAr || o.text,
        textAr: o.textAr || o.text,
        image: o.image,
        isCorrect: o.isCorrect,
      })),
    ),
  }
}

function applyDraftToQuiz(
  q: QuizQuestion,
  draft: ManualQuestionDraft,
  category: string,
  difficulty: string,
  answerExplanation: AnswerExplanation | null,
): QuizQuestion {
  const serialized = serializeManualQuestion(draft)
  let options = q.options
  let type = q.type
  let question = q.question
  let questionAr = q.questionAr
  let questionImageUrl = q.questionImageUrl
  let correctAnswerText = q.correctAnswerText

  const questionMode: "text" | "image" = draft.questionMode === "image" ? "image" : "text"

  if (serialized) {
    type = resolveQuizType(serialized.type)
    question =
      draft.questionAr?.trim() ||
      draft.question?.trim() ||
      (questionMode === "image" ? "[صورة]" : "")
    if (questionMode === "text" && isImageQuestionPlaceholder(question)) {
      question = ""
    }
    questionAr = draft.questionAr?.trim() || undefined
    questionImageUrl =
      questionMode === "image"
        ? serialized.questionImageUrl || draft.questionImageUrl.trim() || ""
        : undefined
    try {
      const arr = JSON.parse(serialized.options) as Array<{
        id?: string
        text?: string
        textAr?: string
        image?: string
        isCorrect?: boolean
      }>
      options = arr.map((o, i) => ({
        id: String(o.id || String.fromCharCode(97 + i)),
        text: o.textAr || o.text || "",
        textAr: o.textAr || o.text || "",
        image: o.image?.trim() || undefined,
        isCorrect: !!o.isCorrect,
      }))
    } catch {
      // keep existing options
    }
    if (draft.type === "short_answer") {
      correctAnswerText = draft.correctAnswerText.trim() || options[0]?.text || ""
      options = [
        {
          id: "answer",
          text: correctAnswerText,
          textAr: correctAnswerText,
          isCorrect: true,
        },
      ]
    } else if (draft.type === "multiple_short_answer") {
      // Keep empty slots so the (+) button can add another answer field while editing.
      const answers = (draft.acceptedAnswers || []).length > 0 ? draft.acceptedAnswers! : [""]
      options = answers.map((text, i) => ({
        id: `msa_${i}`,
        text,
        textAr: text,
        isCorrect: true,
      }))
      correctAnswerText = answers.map((a) => a.trim()).filter(Boolean).join(" | ") || undefined
    } else {
      correctAnswerText = undefined
    }
  } else {
    questionAr = draft.questionAr?.trim() || undefined
    questionImageUrl =
      questionMode === "image" ? draft.questionImageUrl.trim() || "" : undefined
    question =
      draft.questionAr?.trim() ||
      draft.question?.trim() ||
      (questionMode === "image" ? "[صورة]" : "")
    if (questionMode === "text" && isImageQuestionPlaceholder(question)) {
      question = ""
    }
    type = resolveQuizType(draft.type)
    if (draft.type === "short_answer") {
      correctAnswerText = draft.correctAnswerText.trim()
      options = [
        {
          id: "answer",
          text: correctAnswerText,
          textAr: correctAnswerText,
          isCorrect: true,
        },
      ]
    } else if (draft.type === "multiple_short_answer") {
      const answers = (draft.acceptedAnswers || []).length > 0 ? draft.acceptedAnswers! : [""]
      options = answers.map((text, i) => ({
        id: `msa_${i}`,
        text,
        textAr: text,
        isCorrect: true,
      }))
      correctAnswerText = answers.map((a) => a.trim()).filter(Boolean).join(" | ") || undefined
    } else {
      options = draft.options.map((o) => ({
        id: o.id,
        text: o.textAr || o.text,
        textAr: o.textAr || o.text,
        image: o.image?.trim() || undefined,
        isCorrect: o.isCorrect,
      }))
      correctAnswerText = undefined
    }
  }

  const parsedExplanation = answerExplanation ?? parseAnswerExplanation(q.answerExplanation)

  return {
    ...q,
    type,
    question,
    questionAr,
    questionImageUrl,
    questionMode,
    options,
    correctAnswerText,
    category: category || undefined,
    difficulty: difficulty || undefined,
    answerExplanation: serializeAnswerExplanationDraft(parsedExplanation) ?? undefined,
    explanation:
      parsedExplanation?.mode === "text"
        ? parsedExplanation.textAr || parsedExplanation.text || q.explanation
        : q.explanation,
  }
}

function QuizQuestionCard({
  q,
  idx,
  isAr,
  uploadScope,
  showAccordion,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  draggable = true,
  reorderId,
}: {
  q: QuizQuestion
  idx: number
  isAr: boolean
  uploadScope: PlatformUploadScope
  showAccordion: boolean
  isExpanded: boolean
  onToggleExpand: () => void
  onUpdate: (updates: Partial<QuizQuestion>) => void
  onRemove: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  canMoveUp: boolean
  canMoveDown: boolean
  draggable?: boolean
  reorderId: string
}) {
  const dragControls = useDragControls()
  const showForm = !showAccordion || isExpanded

  const inner = (
    <>
      {showAccordion && (
        <div
          className="flex items-center gap-2 px-4 py-3 cursor-pointer hover:bg-slate-50/50 transition-colors"
          onClick={onToggleExpand}
        >
          <button
            type="button"
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-grab active:cursor-grabbing touch-none"
            aria-label={isAr ? "اسحب لإعادة الترتيب" : "Drag to reorder"}
            onPointerDown={(e) => {
              e.stopPropagation()
              dragControls.start(e)
            }}
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 text-blue-600 text-xs font-bold shrink-0">
            {idx + 1}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">
              {q.question || (isAr ? "سؤال بدون عنوان" : "Untitled question")}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {quizTypeLabel(q.type, isAr)}
              {q.category ? ` — ${q.category}` : ""}
              {q.difficulty ? ` — ${q.difficulty}` : ""}
              {" — "}
              {q.options.length} {isAr ? "خيارات" : "options"}
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={onMoveUp}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30"
              title={isAr ? "تحريك لأعلى" : "Move up"}
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={onMoveDown}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30"
              title={isAr ? "تحريك لأسفل" : "Move down"}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </div>
      )}

      {showForm && (
        <div className={showAccordion ? "px-4 pb-4 pt-3 border-t border-slate-100" : "p-4"}>
          {showAccordion && (
            <p className="text-xs font-semibold text-slate-600 mb-3">
              {isAr ? `السؤال ${idx + 1}` : `Question ${idx + 1}`}
            </p>
          )}
          <QuizQuestionEditor q={q} onUpdate={onUpdate} isAr={isAr} uploadScope={uploadScope} />
          {!showAccordion && (
            <div className="flex justify-end mt-3">
              <button
                type="button"
                onClick={onRemove}
                className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {isAr ? "حذف السؤال" : "Delete question"}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )

  if (!draggable) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/60 overflow-hidden">{inner}</div>
    )
  }

  return (
    <Reorder.Item
      value={reorderId}
      dragListener={false}
      dragControls={dragControls}
      className="bg-white rounded-xl border border-slate-200/60 overflow-hidden list-none"
    >
      {inner}
    </Reorder.Item>
  )
}

function QuizQuestionEditor({
  q,
  onUpdate,
  isAr,
  uploadScope,
}: {
  q: QuizQuestion
  onUpdate: (updates: Partial<QuizQuestion>) => void
  isAr: boolean
  uploadScope: PlatformUploadScope
}) {
  const draft = deserializeManualQuestion(quizQuestionToDeserializeInput(q))
  const answerExplanation =
    parseAnswerExplanation(q.answerExplanation) ?? { mode: "text" as const, text: "", textAr: "" }

  const category = q.category || ""
  const difficulty = q.difficulty || "medium"

  return (
    <QuestionBankQuestionFormSection
      category={category}
      difficulty={difficulty}
      onCategoryChange={(value) => onUpdate({ category: value || undefined })}
      onDifficultyChange={(value) => onUpdate({ difficulty: value })}
      form={draft}
      onFormChange={(next) => onUpdate(applyDraftToQuiz(q, next, category, difficulty, answerExplanation))}
      answerExplanation={answerExplanation}
      onAnswerExplanationChange={(next) => onUpdate(applyDraftToQuiz(q, draft, category, difficulty, next))}
      isAr={isAr}
      uploadScope={uploadScope}
    />
  )
}

export default function QuizBuilder({
  questions,
  settings,
  onQuestionsChange,
  onSettingsChange,
  uploadScope = "admin",
  isAr = true,
  embedded = false,
  questionReorderEnabled = false,
}: QuizBuilderProps) {
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(true)
  const questionIds = useMemo(() => questions.map((q) => q.id).join(","), [questions])

  useEffect(() => {
    if (questions.length === 0) {
      const first = createEmptyQuestion()
      onQuestionsChange([first])
      setExpandedQuestion(first.id)
      return
    }

    setExpandedQuestion((current) => {
      if (current && questionIds.split(",").includes(current)) return current
      const lastId = questionIds.split(",").filter(Boolean).pop()
      return lastId ?? null
    })
  }, [questionIds, questions.length, onQuestionsChange])

  const addQuestion = () => {
    const newQ = createEmptyQuestion()
    onQuestionsChange([...questions, newQ])
    setExpandedQuestion(newQ.id)
  }

  const updateQuestion = (id: string, updates: Partial<QuizQuestion>) => {
    onQuestionsChange(questions.map((q) => (q.id === id ? { ...q, ...updates } : q)))
  }

  const removeQuestion = (id: string) => {
    const next = questions.filter((q) => q.id !== id)
    onQuestionsChange(next)
    if (expandedQuestion === id) {
      setExpandedQuestion(next[next.length - 1]?.id ?? null)
    }
  }

  const showAccordion = questionReorderEnabled && questions.length > 1
  const questionOrderIds = useMemo(() => questions.map((q) => q.id), [questions])

  const applyQuestionOrder = (next: QuizQuestion[]) =>
    finalizeQuizQuestionsOrder(next, questionReorderEnabled)

  const reorderQuestions = (orderedIds: string[]) => {
    const byId = new Map(questions.map((q) => [q.id, q]))
    const next = orderedIds.map((id) => byId.get(id)).filter((q): q is QuizQuestion => !!q)
    onQuestionsChange(applyQuestionOrder(next))
  }

  const sortByDifficulty = () => {
    onQuestionsChange(applyQuestionOrder(sortQuizQuestionsByDifficulty(questions)))
  }

  return (
    <div className="space-y-5">
      {!embedded && (
        <div>
          <h4 className="text-sm font-bold text-slate-900">
            {isAr ? "أسئلة الاختبار" : "Quiz questions"}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAr ? "نفس نموذج إضافة سؤال في بنك الأسئلة" : "Same form as the question bank"}
          </p>
        </div>
      )}

      {questionReorderEnabled && questions.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-slate-500 flex-1 min-w-[12rem]">
            {isAr
              ? "اسحب الأسئلة أو استخدم الأسهم لترتيبها — الترتيب هنا هو ترتيب ظهورها للطالب"
              : "Drag or use arrows to reorder — students see questions in this order"}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={sortByDifficulty}
            className="gap-1.5 rounded-xl text-xs h-8"
          >
            <ListOrdered className="w-3.5 h-3.5" />
            {isAr ? "ترتيب: سهل ← متوسط ← صعب" : "Sort: easy → medium → hard"}
          </Button>
        </div>
      )}

      {showAccordion ? (
        <Reorder.Group
          axis="y"
          values={questionOrderIds}
          onReorder={reorderQuestions}
          className="space-y-3 list-none p-0 m-0"
        >
          {questions.map((q, idx) => (
            <QuizQuestionCard
              key={q.id}
              q={q}
              idx={idx}
              isAr={isAr}
              uploadScope={uploadScope}
              showAccordion={showAccordion}
              isExpanded={expandedQuestion === q.id}
              onToggleExpand={() =>
                setExpandedQuestion(expandedQuestion === q.id ? null : q.id)
              }
              onUpdate={(updates) => updateQuestion(q.id, updates)}
              onRemove={() => removeQuestion(q.id)}
              onMoveUp={() =>
                onQuestionsChange(
                  applyQuestionOrder(moveQuestionInList(questions, q.id, -1)),
                )
              }
              onMoveDown={() =>
                onQuestionsChange(
                  applyQuestionOrder(moveQuestionInList(questions, q.id, 1)),
                )
              }
              canMoveUp={idx > 0}
              canMoveDown={idx < questions.length - 1}
              reorderId={q.id}
            />
          ))}
        </Reorder.Group>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <QuizQuestionCard
              key={q.id}
              q={q}
              idx={idx}
              isAr={isAr}
              uploadScope={uploadScope}
              showAccordion={false}
              isExpanded
              onToggleExpand={() => {}}
              onUpdate={(updates) => updateQuestion(q.id, updates)}
              onRemove={() => removeQuestion(q.id)}
              onMoveUp={() => {}}
              onMoveDown={() => {}}
              canMoveUp={false}
              canMoveDown={false}
              draggable={false}
              reorderId={q.id}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {questions.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              downloadQuestionsCsv(
                "course-quiz-questions.csv",
                questions.map((q) => {
                  const options = JSON.stringify(
                    q.options.map((o) => ({
                      id: o.id,
                      text: o.text,
                      textAr: o.textAr,
                      isCorrect: o.isCorrect,
                      image: o.image,
                    })),
                  )
                  const correctAnswer =
                    q.options.find((o) => o.isCorrect)?.id ??
                    q.correctAnswerText ??
                    ""
                  return questionBankItemToExportRow({
                    question: q.question,
                    questionAr: q.questionAr,
                    type: q.type,
                    category: q.category,
                    difficulty: q.difficulty,
                    options,
                    correctAnswer,
                  })
                }),
              )
            }}
            className="gap-2 rounded-xl text-sm"
          >
            <FileDown className="w-4 h-4" />
            {isAr ? "تصدير Excel" : "Export Excel"}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          onClick={addQuestion}
          className="gap-2 rounded-xl text-sm"
        >
          <Plus className="w-4 h-4" />
          {isAr ? "إضافة سؤال آخر" : "Add another question"}
        </Button>
      </div>

      <div className="bg-slate-50 rounded-xl border border-slate-200/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setSettingsOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold text-slate-900 hover:bg-slate-100/60 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Target className="w-4 h-4 text-blue-500" />
            {isAr ? "إعدادات الاختبار" : "Quiz settings"}
          </span>
          {settingsOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {settingsOpen && (
          <div className="px-4 pb-4 space-y-4 border-t border-slate-200/60">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">
                  {isAr ? "درجة النجاح (%)" : "Passing score (%)"}
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={settings.passingScore}
                  onChange={(e) =>
                    onSettingsChange({ ...settings, passingScore: Number(e.target.value) })
                  }
                  className="rounded-lg"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">
                  {isAr ? "عدد المحاولات" : "Max attempts"}
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={settings.maxAttempts ?? 1}
                  disabled={!!settings.retakeUntilPass}
                  onChange={(e) =>
                    onSettingsChange({
                      ...settings,
                      maxAttempts: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="rounded-lg"
                />
                <p className="mt-1 text-[10px] text-slate-400">
                  {settings.retakeUntilPass
                    ? isAr
                      ? "مُعطّل أثناء «إعادة حتى النجاح»"
                      : "Disabled while “retake until pass” is on"
                    : isAr
                      ? "0 = غير محدود"
                      : "0 = unlimited"}
                </p>
              </div>

              <div className="flex items-center justify-between bg-white rounded-lg border border-slate-200/60 p-3">
                <div>
                  <p className="text-xs font-medium text-slate-700">
                    {isAr ? "مطلوب للمتابعة" : "Required to continue"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {isAr ? "يجب اجتياز الاختبار للانتقال" : "Must pass to proceed"}
                  </p>
                </div>
                <Switch
                  checked={settings.requiredToContinue}
                  onCheckedChange={(v) => onSettingsChange({ ...settings, requiredToContinue: v })}
                  className="data-[state=checked]:bg-blue-500"
                />
              </div>

              <div className="flex items-center justify-between bg-white rounded-lg border border-slate-200/60 p-3">
                <div>
                  <p className="text-xs font-medium text-slate-700">
                    {isAr ? "ترتيب عشوائي للأسئلة" : "Randomize questions"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {isAr ? "كل طالب يرى ترتيباً مختلفاً" : "Each student sees a different order"}
                  </p>
                </div>
                <Switch
                  checked={settings.randomizeQuestions}
                  onCheckedChange={(v) => onSettingsChange({ ...settings, randomizeQuestions: v })}
                  className="data-[state=checked]:bg-blue-500"
                />
              </div>

              <div className="flex items-center justify-between bg-white rounded-lg border border-slate-200/60 p-3">
                <div>
                  <p className="text-xs font-medium text-slate-700">
                    {isAr ? "ترتيب عشوائي للاختيارات" : "Randomize options"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {isAr ? "خلط ترتيب الإجابات لكل سؤال" : "Shuffle answer choices per question"}
                  </p>
                </div>
                <Switch
                  checked={settings.randomizeOptions}
                  onCheckedChange={(v) => onSettingsChange({ ...settings, randomizeOptions: v })}
                  className="data-[state=checked]:bg-blue-500"
                />
              </div>

              <div className="flex items-center justify-between bg-white rounded-lg border border-slate-200/60 p-3">
                <div>
                  <p className="text-xs font-medium text-slate-700">
                    {isAr ? "إعادة حتى النجاح" : "Retake until pass"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {isAr
                      ? "يسمح بالمحاولة حتى يصل لنسبة النجاح ثم يُقفل"
                      : "Allow retries until passing score, then lock"}
                  </p>
                </div>
                <Switch
                  checked={!!settings.retakeUntilPass}
                  onCheckedChange={(v) =>
                    onSettingsChange({
                      ...settings,
                      retakeUntilPass: v,
                    })
                  }
                  className="data-[state=checked]:bg-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center justify-between bg-white rounded-lg border border-slate-200/60 p-3 flex-1">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-700">
                    {isAr ? "حد زمني" : "Time limit"}
                  </span>
                </div>
                <Switch
                  checked={settings.timeLimitEnabled}
                  onCheckedChange={(v) => onSettingsChange({ ...settings, timeLimitEnabled: v })}
                  className="data-[state=checked]:bg-blue-500"
                />
              </div>
              {settings.timeLimitEnabled && (
                <div className="w-32">
                  <Input
                    type="number"
                    min={1}
                    value={settings.timeLimit}
                    onChange={(e) =>
                      onSettingsChange({ ...settings, timeLimit: Number(e.target.value) })
                    }
                    className="rounded-lg"
                    placeholder={isAr ? "دقائق" : "minutes"}
                  />
                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  )
}
