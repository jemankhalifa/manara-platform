"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { m } from "framer-motion"
import { Download, Loader2, MessageCircle, ShieldCheck, Sparkles } from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/hooks/use-theme-config"
import { toSameOriginUploadSrc } from "@/lib/utils"

function resolveBrochureHref(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  return toSameOriginUploadSrc(trimmed) || trimmed
}

function triggerDownload(url: string) {
  if (typeof window === "undefined") return
  const a = document.createElement("a")
  a.href = url
  a.target = "_blank"
  a.rel = "noopener noreferrer"
  a.download = ""
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function normalizeWhatsappForWaLink(raw: string, defaultCountryCode = "20"): string {
  const digits = String(raw || "").replace(/\D/g, "")
  if (!digits) return ""
  // Already in international style (e.g. 2010..., 9715..., etc.)
  if (!digits.startsWith("0")) return digits
  // Local style (e.g. 010...): convert to E.164 without plus for wa.me.
  return `${defaultCountryCode}${digits.replace(/^0+/, "")}`
}

export default function BrochurePage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const searchParams = useSearchParams()
  const { showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent as Record<string, unknown> | undefined
  const brochureEnabled = themeCtx?.isFeatureEnabled("brochure") ?? false

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!brochureEnabled) {
      router.replace("/")
    }
  }, [themeCtx, themeCtx?.loading, brochureEnabled, router])

  const courseId = (searchParams?.get("courseId") || "").trim()
  const courseSlug = (searchParams?.get("courseSlug") || "").trim()
  const courseTitleFromQuery = (searchParams?.get("courseTitle") || "").trim()
  const brochureFromQuery = (searchParams?.get("brochureUrl") || "").trim()
  const courseLookup = courseId || courseSlug

  const [courseData, setCourseData] = useState<Record<string, unknown> | null>(null)
  useEffect(() => {
    let active = true
    if (!courseLookup) {
      setCourseData(null)
      return
    }
    api.getCourse(courseLookup).then((res) => {
      if (!active) return
      if (res?.success && res.data && typeof res.data === "object") {
        setCourseData(res.data as Record<string, unknown>)
      } else {
        setCourseData(null)
      }
    }).catch(() => {
      if (active) setCourseData(null)
    })
    return () => {
      active = false
    }
  }, [courseLookup])

  const resolvedCourse = (courseData || {}) as Record<string, unknown>
  const resolvedBrochureUrl = useMemo(() => {
    const fromApi = typeof resolvedCourse.brochureUrl === "string" ? resolvedCourse.brochureUrl : ""
    const fromTenant =
      typeof sc?.courses_brochure_pdf_url === "string" ? sc.courses_brochure_pdf_url : ""
    return resolveBrochureHref(fromApi || brochureFromQuery || fromTenant)
  }, [resolvedCourse.brochureUrl, brochureFromQuery, sc?.courses_brochure_pdf_url])

  const resolvedCourseTitle = useMemo(() => {
    if (courseTitleFromQuery) return courseTitleFromQuery
    const titleAr = typeof resolvedCourse.titleAr === "string" ? resolvedCourse.titleAr : ""
    const title = typeof resolvedCourse.title === "string" ? resolvedCourse.title : ""
    return isAr ? titleAr || title : title || titleAr
  }, [courseTitleFromQuery, resolvedCourse.title, resolvedCourse.titleAr, isAr])

  const [form, setForm] = useState({ name: "", email: "", whatsapp: "" })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const whatsappRaw = normalizeWhatsappForWaLink(String(themeCtx?.config?.whatsapp || ""))
  const whatsappHref = whatsappRaw
    ? `https://wa.me/${whatsappRaw}?text=${encodeURIComponent(isAr ? "أرغب في معرفة المزيد عن برامج EmbryoBloom" : "I would like to learn more about EmbryoBloom programs")}`
    : "https://wa.me/"

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.whatsapp.trim()) {
      showToast(isAr ? "يرجى تعبئة جميع الحقول المطلوبة" : "Please complete all required fields", "error")
      return
    }

    let pendingDownloadWindow: Window | null = null
    if (resolvedBrochureUrl && typeof window !== "undefined") {
      // Mobile browsers may block downloads opened after async awaits.
      pendingDownloadWindow = window.open("", "_blank")
    }

    setSubmitting(true)
    try {
      const res = await api.submitBrochureLead({
        name: form.name.trim(),
        email: form.email.trim(),
        whatsapp: form.whatsapp.trim(),
        courseId: courseId || undefined,
        courseSlug: courseSlug || undefined,
        courseTitle: resolvedCourseTitle || undefined,
        source: "brochure_page",
      })
      if (!res?.success) {
        showToast(isAr ? "تعذر إرسال البيانات" : "Failed to submit form", "error")
        return
      }

      setSubmitted(true)
      if (resolvedBrochureUrl) {
        if (pendingDownloadWindow && !pendingDownloadWindow.closed) {
          pendingDownloadWindow.location.href = resolvedBrochureUrl
        } else {
          triggerDownload(resolvedBrochureUrl)
        }
      }
      showToast(
        isAr ? "تم استلام بياناتك، التحميل جاهز" : "Your details were received, brochure is ready",
        "success"
      )
    } catch {
      if (pendingDownloadWindow && !pendingDownloadWindow.closed) {
        pendingDownloadWindow.close()
      }
      showToast(isAr ? "تعذر إرسال البيانات" : "Failed to submit form", "error")
    } finally {
      setSubmitting(false)
    }
  }

  if (!themeCtx || themeCtx.loading || !brochureEnabled) return null

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar />
      <main className="py-12">
        <section className="container mx-auto px-4">
          <m.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#7C3AED]">
              <Sparkles className="h-3.5 w-3.5" />
              {isAr ? "دليل EmbryoBloom" : "EmbryoBloom Brochure"}
            </div>
            <h1 className="mt-4 text-3xl font-bold text-[#0F172A] sm:text-4xl">
              {isAr ? "حمّل البروشور الكامل وابدأ خطوتك القادمة" : "Download the full brochure and plan your next step"}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-[#64748B] sm:text-base">
              {resolvedCourseTitle
                ? (isAr ? `محتوى مخصص لبرنامج: ${resolvedCourseTitle}` : `Course-focused brochure: ${resolvedCourseTitle}`)
                : (isAr ? "تعرف على محتوى البرامج، الخطة التدريبية، ومتطلبات التسجيل." : "Explore program content, training structure, and enrollment details.")}
            </p>
          </m.div>

          <m.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.1 }} className="mx-auto mt-10 grid max-w-5xl gap-6 lg:grid-cols-3">
            <div className="rounded-3xl border border-[#E2E8F0]/80 bg-white p-6 lg:col-span-2">
              {!submitted ? (
                <>
                  <h2 className="text-xl font-bold text-[#0F172A]">{isAr ? "نموذج التحميل" : "Download Form"}</h2>
                  <p className="mt-1 text-sm text-[#64748B]">
                    {isAr ? "املأ البيانات أولًا لتحميل البروشور." : "Complete the form first to unlock your brochure."}
                  </p>
                  <form className="mt-5 space-y-4" onSubmit={onSubmit}>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))}
                      placeholder={isAr ? "الاسم الكامل*" : "Full name*"}
                      className="h-11 rounded-xl"
                    />
                    <Input
                      value={form.email}
                      onChange={(e) => setForm((v) => ({ ...v, email: e.target.value }))}
                      placeholder={isAr ? "البريد الإلكتروني*" : "Email address*"}
                      type="email"
                      dir="ltr"
                      className="h-11 rounded-xl"
                    />
                    <Input
                      value={form.whatsapp}
                      onChange={(e) => setForm((v) => ({ ...v, whatsapp: e.target.value }))}
                      placeholder={isAr ? "رقم واتساب*" : "WhatsApp number*"}
                      dir="ltr"
                      className="h-11 rounded-xl"
                    />
                    <Button type="submit" disabled={submitting} className="h-11 w-full rounded-xl bg-medex-red font-semibold text-white hover:bg-medex-red-dark">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="me-2 h-4 w-4" />}
                      {isAr ? "تحميل البروشور الآن" : "Download Brochure Now"}
                    </Button>
                  </form>
                </>
              ) : (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <h3 className="text-lg font-bold text-emerald-800">
                    {isAr ? "البروشور جاهز" : "Your brochure is ready"}
                  </h3>
                  <p className="mt-1 text-sm text-emerald-700">
                    {isAr ? "تم حفظ بياناتك بنجاح. يمكنك التحميل أو التواصل معنا عبر واتساب." : "Your details are saved. You can download now or contact us via WhatsApp."}
                  </p>
                  {!resolvedBrochureUrl && (
                    <p className="mt-2 text-xs font-medium text-amber-700">
                      {isAr
                        ? "لم يتم تعيين ملف بروشور بعد من لوحة الإدارة."
                        : "No brochure PDF is configured yet from admin settings."}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-3">
                    {resolvedBrochureUrl ? (
                      <Button asChild className="h-10 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700">
                        <a href={resolvedBrochureUrl} target="_blank" rel="noopener noreferrer" download>
                          <Download className="me-2 h-4 w-4" />
                          {isAr ? "تحميل الآن" : "Download now"}
                        </a>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled
                        className="h-10 rounded-xl bg-emerald-300 text-white cursor-not-allowed"
                      >
                        <Download className="me-2 h-4 w-4" />
                        {isAr ? "تحميل الآن" : "Download now"}
                      </Button>
                    )}
                    <Button asChild variant="outline" className="h-10 rounded-xl">
                      <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="me-2 h-4 w-4" />
                        {isAr ? "تواصل عبر واتساب" : "Chat on WhatsApp"}
                      </a>
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl border border-[#E2E8F0]/80 bg-white p-5">
                <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                  {isAr ? "ماذا ستجد بالداخل" : "What's inside"}
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[#334155]">
                  <li>{isAr ? "تفاصيل كل مستوى تدريبي" : "Training levels breakdown"}</li>
                  <li>{isAr ? "الخطة الزمنية ومخرجات التعلم" : "Timeline and learning outcomes"}</li>
                  <li>{isAr ? "المهارات العملية المكتسبة" : "Hands-on skills you'll gain"}</li>
                </ul>
              </div>
              <div className="rounded-3xl border border-[#E2E8F0]/80 bg-white p-5">
                <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                  {isAr ? "الثقة والجودة" : "Trust & quality"}
                </h3>
                <p className="mt-3 text-sm text-[#334155]">
                  {isAr ? "محتوى أكاديمي احترافي بإشراف متخصصين في مجال IVF." : "Professionally designed academic content supervised by IVF specialists."}
                </p>
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs text-[#475569]">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  {isAr ? "البيانات محفوظة وآمنة" : "Your information is securely stored"}
                </div>
              </div>
            </div>
          </m.div>

          <div className="mx-auto mt-10 max-w-4xl rounded-3xl bg-medex-dark px-6 py-8 text-center text-white">
            <p className="text-lg font-bold">{isAr ? "جاهز تبدأ رحلتك في علم الأجنة؟" : "Ready to start your embryology journey?"}</p>
            <Button asChild className="mt-4 h-11 rounded-xl bg-medex-red px-6 font-semibold text-white hover:bg-medex-red-dark">
              <Link href="/courses">{isAr ? "استعرض البرامج" : "Explore Programs"}</Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

