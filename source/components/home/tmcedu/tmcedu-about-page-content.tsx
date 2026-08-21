"use client"

import { m } from "framer-motion"
import { Eye, Gem, Heart, Target } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { TMCEDU_COLORS, TMCEDU_ABOUT_PAGE_BODY, TMCEDU_ABOUT_STORY } from "@/lib/tmcedu"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { cn } from "@/lib/utils"

export function TmceduAboutPageContent() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const primary = themeCtx?.config?.theme?.primary_color || TMCEDU_COLORS.cyan

  const contentLocale = isAr ? "ar" : "en"
  const aboutHeroTitle = siteContentLocaleText(
    sc,
    contentLocale,
    "about_page_hero_title",
    "about_page_hero_title_en",
    ""
  )
  const aboutHeroSubtitle = siteContentLocaleText(
    sc,
    contentLocale,
    "about_page_hero_subtitle",
    "about_page_hero_subtitle_en",
    isAr
      ? "دروس أونلاين وأوفلاين مع أفضل مدربي البرمجة في العالم"
      : "Online and offline lessons with world-class coding instructors"
  )

  const aboutPageBody = isAr
    ? (sc?.about_description || TMCEDU_ABOUT_PAGE_BODY.ar)
    : (sc?.about_description_en || TMCEDU_ABOUT_PAGE_BODY.en)

  const storyBody = isAr
    ? (sc?.about_story_text || TMCEDU_ABOUT_STORY.ar)
    : (sc?.about_story_text_en || TMCEDU_ABOUT_STORY.en)

  const identityBlocks = [
    {
      key: "identity",
      badge: isAr ? "من نحن" : "About Us",
      title: isAr ? sc?.about_title || "من نحن" : sc?.about_title_en || "About Us",
      body: aboutPageBody,
    },
    {
      key: "story",
      badge: isAr ? "قصتنا" : "Our Story",
      title: isAr ? sc?.about_story_title || "قصتنا" : sc?.about_story_title_en || "Our Story",
      body: storyBody,
    },
  ]

  const values = [
    {
      key: "mission",
      icon: Target,
      titleEn: sc?.about_mission_title_en || "Our Mission",
      titleAr: sc?.about_mission_title || "رسالتنا",
      descEn: sc?.about_mission_desc_en || "",
      descAr: sc?.about_mission_desc || "",
      color: "bg-red-50 text-red-600",
    },
    {
      key: "vision",
      icon: Eye,
      titleEn: sc?.about_vision_title_en || "Our Vision",
      titleAr: sc?.about_vision_title || "رؤيتنا",
      descEn: sc?.about_vision_desc_en || "",
      descAr: sc?.about_vision_desc || "",
      color: "bg-blue-50 text-blue-600",
    },
    {
      key: "values",
      icon: Heart,
      titleEn: sc?.about_values_title_en || "Our Values",
      titleAr: sc?.about_values_title || "قيمنا",
      descEn: sc?.about_values_desc_en || "",
      descAr: sc?.about_values_desc || "",
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      key: "goals",
      icon: Gem,
      titleEn: sc?.about_goals_title_en || "Our Goals",
      titleAr: sc?.about_goals_title || "أهدافنا",
      descEn: sc?.about_goals_desc_en || "",
      descAr: sc?.about_goals_desc || "",
      color: "bg-violet-50 text-violet-600",
    },
  ]

  return (
    <div className="space-y-0">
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
            {isAr ? sc?.about_page_badge || "من نحن" : sc?.about_page_badge_en || "About Us"}
          </m.span>
          {aboutHeroTitle.trim() ? (
          <m.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
            className="text-3xl font-black text-white sm:text-4xl lg:text-5xl"
          >
            {aboutHeroTitle}
          </m.h1>
          ) : null}
          {aboutHeroSubtitle.trim() ? (
          <m.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg"
          >
            {aboutHeroSubtitle}
          </m.p>
          ) : null}
        </div>
      </section>

      <section className="mt-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {identityBlocks.map((block, i) => (
            <m.article
              key={block.key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8"
            >
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: primary }}>
                {block.badge}
              </p>
              <h2 className="mb-6 text-2xl font-bold text-[#0a1628] sm:text-3xl">{block.title}</h2>
              <div className="space-y-5 whitespace-pre-line text-[15px] leading-8 text-slate-600 sm:text-base">
                {block.body.split("\n\n").map((paragraph, idx) => (
                  <p key={idx}>{paragraph.trim()}</p>
                ))}
              </div>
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
          className="mb-10 text-center"
        >
          <span
            className="mb-3 inline-block text-sm font-semibold uppercase tracking-wider"
            style={{ color: primary }}
          >
            {isAr ? "أساسنا" : "Our Foundation"}
          </span>
          <h2 className="text-3xl font-black text-[#0a1628] sm:text-4xl">
            {isAr ? "الرسالة والرؤية والقيم" : "Mission, Vision & Values"}
          </h2>
        </m.div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {values.map((item, i) => (
            <m.div
              key={item.key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:border-[#21aee6]/30 hover:shadow-md"
            >
              <div className={cn("mb-4 flex h-12 w-12 items-center justify-center rounded-xl", item.color)}>
                <item.icon className="h-6 w-6" />
              </div>
              <h3 className="mb-3 text-lg font-bold text-[#0a1628]">
                {isAr ? item.titleAr : item.titleEn}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {isAr ? item.descAr : item.descEn}
              </p>
            </m.div>
          ))}
        </div>
      </section>
    </div>
  )
}
