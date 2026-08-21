"use client"

import { useState } from "react"
import { Loader2, Plus, Trash2 } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"

type EvaluationRow = {
  id: string
  title: string
  score?: number | null
  period?: string | null
  student?: { name?: string; email?: string } | null
  class?: { name?: string } | null
}

export function EducatorEvaluationsPage() {
  const { locale } = useI18n()
  const { showToast } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ studentId: "", classId: "", title: "", score: "", comments: "", period: "" })

  const { data: evalsRes, loading, refetch } = useApi(() => api.getTeacherEvaluations())
  const evaluations = (Array.isArray(evalsRes) ? evalsRes : []) as EvaluationRow[]

  const { data: classesRes } = useApi(() => api.getTeacherClasses())
  const classes = (Array.isArray(classesRes) ? classesRes : []) as { id: string; name?: string }[]

  const save = async () => {
    if (!form.studentId.trim() || !form.title.trim()) return
    setSaving(true)
    try {
      const res = await api.createTeacherEvaluation({
        studentId: form.studentId.trim(),
        classId: form.classId || undefined,
        title: form.title.trim(),
        score: form.score ? Number(form.score) : undefined,
        comments: form.comments || undefined,
        period: form.period || undefined,
      })
      if (res.success) {
        showToast(locale === "ar" ? "تم إنشاء التقييم" : "Evaluation created", "success")
        setShowForm(false)
        setForm({ studentId: "", classId: "", title: "", score: "", comments: "", period: "" })
        refetch()
      }
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: string) => {
    const res = await api.deleteTeacherEvaluation(id)
    if (res.success) {
      showToast(locale === "ar" ? "تم الحذف" : "Deleted", "success")
      refetch()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{locale === "ar" ? "تقييم الطلاب" : "Student Evaluations"}</h2>
          <p className="text-sm text-[#64748B] mt-1">{locale === "ar" ? "إنشاء وإدارة تقييمات الطلاب" : "Create and manage student evaluations"}</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2 bg-[#059669] text-white">
          <Plus className="w-4 h-4" />
          {locale === "ar" ? "تقييم جديد" : "New Evaluation"}
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : evaluations.length === 0 ? (
        <div className="bg-white rounded-2xl border p-12 text-center text-[#64748B]">{locale === "ar" ? "لا توجد تقييمات" : "No evaluations yet"}</div>
      ) : (
        <div className="bg-white rounded-2xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#F8FAFC]">
              <tr>
                <th className="text-start p-4">{locale === "ar" ? "العنوان" : "Title"}</th>
                <th className="text-start p-4">{locale === "ar" ? "الطالب" : "Student"}</th>
                <th className="text-start p-4">{locale === "ar" ? "الصف" : "Class"}</th>
                <th className="text-start p-4">{locale === "ar" ? "الدرجة" : "Score"}</th>
                <th className="text-start p-4"></th>
              </tr>
            </thead>
            <tbody>
              {evaluations.map((ev) => (
                <tr key={ev.id} className="border-t border-[#E2E8F0]/60">
                  <td className="p-4">{ev.title}</td>
                  <td className="p-4">{ev.student?.name ?? "—"}</td>
                  <td className="p-4">{ev.class?.name ?? "—"}</td>
                  <td className="p-4">{ev.score ?? "—"}</td>
                  <td className="p-4">
                    <button onClick={() => remove(ev.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-3">
            <h3 className="font-bold">{locale === "ar" ? "تقييم جديد" : "New Evaluation"}</h3>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={locale === "ar" ? "العنوان" : "Title"} className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} placeholder={locale === "ar" ? "معرف الطالب" : "Student ID"} className="w-full px-3 py-2 rounded-xl border text-sm" />
            <select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-sm">
              <option value="">{locale === "ar" ? "الصف (اختياري)" : "Class (optional)"}</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} placeholder={locale === "ar" ? "الدرجة" : "Score"} type="number" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <textarea value={form.comments} onChange={(e) => setForm({ ...form, comments: e.target.value })} placeholder={locale === "ar" ? "ملاحظات" : "Comments"} className="w-full px-3 py-2 rounded-xl border text-sm min-h-[80px]" />
            <input value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} placeholder={locale === "ar" ? "الفترة (مثال: 2026-Q1)" : "Period (e.g. 2026-Q1)"} className="w-full px-3 py-2 rounded-xl border text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>{locale === "ar" ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={save} disabled={saving}>{saving ? "..." : (locale === "ar" ? "حفظ" : "Save")}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
