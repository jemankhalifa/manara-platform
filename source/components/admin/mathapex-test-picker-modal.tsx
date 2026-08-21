"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { ClipboardList, Loader2, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { normalizeApiList } from "@/lib/api"

export type MathApexTestListItem = {
  id: string
  title?: string
  titleAr?: string | null
  examMonth?: number
  examYear?: number
  duration?: number
  questions?: number
  sourceCourseId?: string | null
}

type Props = {
  data: unknown
  loading?: boolean
  onClose: () => void
  onSelect: (test: MathApexTestListItem) => void
  title?: string
  subtitle?: string
  confirmLabel?: string
  emptyMessage?: string
  isAr?: boolean
}

export function MathapexTestPickerModal({
  data,
  loading = false,
  onClose,
  onSelect,
  title = "الاختبارات",
  subtitle = "اختر اختباراً لإضافته إلى الدورة",
  confirmLabel = "إضافة الاختبار",
  emptyMessage = "لا توجد اختبارات بعد",
  isAr = true,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  const tests = useMemo(() => normalizeApiList<MathApexTestListItem>(data), [data])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return tests
    return tests.filter((t) => {
      const title = `${t.titleAr || ""} ${t.title || ""}`.toLowerCase()
      return title.includes(q)
    })
  }, [tests, search])

  const selected = tests.find((t) => t.id === selectedId) ?? null

  const label = (t: MathApexTestListItem) =>
    (isAr ? t.titleAr || t.title : t.title || t.titleAr) || (isAr ? "اختبار" : "Test")

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
    >
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
            <ClipboardList className="w-5 h-5 text-indigo-600" />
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

      <div className="px-5 pt-4">
        <div className="relative">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? "بحث في الاختبارات..." : "Search tests..."}
            className="ps-9 rounded-xl"
          />
        </div>
      </div>

      <div className="p-5 overflow-y-auto flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            {isAr ? "جاري التحميل..." : "Loading..."}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-sm text-slate-500 py-12">{emptyMessage}</p>
        ) : (
          <div className="space-y-2">
            {filtered.map((t) => {
              const active = selectedId === t.id
              const qCount = typeof t.questions === "number" ? t.questions : 0
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-start rounded-xl border px-4 py-3 transition-colors ${
                    active
                      ? "border-indigo-300 bg-indigo-50"
                      : "border-slate-200 hover:border-indigo-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="font-medium text-slate-900">{label(t)}</div>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-2">
                    {qCount > 0 && (
                      <span>
                        {qCount} {isAr ? "سؤال" : "questions"}
                      </span>
                    )}
                    {t.duration ? (
                      <span>
                        {t.duration} {isAr ? "دقيقة" : "min"}
                      </span>
                    ) : null}
                    {t.sourceCourseId ? (
                      <span className="text-indigo-600">
                        {isAr ? "من كورس" : "From course"}
                      </span>
                    ) : null}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {filtered.length > 0 && (
        <div className="p-5 border-t border-slate-100 flex justify-end">
          <Button
            onClick={() => selected && onSelect(selected)}
            disabled={!selected}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700"
          >
            {confirmLabel}
          </Button>
        </div>
      )}
    </motion.div>
  )
}
