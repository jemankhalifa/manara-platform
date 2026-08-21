"use client"

import { useMemo, useState } from "react"
import { Check, ChevronLeft, Folder } from "lucide-react"
import {
  BoundQuestionDragHandle,
  ReorderableQuestionItem,
  ReorderableQuestionList,
} from "@/components/admin/question-reorder"
import {
  buildFolderPathMap,
  itemBelongsToFolderDirect,
  itemBelongsToFolderTree,
  isItemUncategorized,
  countItemsForFolder,
  type QuestionBankFolderRow,
} from "@/lib/question-bank-folders"

const UNCATEGORIZED = "__uncategorized__"

export type QuestionBankNestedFolder = QuestionBankFolderRow

export type QuestionBankNestedItem = {
  id: string
  question: string
  questionAr?: string | null
  category?: string | null
  folderId?: string | null
  order?: number | null
}

type QuestionBankNestedFolderPickerProps = {
  folders: QuestionBankNestedFolder[]
  items: QuestionBankNestedItem[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  onBulkSelect?: (ids: string[], selected: boolean) => void
  onReorderFolder?: (folderId: string | null, nextIds: string[]) => void
  isAr?: boolean
  maxHeight?: string
  emptyMessage?: string
}

function folderStyle(seed: string) {
  const palettes = [
    { bg: "bg-violet-50", border: "border-violet-200", icon: "text-violet-600" },
    { bg: "bg-blue-50", border: "border-blue-200", icon: "text-blue-600" },
    { bg: "bg-cyan-50", border: "border-cyan-200", icon: "text-cyan-600" },
    { bg: "bg-emerald-50", border: "border-emerald-200", icon: "text-emerald-600" },
    { bg: "bg-amber-50", border: "border-amber-200", icon: "text-amber-600" },
  ]
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash + seed.charCodeAt(i)) % palettes.length
  return palettes[hash]
}

function applyBulkSelection(
  ids: string[],
  shouldSelect: boolean,
  selectedIds: Set<string>,
  onToggle: (id: string) => void,
  onBulkSelect?: (ids: string[], selected: boolean) => void,
) {
  if (onBulkSelect) {
    onBulkSelect(ids, shouldSelect)
    return
  }
  for (const id of ids) {
    const isSelected = selectedIds.has(id)
    if (shouldSelect && !isSelected) onToggle(id)
    else if (!shouldSelect && isSelected) onToggle(id)
  }
}

function itemsInFolderTree(
  folderKey: string,
  items: QuestionBankNestedItem[],
  folders: QuestionBankNestedFolder[],
  pathMap: Map<string, string>,
): QuestionBankNestedItem[] {
  if (folderKey === UNCATEGORIZED) {
    return items.filter((item) => isItemUncategorized(item, folders, pathMap))
  }
  return items.filter((item) => itemBelongsToFolderTree(item, folderKey, folders, pathMap))
}

export function QuestionBankNestedFolderPicker({
  folders,
  items,
  selectedIds,
  onToggle,
  onBulkSelect,
  onReorderFolder,
  isAr = false,
  maxHeight = "max-h-56",
  emptyMessage,
}: QuestionBankNestedFolderPickerProps) {
  const [browseFolder, setBrowseFolder] = useState<string | null>(null)

  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders])
  const pathMap = useMemo(() => buildFolderPathMap(folders), [folders])

  const childFolders = useMemo(() => {
    const parentId = browseFolder && browseFolder !== UNCATEGORIZED ? browseFolder : null
    return folders
      .filter((f) => (f.parentId ?? null) === parentId)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name))
  }, [folders, browseFolder])

  const folderEntries = useMemo(() => {
    const entries = childFolders.map((f) => {
      const treeCount = countItemsForFolder(f.id, items, pathMap, folders)
      const style = folderStyle(f.id)
      return {
        key: f.id,
        label: f.name,
        count: treeCount,
        style,
        isFolder: true as const,
      }
    })
    if (!browseFolder) {
      const uncategorizedCount = items.filter((q) =>
        isItemUncategorized(q, folders, pathMap),
      ).length
      if (uncategorizedCount > 0) {
        entries.push({
          key: UNCATEGORIZED,
          label: isAr ? "غير مصنف" : "Uncategorized",
          count: uncategorizedCount,
          style: { bg: "bg-slate-50", border: "border-slate-200", icon: "text-slate-500" },
          isFolder: true as const,
        })
      }
    }
    return entries
  }, [childFolders, browseFolder, items, isAr, folders, pathMap])

  const browseFolderLabel = useMemo(() => {
    if (!browseFolder) return ""
    if (browseFolder === UNCATEGORIZED) return isAr ? "غير مصنف" : "Uncategorized"
    const parts: string[] = []
    let current: string | null = browseFolder
    const seen = new Set<string>()
    while (current && !seen.has(current)) {
      seen.add(current)
      const folder = folderById.get(current)
      if (!folder) break
      parts.unshift(folder.name)
      current = folder.parentId ?? null
    }
    return parts.join(" / ")
  }, [browseFolder, folderById, isAr])

  const folderQuestions = useMemo(() => {
    if (!browseFolder) return []
    if (browseFolder === UNCATEGORIZED) {
      return items
        .filter((q) => isItemUncategorized(q, folders, pathMap))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    }
    return items
      .filter((q) => itemBelongsToFolderDirect(q, browseFolder, pathMap, folders))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  }, [browseFolder, items, folders, pathMap])

  const goBack = () => {
    if (!browseFolder) return
    if (browseFolder === UNCATEGORIZED) {
      setBrowseFolder(null)
      return
    }
    const parentId = folderById.get(browseFolder)?.parentId ?? null
    setBrowseFolder(parentId)
  }

  const canReorder = !!onReorderFolder && folderQuestions.length > 1
  const hasContent = folders.length > 0 || items.length > 0
  const allItemIds = useMemo(() => items.map((item) => item.id), [items])
  const browseFolderItemIds = useMemo(() => {
    if (!browseFolder) return []
    return itemsInFolderTree(browseFolder, items, folders, pathMap).map((item) => item.id)
  }, [browseFolder, items, folders, pathMap])

  const selectAllItems = () => {
    applyBulkSelection(allItemIds, true, selectedIds, onToggle, onBulkSelect)
  }

  const selectBrowseFolderTree = () => {
    applyBulkSelection(browseFolderItemIds, true, selectedIds, onToggle, onBulkSelect)
  }

  const selectFolderTree = (folderKey: string) => {
    const ids = itemsInFolderTree(folderKey, items, folders, pathMap).map((item) => item.id)
    applyBulkSelection(ids, true, selectedIds, onToggle, onBulkSelect)
  }

  const clearSelection = () => {
    applyBulkSelection([...selectedIds], false, selectedIds, onToggle, onBulkSelect)
  }

  if (!hasContent) {
    return (
      <p className="py-6 text-center text-xs text-[#64748B]">
        {emptyMessage ||
          (isAr
            ? "لا توجد أسئلة — أضف من بنك الأسئلة أولاً"
            : "No questions — add to question bank first")}
      </p>
    )
  }

  const showFolderGrid = !browseFolder || folderEntries.length > 0

  return (
    <div className={`overflow-y-auto rounded-xl border border-[#E2E8F0] p-3 ${maxHeight}`}>
      {items.length > 0 ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={selectAllItems}
              className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 transition hover:bg-violet-100"
            >
              {isAr ? `تحديد الكل (${allItemIds.length})` : `Select all (${allItemIds.length})`}
            </button>
            {browseFolder && browseFolderItemIds.length > 0 ? (
              <button
                type="button"
                onClick={selectBrowseFolderTree}
                className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                {isAr
                  ? `تحديد المجلد (${browseFolderItemIds.length})`
                  : `Select folder (${browseFolderItemIds.length})`}
              </button>
            ) : null}
          </div>
          {selectedIds.size > 0 ? (
            <button
              type="button"
              onClick={clearSelection}
              className="rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-semibold text-[#64748B] transition hover:bg-[#F8FAFC]"
            >
              {isAr ? "إلغاء التحديد" : "Clear selection"}
            </button>
          ) : null}
        </div>
      ) : null}

      {browseFolder ? (
        <button
          type="button"
          onClick={goBack}
          className="mb-2 flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-primary"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {folderById.get(browseFolder)?.parentId
            ? isAr
              ? "العودة للمجلد الأب"
              : "Back to parent folder"
            : isAr
              ? "العودة للمجلدات"
              : "Back to folders"}
        </button>
      ) : null}

      {showFolderGrid ? (
        <div className={`grid gap-2 sm:grid-cols-2 ${browseFolder && folderQuestions.length > 0 ? "mb-3" : ""}`}>
          {folderEntries.map((folder) => (
            <div
              key={folder.key}
              className={`rounded-xl border-2 p-3 transition hover:shadow-sm ${folder.style.bg} ${folder.style.border}`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setBrowseFolder(folder.key)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-start"
                >
                  <Folder className={`h-4 w-4 shrink-0 ${folder.style.icon}`} />
                  <span className="truncate text-sm font-bold text-[#0F172A]">{folder.label}</span>
                </button>
                <div className="flex shrink-0 items-center gap-1.5">
                  {folder.count > 0 ? (
                    <button
                      type="button"
                      onClick={() => selectFolderTree(folder.key)}
                      className="rounded-md border border-white/80 bg-white/90 px-2 py-0.5 text-[10px] font-bold text-violet-700 transition hover:bg-white"
                      title={
                        isAr
                          ? `تحديد كل أسئلة ${folder.label}`
                          : `Select all questions in ${folder.label}`
                      }
                    >
                      {isAr ? "تحديد الكل" : "Select all"}
                    </button>
                  ) : null}
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#64748B]">
                    {folder.count}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {browseFolder ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0F172A]">{browseFolderLabel}</p>
          {folderQuestions.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#64748B]">
              {folderEntries.length > 0
                ? isAr
                  ? "اختر مجلداً فرعياً أو لا توجد أسئلة مباشرة هنا"
                  : "Open a subfolder or no direct questions here"
                : isAr
                  ? "لا توجد أسئلة في هذا المجلد"
                  : "No questions in this folder"}
            </p>
          ) : (
            <ReorderableQuestionList
              values={folderQuestions.map((q) => q.id)}
              onReorder={(nextIds) =>
                onReorderFolder?.(
                  browseFolder === UNCATEGORIZED ? null : browseFolder,
                  nextIds,
                )
              }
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
                            {selectedIds.has(item.id) && (
                              <Check className="h-2.5 w-2.5 text-white" />
                            )}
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
      ) : null}

      <p className="mt-2 border-t border-[#E2E8F0] pt-2 text-xs text-[#64748B]">
        {selectedIds.size} {isAr ? "سؤال محدد" : "questions selected"}
      </p>
    </div>
  )
}
