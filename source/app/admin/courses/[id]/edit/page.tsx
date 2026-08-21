"use client"

import React, { useState, useEffect, useMemo } from "react"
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
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  isEmbryobloomAcademyConfig,
  isEmbryobloomAcademyHostname,
} from "@/lib/is-embryobloom-academy-tenant"
import {
  COURSE_LANGUAGE_OPTIONS,
  parseCourseLanguageCodes,
  serializeCourseLanguageCodes,
} from "@/lib/course-languages"
import { getCourseCurrencySelectOptions } from "@/lib/course-currency-options"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import {
  isManaraInstituteTenantConfig,
  isManaraInstituteTenantHost,
} from "@/lib/is-manara-institute-tenant"
import { useAdminI18n } from "@/hooks/use-admin-i18n"
import { useCourseLevels } from "@/hooks/use-course-levels"
import {
  CourseExtraFields,
  defaultCourseExtraFormState,
  buildCourseExtraPayload,
  courseToExtraFormState,
  type CourseExtraFormState,
} from "@/components/admin/courses/course-extra-fields"

export default function EditCoursePage() {
  const params = useParams()
  const router = useRouter()
  const courseId = params.id as string
  const { showToast } = useStore()
  const { t, tx, locale } = useAdminI18n()
  const { getCurrencySymbol, currencyLocale, isManaraTenant } = usePlatformCurrency()

  const { data: courseRes, loading } = useApi(() => api.getCourse(courseId))
  const { data: templatesRes } = useApi(() => api.getAdminCertificateTemplates())
  const course = courseRes as any
  const templates = Array.isArray(templatesRes) ? templatesRes : (templatesRes as any)?.data ?? []

  const [saving, setSaving] = useState(false)
  const [courseCategoryTree, setCourseCategoryTree] = useState<CourseCategoryTreeItem[]>([])
  const themeCtx = useThemeConfigOptional()
  const brochureEnabled = themeCtx?.isFeatureEnabled("brochure") ?? false
  const isCourseFieldEnabled = (key: Parameters<NonNullable<typeof themeCtx>["isCourseFieldEnabled"]>[0]) =>
    themeCtx?.isCourseFieldEnabled(key) ?? false
  const demoBookingEnabled = isCourseFieldEnabled("demo_class_booking")
  const courseLevels = useCourseLevels(isCourseFieldEnabled("level"))
  const [extraForm, setExtraForm] = useState<CourseExtraFormState>(defaultCourseExtraFormState)
  const [embryobloomHost, setEmbryobloomHost] = useState(false)
  const [manaraHost, setManaraHost] = useState(false)
  const isEmbryobloomTenant = embryobloomHost || isEmbryobloomAcademyConfig(themeCtx?.config)
  const isManara = isManaraTenant || manaraHost
  const [brochureUploading, setBrochureUploading] = useState(false)
  const [brochureUploadError, setBrochureUploadError] = useState("")

  useEffect(() => {
    if (typeof window === "undefined") return
    setEmbryobloomHost(isEmbryobloomAcademyHostname(window.location.hostname))
    setManaraHost(isManaraInstituteTenantHost(window.location.hostname))
  }, [])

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
  const [form, setForm] = useState({
    title: "",
    titleAr: "",
    description: "",
    thumbnail: "",
    brochureUrl: "",
    category: "",
    level: "beginner",
    price: 0,
    currency: "USD",
    isFree: false,
    status: "draft",
    featured: false,
    certificateEnabled: false,
    certificateTemplateId: "" as string,
    forceLessonOrder: false,
    forceQuizPassing: false,
    allowLessonPurchase: false,
    courseLanguageCodes: ["ar"] as string[],
  })

  const courseCurrencyOptions = useMemo(
    () => getCourseCurrencySelectOptions(currencyLocale, isManara),
    [currencyLocale, isManara]
  )
  const activeCourseCurrencyLabel = getCurrencySymbol(form.currency)

  useEffect(() => {
    if (course) {
      setForm({
        title: course.title || "",
        titleAr: course.titleAr || "",
        description: course.description || "",
        thumbnail: course.thumbnail || "",
        brochureUrl: course.brochureUrl || "",
        category: course.category || "",
        level: course.level || "beginner",
        price: course.price || 0,
        currency: String(course.currency || "USD").trim().toUpperCase(),
        isFree: (course.price || 0) === 0,
        status: (course.status || "draft").toLowerCase(),
        featured: course.featured || false,
        certificateEnabled: course.certificateEnabled || false,
        certificateTemplateId: course.certificateTemplateId || "",
        forceLessonOrder: course.forceLessonOrder || false,
        forceQuizPassing: course.forceQuizPassing || false,
        allowLessonPurchase: course.allowLessonPurchase || false,
        courseLanguageCodes: parseCourseLanguageCodes(course.language as string),
      })
      setExtraForm(courseToExtraFormState(course as Record<string, unknown>))
    }
  }, [course])

  const update = (updates: Partial<typeof form>) => setForm((f) => ({ ...f, ...updates }))

  const handleSave = async () => {
    if (!form.title.trim() && !form.titleAr.trim()) {
      showToast(t("courseForm.titleRequired"), "error")
      return
    }

    setSaving(true)
    try {
      const body = {
        title: form.title.trim() || form.titleAr.trim(),
        titleAr: form.titleAr.trim() || form.title.trim(),
        description: form.description.trim(),
        thumbnail: form.thumbnail,
        brochureUrl: form.brochureUrl.trim(),
        category: form.category,
        price: form.isFree ? 0 : form.price,
        currency: form.currency.trim().toUpperCase(),
        status: form.status,
        featured: form.featured,
        certificateTemplateId: form.certificateEnabled && form.certificateTemplateId ? form.certificateTemplateId : null,
        ...buildCourseExtraPayload(extraForm, isCourseFieldEnabled),
      }
      if (isEmbryobloomTenant) {
        ;(body as Record<string, unknown>).language = serializeCourseLanguageCodes(form.courseLanguageCodes)
      }

      const res = await api.request(`/admin/courses/${courseId}`, { method: "PUT", body })

      if (res.success) {
        showToast(t("courseForm.updateSuccess"))
        router.push("/admin/courses")
      } else {
        showToast(res.message || t("courseForm.updateFailed"), "error")
      }
    } catch {
      showToast(t("courseForm.unexpectedError"), "error")
    } finally {
      setSaving(false)
    }
  }

  const handleBrochureUpload = async (file: File | undefined) => {
    if (!file) return
    setBrochureUploadError("")

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
    if (!isPdf) {
      const msg = t("courseForm.pdfOnly")
      setBrochureUploadError(msg)
      showToast(msg, "error")
      return
    }

    setBrochureUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const data = res?.data as { url?: string } | undefined
      const uploadedUrl = data?.url || ""
      if (!res?.success || !uploadedUrl) {
        const msg = res?.message || t("courseForm.brochureUploadFailed")
        setBrochureUploadError(msg)
        showToast(msg, "error")
        return
      }
      update({ brochureUrl: uploadedUrl })
      showToast(t("courseForm.brochureUploaded"))
    } catch {
      const msg = t("courseForm.brochureUploadFailed")
      setBrochureUploadError(msg)
      showToast(msg, "error")
    } finally {
      setBrochureUploading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
        <p className="text-sm text-slate-400">{t("courseForm.loadingData")}</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-2 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            {t("courseForm.backToCourses")}
          </Link>
          <h1 className="text-xl font-bold text-slate-900">
            {t("courseForm.editCourse")}
          </h1>
        </div>

        <div className="flex gap-2">
          <Link href={`/admin/courses/${courseId}/content`}>
            <Button variant="outline" className="gap-2 rounded-xl h-10">
              <Layers className="w-4 h-4" /> {t("courseForm.content")}
            </Button>
          </Link>
          <Button
            onClick={() => window.open(`/courses/${courseId}`, "_blank")}
            variant="outline"
            className="gap-2 rounded-xl h-10"
          >
            <Eye className="w-4 h-4" /> {t("courseForm.preview")}
          </Button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">{t("courseForm.basicInfo")}</h2>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">
              {t("courseForm.titleAr")}
            </label>
            <Input
              value={form.titleAr}
              onChange={(e) => update({ titleAr: e.target.value })}
              className="rounded-xl h-11"
              placeholder={t("courseForm.titleArPlaceholderEdit")}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">
              {t("courseForm.titleEn")}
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
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">{t("courseForm.description")}</label>
            <Textarea
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              className="rounded-xl min-h-[120px] resize-none"
              placeholder={t("courseForm.descriptionPlaceholderEdit")}
            />
          </div>

          <MediaUploader
            value={form.thumbnail}
            onChange={(url) => update({ thumbnail: url })}
            label={t("courseForm.coverImage")}
            hint={t("courseForm.coverHint")}
          />
          {brochureEnabled && (
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">
              {t("courseForm.brochureUrl")}
            </label>
            <Input
              value={form.brochureUrl}
              onChange={(e) => update({ brochureUrl: e.target.value })}
              className="rounded-xl h-11"
              placeholder={tx("https://.../brochure.pdf أو /uploads/...", "https://.../brochure.pdf or /uploads/...")}
              dir="ltr"
            />
          </div>
          )}
          {brochureEnabled && isEmbryobloomTenant && (
            <div>
              <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                {t("courseForm.brochureUpload")}
              </label>
              <Input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  void handleBrochureUpload(file)
                  e.currentTarget.value = ""
                }}
                className="rounded-xl h-11"
                disabled={brochureUploading}
              />
              <p className="mt-1 text-xs text-slate-500">
                {t("courseForm.brochureUploadHint")}
              </p>
              {brochureUploading && (
                <p className="mt-1 text-xs text-blue-600">{t("courseForm.brochureUploading")}</p>
              )}
              {brochureUploadError && (
                <p className="mt-1 text-xs text-red-500">{brochureUploadError}</p>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">{t("courseForm.courseDetails")}</h2>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">{t("courseForm.category").replace(" *","")}</label>
            <CourseCategoryPicker
              categories={courseCategoryTree}
              value={form.category}
              onChange={(slug) => update({ category: slug })}
              locale={locale === "ar" ? "ar" : "en"}
            />
          </div>

          <CourseExtraFields
            form={extraForm}
            updateForm={(patch) => setExtraForm((p) => ({ ...p, ...patch }))}
            isAr={false}
            isEnabled={isCourseFieldEnabled}
            t={t}
            levels={courseLevels}
          />

          {demoBookingEnabled && (
            <Link
              href={`/admin/courses/${courseId}/demo-slots`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              <Layers className="w-4 h-4" />
              {t("courseForm.manageDemoSlots") || "Manage demo class slots"}
            </Link>
          )}

          {isEmbryobloomTenant && (
            <div>
              <label className="text-sm font-semibold text-slate-800 block mb-2">{t("courseForm.teachingLanguages")}</label>
              <p className="mb-3 text-xs text-slate-500">
                {t("courseForm.teachingLanguagesHint")}
              </p>
              <div className="flex flex-wrap gap-2">
                {COURSE_LANGUAGE_OPTIONS.map((opt) => {
                  const on = form.courseLanguageCodes.includes(opt.code)
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        const next = on
                          ? form.courseLanguageCodes.filter((c) => c !== opt.code)
                          : [...form.courseLanguageCodes, opt.code]
                        update({
                          courseLanguageCodes: parseCourseLanguageCodes(
                            serializeCourseLanguageCodes(next)
                          ),
                        })
                      }}
                      className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition-all ${
                        on
                          ? "border-blue-500 bg-blue-50 text-blue-800"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {opt.labelAr}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">{t("courseForm.pricing")}</h2>

          <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/60">
            <div>
              <p className="text-sm font-bold text-slate-900">{t("courseForm.freeCourse")}</p>
              <p className="text-xs text-slate-500">{t("courseForm.freeCourseDesc")}</p>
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
                  {t("courseForm.courseCurrency")}
                </label>
                <select
                  value={form.currency}
                  onChange={(e) => update({ currency: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:outline-none h-11"
                >
                  {courseCurrencyOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                  {t("courseForm.coursePrice")} ({activeCourseCurrencyLabel})
                </label>
                <div className="relative">
                  <span className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">{activeCourseCurrencyLabel}</span>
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

              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/60">
                <div>
                  <p className="text-sm font-medium text-slate-800">{t("courseForm.allowLessonPurchase")}</p>
                  <p className="text-xs text-slate-400">{t("courseForm.allowLessonPurchaseDesc")}</p>
                </div>
                <Switch
                  checked={form.allowLessonPurchase}
                  onCheckedChange={(v) => update({ allowLessonPurchase: v })}
                  className="data-[state=checked]:bg-blue-500"
                />
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">{t("courseForm.settings")}</h2>

          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">{t("courseForm.courseStatus")}</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "draft", label: t("courseForm.statusDraft"), desc: t("courseForm.statusDraftDesc") },
                { value: "published", label: t("courseForm.statusPublished"), desc: t("courseForm.statusPublishedDesc") },
                { value: "upcoming", label: t("courseForm.statusUpcoming"), desc: t("courseForm.statusUpcomingDescEdit") },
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

          <div className="space-y-3">
            {[
              { key: "featured" as const, label: t("courseForm.featuredCourse"), desc: t("courseForm.featuredCourseShort"), checked: form.featured },
              { key: "certificateEnabled" as const, label: t("courseForm.certificate"), desc: t("courseForm.certificateDescEdit"), checked: form.certificateEnabled },
              { key: "forceLessonOrder" as const, label: t("courseForm.forceOrderShort"), desc: t("courseForm.forceOrderShortDesc"), checked: form.forceLessonOrder },
              { key: "forceQuizPassing" as const, label: t("courseForm.forceQuiz"), desc: t("courseForm.forceQuizShortDesc"), checked: form.forceQuizPassing },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/60"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{item.label}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                </div>
                <Switch
                  checked={item.checked}
                  onCheckedChange={(v) => update({ [item.key]: v } as any)}
                  className="data-[state=checked]:bg-blue-500"
                />
              </div>
            ))}
            {form.certificateEnabled && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60">
                <p className="text-sm font-medium text-slate-800 mb-2">{t("courseForm.certificateTemplate")}</p>
                <select
                  value={form.certificateTemplateId}
                  onChange={(e) => update({ certificateTemplateId: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">{t("courseForm.selectCertificateTemplate")}</option>
                  {templates.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.nameAr || t.name || t.id}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200/60 shadow-sm p-5">
          <Button
            variant="outline"
            onClick={() => router.push("/admin/courses")}
            className="rounded-xl h-10"
          >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white h-10 px-8"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {t("courseForm.saveChanges")}
          </Button>
        </div>
      </motion.div>
    </div>
  )
}
