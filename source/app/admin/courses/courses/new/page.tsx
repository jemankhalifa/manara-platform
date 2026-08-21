"use client"

import React, { useState, useEffect, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import {
  ArrowRight,
  ArrowLeft,
  Check,
  BookOpen,
  Layers,
  DollarSign,
  Settings,
  Loader2,
  Sparkles,
  Plus,
  ChevronLeft,
  Search,
  User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useStore } from "@/lib/store"
import { api } from "@/hooks/use-api"
import MediaUploader from "@/components/admin/courses/media-uploader"
import {
  CourseCategoryPicker,
  normalizeCategoryApiResponse,
  type CourseCategoryTreeItem,
} from "@/components/admin/courses/course-category-picker"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import { resolveImageUrl } from "@/lib/utils"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  CourseExtraFields,
  defaultCourseExtraFormState,
  buildCourseExtraPayload,
  type CourseExtraFormState,
} from "@/components/admin/courses/course-extra-fields"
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
import {
  isManaraInstituteTenantConfig,
  isManaraInstituteTenantHost,
} from "@/lib/is-manara-institute-tenant"
import { useAdminI18n } from "@/hooks/use-admin-i18n"
import { useCourseLevels } from "@/hooks/use-course-levels"

interface FormData {
  title: string
  titleAr: string
  description: string
  thumbnail: string
  brochureUrl: string
  category: string
  instructorId: string
  level: string
  isFree: boolean
  price: number
  /** ISO currency code for this course */
  currency: string
  allowLessonPurchase: boolean
  status: string
  featured: boolean
  certificateEnabled: boolean
  forceLessonOrder: boolean
  forceQuizPassing: boolean
  courseLanguageCodes: string[]
}

const initialForm: FormData = {
  title: "",
  titleAr: "",
  description: "",
  thumbnail: "",
  brochureUrl: "",
  category: "",
  instructorId: "",
  level: "beginner",
  isFree: false,
  price: 0,
  currency: "",
  allowLessonPurchase: false,
  status: "draft",
  featured: false,
  certificateEnabled: false,
  forceLessonOrder: false,
  forceQuizPassing: false,
  courseLanguageCodes: ["ar"],
}

interface InstructorOption {
  id: string
  name: string
  email?: string
  avatar?: string
  role?: string
}

export default function NewCoursePage() {
  const router = useRouter()
  const { showToast, user } = useStore()
  const { t, tx, locale } = useAdminI18n()
  const STEPS = useMemo(
    () => [
      { id: 1, title: t("courseForm.basicInfo"), icon: BookOpen },
      { id: 2, title: t("courseForm.courseDetails"), icon: Layers },
      { id: 3, title: t("courseForm.pricing"), icon: DollarSign },
      { id: 4, title: t("courseForm.settings"), icon: Settings },
    ],
    [t]
  )
  const { currency: platformCurrency, getCurrencySymbol, currencyLocale, isManaraTenant } =
    usePlatformCurrency()
  const currencyUserEditedRef = useRef(false)
  const [manaraHost, setManaraHost] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [form, setForm] = useState<FormData>(initialForm)
  const isManara = isManaraTenant || manaraHost
  const courseCurrencyOptions = useMemo(
    () => getCourseCurrencySelectOptions(currencyLocale, isManara),
    [currencyLocale, isManara]
  )
  const activeCourseCurrency = (
    form.currency ||
    platformCurrency ||
    (isManara ? "USD" : "EGP")
  )
    .trim()
    .toUpperCase()
  const activeCourseCurrencyLabel = getCurrencySymbol(activeCourseCurrency)
  const [saving, setSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [createdCourseId, setCreatedCourseId] = useState<string | null>(null)
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})
  const [courseCategoryTree, setCourseCategoryTree] = useState<CourseCategoryTreeItem[]>([])
  const [instructors, setInstructors] = useState<InstructorOption[]>([])
  const [instructorSearch, setInstructorSearch] = useState("")
  const [loadingInstructors, setLoadingInstructors] = useState(false)
  const [brochureUploading, setBrochureUploading] = useState(false)
  const [brochureUploadError, setBrochureUploadError] = useState("")
  const themeCtx = useThemeConfigOptional()
  const brochureEnabled = themeCtx?.isFeatureEnabled("brochure") ?? false
  const isCourseFieldEnabled = (key: Parameters<NonNullable<typeof themeCtx>["isCourseFieldEnabled"]>[0]) =>
    themeCtx?.isCourseFieldEnabled(key) ?? false
  const courseLevels = useCourseLevels(isCourseFieldEnabled("level"))
  const [extraForm, setExtraForm] = useState<CourseExtraFormState>(defaultCourseExtraFormState)
  const [embryobloomHost, setEmbryobloomHost] = useState(false)
  const isEmbryobloomTenant = embryobloomHost || isEmbryobloomAcademyConfig(themeCtx?.config)

  const isAdmin = user?.role === "admin" || user?.role === "ADMIN"
  const [instructorsEnabled, setInstructorsEnabled] = useState(true)

  useEffect(() => {
    if (typeof window === "undefined") return
    setEmbryobloomHost(isEmbryobloomAcademyHostname(window.location.hostname))
    setManaraHost(isManaraInstituteTenantHost(window.location.hostname))
  }, [])

  useEffect(() => {
    api.getInstructorsStatus().then((r) => {
      if (r.success && r.data) setInstructorsEnabled(r.data.enabled === true)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.request("/settings/categories?service=platform")
        if (res.success) {
          const data = res.data as any
          const items = Array.isArray(data) ? data : data?.data || []
          const tree = normalizeCategoryApiResponse(items)
          setCourseCategoryTree(tree ?? [])
        }
      } catch {}
    }
    fetchCategories()
  }, [])

  useEffect(() => {
    if (currencyUserEditedRef.current) return
    setForm((prev) =>
      prev.currency
        ? prev
        : { ...prev, currency: platformCurrency || (isManara ? "USD" : "EGP") }
    )
  }, [platformCurrency, isManara])

  useEffect(() => {
    if (!isAdmin) {
      if (user?.id) updateForm({ instructorId: user.id })
      return
    }
    if (!instructorsEnabled && user?.id) {
      updateForm({ instructorId: user.id })
      setInstructors([{ id: user.id, name: user.name || "Admin", email: user.email, avatar: user.avatar, role: "ADMIN" }])
      setLoadingInstructors(false)
      return
    }
    setLoadingInstructors(true)
    const fetchInstructors = async () => {
      try {
        const [instRes, teachRes] = await Promise.all([
          api.request("/admin/instructors"),
          api.request("/admin/users?role=TEACHER&limit=100"),
        ])
        const list: InstructorOption[] = []
        if (instRes.success) {
          const data = instRes.data as any
          const items = Array.isArray(data) ? data : data?.data || data?.instructors || []
          items.forEach((u: any) => {
            list.push({ id: u.id, name: u.name, email: u.email, avatar: u.avatar, role: u.role || "INSTRUCTOR" })
          })
        }
        if (teachRes.success) {
          const data = teachRes.data as any
          const items = Array.isArray(data) ? data : data?.data || data?.users || []
          items.forEach((u: any) => {
            if (!list.find((i) => i.id === u.id)) {
              list.push({ id: u.id, name: u.name, email: u.email, avatar: u.avatar, role: u.role || "TEACHER" })
            }
          })
        }
        setInstructors(list)
        if (list.length > 0 && !form.instructorId) {
          updateForm({ instructorId: list[0].id })
        }
      } catch {
        // fallback: use admin as instructor
      } finally {
        setLoadingInstructors(false)
      }
    }
    fetchInstructors()
  }, [isAdmin, instructorsEnabled, user?.id])

  const updateForm = (updates: Partial<FormData>) => {
    setForm((prev) => ({ ...prev, ...updates }))
    const keys = Object.keys(updates) as (keyof FormData)[]
    setErrors((prev) => {
      const next = { ...prev }
      keys.forEach((k) => delete next[k])
      return next
    })
  }

  const validateStep = (step: number): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {}

    if (step === 1) {
      if (!form.title.trim() && !form.titleAr.trim())
        newErrors.title = t("courseForm.titleRequired")
    }
    if (step === 2) {
      if (courseCategoryTree.length > 0 && !form.category)
        newErrors.category = t("courseForm.categoryRequired")
    }
    if (step === 3) {
      if (!form.isFree && (isNaN(form.price) || form.price < 0))
        newErrors.price = t("courseForm.priceInvalid")
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((s) => Math.min(s + 1, 4))
    }
  }

  const prevStep = () => setCurrentStep((s) => Math.max(s - 1, 1))

  const handleSave = async () => {
    if (!validateStep(currentStep)) return
    setSaving(true)

    try {
      const body: Record<string, unknown> = {
        title: form.title.trim() || form.titleAr.trim(),
        titleAr: form.titleAr.trim() || form.title.trim(),
        description: form.description.trim(),
        thumbnail: form.thumbnail,
        brochureUrl: form.brochureUrl.trim(),
        category: form.category,
        price: form.isFree ? 0 : form.price,
        currency: (form.currency || platformCurrency || "USD").trim().toUpperCase(),
        status: form.status,
        featured: form.featured,
        ...buildCourseExtraPayload(extraForm, isCourseFieldEnabled),
      }

      if (isEmbryobloomTenant) {
        body.language = serializeCourseLanguageCodes(form.courseLanguageCodes)
      }

      if (isAdmin && form.instructorId) {
        body.instructorId = form.instructorId
      }

      const endpoint = isAdmin ? "/admin/courses" : "/courses"
      const res = await api.request(endpoint, { method: "POST", body })
      if (res.success && res.data) {
        const courseId = (res.data as any).id || (res.data as any).course?.id
        setCreatedCourseId(courseId)
        setShowSuccess(true)
      } else {
        showToast(res.message || t("courseForm.createFailed"), "error")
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
      updateForm({ brochureUrl: uploadedUrl })
      showToast(t("courseForm.brochureUploaded"), "success")
    } catch {
      const msg = t("courseForm.brochureUploadFailed")
      setBrochureUploadError(msg)
      showToast(msg, "error")
    } finally {
      setBrochureUploading(false)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-slate-900">{t("courseForm.basicInfo")}</h2>
              <p className="text-sm text-slate-500">{t("courseForm.basicInfoDesc")}</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                  {t("courseForm.titleAr")}
                </label>
                <Input
                  value={form.titleAr}
                  onChange={(e) => updateForm({ titleAr: e.target.value })}
                  placeholder={t("courseForm.titleArPlaceholder")}
                  className={`rounded-xl h-11 ${errors.title ? "border-red-300" : ""}`}
                />
                {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                  {t("courseForm.titleEn")}
                </label>
                <Input
                  value={form.title}
                  onChange={(e) => updateForm({ title: e.target.value })}
                  placeholder="e.g. Python Programming Basics"
                  className="rounded-xl h-11"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                  {t("courseForm.description")}
                </label>
                <Textarea
                  value={form.description}
                  onChange={(e) => updateForm({ description: e.target.value })}
                  placeholder={t("courseForm.descriptionPlaceholder")}
                  className="rounded-xl min-h-[120px] resize-none"
                />
              </div>

              <MediaUploader
                value={form.thumbnail}
                onChange={(url) => updateForm({ thumbnail: url })}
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
                  onChange={(e) => updateForm({ brochureUrl: e.target.value })}
                  placeholder={tx("https://.../brochure.pdf أو /uploads/...", "https://.../brochure.pdf or /uploads/...")}
                  className="rounded-xl h-11"
                  dir="ltr"
                />
              </div>
              )}
              {brochureEnabled && isEmbryobloomTenant && (
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                    {t("courseForm.brochureUpload")}
                  </label>
                  <div className="flex items-center gap-2">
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
                  </div>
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
          </motion.div>
        )

      case 2:
        return (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-slate-900">{t("courseForm.courseDetails")}</h2>
              <p className="text-sm text-slate-500">{t("courseForm.courseDetailsDesc")}</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-2">
                  {t("courseForm.category")}
                </label>
                <CourseCategoryPicker
                  categories={courseCategoryTree}
                  value={form.category}
                  onChange={(slug) => updateForm({ category: slug })}
                  error={errors.category}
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
                            updateForm({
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

              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-2">
                  {t("courseForm.instructor")}
                </label>
                {isAdmin && !instructorsEnabled ? (
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-700">
                    {t("courseForm.instructorsDisabled")}
                  </div>
                ) : isAdmin && instructors.length > 0 ? (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        value={instructorSearch}
                        onChange={(e) => setInstructorSearch(e.target.value)}
                        placeholder={t("courseForm.searchInstructor")}
                        className="rounded-xl h-10 ps-9"
                      />
                    </div>
                    <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                      {instructors
                        .filter(
                          (i) =>
                            !instructorSearch ||
                            i.name.toLowerCase().includes(instructorSearch.toLowerCase()) ||
                            (i.email && i.email.toLowerCase().includes(instructorSearch.toLowerCase()))
                        )
                        .map((inst) => (
                          <button
                            key={inst.id}
                            type="button"
                            onClick={() => {
                              updateForm({ instructorId: inst.id })
                              setInstructorSearch("")
                            }}
                            className={`w-full flex items-center gap-3 p-3 text-start transition-all hover:bg-slate-50 ${
                              form.instructorId === inst.id ? "bg-blue-50 border-s-4 border-blue-500" : ""
                            }`}
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 shrink-0">
                              {inst.avatar ? (
                                <img src={resolveImageUrl(inst.avatar)} alt="" className="w-9 h-9 rounded-full object-cover" />
                              ) : (
                                <User className="w-4 h-4" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">{inst.name}</p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {inst.email} · {inst.role === "TEACHER" ? t("courseForm.roleTeacher") : t("courseForm.roleInstructor")}
                              </p>
                            </div>
                            {form.instructorId === inst.id && (
                              <Check className="w-4 h-4 text-blue-600 shrink-0" />
                            )}
                          </button>
                        ))}
                      {instructors.filter(
                        (i) =>
                          !instructorSearch ||
                          i.name.toLowerCase().includes(instructorSearch.toLowerCase()) ||
                          (i.email && i.email.toLowerCase().includes(instructorSearch.toLowerCase()))
                      ).length === 0 && (
                        <p className="text-sm text-slate-400 text-center py-4">{t("courseForm.noResults")}</p>
                      )}
                    </div>
                  </div>
                ) : isAdmin && loadingInstructors ? (
                  <div className="flex items-center gap-2 text-sm text-slate-400 py-3">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t("courseForm.loadingInstructors")}
                  </div>
                ) : isAdmin ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-700">
                    {t("courseForm.noInstructors")}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-700">
                    {t("courseForm.autoInstructor")}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )

      case 3:
        return (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-slate-900">{t("courseForm.pricing")}</h2>
              <p className="text-sm text-slate-500">{t("courseForm.pricingDesc")}</p>
            </div>

            <div className="space-y-5">
              {/* Free Toggle */}
              <div className="flex items-center justify-between p-5 rounded-xl bg-gradient-to-l from-emerald-50 to-white border-2 border-emerald-200/60">
                <div>
                  <p className="text-sm font-bold text-slate-900">{t('courseForm.freeCourse')}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{t("courseForm.freeCourseDesc")}</p>
                </div>
                <Switch
                  checked={form.isFree}
                  onCheckedChange={(v) => updateForm({ isFree: v, price: v ? 0 : form.price })}
                  className="data-[state=checked]:bg-emerald-500"
                />
              </div>

              {!form.isFree && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4"
                >
                  <div>
                    <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                      {t("courseForm.courseCurrency")}
                    </label>
                    <select
                      value={form.currency || platformCurrency || "USD"}
                      onChange={(e) => {
                        currencyUserEditedRef.current = true
                        updateForm({ currency: e.target.value })
                      }}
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
                      <span className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">
                        {activeCourseCurrencyLabel}
                      </span>
                      <Input
                        type="number"
                        min={0}
                        step={0.01}
                        value={form.price}
                        onChange={(e) => updateForm({ price: Number(e.target.value) })}
                        className={`rounded-xl h-12 ps-14 text-lg font-bold ${
                          errors.price ? "border-red-300" : ""
                        }`}
                        dir="ltr"
                      />
                    </div>
                    {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/60">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{t("courseForm.allowLessonPurchase")}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {t("courseForm.allowLessonPurchaseDesc")}
                      </p>
                    </div>
                    <Switch
                      checked={form.allowLessonPurchase}
                      onCheckedChange={(v) => updateForm({ allowLessonPurchase: v })}
                      className="data-[state=checked]:bg-blue-500"
                    />
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        )

      case 4:
        return (
          <motion.div
            key="step4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-slate-900">{t("courseForm.settings")}</h2>
              <p className="text-sm text-slate-500">{t("courseForm.settingsDesc")}</p>
            </div>

            <div className="space-y-4">
              {/* Status */}
              <div>
                <label className="text-sm font-semibold text-slate-800 block mb-2">
                  {t("courseForm.courseStatus")}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      value: "draft",
                      label: t("courseForm.statusDraft"),
                      desc: t("courseForm.statusDraftDesc"),
                      color: "slate",
                    },
                    {
                      value: "published",
                      label: t("courseForm.statusPublished"),
                      desc: t("courseForm.statusPublishedDesc"),
                      color: "emerald",
                    },
                    {
                      value: "upcoming",
                      label: t("courseForm.statusUpcoming"),
                      desc: t("courseForm.statusUpcomingDesc"),
                      color: "cyan",
                    },
                  ].map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => updateForm({ status: s.value })}
                      className={`p-4 rounded-xl border-2 text-start transition-all ${
                        form.status === s.value
                          ? s.color === "emerald"
                            ? "border-emerald-500 bg-emerald-50"
                            : s.color === "cyan"
                              ? "border-cyan-500 bg-cyan-50"
                            : "border-blue-500 bg-blue-50"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-900">{s.label}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{s.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Settings Toggles */}
              <div className="space-y-3">
                {[
                  {
                    key: "featured" as const,
                    label: t("courseForm.featuredCourse"),
                    desc: t("courseForm.featuredCourseDesc"),
                    checked: form.featured,
                  },
                  {
                    key: "certificateEnabled" as const,
                    label: t("courseForm.certificate"),
                    desc: t("courseForm.certificateDesc"),
                    checked: form.certificateEnabled,
                  },
                  {
                    key: "forceLessonOrder" as const,
                    label: t("courseForm.forceOrder"),
                    desc: t("courseForm.forceOrderDesc"),
                    checked: form.forceLessonOrder,
                  },
                  {
                    key: "forceQuizPassing" as const,
                    label: t("courseForm.forceQuiz"),
                    desc: t("courseForm.forceQuizDesc"),
                    checked: form.forceQuizPassing,
                  },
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
                      onCheckedChange={(v) => updateForm({ [item.key]: v } as any)}
                      className="data-[state=checked]:bg-blue-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )

      default:
        return null
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Back Link */}
      <Link
        href="/admin/courses"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        {t("courseForm.backToCourses")}
      </Link>

      {/* Step Indicator */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between">
          {STEPS.map((step, idx) => (
            <React.Fragment key={step.id}>
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
                    currentStep > step.id
                      ? "bg-emerald-500 text-white"
                      : currentStep === step.id
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                        : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {currentStep > step.id ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <step.icon className="w-5 h-5" />
                  )}
                </div>
                <div className="hidden sm:block">
                  <p
                    className={`text-xs font-bold ${
                      currentStep >= step.id ? "text-slate-900" : "text-slate-400"
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="text-[10px] text-slate-400">{t("courseForm.step")} {step.id}</p>
                </div>
              </div>
              {idx < STEPS.length - 1 && (
                <div className="flex-1 mx-3">
                  <div
                    className={`h-0.5 rounded-full transition-all ${
                      currentStep > step.id ? "bg-emerald-400" : "bg-slate-200"
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 sm:p-8 mb-6">
        <AnimatePresence mode="wait">{renderStepContent()}</AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={prevStep}
          disabled={currentStep === 1}
          className="gap-2 rounded-xl h-11"
        >
          <ArrowRight className="w-4 h-4" />
          {t("courseForm.previous")}
        </Button>

        {currentStep < 4 ? (
          <Button
            onClick={nextStep}
            className="gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white h-11 px-6"
          >
            {t("courseForm.next")}
            <ArrowLeft className="w-4 h-4" />
          </Button>
        ) : (
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white h-11 px-8"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Check className="w-4 h-4" />
                {t("courseForm.createCourse")}
              </>
            )}
          </Button>
        )}
      </div>

      {/* Success Modal */}
      <AnimatePresence>
        {showSuccess && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 text-center"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 mx-auto mb-5">
                <Sparkles className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">{t("courseForm.createSuccess")}</h3>
              <p className="text-sm text-slate-500 mt-2">
                {t("courseForm.createSuccessDesc")}
              </p>
              <div className="flex flex-col gap-3 mt-6">
                {createdCourseId && (
                  <Link href={`/admin/courses/${createdCourseId}/content`}>
                    <Button className="w-full gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white h-11">
                      <Plus className="w-4 h-4" />
                      {t("courseForm.addContentNow")}
                    </Button>
                  </Link>
                )}
                <Link href="/admin/courses">
                  <Button variant="outline" className="w-full rounded-xl h-11">
                    {t("courseForm.backToCourses")}
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
