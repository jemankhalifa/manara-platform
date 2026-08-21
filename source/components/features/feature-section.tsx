"use client"

import { useEffect } from "react"
import { Award, HeartHandshake, Headphones, Shield, Zap, GraduationCap } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { useInViewCSS } from "@/hooks/use-in-view-css"

const featureIcons = [Award, Shield, GraduationCap, Headphones, Zap, HeartHandshake]
const featureColors = [
  "bg-red-50 text-medex-red",
  "bg-blue-50 text-blue-600",
  "bg-green-50 text-green-600",
  "bg-purple-50 text-purple-600",
  "bg-amber-50 text-amber-600",
  "bg-teal-50 text-teal-600",
]

export default function FeatureSection() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const [ref, isInView] = useInViewCSS("-60px")

  const features = Array.from({ length: 6 }, (_, i) => {
    const n = i + 1
    return {
      key: `feature_${n}`,
      icon: featureIcons[i],
      title: isAr ? (sc?.[`feature_${n}_title`] || "") : (sc?.[`feature_${n}_title_en`] || ""),
      desc: isAr ? (sc?.[`feature_${n}_desc`] || "") : (sc?.[`feature_${n}_desc_en`] || ""),
      color: featureColors[i],
    }
  }).filter(f => f.title)

  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#platform-features") return
    const timer = window.setTimeout(() => {
      document.getElementById("platform-features")?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 150)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <section
      id="platform-features"
      ref={ref as React.RefObject<HTMLElement>}
      className="relative scroll-mt-24 overflow-hidden bg-[var(--color-body-bg)] py-16 sm:py-24 lg:py-32"
      style={sectionSurfaceStyle(sc, "features")}
    >
      <div className="container relative mx-auto px-4">
        <div className={`mb-16 text-center lg:mb-20 ${isInView ? "reveal-visible" : "reveal-hidden"}`}>
          <span
            className={`mb-4 inline-block text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)] ${isInView ? "reveal-visible-scale" : "reveal-hidden-scale"}`}
          >
            {isAr ? "مميزات المنصة" : "Platform strengths"}
          </span>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-body-theme sm:text-4xl lg:text-5xl font-display">
            {isAr ? (sc?.features_title || "لماذا تختارنا") : (sc?.features_title_en || "Why Choose Us")}
          </h2>
          <p className="mx-auto max-w-lg text-base leading-relaxed text-body-theme-muted sm:text-lg">
            {isAr ? (sc?.features_subtitle || "نقدم لك أفضل تجربة تعليمية") : (sc?.features_subtitle_en || "We offer you the best learning experience")}
          </p>
        </div>

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => {
            const Icon = feature.icon
            return (
              <div
                key={feature.key}
                className={`group relative overflow-hidden rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm transition-all duration-300 hover:shadow-xl hover:border-medex-red/20 hover:-translate-y-1.5 ${isInView ? "reveal-card-visible" : "reveal-card"}`}
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div
                  className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${feature.color} transition-transform duration-300 group-hover:scale-110 ${isInView ? "reveal-icon-visible" : "reveal-icon"}`}
                  style={{ animationDelay: `${0.15 + i * 0.1}s` }}
                >
                  <Icon className="h-7 w-7" />
                </div>

                <span
                  className="pointer-events-none absolute end-4 top-4 select-none text-6xl sm:text-7xl font-black text-medex-dark opacity-[0.04]"
                >
                  0{i + 1}
                </span>

                <h3 className="mb-2 text-lg font-bold text-medex-dark sm:text-xl">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{feature.desc}</p>

                <div
                  className={`absolute bottom-0 start-0 h-[2px] bg-gradient-to-r from-medex-red/40 via-medex-red/20 to-transparent ${isInView ? "reveal-bar-visible" : "reveal-bar"}`}
                  style={{ animationDelay: `${0.5 + i * 0.1}s` }}
                />
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
