"use client"

import React, { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  ChevronLeft,
  Save,
  Loader2,
  Eye,
  Layers,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import MediaUploader from "@/components/admin/courses/media-uploader"
import {
  CourseCategoryPicker,
  normalizeCategoryApiResponse,
  type CourseCategoryTreeItem,
} from "@/components/admin/courses/course-category-picker"
import { COURSE_CURRENCY_OPTIONS } from "@/lib/course-currency-options"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { useCourseLevels } from "@/hooks/use-course-levels"

export default function AdminEditCoursePage() {
  const params = useParams()
  const router = useRouter()
  const courseId = params.id as string
  const { showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const levelEnabled = themeCtx?.isCourseFieldEnabled("level") ?? false
  const courseLevels = useCourseLevels(levelEnabled)

  const { data: courseRes, loading, refetch } = useApi(() => api.getCourse(courseId))
  const course = courseRes as any

  const [saving, setSaving] = useState(false)
  const [certificateTemplateId, setCertificateTemplateId] = useState<string | null>(null)
  const [defaultCertificateTemplateId, setDefaultCertificateTemplateId] = useState<string | null>(null)
  const [courseCategoryTree, setCourseCategoryTree] = useState<CourseCategoryTreeItem[]>([])

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.request("/settings/categories?service=platform")
        if (res.success) {
          const data = res.data as any
          const items = Array.isArray(data) ? data : data?.data || []
          setCourseCategoryTree(normalizeCategoryApiResponse(items) ?? [])
        }
      } catch {}
    }
    fetchCategories()
  }, [])

  useEffect(() => {
    let cancelled = false
    api.getAdminCertificateTemplates().then((res) => {
      if (cancelled || !res.success) return
      const templates = Array.isArray(res.data) ? res.data : []
      const defaultTemplate = templates.find((t: { isDefault?: boolean }) => t.isDefault) ?? templates[0]
      if (defaultTemplate?.id) setDefaultCertificateTemplateId(String(defaultTemplate.id))
    })
    return () => {
      cancelled = true
    }
  }, [])

  const [form, setForm] = useState({
    title: "",
    titleAr: "",
    description: "",
    thumbnail: "",
    category: "",
    level: "beginner",
    price: 0,
    currency: "USD",
    isFree: false,
    status: "draft",
    certificateEnabled: false,
  })

  useEffect(() => {
    if (course) {
      const templateId = course.certificateTemplateId ? String(course.certificateTemplateId) : null
      setCertificateTemplateId(templateId)
      setForm({
        title: course.title || "",
        titleAr: course.titleAr || "",
        description: course.description || "",
        thumbnail: course.thumbnail || "",
        category: course.category || "",
        level: course.level || "beginner",
        price: Number(course.price) || 0,
        currency: String(course.currency || "USD").trim().toUpperCase(),
        isFree: Number(course.price) === 0,
        status: (course.status || "draft").toLowerCase(),
        certificateEnabled: !!templateId,
      })
    }
  }, [course])

  const update = (updates: Partial<typeof form>) => setForm((f) => ({ ...f, ...updates }))

  const handleSave = async () => {
    if (!form.title.trim() && !form.titleAr.trim()) {
      showToast("عنوان الدورة مطلوب", "error")
      return
    }

    setSaving(true)
    try {
      const body: Record<string, unknown> = {
        title: form.title.trim() || form.titleAr.trim(),
        titleAr: form.titleAr.trim() || form.title.trim(),
        description: form.description.trim(),
        thumbnail: form.thumbnail,
        category: form.category,
        price: form.isFree ? 0 : form.price,
        currency: form.currency.trim().toUpperCase(),
        status: form.status.toUpperCase(),
      }
      if (levelEnabled) body.level = form.level

      if (form.certificateEnabled) {
        const templateId = certificateTemplateId || defaultCertificateTemplateId
        if (!templateId) {
          showToast("لا يوجد قالب شهادة — أنشئ قالباً من إعدادات الشهادات أولاً", "error")
          return
        }
        body.certificateTemplateId = templateId
      } else {
        body.certificateTemplateId = null
      }

      const res = await api.updateAdminCourse(courseId, body)

      if (res.success) {
        showToast("تم تحديث الدورة بنجاح")
        await refetch()
      } else {
        showToast(res.message || "فشل في تحديث الدورة", "error")
      }
    } catch {
      showToast("حدث خطأ غير متوقع", "error")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
        <p className="text-sm text-slate-400">جاري تحميل البيانات...</p>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
        <p className="text-sm text-slate-500">الدورة غير موجودة</p>
        <Link href="/admin/courses" className="text-blue-600 hover:underline">
          العودة للدورات
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            href={`/admin/courses/${courseId}`}
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-2 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            العودة للتحليلات
          </Link>
          <h1 className="text-xl font-bold text-slate-900">
            تعديل الدورة
          </h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/courses/${courseId}/content`}>
            <Button variant="outline" className="gap-2 rounded-xl h-10 border-blue-300 text-blue-600 hover:bg-blue-50">
              <Layers className="w-4 h-4" /> المحتوى
            </Button>
          </Link>
          <Button
            onClick={() => window.open(`/courses/${courseId}`, "_blank")}
            variant="outline"
            className="gap-2 rounded-xl h-10"
          >
            <Eye className="w-4 h-4" /> معاينة
          </Button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">المعلومات الأساسية</h2>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">
              عنوان الدورة (عربي) *
            </label>
            <Input
              value={form.titleAr}
              onChange={(e) => update({ titleAr: e.target.value })}
              className="rounded-xl h-11"
              placeholder="عنوان الدورة بالعربي"
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">
              عنوان الدورة (إنجليزي)
            </label>
            <Input
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
              className="rounded-xl h-11"
              placeholder="Course title in English"
              dir="ltr"
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">وصف الدورة</label>
            <Textarea
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              className="rounded-xl min-h-[120px] resize-none"
              placeholder="وصف مفصل للدورة..."
            />
          </div>

          <MediaUploader
            value={form.thumbnail}
            onChange={(url) => update({ thumbnail: url })}
            label="صورة الغلاف"
            hint="يفضل صورة بأبعاد 16:9 بدقة 1280×720 على الأقل"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">تفاصيل الدورة</h2>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">التصنيف</label>
            <CourseCategoryPicker
              categories={courseCategoryTree}
              value={form.category}
              onChange={(slug) => update({ category: slug })}
              accent="blue"
            />
          </div>

          {levelEnabled && (
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">المستوى</label>
            <div className={`grid gap-3 ${(courseLevels.length || 3) >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
              {(courseLevels.length
                ? courseLevels.map((l) => ({ value: l.slug, label: l.nameAr?.trim() || l.name }))
                : [
                    { value: "beginner", label: "مبتدئ" },
                    { value: "intermediate", label: "متوسط" },
                    { value: "advanced", label: "متقدم" },
                  ]
              ).map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => update({ level: l.value })}
                  className={`p-3 rounded-xl text-center border-2 transition-all ${
                    form.level === l.value
                      ? "border-blue-500 bg-blue-50 text-blue-600"
                      : "border-slate-200 hover:border-slate-300 text-slate-600"
                  }`}
                >
                  <span className="text-sm font-bold">{l.label}</span>
                </button>
              ))}
            </div>
          </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">التسعير</h2>

          <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/60">
            <div>
              <p className="text-sm font-bold text-slate-900">دورة مجانية</p>
              <p className="text-xs text-slate-500">الطلاب يمكنهم الوصول بدون دفع</p>
            </div>
            <Switch
              checked={form.isFree}
              onCheckedChange={(v) => update({ isFree: v, price: v ? 0 : form.price })}
              className="data-[state=checked]:bg-emerald-500"
            />
          </div>

          {!form.isFree && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                  عملة الدورة
                </label>
                <select
                  value={form.currency}
                  onChange={(e) => update({ currency: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:outline-none h-11"
                >
                  {COURSE_CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                  سعر الدورة ({form.currency})
                </label>
                <div className="relative">
                  <span className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">{form.currency}</span>
                  <Input
                    type="number"
                    min={0}
                    step={0.01}
                    value={form.price}
                    onChange={(e) => update({ price: Number(e.target.value) })}
                    className="rounded-xl h-12 ps-14 text-lg font-bold"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">الإعدادات</h2>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">حالة الدورة</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "draft", label: "مسودة", desc: "تظهر لك فقط" },
                { value: "published", label: "منشور", desc: "متاح للجميع" },
              ].map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => update({ status: s.value })}
                  className={`p-4 rounded-xl border-2 text-start transition-all ${
                    form.status === s.value
                      ? s.value === "published"
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-blue-500 bg-blue-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900">{s.label}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/60">
            <div>
              <p className="text-sm font-medium text-slate-800">تفعيل الشهادة</p>
              <p className="text-[11px] text-slate-400 mt-0.5">منح شهادة إتمام للطلاب بعد إكمال الدورة</p>
            </div>
            <Switch
              checked={form.certificateEnabled}
              onCheckedChange={(v) => update({ certificateEnabled: v })}
              className="data-[state=checked]:bg-blue-600"
            />
          </div>
        </div>

        <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200/60 shadow-sm p-5">
          <Button
            variant="outline"
            onClick={() => router.push("/admin/courses")}
            className="rounded-xl h-10"
          >
            إلغاء
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white h-10 px-8"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ التغييرات
          </Button>
        </div>
      </motion.div>
    </div>
  )
}
