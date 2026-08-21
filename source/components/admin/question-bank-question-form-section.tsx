"use client"

import {
  MathapexManualQuestionFields,
  type ManualQuestionDraft,
} from "@/components/admin/mathapex-manual-question-fields"
import { AnswerExplanationFields } from "@/components/admin/answer-explanation-fields"
import {
  QUESTION_BANK_CATEGORIES,
  QUESTION_BANK_DIFFICULTIES,
  type AnswerExplanation,
} from "@/lib/answer-explanation"
import type { PlatformUploadScope } from "@/lib/upload-platform-file"

type FolderOption = { id: string; label: string; depth?: number }

type Props = {
  category: string
  folderId?: string
  difficulty: string
  onCategoryChange: (value: string) => void
  onFolderIdChange?: (value: string) => void
  onDifficultyChange: (value: string) => void
  form: ManualQuestionDraft
  onFormChange: (next: ManualQuestionDraft) => void
  answerExplanation: AnswerExplanation | null
  onAnswerExplanationChange: (next: AnswerExplanation | null) => void
  isAr: boolean
  uploadScope?: PlatformUploadScope
  categoryLocked?: boolean
  categoryRequired?: boolean
  freeFolderMode?: boolean
  folderOptions?: FolderOption[]
}

export function QuestionBankQuestionFormSection({
  category,
  folderId = "",
  difficulty,
  onCategoryChange,
  onFolderIdChange,
  onDifficultyChange,
  form,
  onFormChange,
  answerExplanation,
  onAnswerExplanationChange,
  isAr,
  uploadScope = "admin",
  categoryLocked = false,
  categoryRequired = false,
  freeFolderMode = false,
  folderOptions = [],
}: Props) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium block mb-2">
            {isAr ? "المجلد" : "Folder"}
            {categoryLocked
              ? isAr
                ? " (المجلد الحالي)"
                : " (current folder)"
              : categoryRequired
                ? isAr
                  ? " (مطلوب)"
                  : " (required)"
                : isAr
                  ? " (اختياري)"
                  : " (optional)"}
          </label>
          {freeFolderMode ? (
            <select
              value={folderId}
              onChange={(e) => onFolderIdChange?.(e.target.value)}
              disabled={categoryLocked}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
            >
              <option value="">{isAr ? "اختر المجلد…" : "Select folder…"}</option>
              {folderOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              disabled={categoryLocked}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
            >
              <option value="">{isAr ? "اختر المجلد…" : "Select folder…"}</option>
              {QUESTION_BANK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>
        <div>
          <label className="text-sm font-medium block mb-2">{isAr ? "المستوى" : "Difficulty"}</label>
          <div className="flex gap-2">
            {QUESTION_BANK_DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onDifficultyChange(d)}
                className={`flex-1 rounded-xl border-2 px-2 py-2 text-xs font-semibold capitalize ${
                  difficulty === d ? "border-primary bg-primary/10 text-primary" : "border-[#E2E8F0]"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <MathapexManualQuestionFields
        value={form}
        onChange={onFormChange}
        isAr={isAr}
        uploadScope={uploadScope}
      />

      <AnswerExplanationFields
        value={answerExplanation}
        onChange={onAnswerExplanationChange}
        isAr={isAr}
        uploadScope={uploadScope}
      />
    </div>
  )
}
