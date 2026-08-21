"use client"

import Link from "next/link"
import Image from "next/image"
import { m } from "framer-motion"
import { ArrowRight, Target, TrendingUp, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { isTenantPageEnabled } from "@/lib/tenant-theme"
import { resolveImageUrl } from "@/lib/utils"

const textReveal = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
}

export function GoalsTargetsHeroSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const { branding } = usePlatformBranding()
  const pageConfig = themeCtx?.config?.pageConfig
  const recommendationsOn =
    isTenantPageEnabled(pageConfig, "recommendations") &&
    (themeCtx?.isFeatureEnabled("recommendations") ?? true)

  const heroCardImageSrc = resolveImageUrl(
    (sc?.gt_hero_card_image_url || "").trim() || themeCtx?.config?.logo_url || branding.logo,
    branding.logo
  )
  const title = isAr ? sc?.hero_title || "منصتك العربية للبورصة والتوصيات" : sc?.hero_title_en || "Your Arabic bourse platform"
  const subtitle = isAr
    ? sc?.hero_subtitle ||
      "دورات في الأسواق، مدونة للجميع، وتوصيات حصرية للمشتركين — تجربة مجانية 3 أيام للأعضاء الجدد."
    : sc?.hero_subtitle_en ||
      "Market courses, public blog, and member recommendations — 3-day free trial for new members."
  const badge = isAr ? sc?.hero_badge || "Goals Targets" : sc?.hero_badge_en || "Goals Targets"
  const ctaPrimary = isAr ? sc?.hero_cta_primary || "ابدأ التجربة المجانية" : sc?.hero_cta_primary_en || "Start free trial"
  const ctaSecondary = isAr ? sc?.hero_cta_secondary || "تصفح الدورات" : sc?.hero_cta_secondary_en || "Browse courses"

  return (
    <section
      dir={dir}
      className="goals-targets-site relative overflow-x-clip bg-[#081827] text-white"
      aria-labelledby="gt-hero-heading"
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,0.22),transparent_42%),radial-gradient(circle_at_80%_70%,rgba(16,45,68,0.9),transparent_50%)]" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(56,189,248,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.12) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-[#102D44]/80 blur-3xl" />
      </div>

      <div className="container relative mx-auto grid items-center gap-8 px-4 py-12 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-24 lg:px-8 xl:grid-cols-[1.05fr_0.95fr]">
        <m.div initial="hidden" animate="visible" className="min-w-0 max-w-2xl">
          <m.p
            variants={textReveal}
            custom={0}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-white/5 px-4 py-2 text-sm font-bold text-cyan-100 backdrop-blur-sm"
          >
            <Shield className="h-4 w-4" aria-hidden />
            {badge}
          </m.p>
          <m.h1
            id="gt-hero-heading"
            variants={textReveal}
            custom={1}
            className="text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl lg:text-[3.25rem]"
          >
            {title}
          </m.h1>
          <m.p variants={textReveal} custom={2} className="mt-5 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
            {subtitle}
          </m.p>
          <m.div variants={textReveal} custom={3} className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button
              asChild
              size="lg"
              className="h-12 rounded-xl bg-[#38BDF8] px-8 text-base font-bold text-[#081827] hover:bg-cyan-300"
            >
              <Link href="/register" className="inline-flex items-center gap-2">
                <Target className="h-5 w-5" />
                {ctaPrimary}
                <ArrowRight className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-12 rounded-xl border-white/25 bg-white/5 px-8 text-base font-bold text-white hover:bg-white/10"
            >
              <Link href={recommendationsOn ? "/recommendations" : "/courses"} className="inline-flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                {recommendationsOn ? (isAr ? "التوصيات" : "Recommendations") : ctaSecondary}
              </Link>
            </Button>
          </m.div>
          <m.ul variants={textReveal} custom={4} className="mt-8 flex flex-wrap gap-2 sm:gap-4 text-sm text-cyan-100/90">
            <li className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
              {isAr ? "تجربة 3 أيام للتوصيات" : "3-day recommendations trial"}
            </li>
            <li className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
              {isAr ? "دردشة للمشتركين" : "Member chat"}
            </li>
            <li className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
              {isAr ? "مساعد AI للمشتركين" : "AI assistant for members"}
            </li>
          </m.ul>
        </m.div>

        <m.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="relative mx-auto flex w-full min-w-0 max-w-md justify-center sm:max-w-lg lg:max-w-xl xl:max-w-2xl"
        >
          <div className="absolute inset-0 rounded-[2rem] bg-cyan-400/20 blur-3xl sm:rounded-[2.5rem]" />
          <div className="relative w-full min-w-0 overflow-hidden rounded-[2rem] border border-cyan-300/25 bg-gradient-to-br from-[#102D44] to-[#081827] p-6 shadow-2xl shadow-cyan-900/40 sm:rounded-[2.5rem] sm:p-12 lg:p-14">
            <div
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage: "radial-gradient(circle at 30% 20%, rgba(56,189,248,0.35), transparent 55%)",
              }}
            />
            <div className="relative flex flex-col items-center text-center">
              <div className="relative mb-8 w-full overflow-hidden rounded-2xl border border-cyan-300/30 bg-[#081827] shadow-lg aspect-[16/10] sm:aspect-[16/9] lg:mb-10 lg:rounded-3xl">
                <Image src={heroCardImageSrc} alt={branding.platformName} width={720} height={405} className="h-full w-full object-cover" unoptimized />
              </div>
              <p className="text-xl font-bold text-cyan-100 sm:text-2xl lg:text-[1.65rem]">{isAr ? "بورصة · توصيات · تعليم" : "Bourse · Signals · Education"}</p>
              <p className="mt-3 max-w-xs text-base leading-7 text-white/60 sm:max-w-sm sm:text-lg lg:mt-4 lg:max-w-md">
                {isAr ? "منصة عربية لقرارات أوضح في الأسواق" : "Arabic-first clarity for market decisions"}
              </p>
            </div>
          </div>
        </m.div>
      </div>
    </section>
  )
}
