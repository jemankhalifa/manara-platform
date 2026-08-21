"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { ImageIcon, Loader2, Plus, Trash2, Type } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MathAnswerInput } from "@/components/exams/math-keyboard/math-answer-input"
import { uploadPlatformFile, type PlatformUploadScope } from "@/lib/upload-platform-file"
import { useStore } from "@/lib/store"
import { resolveImageUrl, toSameOriginUploadSrc, normalizeUploadUrl } from "@/lib/utils"
import { isMathapexTenantHost } from "@/lib/mathapex"

export type QuestionOption = { id: string; text: string; textAr: string; isCorrect: boolean; image?: string }

export type ManualQuestionDraft = {
  question: string
  questionAr: string
  questionMode: "text" | "image"
  questionImageUrl: string
  type: "multiple_choice" | "true_false" | "short_answer" | "multiple_short_answer"
  options: QuestionOption[]
  correctAnswerText: string
  /** Accepted answers for multiple_short_answer (student text must contain any). */
  acceptedAnswers: string[]
}

/** MathApex Academy: MCQ choices are always A–D with matching default values. */
export const MATHAPEX_MCQ_OPTION_IDS = ["a", "b", "c", "d"] as const

export function isMathapexMcqHost(): boolean {
  if (typeof window === "undefined") return false
  return isMathapexTenantHost(window.location.hostname)
}

export function defaultMultipleChoiceOptions(mathapex?: boolean): QuestionOption[] {
  const useMathapex = mathapex ?? isMathapexMcqHost()
  if (useMathapex) {
    return MATHAPEX_MCQ_OPTION_IDS.map((id, index) => ({
      id,
      text: id,
      textAr: id,
      isCorrect: index === 0,
    }))
  }
  return [
    { id: "a", text: "", textAr: "", isCorrect: true },
    { id: "b", text: "", textAr: "", isCorrect: false },
  ]
}

export const emptyManualQuestion = (): ManualQuestionDraft => ({
  question: "",
  questionAr: "",
  questionMode: "text",
  questionImageUrl: "",
  type: "multiple_choice",
  options: defaultMultipleChoiceOptions(),
  correctAnswerText: "",
  acceptedAnswers: [""],
})

export function newManualQuestionDraftKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function createManualQuestionDraftEntry(): { key: string; form: ManualQuestionDraft } {
  return { key: newManualQuestionDraftKey(), form: emptyManualQuestion() }
}

export function manualDraftHasContent(q: ManualQuestionDraft): boolean {
  return !!(
    q.question.trim() ||
    q.questionAr.trim() ||
    q.questionImageUrl.trim() ||
    q.correctAnswerText.trim() ||
    q.acceptedAnswers.some((a) => a.trim()) ||
    q.options.some((o) => o.text.trim() || o.textAr.trim() || o.image?.trim() || o.isCorrect)
  )
}

export function collectManualQuestionsForSave(
  listed: ManualQuestionDraft[],
  draft: ManualQuestionDraft
): Array<NonNullable<ReturnType<typeof serializeManualQuestion>>> {
  const drafts = [...listed]
  if (serializeManualQuestion(draft)) {
    drafts.push({ ...draft })
  }
  return drafts
    .map((q) => serializeManualQuestion(q))
    .filter((q): q is NonNullable<ReturnType<typeof serializeManualQuestion>> => q !== null)
}

export function serializeManualQuestion(q: ManualQuestionDraft): {
  question?: string
  questionAr?: string
  questionImageUrl?: string
  type: string
  options: string
  correctAnswer: string
  points: number
} | null {
  const hasText = !!(q.question.trim() || q.questionAr.trim())
  const hasImage = q.questionMode === "image" && !!q.questionImageUrl.trim()
  if (!hasText && !hasImage) return null

  const isImageQuestion = hasImage

  let optionsStr = ""
  let correctAnswer = ""
  if (q.type === "multiple_choice" || q.type === "true_false") {
    const optionsForSave = q.options.map((o) => {
      const text = o.text.trim()
      const textAr = o.textAr.trim()
      const image = o.image?.trim() || undefined
      if (text || textAr) {
        return { ...o, text: text || textAr, textAr: textAr || text, image }
      }
      if (image) {
        const label = o.id.toUpperCase()
        return { ...o, text: label, textAr: label, image }
      }
      if (isImageQuestion || q.type === "true_false") {
        const label =
          q.type === "true_false"
            ? o.id === "true"
              ? "True"
              : o.id === "false"
                ? "False"
                : o.id.toUpperCase()
            : o.id.toUpperCase()
        const labelAr =
          q.type === "true_false"
            ? o.id === "true"
              ? "صح"
              : o.id === "false"
                ? "خطأ"
                : o.id.toUpperCase()
            : o.id.toUpperCase()
        return { ...o, text: label, textAr: labelAr }
      }
      return o
    })
    const correctOpt = optionsForSave.find((o) => o.isCorrect)
    if (!correctOpt) return null
    if (q.type === "multiple_choice") {
      const filledCount = optionsForSave.filter((o) => o.text.trim() || o.textAr.trim() || o.image?.trim()).length
      if (filledCount < 2) return null
    }
    optionsStr = JSON.stringify(
      optionsForSave.map((o) => ({
        id: o.id,
        text: o.text,
        textAr: o.textAr,
        textEn: o.text,
        image: o.image?.trim() || undefined,
        isCorrect: o.isCorrect,
      })),
    )
    correctAnswer = correctOpt.id
  } else if (q.type === "multiple_short_answer") {
    const answers = (q.acceptedAnswers || []).map((a) => a.trim()).filter(Boolean)
    if (answers.length < 1) return null
    optionsStr = JSON.stringify(
      answers.map((text, i) => ({
        id: `msa_${i}`,
        text,
        textAr: text,
        textEn: text,
        isCorrect: true,
      })),
    )
    correctAnswer = "msa"
  } else {
    if (!q.correctAnswerText.trim()) return null
    optionsStr = JSON.stringify([
      { id: "ans", text: q.correctAnswerText, textAr: q.correctAnswerText, isCorrect: true },
    ])
    correctAnswer = "ans"
  }

  const questionAr = q.questionAr.trim() || undefined
  const questionEn = q.question.trim() || undefined
  const question =
    questionEn || questionAr || (hasImage ? "Question" : undefined)

  return {
    question,
    questionAr,
    questionImageUrl: hasImage ? q.questionImageUrl.trim() : undefined,
    type: q.type,
    options: optionsStr,
    correctAnswer,
    points: 1,
  }
}

function isPlaceholderQuestionText(text?: string | null): boolean {
  const t = (text || "").trim()
  return t === "Question" || t === "[صورة]" || t === "[image]"
}

function cleanQuestionText(text?: string | null): string {
  if (!text || isPlaceholderQuestionText(text)) return ""
  return text
}

export function deserializeManualQuestion(item: {
  question?: string
  questionAr?: string
  questionImageUrl?: string | null
  /** When set, keeps Image mode open even before a URL is uploaded (quiz builder round-trip). */
  questionMode?: "text" | "image"
  type?: string
  options?: string
}): ManualQuestionDraft {
  const hasImageUrl = !!item.questionImageUrl?.trim()
  // Honor explicit image mode so switching to Image does not snap back to Text
  // before the user uploads (empty questionImageUrl used to force text mode).
  const questionMode: "text" | "image" =
    item.questionMode === "image" || hasImageUrl ? "image" : "text"
  const type = (item.type || "multiple_choice") as ManualQuestionDraft["type"]

  if (type === "short_answer" || type === "multiple_short_answer") {
    let correctAnswerText = ""
    let acceptedAnswers = [""]
    try {
      const arr = JSON.parse(item.options || "[]") as Array<{ text?: string; textAr?: string; textEn?: string }>
      if (type === "multiple_short_answer") {
        // Preserve empty slots so editors can add multiple answer fields via (+).
        const texts = arr.map((o) => o.textAr || o.text || o.textEn || "")
        acceptedAnswers = texts.length > 0 ? texts : [""]
      } else {
        const texts = arr
          .map((o) => (o.textAr || o.text || o.textEn || "").trim())
          .filter(Boolean)
        correctAnswerText = texts[0] || ""
      }
    } catch {
      // ignore
    }
    return {
      ...emptyManualQuestion(),
      question: cleanQuestionText(item.question),
      questionAr: item.questionAr || "",
      questionMode,
      questionImageUrl: item.questionImageUrl || "",
      type,
      options: [],
      correctAnswerText,
      acceptedAnswers,
    }
  }

  let options: QuestionOption[] = emptyManualQuestion().options
  try {
    const arr = JSON.parse(item.options || "[]") as Array<{
      id?: string
      text?: string
      textEn?: string
      textAr?: string
      image?: string
      isCorrect?: boolean
    }>
    if (Array.isArray(arr) && arr.length > 0) {
      options = arr.map((o, i) => ({
        id: String(o.id || String.fromCharCode(97 + i)),
        text: o.text || o.textEn || "",
        textAr: o.textAr || "",
        image: o.image?.trim() || undefined,
        isCorrect: !!o.isCorrect,
      }))
    }
  } catch {
    // ignore
  }

  if (type === "true_false" && options.length < 2) {
    options = [
      { id: "true", text: "True", textAr: "صح", isCorrect: false },
      { id: "false", text: "False", textAr: "خطأ", isCorrect: false },
    ]
  }

  return {
    question: cleanQuestionText(item.question),
    questionAr: item.questionAr || "",
    questionMode,
    questionImageUrl: item.questionImageUrl || "",
    type,
    options,
    correctAnswerText: "",
    acceptedAnswers: [""],
  }
}

type Props = {
  value: ManualQuestionDraft
  onChange: (next: ManualQuestionDraft) => void
  isAr: boolean
  compact?: boolean
  uploadScope?: PlatformUploadScope
}

export function MathapexManualQuestionFields({ value, onChange, isAr, compact, uploadScope = "admin" }: Props) {
  const { showToast } = useStore()
  const imageInputRef = useRef<HTMLInputElement>(null)
  const optionImageInputRef = useRef<HTMLInputElement>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingOptionIndex, setUploadingOptionIndex] = useState<number | null>(null)

  const set = (patch: Partial<ManualQuestionDraft>) => onChange({ ...value, ...patch })

  const mathapexMcq = isMathapexMcqHost()
  const addOption = () => {
    if (mathapexMcq && value.options.length >= MATHAPEX_MCQ_OPTION_IDS.length) return
    const nextId = String.fromCharCode(97 + value.options.length)
    set({
      options: [
        ...value.options,
        {
          id: nextId,
          text: mathapexMcq ? nextId : "",
          textAr: mathapexMcq ? nextId : "",
          isCorrect: false,
        },
      ],
    })
  }

  const imagePreview = value.questionImageUrl
    ? toSameOriginUploadSrc(resolveImageUrl(value.questionImageUrl, "")) || value.questionImageUrl
    : ""

  const setImageUrl = (raw: string) => set({ questionImageUrl: normalizeUploadUrl(raw) })

  const setOptionImage = (index: number, raw: string) => {
    set({
      options: value.options.map((o, j) =>
        j === index ? { ...o, image: normalizeUploadUrl(raw) || undefined } : o,
      ),
    })
  }

  const uploadOptionImage = async (index: number, file: File) => {
    setUploadingOptionIndex(index)
    try {
      const url = await uploadPlatformFile(file, uploadScope)
      if (url) {
        setOptionImage(index, url)
      } else {
        showToast(isAr ? "فشل رفع الصورة" : "Image upload failed", "error")
      }
    } catch {
      showToast(isAr ? "فشل رفع الصورة" : "Image upload failed", "error")
    } finally {
      setUploadingOptionIndex(null)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => set({ questionMode: "text" })}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
            value.questionMode === "text" ? "border-violet-500 bg-violet-50 text-violet-700" : "border-[#E2E8F0] text-[#64748B]"
          }`}
        >
          <Type className="h-3.5 w-3.5" />
          {isAr ? "نص" : "Text"}
        </button>
        <button
          type="button"
          onClick={() => set({ questionMode: "image" })}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
            value.questionMode === "image" ? "border-violet-500 bg-violet-50 text-violet-700" : "border-[#E2E8F0] text-[#64748B]"
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          {isAr ? "صورة" : "Image"}
        </button>
      </div>

      {value.questionMode === "text" ? (
        <div className={`grid gap-3 ${compact ? "grid-cols-1" : "sm:grid-cols-2"}`}>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "السؤال (عربي)" : "Question (AR)"}</label>
            <Input value={value.questionAr} onChange={(e) => set({ questionAr: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "السؤال (إنجليزي)" : "Question (EN)"}</label>
            <Input value={value.question} onChange={(e) => set({ question: e.target.value })} />
          </div>
        </div>
      ) : (
        <div>
          <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "صورة السؤال" : "Question image"}</label>
          <div className="flex gap-2">
            <Input
              value={value.questionImageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="URL"
              dir="ltr"
            />
            <Button type="button" variant="outline" disabled={uploadingImage} onClick={() => imageInputRef.current?.click()}>
              {uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
            </Button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                setUploadingImage(true)
                try {
                  const url = await uploadPlatformFile(file, uploadScope)
                  if (url) {
                    setImageUrl(url)
                  } else {
                    showToast(isAr ? "فشل رفع الصورة" : "Image upload failed", "error")
                  }
                } catch {
                  showToast(isAr ? "فشل رفع الصورة" : "Image upload failed", "error")
                } finally {
                  setUploadingImage(false)
                  e.target.value = ""
                }
              }}
            />
          </div>
          {imagePreview ? (
            <a
              href={imagePreview}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden hover:ring-2 hover:ring-primary/30 transition-shadow"
              title={isAr ? "فتح الصورة" : "Open image"}
            >
              <div className="relative h-32 w-full">
                <Image src={imagePreview} alt="" fill className="object-contain" unoptimized />
              </div>
            </a>
          ) : null}
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "نوع السؤال" : "Question type"}</label>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { value: "multiple_choice" as const, label: isAr ? "اختيار من متعدد" : "Multiple choice" },
              { value: "true_false" as const, label: isAr ? "صح / خطأ" : "True / False" },
              { value: "short_answer" as const, label: isAr ? "إجابة قصيرة" : "Short answer" },
              {
                value: "multiple_short_answer" as const,
                label: isAr ? "إجابات قصيرة متعددة" : "Multiple short answers",
              },
            ] as const
          ).map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => {
                const type = t.value
                if (type === "true_false") {
                  set({
                    type,
                    options: [
                      { id: "true", text: "True", textAr: "صح", isCorrect: false },
                      { id: "false", text: "False", textAr: "خطأ", isCorrect: false },
                    ],
                  })
                } else if (type === "short_answer") {
                  set({ type, options: [], correctAnswerText: "", acceptedAnswers: [""] })
                } else if (type === "multiple_short_answer") {
                  set({
                    type,
                    options: [],
                    correctAnswerText: "",
                    acceptedAnswers: value.acceptedAnswers.some((a) => a.trim())
                      ? value.acceptedAnswers
                      : value.correctAnswerText.trim()
                        ? [value.correctAnswerText]
                        : [""],
                  })
                } else {
                  set({
                    type,
                    options:
                      value.options.length >= 2 && value.options.every((o) => o.id !== "true" && o.id !== "false")
                        ? value.options
                        : defaultMultipleChoiceOptions(),
                  })
                }
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                value.type === t.value
                  ? "border-violet-500 bg-violet-50 text-violet-700"
                  : "border-[#E2E8F0] text-[#64748B] hover:border-violet-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {value.type === "short_answer" ? (
        <div>
          <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "الإجابة الصحيحة" : "Correct answer"}</label>
          <MathAnswerInput
            value={value.correctAnswerText}
            onChange={(v) => set({ correctAnswerText: v })}
            isAr={isAr}
            placeholder={isAr ? "أدخل الإجابة الصحيحة" : "Enter correct answer"}
          />
        </div>
      ) : value.type === "multiple_short_answer" ? (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-medium text-[#64748B]">
              {isAr ? "الإجابات المقبولة (تُقبل إذا احتوت إجابة الطالب على أي منها)" : "Accepted answers (student text must contain any)"}
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 rounded-lg px-2"
              onClick={() => set({ acceptedAnswers: [...(value.acceptedAnswers || []), ""] })}
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          <div className="space-y-2">
            {(value.acceptedAnswers?.length ? value.acceptedAnswers : [""]).map((ans, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={ans}
                  onChange={(e) => {
                    const next = [...(value.acceptedAnswers?.length ? value.acceptedAnswers : [""])]
                    next[i] = e.target.value
                    set({ acceptedAnswers: next })
                  }}
                  placeholder={isAr ? `إجابة مقبولة ${i + 1}` : `Accepted answer ${i + 1}`}
                  className="h-8 flex-1 text-sm"
                />
                {(value.acceptedAnswers?.length || 0) > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      set({
                        acceptedAnswers: value.acceptedAnswers.filter((_, j) => j !== i),
                      })
                    }
                    className="rounded p-1 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-medium text-[#64748B]">{isAr ? "الخيارات — حدد الصحيح" : "Options — mark correct"}</label>
            {value.type === "multiple_choice" &&
              !(mathapexMcq && value.options.length >= MATHAPEX_MCQ_OPTION_IDS.length) && (
              <Button type="button" variant="outline" size="sm" onClick={addOption} className="h-7 rounded-lg px-2">
                <Plus className="h-3 w-3" />
              </Button>
            )}
          </div>
          <div className="space-y-2">
            {value.options.map((opt, i) => {
              const optionImagePreview = opt.image
                ? toSameOriginUploadSrc(resolveImageUrl(opt.image, "")) || opt.image
                : ""
              return (
              <div key={opt.id} className="rounded-lg border border-[#E2E8F0] p-2 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name={`correct-${value.question}-${i}`}
                    checked={opt.isCorrect}
                    onChange={() =>
                      set({
                        options: value.options.map((o, j) => ({ ...o, isCorrect: j === i })),
                      })
                    }
                  />
                  <span className="text-xs font-bold uppercase text-[#64748B]">{opt.id}</span>
                </label>
                {value.type !== "true_false" && (
                  <>
                    <Input
                      value={opt.textAr}
                      onChange={(e) =>
                        set({
                          options: value.options.map((o, j) => (j === i ? { ...o, textAr: e.target.value } : o)),
                        })
                      }
                      placeholder={isAr ? "عربي" : "AR"}
                      className="h-8 flex-1 text-sm"
                    />
                    <Input
                      value={opt.text}
                      onChange={(e) =>
                        set({
                          options: value.options.map((o, j) => (j === i ? { ...o, text: e.target.value } : o)),
                        })
                      }
                      placeholder={isAr ? "إنجليزي" : "EN"}
                      className="h-8 flex-1 text-sm"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg px-2"
                      disabled={uploadingOptionIndex === i}
                      onClick={() => {
                        optionImageInputRef.current?.setAttribute("data-option-index", String(i))
                        optionImageInputRef.current?.click()
                      }}
                      title={isAr ? "رفع صورة للخيار" : "Upload option image"}
                    >
                      {uploadingOptionIndex === i ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImageIcon className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    {opt.image ? (
                      <button
                        type="button"
                        onClick={() =>
                          set({
                            options: value.options.map((o, j) => (j === i ? { ...o, image: undefined } : o)),
                          })
                        }
                        className="rounded p-1 text-red-500 hover:bg-red-50"
                        title={isAr ? "حذف صورة الخيار" : "Remove option image"}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    {value.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          set({
                            options: value.options.filter((_, j) => j !== i),
                          })
                        }
                        className="rounded p-1 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </>
                )}
                {value.type === "true_false" && (
                  <span className="text-sm text-[#0F172A]">{isAr ? opt.textAr : opt.text}</span>
                )}
                </div>
                {optionImagePreview ? (
                  <a
                    href={optionImagePreview}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden hover:ring-2 hover:ring-primary/30 transition-shadow"
                    title={isAr ? "فتح صورة الخيار" : "Open option image"}
                  >
                    <div className="relative h-20 w-full max-w-xs">
                      <Image src={optionImagePreview} alt="" fill className="object-contain" unoptimized />
                    </div>
                  </a>
                ) : null}
              </div>
            )})}
            <input
              ref={optionImageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                const index = Number(optionImageInputRef.current?.getAttribute("data-option-index") ?? -1)
                if (!file || index < 0) return
                await uploadOptionImage(index, file)
                e.target.value = ""
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
