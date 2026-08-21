"use client"

import { useMemo, useState } from "react"
import { Check, ChevronLeft, Folder } from "lucide-react"
import {
  QUESTION_BANK_CATEGORIES,
  QUESTION_BANK_FOLDER_STYLES,
  QUESTION_BANK_UNCATEGORIZED,
  groupQuestionBankByCategory,
  type QuestionBankFolderItem,
} from "@/lib/answer-explanation"
import {
  BoundQuestionDragHandle,
  ReorderableQuestionItem,
  ReorderableQuestionList,
} from "@/components/admin/question-reorder"

type QuestionBankFolderPickerProps = {
  items: Array<QuestionBankFolderItem & { order?: number | null }>
  selectedIds: Set<string>
  onToggle: (id: string) => void
  onReorderFolder?: (folderKey: string, nextIds: string[]) => void
  isAr?: boolean
  maxHeight?: string
  emptyMessage?: string
}

export function QuestionBankFolderPicker({
  items,
  selectedIds,
  onToggle,
  onReorderFolder,
  isAr = false,
  maxHeight = "max-h-56",
  emptyMessage,
}: QuestionBankFolderPickerProps) {
  const [browseFolder, setBrowseFolder] = useState<string | null>(null)

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const ac = a.category || ""
      const bc = b.category || ""
      if (ac !== bc) return ac.localeCompare(bc)
      return (a.order ?? 0) - (b.order ?? 0)
    })
  }, [items])

  const grouped = useMemo(() => groupQuestionBankByCategory(sortedItems), [sortedItems])

  const folderEntries = useMemo(() => {
    const entries = QUESTION_BANK_CATEGORIES.map((c) => ({
      key: c,
      label: c,
      count: grouped.get(c)?.length ?? 0,
      style: QUESTION_BANK_FOLDER_STYLES[c],
    }))
    const uncategorizedCount = grouped.get(QUESTION_BANK_UNCATEGORIZED)?.length ?? 0
    if (uncategorizedCount > 0) {
      entries.push({
        key: QUESTION_BANK_UNCATEGORIZED,
        label: isAr ? "غير مصنف" : "Uncategorized",
        count: uncategorizedCount,
        style: QUESTION_BANK_FOLDER_STYLES[QUESTION_BANK_UNCATEGORIZED],
      })
    }
    return entries
  }, [grouped, isAr])

  const browseFolderLabel =
    browseFolder === QUESTION_BANK_UNCATEGORIZED
      ? isAr
        ? "غير مصنف"
        : "Uncategorized"
      : browseFolder || ""

  const folderQuestions = browseFolder ? (grouped.get(browseFolder) ?? []) : []
  const canReorder = !!onReorderFolder && folderQuestions.length > 1

  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-[#64748B]">
        {emptyMessage ||
          (isAr
            ? "لا توجد أسئلة — أضف من بنك الأسئلة أولاً"
            : "No questions — add to question bank first")}
      </p>
    )
  }

  return (
    <div className={`overflow-y-auto rounded-xl border border-[#E2E8F0] p-3 ${maxHeight}`}>
      {!browseFolder ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {folderEntries.map((folder) => (
            <button
              key={folder.key}
              type="button"
              onClick={() => setBrowseFolder(folder.key)}
              className={`rounded-xl border-2 p-3 text-start transition hover:shadow-sm ${folder.style.bg} ${folder.style.border}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Folder className={`h-4 w-4 shrink-0 ${folder.style.icon}`} />
                  <span className="truncate text-sm font-bold text-[#0F172A]">{folder.label}</span>
                </div>
                <span className="shrink-0 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#64748B]">
                  {folder.count}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setBrowseFolder(null)}
            className="mb-1 flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-primary"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {isAr ? "العودة للمجلدات" : "Back to folders"}
          </button>
          <p className="text-xs font-semibold text-[#0F172A]">{browseFolderLabel}</p>
          {folderQuestions.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#64748B]">
              {isAr ? "لا توجد أسئلة في هذا المجلد" : "No questions in this folder"}
            </p>
          ) : (
            <ReorderableQuestionList
              values={folderQuestions.map((q) => q.id)}
              onReorder={(nextIds) => onReorderFolder?.(browseFolder, nextIds)}
              disabled={!canReorder}
              className="space-y-2"
            >
              {folderQuestions.map((item) => {
                const row = (
                  <button
                    type="button"
                    onClick={() => onToggle(item.id)}
                    className={`flex w-full items-start gap-2 rounded-lg border p-3 text-start text-sm transition ${
                      selectedIds.has(item.id)
                        ? "border-violet-500 bg-violet-50"
                        : "border-[#E2E8F0] hover:border-slate-300"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        selectedIds.has(item.id)
                          ? "border-violet-500 bg-violet-500"
                          : "border-slate-300"
                      }`}
                    >
                      {selectedIds.has(item.id) && <Check className="h-2.5 w-2.5 text-white" />}
                    </div>
                    <span className="line-clamp-2">{item.questionAr || item.question}</span>
                  </button>
                )

                if (!canReorder) {
                  return <div key={item.id}>{row}</div>
                }

                return (
                  <ReorderableQuestionItem key={item.id} value={item.id}>
                    {(dragControls) => (
                      <div
                        className={`flex w-full items-start gap-1 rounded-lg border p-2 text-start text-sm transition ${
                          selectedIds.has(item.id)
                            ? "border-violet-500 bg-violet-50"
                            : "border-[#E2E8F0] hover:border-slate-300"
                        }`}
                      >
                        <BoundQuestionDragHandle dragControls={dragControls} isAr={isAr} />
                        <button
                          type="button"
                          onClick={() => onToggle(item.id)}
                          className="flex flex-1 items-start gap-2 text-start"
                        >
                          <div
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              selectedIds.has(item.id)
                                ? "border-violet-500 bg-violet-500"
                                : "border-slate-300"
                            }`}
                          >
                            {selectedIds.has(item.id) && <Check className="h-2.5 w-2.5 text-white" />}
                          </div>
                          <span className="line-clamp-2">{item.questionAr || item.question}</span>
                        </button>
                      </div>
                    )}
                  </ReorderableQuestionItem>
                )
              })}
            </ReorderableQuestionList>
          )}
        </div>
      )}
      <p className="mt-2 border-t border-[#E2E8F0] pt-2 text-xs text-[#64748B]">
        {selectedIds.size} {isAr ? "سؤال محدد" : "questions selected"}
      </p>
    </div>
  )
}
