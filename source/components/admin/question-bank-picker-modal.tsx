"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { BookOpen, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { normalizeApiList } from "@/lib/api"
import { useApi } from "@/hooks/use-api"
import api from "@/lib/api"
import {
  QuestionBankNestedFolderPicker,
  type QuestionBankNestedFolder,
  type QuestionBankNestedItem,
} from "@/components/admin/question-bank-nested-folder-picker"
import type { QuestionBankItemLike } from "@/lib/map-question-bank-to-quiz"

type Props = {
  data: unknown
  onClose: () => void
  onSelect: (items: QuestionBankItemLike[]) => void
  title?: string
  subtitle?: string
  confirmLabel?: string
  emptyMessage?: string
  isAr?: boolean
  uploadScope?: "admin" | "instructor"
}

export function QuestionBankPickerModal({
  data,
  onClose,
  onSelect,
  title = "بنك الأسئلة",
  subtitle = "اختر مجلد التصنيف ثم حدد الأسئلة",
  confirmLabel = "إضافة المحدد",
  emptyMessage = "لا توجد أسئلة في البنك بعد",
  isAr = true,
  uploadScope = "admin",
}: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const { data: foldersRes } = useApi(
    () =>
      uploadScope === "admin"
        ? api.getAdminQuestionBankFolders()
        : api.getInstructorQuestionBankFolders(),
    { immediate: true },
  )

  const items = useMemo(
    () => normalizeApiList<QuestionBankItemLike>(data),
    [data],
  )

  const folders = useMemo(() => {
    const raw = foldersRes as { data?: QuestionBankNestedFolder[] } | QuestionBankNestedFolder[] | null
    const list = Array.isArray(raw) ? raw : (raw?.data ?? [])
    return Array.isArray(list) ? list : []
  }, [foldersRes])

  const nestedItems = useMemo<QuestionBankNestedItem[]>(
    () =>
      items.map((item) => ({
        id: item.id,
        question: item.question,
        questionAr: item.questionAr,
        folderId: (item as { folderId?: string | null }).folderId ?? null,
        order: (item as { order?: number | null }).order ?? null,
      })),
    [items],
  )

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const bulkSelect = (ids: string[], selected: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (selected) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }

  const handleAdd = () => {
    onSelect(items.filter((i) => selected.has(i.id)))
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
    >
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100">
          <X className="w-5 h-5 text-slate-500" />
        </button>
      </div>
      <div className="p-5 overflow-y-auto flex-1">
        <QuestionBankNestedFolderPicker
          folders={folders}
          items={nestedItems}
          selectedIds={selected}
          onToggle={toggle}
          onBulkSelect={bulkSelect}
          isAr={isAr}
          maxHeight="max-h-[50vh]"
          emptyMessage={emptyMessage}
        />
      </div>
      {items.length > 0 && (
        <div className="p-5 border-t border-slate-100 flex justify-between items-center">
          <span className="text-sm text-slate-500">
            {selected.size} {isAr ? "أسئلة محددة" : "questions selected"}
          </span>
          <Button
            onClick={handleAdd}
            disabled={selected.size === 0}
            className="rounded-xl bg-violet-600 hover:bg-violet-700"
          >
            {confirmLabel}
          </Button>
        </div>
      )}
    </motion.div>
  )
}
