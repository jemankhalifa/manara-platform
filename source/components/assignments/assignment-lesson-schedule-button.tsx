"use client"

import { useEffect, useState } from "react"
import { Clock, Loader2 } from "lucide-react"
import { api } from "@/hooks/use-api"
import { parseAssignmentLessonContent } from "@/lib/assignment-lesson"
import { useStore } from "@/lib/store"

type Props = {
  lessonContent?: string
  isAr: boolean
  role: "admin" | "instructor"
  onScheduleChange?: (opensAt: string | null) => void
}

function toDatetimeLocal(value?: string | null): string {
  if (!value) return ""
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function AssignmentLessonScheduleButton({
  lessonContent,
  isAr,
  role,
  onScheduleChange,
}: Props) {
  const { showToast } = useStore()
  const pointer = parseAssignmentLessonContent(lessonContent)
  const assignmentId = pointer?.courseAssignmentId ?? ""
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [opensAt, setOpensAt] = useState("")
  const [kind, setKind] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !assignmentId) return
    let cancelled = false
    setLoading(true)
    const load = async () => {
      try {
        const res =
          role === "admin"
            ? await api.getAdminAssignment(assignmentId, "instructor")
            : await api.getInstructorAssignment(assignmentId)
        if (cancelled) return
        const row = (res.data ?? res) as { opensAt?: string | null; kind?: string | null }
        setOpensAt(toDatetimeLocal(row.opensAt))
        setKind(row.kind ?? null)
      } catch {
        if (!cancelled) showToast(isAr ? "فشل تحميل الجدول" : "Failed to load schedule", "error")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [open, assignmentId, role, isAr, showToast])

  if (!assignmentId) return null

  const scheduled = opensAt ? new Date(opensAt).getTime() > Date.now() : false

  const save = async () => {
    setSaving(true)
    try {
      const payload = { opensAt: opensAt ? new Date(opensAt).toISOString() : null }
      const res =
        role === "admin"
          ? await api.updateAdminCourseAssignment(assignmentId, payload)
          : await api.updateInstructorAssignment(assignmentId, payload)
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
        return
      }
      showToast(isAr ? "تم حفظ موعد الظهور" : "Visibility schedule saved", "success")
      onScheduleChange?.(opensAt ? new Date(opensAt).toISOString() : null)
      setOpen(false)
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  const clearSchedule = async () => {
    setOpensAt("")
    setSaving(true)
    try {
      const res =
        role === "admin"
          ? await api.updateAdminCourseAssignment(assignmentId, { opensAt: null })
          : await api.updateInstructorAssignment(assignmentId, { opensAt: null })
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
        return
      }
      showToast(isAr ? "تم إلغاء الجدولة" : "Schedule cleared", "success")
      onScheduleChange?.(null)
      setOpen(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        title={
          scheduled
            ? isAr
              ? "مجدول — مخفي عن الطلاب حتى الموعد"
              : "Scheduled — hidden from students until publish time"
            : isAr
              ? "جدولة الظهور للطلاب"
              : "Schedule visibility for students"
        }
        className={`p-1.5 rounded-lg hover:bg-slate-200 ${
          scheduled ? "text-amber-600 bg-amber-50" : "text-slate-400"
        }`}
      >
        <Clock className="w-3.5 h-3.5" />
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute end-0 top-full z-50 mt-1 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-2 text-xs font-semibold text-slate-800">
              {kind === "exam"
                ? isAr
                  ? "جدولة ظهور الاختبار"
                  : "Schedule exam visibility"
                : isAr
                  ? "جدولة ظهور الواجب"
                  : "Schedule assignment visibility"}
            </p>
            <p className="mb-2 text-[10px] text-slate-500">
              {isAr
                ? "لن يرى الطلاب هذا الدرس قبل الموعد المحدد"
                : "Students will not see this lesson before the scheduled time"}
            </p>
            {loading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              </div>
            ) : (
              <>
                <input
                  type="datetime-local"
                  value={opensAt}
                  onChange={(e) => setOpensAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void save()}
                    className="rounded-lg bg-violet-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    {saving ? "…" : isAr ? "حفظ" : "Save"}
                  </button>
                  {opensAt ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void clearSchedule()}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      {isAr ? "إلغاء الجدولة" : "Clear"}
                    </button>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </>
      ) : null}
    </div>
  )
}
