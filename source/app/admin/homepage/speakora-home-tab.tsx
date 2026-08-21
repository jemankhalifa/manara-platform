"use client"

import React, { useCallback, useEffect, useState } from "react"
import { ChevronDown, ChevronUp, Loader2, Plus, Save, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useStore } from "@/lib/store"
import { useI18n } from "@/lib/i18n"
import api from "@/lib/api"
import { requestTenantThemeRefresh } from "@/lib/platform-config"
import { resolveImageUrl } from "@/lib/utils"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import type { SpeakoraCourseCardConfig, SpeakoraValueProp, SpeakoraWhyIcon } from "@/lib/speakora"

const INPUT_CLS =
  "w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm focus:border-[#28A745] focus:outline-none focus:ring-2 focus:ring-[#28A745]/20"

const ICON_OPTIONS = [
  "graduation-cap",
  "users",
  "calendar",
  "shield",
  "medal",
  "award",
  "crown",
  "file-text",
  "globe",
  "headphones",
  "book-open",
  "pen-line",
  "briefcase",
]

type CourseOption = { id: string; title: string; titleAr?: string }

type SpeakoraForm = {
  value_props: SpeakoraValueProp[]
  why_icons: SpeakoraWhyIcon[]
  course_cards: SpeakoraCourseCardConfig[]
  homepage_course_order: string[]
  credentials: { label_ar: string; label_en: string }[]
  social_proof: { rating_text_ar?: string; rating_text_en?: string; avatar_urls?: string[] }
  speakora_cambridge_logo_url: string
  speakora_about_image_url: string
  speakora_cta_image_url: string
  hero_image: string
  about_cta_highlight_ar: string
  about_cta_highlight_en: string
  speakora_about_cta_ar: string
  speakora_about_cta_en: string
  cta_whatsapp_number: string
}

const emptyValueProp = (): SpeakoraValueProp => ({
  icon: "graduation-cap",
  title_ar: "",
  title_en: "",
  desc_ar: "",
  desc_en: "",
})

const emptyWhy = (): SpeakoraWhyIcon => ({
  icon: "medal",
  label_ar: "",
  label_en: "",
  desc_ar: "",
  desc_en: "",
})

const emptyCourseCard = (): SpeakoraCourseCardConfig => ({
  icon: "book-open",
  color: "#042C24",
  title_ar: "",
  title_en: "",
  bullets_ar: [""],
  level_ar: "",
  order: 0,
})

export function SpeakoraHomeTab() {
  const { showToast } = useStore()
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const aboutHighlightEnabled = themeCtx?.isFeatureEnabled("about_cta_highlight") === true
  const ctaWhatsappEnabled = themeCtx?.isFeatureEnabled("cta_whatsapp_link") === true
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [courses, setCourses] = useState<CourseOption[]>([])
  const [form, setForm] = useState<SpeakoraForm>({
    value_props: [emptyValueProp()],
    why_icons: [emptyWhy()],
    course_cards: [emptyCourseCard()],
    homepage_course_order: [],
    credentials: [{ label_ar: "", label_en: "" }],
    social_proof: { rating_text_ar: "", rating_text_en: "", avatar_urls: [] },
    speakora_cambridge_logo_url: "",
    speakora_about_image_url: "",
    speakora_cta_image_url: "",
    hero_image: "",
    about_cta_highlight_ar: "",
    about_cta_highlight_en: "",
    speakora_about_cta_ar: "",
    speakora_about_cta_en: "",
    cta_whatsapp_number: "",
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [sp, cr] = await Promise.all([
        api.getAdminHomeSpeakora(),
        api.getAdminCourses({ status: "PUBLISHED" }),
      ])
      const data = (sp as { data?: SpeakoraForm })?.data ?? sp
      if (data && typeof data === "object") {
        setForm({
          value_props: Array.isArray((data as SpeakoraForm).value_props) && (data as SpeakoraForm).value_props.length
            ? (data as SpeakoraForm).value_props
            : [emptyValueProp()],
          why_icons: Array.isArray((data as SpeakoraForm).why_icons) && (data as SpeakoraForm).why_icons.length
            ? (data as SpeakoraForm).why_icons
            : [emptyWhy()],
          course_cards: Array.isArray((data as SpeakoraForm).course_cards) && (data as SpeakoraForm).course_cards.length
            ? (data as SpeakoraForm).course_cards.map((c, i) => ({
                ...c,
                bullets_ar: Array.isArray(c.bullets_ar) ? c.bullets_ar : [""],
                order: c.order ?? i,
              }))
            : [emptyCourseCard()],
          homepage_course_order: Array.isArray((data as SpeakoraForm).homepage_course_order)
            ? (data as SpeakoraForm).homepage_course_order.filter(Boolean)
            : [],
          credentials: Array.isArray((data as SpeakoraForm).credentials) && (data as SpeakoraForm).credentials.length
            ? (data as SpeakoraForm).credentials
            : [{ label_ar: "", label_en: "" }],
          social_proof: (data as SpeakoraForm).social_proof || {},
          speakora_cambridge_logo_url: String((data as SpeakoraForm).speakora_cambridge_logo_url || ""),
          speakora_about_image_url: String((data as SpeakoraForm).speakora_about_image_url || ""),
          speakora_cta_image_url: String((data as SpeakoraForm).speakora_cta_image_url || ""),
          hero_image: String((data as SpeakoraForm).hero_image || ""),
          about_cta_highlight_ar: String((data as SpeakoraForm).about_cta_highlight_ar || ""),
          about_cta_highlight_en: String((data as SpeakoraForm).about_cta_highlight_en || ""),
          speakora_about_cta_ar: String((data as SpeakoraForm).speakora_about_cta_ar || ""),
          speakora_about_cta_en: String((data as SpeakoraForm).speakora_about_cta_en || ""),
          cta_whatsapp_number: String((data as SpeakoraForm).cta_whatsapp_number || ""),
        })
      }
      const courseList =
        (cr as { data?: CourseOption[] })?.data ??
        (Array.isArray(cr) ? cr : [])
      setCourses(
        (Array.isArray(courseList) ? courseList : []).map((c: CourseOption & { title?: string }) => ({
          id: c.id,
          title: c.title || c.titleAr || "",
          titleAr: c.titleAr,
        })),
      )
    } catch {
      showToast(isAr ? "فشل تحميل إعدادات Speakora" : "Failed to load Speakora settings", "error")
    } finally {
      setLoading(false)
    }
  }, [isAr, showToast])

  useEffect(() => {
    void load()
  }, [load])

  const uploadImage = async (file: File): Promise<string | null> => {
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى اختيار صورة" : "Please select an image", "error")
      return null
    }
    const fd = new FormData()
    fd.append("file", file)
    try {
      const res = await api.uploadAdminFile(fd)
      const url = (res as { data?: { url?: string }; success?: boolean })?.data?.url
      if ((res as { success?: boolean })?.success && url) return url
    } catch {
      showToast(isAr ? "فشل رفع الصورة" : "Upload failed", "error")
      return null
    }
  }

  const courseLabel = (id: string) => {
    const c = courses.find((x) => x.id === id)
    return c?.titleAr || c?.title || id
  }

  const moveHomepageCourse = (idx: number, dir: -1 | 1) => {
    const next = [...form.homepage_course_order]
    const target = idx + dir
    if (target < 0 || target >= next.length) return
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setForm((f) => ({ ...f, homepage_course_order: next }))
  }

  const addHomepageCourse = (courseId: string) => {
    if (!courseId || form.homepage_course_order.includes(courseId)) return
    setForm((f) => ({
      ...f,
      homepage_course_order: [...f.homepage_course_order, courseId],
    }))
  }

  const removeHomepageCourse = (courseId: string) => {
    setForm((f) => ({
      ...f,
      homepage_course_order: f.homepage_course_order.filter((id) => id !== courseId),
    }))
  }

  const save = async () => {
    setSaving(true)
    try {
      const orderIds = form.homepage_course_order
      const styleByCourseId = new Map(
        form.course_cards.filter((c) => c.course_id).map((c) => [c.course_id!, c]),
      )
      const syncedCards = orderIds.map((courseId, i) => {
        const existing = styleByCourseId.get(courseId)
        return {
          ...(existing || emptyCourseCard()),
          course_id: courseId,
          order: i,
          bullets_ar: (existing?.bullets_ar || []).filter(Boolean),
          bullets_en: (existing?.bullets_en || []).filter(Boolean),
        }
      })
      const extraCards = form.course_cards
        .filter((c) => c.course_id && !orderIds.includes(c.course_id))
        .map((c, i) => ({
          ...c,
          order: orderIds.length + i,
          bullets_ar: (c.bullets_ar || []).filter(Boolean),
          bullets_en: (c.bullets_en || []).filter(Boolean),
        }))

      await api.updateAdminHomeSpeakora({
        ...form,
        homepage_course_order: orderIds,
        course_cards: [...syncedCards, ...extraCards],
      })
      requestTenantThemeRefresh()
      showToast(isAr ? "تم الحفظ" : "Saved", "success")
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
      </div>
    )
  }

  return (
    <div className="space-y-6 rounded-2xl border border-[#E2E8F0]/60 bg-white p-5">
      <p className="text-sm text-[#64748B]">
        {isAr
          ? "تخصيص الصفحة الرئيسية لـ Speakora — الصور، بطاقات الكورسات، والأقسام."
          : "Customize the Speakora homepage — images, course cards, and sections."}
      </p>

      <section className="space-y-3">
        <h3 className="font-semibold text-[#042C24]">{isAr ? "صور" : "Images"}</h3>
        {(
          [
            ["hero_image", isAr ? "صورة الهيرو" : "Hero image"],
            ["speakora_cambridge_logo_url", isAr ? "شعار كامبريدج" : "Cambridge logo"],
            ["speakora_about_image_url", isAr ? "صورة عن المدرسة" : "About image"],
            ["speakora_cta_image_url", isAr ? "صورة CTA" : "CTA image"],
          ] as const
        ).map(([key, label]) => (
          <div key={key} className="flex flex-wrap items-center gap-3">
            <label className="w-40 text-sm text-[#64748B]">{label}</label>
            <input
              className={INPUT_CLS + " flex-1 min-w-[200px]"}
              value={form[key]}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            />
            <label className="cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const url = await uploadImage(file)
                  if (url) setForm((f) => ({ ...f, [key]: url }))
                  e.target.value = ""
                }}
              />
              <Button type="button" variant="outline" size="sm" asChild>
                <span>
                  <Upload className="h-4 w-4" />
                </span>
              </Button>
            </label>
            {form[key] ? (
              <img src={resolveImageUrl(form[key], "")} alt="" className="h-12 w-12 rounded object-cover" />
            ) : null}
          </div>
        ))}
      </section>

      <section className="space-y-3 rounded-xl border border-[#E2E8F0] p-4">
        <h3 className="font-semibold text-[#042C24]">
          {isAr ? "قسم عن المدرسة — زر «تعرف على المزيد»" : "About section — Learn more button"}
        </h3>
        <p className="text-xs text-[#64748B]">
          {isAr
            ? "هذا القسم مخصص لـ Speakora (صفحة رئيسية مبرمجة) — لا يظهر في محرر القوالب العام."
            : "Speakora-only homepage section — not in the generic template editor."}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">
              {isAr ? "نص الزر (عربي)" : "Button text (Arabic)"}
            </label>
            <input
              className={INPUT_CLS}
              value={form.speakora_about_cta_ar}
              onChange={(e) => setForm((f) => ({ ...f, speakora_about_cta_ar: e.target.value }))}
              placeholder={isAr ? "تعرف على المزيد" : "Learn more"}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">
              {isAr ? "نص الزر (إنجليزي)" : "Button text (English)"}
            </label>
            <input
              className={INPUT_CLS}
              value={form.speakora_about_cta_en}
              onChange={(e) => setForm((f) => ({ ...f, speakora_about_cta_en: e.target.value }))}
              placeholder="Learn more"
              dir="ltr"
            />
          </div>
        </div>
        {aboutHighlightEnabled ? (
          <div className="grid gap-3 border-t border-[#E2E8F0] pt-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">
                {isAr ? "نص بجانب الزر (عربي)" : "Text beside button (Arabic)"}
              </label>
              <input
                className={INPUT_CLS}
                value={form.about_cta_highlight_ar}
                onChange={(e) => setForm((f) => ({ ...f, about_cta_highlight_ar: e.target.value }))}
                placeholder={isAr ? "15 سنة خبرة" : "15 years experience"}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">
                {isAr ? "نص بجانب الزر (إنجليزي)" : "Text beside button (English)"}
              </label>
              <input
                className={INPUT_CLS}
                value={form.about_cta_highlight_en}
                onChange={(e) => setForm((f) => ({ ...f, about_cta_highlight_en: e.target.value }))}
                placeholder="15 years experience"
                dir="ltr"
              />
            </div>
          </div>
        ) : (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {isAr
              ? "لإظهار نص بجانب الزر (مثل: 15 سنة خبرة)، فعّل الميزة من e.anmka.com → Super Admin → إدارة المستأجر → الأقسام والصفحات → الميزات → «نص بجانب زر تعرف على المزيد»."
              : "To show text beside the button, enable the feature in Super Admin → tenant manage → Sections → Features → About CTA highlight."}
          </p>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-[#E2E8F0] p-4">
        <h3 className="font-semibold text-[#042C24]">
          {isAr ? "زر «احجز الآن» — واتساب" : "Book now button — WhatsApp"}
        </h3>
        {ctaWhatsappEnabled ? (
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">
              {isAr ? "رقم واتساب أو رابط wa.me" : "WhatsApp number or wa.me link"}
            </label>
            <input
              className={INPUT_CLS}
              value={form.cta_whatsapp_number}
              onChange={(e) => setForm((f) => ({ ...f, cta_whatsapp_number: e.target.value }))}
              placeholder={isAr ? "01017436268" : "+201017436268"}
              dir="ltr"
            />
            <p className="mt-2 text-xs text-[#64748B]">
              {isAr
                ? "عند الحفظ، يفتح زر «احجز الآن» في أسفل الصفحة محادثة واتساب."
                : "When saved, the Book now button at the bottom opens WhatsApp."}
            </p>
          </div>
        ) : (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {isAr
              ? "لربط زر «احجز الآن» بواتساب، فعّل الميزة من e.anmka.com → Super Admin → إدارة المستأجر → الميزات → «ربط زر CTA بواتساب»."
              : "Enable CTA WhatsApp link in Super Admin → tenant manage → Features."}
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-[#042C24]">
          {isAr ? "ترتيب الكورسات في الصفحة الرئيسية" : "Homepage course order"}
        </h3>
        <p className="text-xs text-[#64748B]">
          {isAr
            ? "اختر الكورسات المنشورة ورتّبها كما تظهر في قسم الكورسات المتاحة."
            : "Choose published courses and set the order shown in Available Courses."}
        </p>
        {form.homepage_course_order.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E2E8F0] p-4 text-sm text-[#64748B]">
            {isAr ? "لم تُضف كورسات بعد — أضف كورساً من القائمة أدناه." : "No courses added yet — pick one below."}
          </p>
        ) : (
          <ul className="space-y-2">
            {form.homepage_course_order.map((courseId, idx) => (
              <li
                key={courseId}
                className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2"
              >
                <span className="w-6 text-center text-xs font-bold text-[#64748B]">{idx + 1}</span>
                <span className="flex-1 text-sm font-medium text-[#042C24]">{courseLabel(courseId)}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={idx === 0}
                  onClick={() => moveHomepageCourse(idx, -1)}
                  aria-label={isAr ? "تحريك لأعلى" : "Move up"}
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={idx === form.homepage_course_order.length - 1}
                  onClick={() => moveHomepageCourse(idx, 1)}
                  aria-label={isAr ? "تحريك لأسفل" : "Move down"}
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeHomepageCourse(courseId)}
                  aria-label={isAr ? "إزالة" : "Remove"}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <select
            className={INPUT_CLS + " max-w-md"}
            defaultValue=""
            onChange={(e) => {
              addHomepageCourse(e.target.value)
              e.target.value = ""
            }}
          >
            <option value="">{isAr ? "+ إضافة كورس للصفحة الرئيسية" : "+ Add course to homepage"}</option>
            {courses
              .filter((c) => !form.homepage_course_order.includes(c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titleAr || c.title}
                </option>
              ))}
          </select>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-[#042C24]">
          {isAr ? "تخصيص بطاقات الكورسات" : "Course card styling"}
        </h3>
        {form.course_cards.map((card, idx) => (
          <div key={idx} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-semibold">#{idx + 1}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={form.course_cards.length <= 1}
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    course_cards: f.course_cards.filter((_, i) => i !== idx),
                  }))
                }
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
            <select
              className={INPUT_CLS}
              value={card.course_id || ""}
              onChange={(e) =>
                setForm((f) => {
                  const next = [...f.course_cards]
                  next[idx] = { ...next[idx], course_id: e.target.value || undefined }
                  return { ...f, course_cards: next }
                })
              }
            >
              <option value="">{isAr ? "— بدون ربط كورس —" : "— No linked course —"}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titleAr || c.title}
                </option>
              ))}
            </select>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                className={INPUT_CLS}
                placeholder={isAr ? "العنوان (عربي)" : "Title AR"}
                value={card.title_ar || ""}
                onChange={(e) => {
                  const next = [...form.course_cards]
                  next[idx] = { ...next[idx], title_ar: e.target.value }
                  setForm((f) => ({ ...f, course_cards: next }))
                }}
              />
              <input
                className={INPUT_CLS}
                type="color"
                value={card.color || "#042C24"}
                onChange={(e) => {
                  const next = [...form.course_cards]
                  next[idx] = { ...next[idx], color: e.target.value }
                  setForm((f) => ({ ...f, course_cards: next }))
                }}
              />
            </div>
            <select
              className={INPUT_CLS}
              value={card.icon || "book-open"}
              onChange={(e) => {
                const next = [...form.course_cards]
                next[idx] = { ...next[idx], icon: e.target.value }
                setForm((f) => ({ ...f, course_cards: next }))
              }}
            >
              {ICON_OPTIONS.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
            <input
              className={INPUT_CLS}
              placeholder={isAr ? "المستوى" : "Level"}
              value={card.level_ar || ""}
              onChange={(e) => {
                const next = [...form.course_cards]
                next[idx] = { ...next[idx], level_ar: e.target.value }
                setForm((f) => ({ ...f, course_cards: next }))
              }}
            />
            {(card.bullets_ar || []).map((b, bi) => (
              <div key={bi} className="flex items-center gap-2">
                <input
                  className={INPUT_CLS + " flex-1"}
                  placeholder={`${isAr ? "نقطة" : "Bullet"} ${bi + 1}`}
                  value={b}
                  onChange={(e) => {
                    const next = [...form.course_cards]
                    const bullets = [...(next[idx].bullets_ar || [])]
                    bullets[bi] = e.target.value
                    next[idx] = { ...next[idx], bullets_ar: bullets }
                    setForm((f) => ({ ...f, course_cards: next }))
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    const next = [...form.course_cards]
                    const bullets = [...(next[idx].bullets_ar || [])]
                    bullets.splice(bi, 1)
                    next[idx] = { ...next[idx], bullets_ar: bullets }
                    setForm((f) => ({ ...f, course_cards: next }))
                  }}
                  aria-label={isAr ? "حذف النقطة" : "Remove bullet"}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const next = [...form.course_cards]
                next[idx] = {
                  ...next[idx],
                  bullets_ar: [...(next[idx].bullets_ar || []), ""],
                }
                setForm((f) => ({ ...f, course_cards: next }))
              }}
            >
              <Plus className="h-4 w-4" /> {isAr ? "نقطة" : "Bullet"}
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            setForm((f) => ({
              ...f,
              course_cards: [...f.course_cards, emptyCourseCard()],
            }))
          }
        >
          <Plus className="h-4 w-4" /> {isAr ? "بطاقة كورس" : "Course card"}
        </Button>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold text-[#042C24]">{isAr ? "شريط المميزات" : "Value props"}</h3>
        {form.value_props.map((vp, idx) => (
          <div key={idx} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
            <select
              className={INPUT_CLS}
              value={vp.icon}
              onChange={(e) => {
                const next = [...form.value_props]
                next[idx] = { ...next[idx], icon: e.target.value }
                setForm((f) => ({ ...f, value_props: next }))
              }}
            >
              {ICON_OPTIONS.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
            <input
              className={INPUT_CLS}
              value={vp.title_ar}
              placeholder={isAr ? "العنوان" : "Title"}
              onChange={(e) => {
                const next = [...form.value_props]
                next[idx] = { ...next[idx], title_ar: e.target.value }
                setForm((f) => ({ ...f, value_props: next }))
              }}
            />
            <input
              className={INPUT_CLS + " sm:col-span-2"}
              value={vp.desc_ar}
              placeholder={isAr ? "الوصف" : "Description"}
              onChange={(e) => {
                const next = [...form.value_props]
                next[idx] = { ...next[idx], desc_ar: e.target.value }
                setForm((f) => ({ ...f, value_props: next }))
              }}
            />
          </div>
        ))}
      </section>

      <Button onClick={() => void save()} disabled={saving} className="bg-[#28A745] hover:bg-[#218838]">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {isAr ? "حفظ" : "Save"}
      </Button>
    </div>
  )
}
