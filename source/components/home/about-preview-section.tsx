"use client"

import { useState, useEffect, type SyntheticEvent } from "react"
import { m } from "framer-motion"
import Link from "next/link"
import { ArrowRight, Target, Eye, Heart, Gem, PlayCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { cn } from "@/lib/utils"
import { AboutCtaHighlight } from "@/components/home/about-cta-highlight"
import { TenantHighlightedText } from "@/components/tenant/tenant-highlighted-text"
import {
  siteContentLocaleText,
  siteContentParagraphs,
  siteContentText,
} from "@/lib/site-content-text"
import {
  isTmceduTenant,
  TMCEDU_COLORS,
  TMCEDU_HOME_ABOUT_PREVIEW,
  TMCEDU_OUR_STORY_VIDEO,
} from "@/lib/tmcedu"

/** Money Map tenant only — fixed Arabic copy + EN fallbacks for locale switching */
const MONEY_MAP_ABOUT = {
  badgeAr: "عن مجتمع Money Map",
  badgeEn: "About Money Map Community",
  titleAr: "نبذة عن مجتمع Money Map",
  titleEn: "About the Money Map Community",
  p1Ar:
    "نقدم محتوى تعليمي متخصص في العلوم المالية والاقتصادية، يربط بين التحليل النظري والتطبيق العملي في الواقع.",
  p1En:
    "We offer specialized educational content in financial and economic sciences, linking theoretical analysis with practical application in the real world.",
  p2Ar: "انضم إلينا لفهم أعمق لحركة الأسواق واتخاذ قرارات مالية أكثر وعيًا.",
  p2En: "Join us for a deeper understanding of market dynamics and more informed financial decisions.",
  p3Ar:
    "نسعى لبناء مجتمع يضم المحللين والمهتمين بالاقتصاد، بهدف تطوير طريقة التفكير الاقتصادي وتحويل البيانات إلى قرارات مؤثرة.",
  p3En:
    "We strive to build a community of analysts and economics enthusiasts, developing economic thinking and turning data into impactful decisions.",
  visionAr:
    "أن نكون المجتمع التعليمي الأول والملتقى الأكبر لتنمية المهارات المالية في الوطن العربي والشرق الأوسط، والوجهة التي تصنع قادة المال والأعمال",
  visionEn:
    "To be the leading learning community and largest hub for financial skills in the Arab world and Middle East — the destination that shapes leaders in finance and business.",
  missionAr:
    "بناء مجتمع واعي مالياً من خلال توفير التعليم المبتكر والتدريب الاستراتيجي، وتمكين أفراده بالأدوات اللازمة لتحويل الأرقام إلى قرارات ناجحة",
  missionEn:
    "Building a financially aware community through innovative education and strategic training, empowering members with the tools to turn numbers into successful decisions.",
  goalsAr:
    "خلق بيئة تعليمية محفزة تدمج بين الجانب الأكاديمي والتطبيق العملي، وتسهيل تبادل المعرفة المالية بين رواد الأعمال المبتدئين والخبراء في الشرق الأوسط",
  goalsEn:
    "Creating a stimulating learning environment that blends academic and practical sides, and facilitating exchange of financial knowledge between aspiring entrepreneurs and experts in the Middle East.",
  valuesAr: "الالتزام، الاحترافية، الابتكار، والشفافية",
  valuesEn: "Commitment, professionalism, innovation, and transparency.",
} as const

function isMoneyMapTenant(cfg: Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("money-map") ||
    bn.includes("money map") ||
    sn.includes("money-map") ||
    sn.includes("money map") ||
    blob.includes("moneymap")
  )
}

function isPhysicsCodeTenant(cfg: Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("physics-code") ||
    bn.includes("physics code") ||
    sn.includes("physics-code") ||
    sn.includes("physics code") ||
    blob.includes("physicscode")
  )
}

function blockVideoDownloadIntent(event: SyntheticEvent) {
  event.preventDefault()
}

export default function AboutPreviewSection() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const [moneyMapHost, setMoneyMapHost] = useState(false)
  const [physicsCodeHost, setPhysicsCodeHost] = useState(false)
  const [tmceduHost, setTmceduHost] = useState(false)
  useEffect(() => {
    setMoneyMapHost(typeof window !== "undefined" && window.location.hostname.includes("money-map"))
    setPhysicsCodeHost(typeof window !== "undefined" && window.location.hostname.includes("physics-code"))
    setTmceduHost(
      typeof window !== "undefined" &&
        (window.location.hostname.includes("tmcedu-com") ||
          window.location.hostname.replace(/-/g, "").includes("tmceducom")),
    )
  }, [])

  const tmceduUi =
    tmceduHost ||
    isTmceduTenant(
      typeof window !== "undefined" ? window.location.hostname : "",
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name,
    )

  const moneyMapUi = isMoneyMapTenant(themeCtx?.config) || moneyMapHost
  const physicsCodeUi = isPhysicsCodeTenant(themeCtx?.config) || physicsCodeHost
  const contentLocale = isAr ? "ar" : "en"
  const visionTitleEn = physicsCodeUi ? "Our Direction" : siteContentText(sc, "about_vision_title_en", "Our Vision")
  const visionTitleAr = physicsCodeUi ? "اتجاهنا" : siteContentText(sc, "about_vision_title", "رؤيتنا")
  const missionTitleEn = physicsCodeUi ? "Our Mission" : siteContentText(sc, "about_mission_title_en", "Our Mission")
  const missionTitleAr = physicsCodeUi ? "رسالتنا" : siteContentText(sc, "about_mission_title", "رسالتنا")

  const tmceduAboutBadge = siteContentLocaleText(sc, contentLocale, "about_title", "about_title_en", isAr ? "من نحن" : "About Us")
  const tmceduAboutHeading = siteContentLocaleText(
    sc,
    contentLocale,
    "about_page_hero_title",
    "about_page_hero_title_en",
    ""
  )
  const tmceduAboutParagraphs = siteContentParagraphs(
    sc,
    contentLocale,
    "about_description",
    "about_description_en",
    [
      isAr ? TMCEDU_HOME_ABOUT_PREVIEW.p1Ar : TMCEDU_HOME_ABOUT_PREVIEW.p1En,
      isAr ? TMCEDU_HOME_ABOUT_PREVIEW.p2Ar : TMCEDU_HOME_ABOUT_PREVIEW.p2En,
      isAr ? TMCEDU_HOME_ABOUT_PREVIEW.p3Ar : TMCEDU_HOME_ABOUT_PREVIEW.p3En,
    ]
  )

  const defaultCards = [
    {
      key: "mission",
      icon: Target,
      titleEn: missionTitleEn,
      titleAr: missionTitleAr,
      descEn: siteContentText(
        sc,
        "about_mission_desc_en",
        tmceduUi ? "" : "To provide high-quality education accessible to everyone."
      ),
      descAr: siteContentText(
        sc,
        "about_mission_desc",
        tmceduUi ? "" : "نهدف إلى تقديم تعليم عالي الجودة متاح للجميع."
      ),
      color: "bg-red-50 text-medex-red",
      delay: 0.1,
    },
    {
      key: "vision",
      icon: Eye,
      titleEn: visionTitleEn,
      titleAr: visionTitleAr,
      descEn: siteContentText(
        sc,
        "about_vision_desc_en",
        tmceduUi ? "" : "To become the leading educational platform in the region."
      ),
      descAr: siteContentText(
        sc,
        "about_vision_desc",
        tmceduUi ? "" : "أن نصبح المنصة التعليمية الرائدة في المنطقة."
      ),
      color: "bg-blue-50 text-blue-600",
      delay: 0.2,
    },
    {
      key: "values",
      icon: Heart,
      titleEn: siteContentText(sc, "about_values_title_en", "Our Values"),
      titleAr: siteContentText(sc, "about_values_title", "قيمنا"),
      descEn: siteContentText(
        sc,
        "about_values_desc_en",
        tmceduUi ? "" : "Quality, innovation, and excellence in everything we offer."
      ),
      descAr: siteContentText(
        sc,
        "about_values_desc",
        tmceduUi ? "" : "الجودة والابتكار والتميز في كل ما نقدمه."
      ),
      color: "bg-green-50 text-green-600",
      delay: 0.3,
    },
    {
      key: "goals",
      icon: Gem,
      titleEn: siteContentText(sc, "about_goals_title_en", "Our Goals"),
      titleAr: siteContentText(sc, "about_goals_title", "أهدافنا"),
      descEn: siteContentText(
        sc,
        "about_goals_desc_en",
        tmceduUi ? "" : "To provide outstanding and affordable education for everyone."
      ),
      descAr: siteContentText(
        sc,
        "about_goals_desc",
        tmceduUi ? "" : "توفير تعليم متميز وبأسعار معقولة للجميع."
      ),
      color: "bg-purple-50 text-purple-600",
      delay: 0.4,
    },
  ]

  const moneyMapCards = [
    {
      key: "vision",
      icon: Eye,
      titleAr: "رؤيتنا",
      titleEn: "Our Vision",
      descAr: MONEY_MAP_ABOUT.visionAr,
      descEn: MONEY_MAP_ABOUT.visionEn,
      color: "bg-teal-500/15 text-teal-400",
      delay: 0.1,
    },
    {
      key: "mission",
      icon: Target,
      titleAr: "مهمتنا",
      titleEn: "Our Mission",
      descAr: MONEY_MAP_ABOUT.missionAr,
      descEn: MONEY_MAP_ABOUT.missionEn,
      color: "bg-teal-500/15 text-teal-400",
      delay: 0.2,
    },
    {
      key: "goals",
      icon: Gem,
      titleAr: "أهدافنا",
      titleEn: "Our Goals",
      descAr: MONEY_MAP_ABOUT.goalsAr,
      descEn: MONEY_MAP_ABOUT.goalsEn,
      color: "bg-teal-500/15 text-teal-400",
      delay: 0.3,
    },
    {
      key: "values",
      icon: Heart,
      titleAr: "قيمنا",
      titleEn: "Our Values",
      descAr: MONEY_MAP_ABOUT.valuesAr,
      descEn: MONEY_MAP_ABOUT.valuesEn,
      color: "bg-teal-500/15 text-teal-400",
      delay: 0.4,
    },
  ]

  const cards = moneyMapUi ? moneyMapCards : defaultCards

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-[var(--color-body-bg)]",
        tmceduUi ? "py-12 sm:py-16 lg:py-20" : "py-16 sm:py-24 lg:py-32",
      )}
      style={sectionSurfaceStyle(sc, "about")}
    >
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        {tmceduUi ? (
          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5 }}
            className="space-y-8 lg:space-y-10"
          >
            {/* Full-width intro */}
            <div className="w-full space-y-5">
              <div>
                {tmceduAboutBadge.trim() ? (
                  <span className="mb-3 inline-block text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                    {tmceduAboutBadge}
                  </span>
                ) : null}
                {tmceduAboutHeading.trim() ? (
                  <h2 className="max-w-4xl text-2xl font-bold tracking-tight text-body-theme sm:text-3xl lg:text-[2rem] font-display leading-tight">
                    {tmceduAboutHeading}
                  </h2>
                ) : null}
              </div>

              {tmceduAboutParagraphs.length > 0 ? (
                <div className="max-w-4xl space-y-3 text-sm leading-relaxed text-body-theme-muted sm:text-[15px]">
                  {tmceduAboutParagraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Button
                  asChild
                  className="group h-11 rounded-xl px-6 font-semibold text-white shadow-lg bg-medex-red shadow-red-500/20 hover:bg-medex-red-dark sm:h-12 sm:px-8"
                >
                  <Link href="/about-tmc" className="flex items-center gap-2">
                    {isAr ? "اعرف المزيد عنا" : "Know More About Us"}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </Button>
                <AboutCtaHighlight />
              </div>
            </div>

            {/* Cards + story video — matched height */}
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-8 xl:gap-10">
              <div className="flex h-full min-h-[280px] flex-col rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:min-h-[320px] sm:p-4 lg:min-h-0 lg:order-2 rtl:lg:order-1">
                <div className="mb-3 flex shrink-0 items-center gap-2.5">
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: TMCEDU_COLORS.cyan }}
                    aria-hidden
                  >
                    <PlayCircle className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider sm:text-sm" style={{ color: TMCEDU_COLORS.cyan }}>
                      {isAr ? "قصتنا" : "Our Story"}
                    </p>
                    <p className="truncate text-xs text-body-theme-muted sm:text-sm">
                      {isAr ? "رحلة TMC في تمكين الأطفال" : "How TMC empowers kids through tech"}
                    </p>
                  </div>
                </div>

                <div
                  className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 select-none"
                  onContextMenu={blockVideoDownloadIntent}
                >
                  <video
                    src={TMCEDU_OUR_STORY_VIDEO}
                    controls
                    controlsList="nodownload noremoteplayback"
                    disablePictureInPicture
                    disableRemotePlayback
                    playsInline
                    preload="metadata"
                    draggable={false}
                    onContextMenu={blockVideoDownloadIntent}
                    onDragStart={blockVideoDownloadIntent}
                    className="absolute inset-0 h-full w-full bg-black object-cover [-webkit-user-drag:none]"
                    aria-label={isAr ? "فيديو قصتنا" : "Our story video"}
                  />
                </div>
              </div>

              <div className="grid h-full grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:order-1 rtl:lg:order-2">
                {cards.map((item) => (
                  <m.div
                    key={item.key}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.45, delay: item.delay }}
                    className="flex h-full flex-col rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#21aee6]/25 hover:shadow-md sm:p-5"
                  >
                    <div className={`mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}>
                      <item.icon className="h-4 w-4" />
                    </div>
                    <h3 className="mb-1.5 text-sm font-bold text-medex-dark sm:text-base">
                      {isAr ? item.titleAr : item.titleEn}
                    </h3>
                    <p className="text-xs leading-relaxed text-gray-500 sm:text-sm">
                      {isAr ? item.descAr : item.descEn}
                    </p>
                  </m.div>
                ))}
              </div>
            </div>
          </m.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <m.div
              initial={{ opacity: 1, x: 0 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.6 }}
            >
              <span className="mb-4 inline-block text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                {moneyMapUi
                  ? (isAr ? MONEY_MAP_ABOUT.badgeAr : MONEY_MAP_ABOUT.badgeEn)
                  : (isAr ? (sc?.about_title || "من نحن") : (sc?.about_title_en || "About Us"))}
              </span>
              <h2 className="mb-6 text-3xl font-bold tracking-tight text-body-theme sm:text-4xl lg:text-[2.5rem] font-display leading-tight">
                {moneyMapUi
                  ? (isAr ? MONEY_MAP_ABOUT.titleAr : MONEY_MAP_ABOUT.titleEn)
                  : (isAr ? (sc?.about_page_hero_title || "منصة تعليمية رائدة") : (sc?.about_page_hero_title_en || "Leading Educational Platform"))}
              </h2>
              <p
                className={cn(
                  "leading-relaxed mb-6",
                  moneyMapUi ? "text-white" : "text-body-theme-muted",
                )}
              >
                <TenantHighlightedText>
                  {moneyMapUi
                    ? (isAr ? MONEY_MAP_ABOUT.p1Ar : MONEY_MAP_ABOUT.p1En)
                    : (isAr
                        ? (sc?.about_description || "نحن منصة تعليمية رائدة نقدم أفضل المحتوى التعليمي")
                        : (sc?.about_description_en || "We are a leading educational platform offering the best learning content"))}
                </TenantHighlightedText>
              </p>
              {moneyMapUi ? (
                <>
                  <p className="text-white leading-relaxed mb-4">
                    {isAr ? MONEY_MAP_ABOUT.p2Ar : MONEY_MAP_ABOUT.p2En}
                  </p>
                  <p className="text-white leading-relaxed mb-8">
                    {isAr ? MONEY_MAP_ABOUT.p3Ar : MONEY_MAP_ABOUT.p3En}
                  </p>
                </>
              ) : (
                <p className="text-body-theme-muted leading-relaxed mb-8">
                  <TenantHighlightedText>
                    {isAr
                      ? (sc?.about_story_text || "نعمل على توفير بيئة تعليمية متكاملة تجمع بين الجودة والابتكار. نسعى لتمكين المتعلمين من تحقيق أهدافهم.")
                      : (sc?.about_story_text_en || "We strive to create a comprehensive learning environment that combines quality and innovation. We empower learners to achieve their goals.")}
                  </TenantHighlightedText>
                </p>
              )}
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Button
                  asChild
                  className={cn(
                    "group rounded-xl px-8 h-12 text-white font-semibold shadow-lg",
                    moneyMapUi
                      ? "shadow-teal-900/30 hover:opacity-95 border-0"
                      : "bg-medex-red shadow-red-500/20 hover:bg-medex-red-dark",
                  )}
                  style={moneyMapUi ? { backgroundColor: "var(--color-primary)" } : undefined}
                >
                  <Link href="/about" className="flex items-center gap-2">
                    {isAr ? "اعرف المزيد عنا" : "Know More About Us"}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </Button>
                <AboutCtaHighlight />
              </div>
            </m.div>

            <div className="grid grid-cols-2 gap-4">
              {cards.map((item) => (
                <m.div
                  key={item.key}
                  initial={{ opacity: 1, y: 0 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: item.delay }}
                  className={cn(
                    "rounded-2xl border p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-1",
                    moneyMapUi
                      ? "bg-[#0f172a]/95 border-teal-900/40 hover:border-teal-600/35"
                      : "bg-white border-gray-200/60 hover:border-medex-red/20",
                  )}
                >
                  <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3
                    className={cn(
                      "mb-2 text-base font-bold",
                      moneyMapUi ? "text-white" : "text-medex-dark",
                    )}
                  >
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p
                    className={cn(
                      "text-sm leading-relaxed",
                      moneyMapUi ? "text-slate-400" : "text-gray-500",
                    )}
                  >
                    {isAr ? item.descAr : item.descEn}
                  </p>
                </m.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
