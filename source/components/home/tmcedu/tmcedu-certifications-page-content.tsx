"use client"

import { useState, FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import {
  Award,
  BookOpen,
  ExternalLink,
  Globe,
  Search,
  Shield,
  Trophy,
  ClipboardCheck,
  Link2,
  Hash,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { TMCEDU_COLORS } from "@/lib/tmcedu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function TmceduCertificationsPageContent() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const sc = themeCtx?.config?.siteContent
  const primary = themeCtx?.config?.theme?.primary_color || TMCEDU_COLORS.cyan

  const [certId, setCertId] = useState("")
  const [error, setError] = useState<string | null>(null)

  const platformName =
    branding.platformName || themeCtx?.config?.business_name || "TMC"

  const heroTitle = isAr
    ? sc?.certifications_page_hero_title || "شهادات TMC"
    : sc?.certifications_page_hero_title_en || "TMC Certifications"

  const heroSubtitle = isAr
    ? sc?.certifications_page_hero_subtitle ||
      "شهادات إتمام معتمدة لبرامجنا التعليمية — يمكن لأولياء الأمور وأصحاب العمل والجهات الرسمية التحقق منها فورًا عبر رقم الشهادة."
    : sc?.certifications_page_hero_subtitle_en ||
      "Accredited completion credentials for our learning programs — parents, employers, and institutions can verify them instantly using the certificate ID."

  const introText = isAr
    ? sc?.certifications_page_intro ||
      "نمنح طلابنا شهادات رسمية عند إتمام الدورات والمسارات التعليمية، وفق مناهج معتمدة دوليًا. كل شهادة تحمل رقمًا فريدًا يمكن التحقق منه في أي وقت."
    : sc?.certifications_page_intro_en ||
      "We issue official certificates when students complete courses and learning paths, aligned with internationally accredited curricula. Each certificate has a unique ID that can be verified at any time."

  const certifyCards = [
    {
      key: "completion",
      icon: BookOpen,
      titleAr: "إتمام الدورات",
      titleEn: "Course Completion",
      descAr: "شهادة رسمية عند إنجاز دورة تعليمية بنجاح، تتضمن اسم الطالب والبرنامج وتاريخ الإصدار.",
      descEn: "An official certificate upon successful course completion, including the student name, program, and issue date.",
    },
    {
      key: "programs",
      icon: Trophy,
      titleAr: "مسارات Achiever و Champion",
      titleEn: "Achiever & Champion Paths",
      descAr: "شهادات للمسارات المتقدمة التي تشمل مشاريع عملية وتقارير تقدم لأولياء الأمور.",
      descEn: "Certificates for advanced paths with hands-on projects and progress reports for parents.",
    },
    {
      key: "curricula",
      icon: Globe,
      titleAr: "مناهج معتمدة",
      titleEn: "Accredited Curricula",
      descAr: "برامجنا متنوعة ومعتمدة دوليًا، وتعكس مهارات المستقبل: البرمجة، الذكاء الاصطناعي، وأكثر.",
      descEn: "Our diverse, internationally accredited programs reflect future skills: coding, AI, and more.",
    },
  ]

  const verifySteps = [
    {
      key: "enter",
      icon: Hash,
      titleAr: "أدخل رقم الشهادة",
      titleEn: "Enter certificate ID",
      descAr: "الرقم مطبوع على الشهادة (Certificate #).",
      descEn: "The ID is printed on the certificate (Certificate #).",
    },
    {
      key: "check",
      icon: ClipboardCheck,
      titleAr: "تحقق فوري",
      titleEn: "Instant verification",
      descAr: "نعرض اسم المتعلم والدورة وتاريخ الإصدار دون بيانات حساب خاصة.",
      descEn: "We show learner name, course, and issue date — no private account data.",
    },
    {
      key: "share",
      icon: Link2,
      titleAr: "رابط رسمي قابل للمشاركة",
      titleEn: "Shareable official link",
      descAr: "يمكن مشاركة رابط التحقق مع أصحاب العمل أو المدارس.",
      descEn: "Share the verification link with employers or schools.",
    },
  ]

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = certId.trim()
    if (!trimmed) {
      setError(isAr ? "أدخل رقم الشهادة" : "Enter a certificate ID")
      return
    }
    setError(null)
    router.push(`/verify-certificate/${encodeURIComponent(trimmed)}`)
  }

  return (
    <div className="space-y-0" dir={dir}>
      <section
        className="relative overflow-hidden rounded-[2rem] py-16 sm:py-20"
        style={{
          background: `linear-gradient(135deg, ${TMCEDU_COLORS.navy} 0%, ${TMCEDU_COLORS.navyDeep} 55%, #0d2847 100%)`,
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(circle at 20% 20%, rgba(33,174,230,0.35), transparent 45%), radial-gradient(circle at 80% 80%, rgba(99,102,241,0.2), transparent 40%)",
          }}
          aria-hidden
        />
        <div className="relative px-6 py-2 text-center sm:px-10">
          <m.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-4 inline-block text-sm font-semibold uppercase tracking-wider text-[#7ddcff]"
          >
            {isAr ? "الشهادات" : "Certifications"}
          </m.span>
          <m.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
            className="text-3xl font-black text-white sm:text-4xl lg:text-5xl"
          >
            {heroTitle}
          </m.h1>
          <m.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg"
          >
            {heroSubtitle}
          </m.p>
        </div>
      </section>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <p className="text-[15px] leading-8 text-slate-600 sm:text-base">{introText}</p>
      </section>

      <section className="mt-10 sm:mt-12">
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="mb-8 text-center"
        >
          <span
            className="mb-3 inline-block text-sm font-semibold uppercase tracking-wider"
            style={{ color: primary }}
          >
            {isAr ? "ماذا نُصدّر" : "What we certify"}
          </span>
          <h2 className="text-3xl font-black text-[#0a1628] sm:text-4xl">
            {isAr ? "أنواع الشهادات" : "Certificate types"}
          </h2>
        </m.div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {certifyCards.map((card, i) => (
            <m.article
              key={card.key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[#21aee6]/30 hover:shadow-md"
            >
              <div
                className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#21aee6]/10"
                style={{ color: primary }}
              >
                <card.icon className="h-6 w-6" />
              </div>
              <h3 className="mb-3 text-lg font-bold text-[#0a1628]">
                {isAr ? card.titleAr : card.titleEn}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {isAr ? card.descAr : card.descEn}
              </p>
            </m.article>
          ))}
        </div>
      </section>

      <section className="mt-12 sm:mt-16">
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="mb-8 text-center"
        >
          <span
            className="mb-3 inline-block text-sm font-semibold uppercase tracking-wider"
            style={{ color: primary }}
          >
            {isAr ? "كيف يعمل" : "How it works"}
          </span>
          <h2 className="text-3xl font-black text-[#0a1628] sm:text-4xl">
            {isAr ? "خطوات التحقق" : "Verification steps"}
          </h2>
        </m.div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {verifySteps.map((step, i) => (
            <m.div
              key={step.key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="relative rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm"
            >
              <span
                className="absolute -top-3 start-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full text-xs font-bold text-white rtl:translate-x-1/2"
                style={{ backgroundColor: primary }}
              >
                {i + 1}
              </span>
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="mb-2 text-base font-bold text-[#0a1628]">
                {isAr ? step.titleAr : step.titleEn}
              </h3>
              <p className="text-sm text-slate-600">{isAr ? step.descAr : step.descEn}</p>
            </m.div>
          ))}
        </div>
      </section>

      <section className="mt-12 sm:mt-16" aria-labelledby="tmcedu-cert-verify-heading">
        <m.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-lg shadow-slate-200/40"
        >
          <div className="grid gap-0 md:grid-cols-[1fr_1.1fr]">
            <div
              className="flex flex-col justify-center p-8 text-white sm:p-10"
              style={{
                background: `linear-gradient(135deg, ${TMCEDU_COLORS.navy} 0%, ${TMCEDU_COLORS.cyan} 100%)`,
              }}
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                <Shield className="h-6 w-6" />
              </div>
              <h2 id="tmcedu-cert-verify-heading" className="text-2xl font-black leading-tight sm:text-3xl">
                {isAr ? "التحقق من الشهادة" : "Certificate verification"}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85">
                {isAr
                  ? `تحقق من صحة شهادات ${platformName} — للموظفين وأصحاب العمل والجهات الرسمية.`
                  : `Confirm credentials issued by ${platformName} — for employers, HR teams, and official checks.`}
              </p>
              <ul className="mt-6 space-y-2 text-sm text-white/80">
                <li className="flex items-start gap-2">
                  <Award className="mt-0.5 h-4 w-4 shrink-0" />
                  {isAr ? "اسم المتعلم والدورة وتاريخ الإصدار" : "Learner name, course, and issue date"}
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0" />
                  {isAr ? "بدون بيانات حساب خاصة" : "No private account data exposed"}
                </li>
              </ul>
            </div>

            <div className="flex flex-col justify-center p-8 sm:p-10">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="tmcedu-cert-id" className="mb-2 block text-sm font-semibold text-slate-800">
                    {isAr ? "رقم الشهادة (Certificate ID)" : "Certificate ID"}
                  </label>
                  <div className="relative">
                    <Award className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="tmcedu-cert-id"
                      value={certId}
                      onChange={(e) => {
                        setCertId(e.target.value)
                        if (error) setError(null)
                      }}
                      placeholder={isAr ? "مثال: CERT-XXXX-XXXX" : "e.g. CERT-XXXX-XXXX"}
                      className="h-12 rounded-xl border-slate-200 ps-10 font-mono text-base"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                  {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
                  <p className="mt-2 text-xs text-slate-500">
                    {isAr
                      ? "الرقم مطبوع على الشهادة الصادرة من المنصة."
                      : "Printed on the certificate issued by the platform."}
                  </p>
                </div>

                <Button type="submit" className="h-12 w-full gap-2 rounded-xl text-base font-semibold">
                  <Search className="h-4 w-4" />
                  {isAr ? "تحقق الآن" : "Verify now"}
                </Button>
              </form>

              <Link
                href="/verify-certificate"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium transition-colors hover:opacity-80"
                style={{ color: primary }}
              >
                {isAr ? "صفحة التحقق الكاملة" : "Full verification page"}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </m.div>
      </section>
    </div>
  )
}
