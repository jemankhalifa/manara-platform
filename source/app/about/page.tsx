"use client"

import Link from "next/link"
import Image from "next/image"
import React, { useEffect, useState } from "react"
import { m } from "framer-motion"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import {
  Target,
  Eye,
  Heart,
  Gem,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { MarketingPageBuilderSection } from "@/components/page-builder/marketing-page-builder-section"
import { api } from "@/hooks/use-api"
import { toSameOriginUploadSrc } from "@/lib/utils"
import {
  isManaraInstituteTenantConfig,
  isManaraInstituteTenantHost,
  MANARA_ABOUT_TRAINERS_BADGE,
} from "@/lib/is-manara-institute-tenant"
import { isEmbryobloomAcademyConfig, isEmbryobloomAcademyHostname } from "@/lib/is-embryobloom-academy-tenant"
import { MANARA_ABOUT_COMMITMENT } from "@/lib/manara-i18n-overrides"
import { useTenantRouteGuard } from "@/lib/use-tenant-route-guard"
import { cn } from "@/lib/utils"
import { isTmceduTenant, TMCEDU_ABOUT_PAGE_BODY, TMCEDU_ABOUT_STORY } from "@/lib/tmcedu"
import { isAresTenant, isAresTenantHost } from "@/lib/is-ares-tenant"
import { TenantHighlightedText } from "@/components/tenant/tenant-highlighted-text"

type PublicTrainer = {
  id: string
  title: string
  titleAr?: string
  content?: string
  contentAr?: string
  slug?: string
  image?: string
  category?: string
  author?: string
}

export default function AboutPage() {
  const { ready: themeReady, allowed: aboutAllowed } = useTenantRouteGuard("about")
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const { branding } = usePlatformBranding()
  const [trainers, setTrainers] = useState<PublicTrainer[]>([])
  const [physicsCodeHost, setPhysicsCodeHost] = useState(false)
  const [moneyMapHost, setMoneyMapHost] = useState(false)
  const [embryobloomHost, setEmbryobloomHost] = useState(false)
  const [manaraHost, setManaraHost] = useState(false)
  const [tmceduHost, setTmceduHost] = useState(false)
  const [aresHost, setAresHost] = useState(false)
  const isPhysicsCodeTenant =
    physicsCodeHost ||
    (branding.platformName || "").toLowerCase().includes("physics code") ||
    (branding.platformName || "").toLowerCase().includes("physics-code")
  const isMoneyMapTenant =
    moneyMapHost || (branding.platformName || "").toLowerCase().includes("money map")
  const isEmbryobloomTenant = embryobloomHost || isEmbryobloomAcademyConfig(themeCtx?.config)
  const isManaraInstituteTenant =
    isManaraInstituteTenantConfig(themeCtx?.config) || manaraHost
  const isTmceduTenantUi =
    tmceduHost ||
    isTmceduTenant(
      typeof window !== "undefined" ? window.location.hostname : "",
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name,
    )
  const isAresTenantUi =
    aresHost ||
    isAresTenant(themeCtx?.config, typeof window !== "undefined" ? window.location.hostname : "")

  const visionTitleEn = isPhysicsCodeTenant ? "Our Direction" : sc?.about_vision_title_en || "Our Vision"
  const visionTitleAr = isPhysicsCodeTenant ? "اتجاهنا" : sc?.about_vision_title || "رؤيتنا الأول"
  const missionTitleEn = isPhysicsCodeTenant ? "Our Mission" : sc?.about_mission_title_en || "Our Mission"
  const missionTitleAr = isPhysicsCodeTenant ? "رسالتنا" : sc?.about_mission_title || "مهمتنا"
  const foundationHeadingEn = isPhysicsCodeTenant
    ? "Mission, Direction, Values & Goals"
    : "Mission, Vision, Values & Goals"
  const foundationHeadingAr = isPhysicsCodeTenant ? "الرسالة والاتجاه والقيم" : "الرسالة والرؤية والقيم"

  const values = [
    {
      key: "mission",
      icon: Target,
      titleEn: missionTitleEn,
      titleAr: missionTitleAr,
      descEn: sc?.about_mission_desc_en || "To provide high-quality education accessible to everyone",
      descAr:
        sc?.about_mission_desc ||
        "بناء مجتمع واعي مالياً من خلال توفير التعليم المبتكر والتدريب الاستراتيجي، وتمكين أفراده بالأدوات اللازمة لتحويل الأرقام إلى قرارات ناجحة",
      color: isManaraInstituteTenant ? "bg-primary/10 text-primary" : "bg-red-50 text-medex-red",
    },
    {
      key: "vision",
      icon: Eye,
      titleEn: visionTitleEn,
      titleAr: visionTitleAr,
      descEn: sc?.about_vision_desc_en || "To become the leading educational platform in the region",
      descAr:
        sc?.about_vision_desc ||
        "أن نكون المجتمع التعليمي الأول والملتقى الأكبر لتنمية المهارات المالية في الوطن العربي والشرق الأوسط، والوجهة التي تصنع قادة المال والأعمال",
      color: isManaraInstituteTenant ? "bg-sky-50 text-sky-600" : "bg-blue-50 text-blue-600",
    },
    {
      key: "values",
      icon: Heart,
      titleEn: sc?.about_values_title_en || "Our Values",
      titleAr: sc?.about_values_title || "قيمنا (Values)",
      descEn: sc?.about_values_desc_en || "Quality, innovation, and excellence in everything we offer",
      descAr: sc?.about_values_desc || "الالتزام ، الاحترافية، الابتكار، والشفافية",
      color: isManaraInstituteTenant ? "bg-emerald-50 text-emerald-600" : "bg-green-50 text-green-600",
    },
    {
      key: "goals",
      icon: Gem,
      titleEn: sc?.about_goals_title_en || "Our Goals",
      titleAr: sc?.about_goals_title || "أهدافنا (Goals)",
      descEn: sc?.about_goals_desc_en || "To provide outstanding and affordable education for everyone",
      descAr:
        sc?.about_goals_desc ||
        "خلق بيئة تعليمية محفزة تدمج بين الجانب الأكاديمي والتطبيق العملي، وتسهيل تبادل المعرفة المالية بين رواد الأعمال المبتدئين والخبراء في الشرق الأوسط",
      color: isManaraInstituteTenant ? "bg-indigo-50 text-indigo-600" : "bg-purple-50 text-purple-600",
    },
  ]

  const aboutAccentSoft = isManaraInstituteTenant ? "text-primary/80" : "text-medex-red/80"
  const aboutAccentSoft85 = isManaraInstituteTenant ? "text-primary/85" : "text-medex-red/85"
  const aboutHoverBorder = isManaraInstituteTenant ? "hover:border-primary/25" : "hover:border-medex-red/25"
  const aboutLinkHover = isManaraInstituteTenant
    ? "text-primary hover:text-primary/80"
    : "text-medex-red hover:text-red-700"
  useEffect(() => {
    let cancelled = false
    api
      .getPublicTrainers()
      .then((res: any) => {
        if (cancelled) return
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        setTrainers(list.filter((t: any) => t?.slug))
      })
      .catch(() => {
        if (!cancelled) setTrainers([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    setPhysicsCodeHost(window.location.hostname.includes("physics-code."))
    setMoneyMapHost(window.location.hostname.includes("money-map."))
    setEmbryobloomHost(isEmbryobloomAcademyHostname(window.location.hostname))
    setManaraHost(isManaraInstituteTenantHost(window.location.hostname))
    setTmceduHost(
      window.location.hostname.includes("tmcedu-com") ||
        window.location.hostname.replace(/-/g, "").includes("tmceducom"),
    )
    setAresHost(isAresTenantHost(window.location.hostname))
  }, [])

  const identityBlocks = [
    {
      key: "identity",
      titleEn: sc?.about_title_en || "Our Identity",
      titleAr: sc?.about_title || "نبذه عن مجتمع Money Map",
      bodyEn:
        sc?.about_description_en ||
        (isTmceduTenantUi ? TMCEDU_ABOUT_PAGE_BODY.en : "We are a leading educational platform offering the best learning content."),
      bodyAr:
        sc?.about_description ||
        (isTmceduTenantUi
          ? TMCEDU_ABOUT_PAGE_BODY.ar
          : "نقدم محتوى تعليمي متخصص في العلوم المالية والاقتصادية، يربط بين التحليل النظري والتطبيق العملي في الواقع.\nانضم إلينا لفهم أعمق لحركة الأسواق واتخاذ قرارات مالية أكثر وعيًا.\nنسعى لبناء مجتمع يضم المحللين والمهتمين بالاقتصاد، بهدف تطوير طريقة التفكير الاقتصادي وتحويل البيانات إلى قرارات مؤثرة."),
    },
    {
      key: "philosophy",
      titleEn: sc?.about_story_title_en || "Our Philosophy",
      titleAr: sc?.about_story_title || "رؤيتنا الأول",
      bodyEn:
        sc?.about_story_text_en ||
        (isTmceduTenantUi
          ? TMCEDU_ABOUT_STORY.en
          : "We strive to create a comprehensive learning environment that combines quality and innovation."),
      bodyAr:
        sc?.about_story_text ||
        (isTmceduTenantUi
          ? TMCEDU_ABOUT_STORY.ar
          : "أن نكون المجتمع التعليمي الأول والملتقى الأكبر لتنمية المهارات المالية في الوطن العربي والشرق الأوسط، والوجهة التي تصنع قادة المال والأعمال"),
    },
  ]
  const hasTrainers = trainers.length > 0
  const featuredTrainer = isEmbryobloomTenant && trainers.length > 0 ? trainers[0] : null
  const trainersForGrid = featuredTrainer ? trainers.slice(1) : trainers

  if (themeReady && !aboutAllowed) return null

  return (
    <main className={isMoneyMapTenant ? "bg-[#171e2b]" : "bg-[#F8FAFC]"} dir={dir}>
      <Navbar />
      <MarketingPageBuilderSection pageKey="about" />

      <section
        className={cn(
          "relative overflow-hidden py-20 sm:py-28 lg:py-32",
          isManaraInstituteTenant
            ? "bg-gradient-to-br from-primary via-[color:var(--color-primary-deep)] to-secondary"
            : isAresTenantUi
              ? "bg-gradient-to-br from-red-800 via-red-900 to-[#5c1818]"
              : "bg-gradient-to-br from-medex-red via-red-700 to-[#7F1D1D]",
        )}
      >
        <div className="absolute inset-0 opacity-[0.05]" style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, white 0.5px, transparent 0)",
          backgroundSize: "24px 24px",
        }} />
        <div className="container relative mx-auto px-4 text-center">
          <m.span
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-4 inline-block text-sm font-semibold uppercase tracking-wider text-white/70"
          >
            {isAr ? (sc?.about_page_badge || "من نحن") : (sc?.about_page_badge_en || "About Us")}
          </m.span>
          <m.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl font-bold text-white sm:text-5xl lg:text-6xl font-display mb-6"
          >
            {isAr ? (sc?.about_page_hero_title || "منصة تعليمية رائدة") : (sc?.about_page_hero_title_en || "Leading Educational Platform")}
          </m.h1>
          <m.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mx-auto max-w-2xl text-lg text-white/80 leading-relaxed"
          >
            {isAr
              ? (sc?.about_page_hero_subtitle || "نقدم أفضل المحتوى التعليمي للمتعلمين")
              : (sc?.about_page_hero_subtitle_en || "We offer the best educational content for learners")}
          </m.p>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {identityBlocks.map((block, i) => (
              <m.article
                key={block.key}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className="rounded-3xl bg-white border border-[#E2E8F0]/70 shadow-sm p-7 sm:p-8"
              >
                <p className={cn("mb-3 text-xs font-semibold uppercase tracking-[0.18em]", aboutAccentSoft)}>
                  {i === 0
                    ? isAr
                      ? isTmceduTenantUi
                        ? "من نحن"
                        : "الهوية"
                      : isTmceduTenantUi
                        ? "About Us"
                        : "Identity"
                    : isAr
                      ? isTmceduTenantUi
                        ? "قصتنا"
                        : "الفلسفة"
                      : isTmceduTenantUi
                        ? "Our Story"
                        : "Philosophy"}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-medex-dark font-display mb-4">
                  {isAr ? block.titleAr : block.titleEn}
                </h2>
                <p className="text-[15px] sm:text-base leading-8 text-[#475569] whitespace-pre-line">
                  {(isAr ? block.bodyAr : block.bodyEn)
                    .split("\n\n")
                    .map((paragraph, idx, arr) => (
                      <span key={idx}>
                        <TenantHighlightedText>{paragraph.trim()}</TenantHighlightedText>
                        {idx < arr.length - 1 ? (
                          <>
                            <br />
                            <br />
                          </>
                        ) : null}
                      </span>
                    ))}
                </p>
              </m.article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="container mx-auto px-4 max-w-6xl">
          <m.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-14"
          >
            <span className={cn("mb-4 inline-block text-sm font-semibold uppercase tracking-wider", aboutAccentSoft85)}>
              {isAr ? "الأساس العلمي" : "Scientific Foundation"}
            </span>
            <h2 className="text-3xl font-bold text-medex-dark sm:text-4xl font-display">
              {isAr ? foundationHeadingAr : foundationHeadingEn}
            </h2>
          </m.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            {values.map((item, i) => (
              <m.div
                key={item.key}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={cn(
                  "rounded-2xl bg-white border border-[#E2E8F0]/70 p-8 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5",
                  aboutHoverBorder,
                )}
              >
                <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${item.color}`}>
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="mb-3 text-lg font-bold text-medex-dark">{isAr ? item.titleAr : item.titleEn}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{isAr ? item.descAr : item.descEn}</p>
              </m.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="container mx-auto px-4 max-w-6xl">
          {hasTrainers && (
            <>
              <m.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="text-center mb-14"
              >
                <span className={cn("mb-4 inline-block text-sm font-semibold uppercase tracking-wider", aboutAccentSoft85)}>
                  {isManaraInstituteTenant
                    ? isAr
                      ? MANARA_ABOUT_TRAINERS_BADGE.ar
                      : MANARA_ABOUT_TRAINERS_BADGE.en
                    : isAr
                      ? "الفريق الأكاديمي والسريري"
                      : "Clinical Faculty"}
                </span>
                <h2 className="text-3xl font-bold text-medex-dark sm:text-4xl font-display">
                  {isAr ? "المدربون المتخصصون" : "Meet Our Specialized Trainers"}
                </h2>
              </m.div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                {featuredTrainer && (
                  <m.article
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                    className="sm:col-span-2 xl:col-span-4 rounded-3xl bg-white border border-[#E2E8F0]/70 shadow-md overflow-hidden ring-1 ring-black/[0.03]"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:min-h-[min(28rem,50vw)]">
                      <div className="p-7 sm:p-10 lg:order-1 flex flex-col justify-center">
                        <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-medex-dark font-display mb-3">
                          {isAr ? (featuredTrainer.titleAr || featuredTrainer.title) : featuredTrainer.title}
                        </h3>
                        <p className="text-base text-[#475569] leading-relaxed mb-6 whitespace-pre-line">
                          {isAr
                            ? featuredTrainer.category || featuredTrainer.author || "مدرب"
                            : featuredTrainer.category || featuredTrainer.author || "Trainer"}
                        </p>
                        {!isEmbryobloomTenant && (
                          <div className="text-[15px] sm:text-base leading-8 text-[#475569] whitespace-pre-line border-t border-[#E2E8F0]/80 pt-6">
                            {isAr
                              ? (featuredTrainer.contentAr || featuredTrainer.content || "")
                              : (featuredTrainer.content || featuredTrainer.contentAr || "")}
                          </div>
                        )}
                        {featuredTrainer.slug && (
                          <Link
                            href={`/about/trainers/${featuredTrainer.slug}`}
                            className={cn("mt-6 inline-flex text-sm font-semibold transition-colors", aboutLinkHover)}
                          >
                            {isAr ? "عرض الملف الشخصي الكامل" : "View Full Profile"}
                          </Link>
                        )}
                      </div>
                      <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto min-h-[14rem] w-full bg-[#F8FAFC] lg:order-2 lg:min-h-full">
                        <Image
                          src={toSameOriginUploadSrc(featuredTrainer.image || "") || featuredTrainer.image || "/placeholder.png"}
                          alt={isAr ? (featuredTrainer.titleAr || featuredTrainer.title) : featuredTrainer.title}
                          fill
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-contain object-center"
                          priority
                        />
                      </div>
                    </div>
                  </m.article>
                )}
                {featuredTrainer && isEmbryobloomTenant && (
                  <div className="sm:col-span-2 xl:col-span-4 -mt-2 mb-2 text-center">
                    <p className={cn("text-sm font-semibold uppercase tracking-[0.14em]", aboutAccentSoft85)}>
                      {isAr ? "تعرّف على فريقنا" : "Meet our team"}
                    </p>
                  </div>
                )}

                {trainersForGrid.map((trainer, i) => (
                  <m.article
                    key={trainer.id}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: i * 0.08 }}
                    className={cn(
                      "rounded-2xl bg-white border border-[#E2E8F0]/70 shadow-sm transition-all hover:shadow-md overflow-hidden",
                      aboutHoverBorder,
                    )}
                  >
                    <div className="relative aspect-[4/5] w-full bg-[#F8FAFC]">
                      <Image
                        src={toSameOriginUploadSrc(trainer.image || "") || trainer.image || "/placeholder.png"}
                        alt={isAr ? (trainer.titleAr || trainer.title) : trainer.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-contain object-center"
                      />
                    </div>
                    <div className="p-5">
                      <h3 className="text-lg font-bold text-medex-dark mb-2">{isAr ? (trainer.titleAr || trainer.title) : trainer.title}</h3>
                      {/* <p className="text-[11px] font-semibold uppercase tracking-wider text-medex-red/70 mb-1.5">
                        {isAr ? "الدور المختصر" : "Short role"}
                      </p> */}
                      <p className="text-sm text-[#475569] leading-relaxed mb-4 whitespace-pre-line">
                        {isAr
                          ? trainer.category || trainer.author || "مدرب"
                          : trainer.category || trainer.author || "Trainer"}
                      </p>
                      <Link href={`/about/trainers/${trainer.slug}`} className={cn("inline-flex text-sm font-semibold transition-colors", aboutLinkHover)}>
                        {isAr ? "عرض الملف الشخصي" : "View Profile"}
                      </Link>
                    </div>
                  </m.article>
                ))}
              </div>
            </>
          )}

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-10 rounded-3xl bg-[#0F172A] p-8 sm:p-10 text-white"
          >
            <p className="text-xs uppercase tracking-[0.2em] text-white/70 mb-3">
              {isAr ? "التزامنا" : "Our Commitment"}
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold font-display mb-3">
              {branding.platformName || (isAr ? "أكاديميتنا" : "Our Academy")}
            </h3>
            <p className="text-white/80 leading-8 max-w-4xl">
              {isManaraInstituteTenant
                ? isAr
                  ? MANARA_ABOUT_COMMITMENT.ar
                  : MANARA_ABOUT_COMMITMENT.en
                : isAr
                  ? "نؤمن أن جودة التدريب تُقاس بالجاهزية العملية داخل بيئة العمل الحقيقية."
                  : "We believe true training is measured by readiness. Our programs are built so learners graduate ready to apply knowledge confidently in real clinical environments."}
            </p>
          </m.div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
