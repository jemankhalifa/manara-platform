"use client"

import { ArrowRight, Shield, Award, Users } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { CtaActionLink } from "@/components/cta/cta-action-link"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { useInViewCSS } from "@/hooks/use-in-view-css"
import { isManaraInstituteTenantConfig } from "@/lib/is-manara-institute-tenant"
import { manaraTenantCleanCopy } from "@/lib/manara-i18n-overrides"
import { getCoursesBrowseHref } from "@/lib/tenant-theme"

export function CTASection() {
  const [ref, isInView] = useInViewCSS("-80px")
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const coursesBrowseHref = getCoursesBrowseHref(themeCtx?.config?.pageConfig)
  const manaraTenant = isManaraInstituteTenantConfig(themeCtx?.config)
  const tenantHost =
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  const tenantBusinessName = (themeCtx?.config?.business_name || "")
    .toLowerCase()
    .trim()
  const isEmbryobloomTenant =
    tenantHost.includes("embryobloom-academy.e.anmka.com") ||
    tenantBusinessName.includes("embryobloom")
  const { branding } = usePlatformBranding()
  const ctaGradientClass = isEmbryobloomTenant
    ? "bg-gradient-to-br from-[#c16db0] to-[#a35b95]"
    : "bg-gradient-to-br from-medex-red to-red-700"
  const ctaShadow = isEmbryobloomTenant
    ? "0 0 80px rgba(193,109,176,0.22), 0 24px 48px -12px rgba(0,0,0,0.2)"
    : "0 0 80px rgba(235,45,60,0.15), 0 24px 48px -12px rgba(0,0,0,0.2)"

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className="py-14 sm:py-20 lg:py-28 px-4 bg-[var(--color-body-bg)]"
      style={sectionSurfaceStyle(sc, "cta")}
    >
      <div
        className={`container mx-auto relative overflow-hidden rounded-3xl ${ctaGradientClass} ${isInView ? "reveal-visible" : "reveal-hidden"}`}
        style={{ boxShadow: ctaShadow }}
      >
        <div className={`absolute rounded-full pointer-events-none w-64 h-64 bg-white/[0.06] -top-20 -start-20 blur-xl ${isEmbryobloomTenant ? "cta-float-calm" : "cta-float"}`} />
        <div className={`absolute rounded-full pointer-events-none w-48 h-48 bg-white/[0.04] top-1/2 end-10 blur-lg ${isEmbryobloomTenant ? "cta-float-calm" : "cta-float"}`} style={{ animationDelay: "1.5s" }} />
        <div className={`absolute rounded-full pointer-events-none w-32 h-32 bg-white/[0.03] bottom-10 start-1/3 blur-md ${isEmbryobloomTenant ? "cta-float-calm" : "cta-float"}`} style={{ animationDelay: "3s" }} />

        <div className="absolute inset-0 opacity-[0.05]" style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, white 0.5px, transparent 0)",
          backgroundSize: "24px 24px",
        }} />

        <div className="relative z-10 px-8 py-16 sm:px-12 sm:py-20 lg:px-20 lg:py-24 text-center">
          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm text-white/90 text-sm font-medium mb-8 border border-white/20 ${isInView ? "reveal-visible-scale" : "reveal-hidden-scale"}`}
            style={{ animationDelay: "0.2s" }}
          >
            <Shield className="w-4 h-4" />
            {manaraTenant
              ? manaraTenantCleanCopy(
                  isAr ? sc?.cta_badge : (sc?.cta_badge_en || sc?.cta_badge),
                  branding.platformName,
                  { tenantCfg: themeCtx?.config }
                )
              : isAr
                ? (sc?.cta_badge || branding.platformName)
                : (sc?.cta_badge_en || branding.platformName)}
          </div>

          <h2
            className={`text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6 max-w-3xl mx-auto leading-tight font-display ${isInView ? "reveal-visible" : "reveal-hidden"}`}
            style={{ animationDelay: "0.3s" }}
          >
            {manaraTenant
              ? manaraTenantCleanCopy(
                  isAr ? sc?.cta_title : (sc?.cta_title_en || sc?.cta_title),
                  isAr ? "ابدأ رحلتك التعليمية اليوم" : "Start Your Learning Journey Today",
                  { tenantCfg: themeCtx?.config }
                )
              : isAr
                ? (sc?.cta_title || "ابدأ رحلتك التعليمية اليوم")
                : (sc?.cta_title_en || "Start Your Learning Journey Today")}
          </h2>

          <p
            className={`text-lg text-white/80 mb-10 max-w-2xl mx-auto leading-relaxed ${isInView ? "reveal-visible" : "reveal-hidden"}`}
            style={{ animationDelay: "0.4s" }}
          >
            {manaraTenant
              ? manaraTenantCleanCopy(
                  isAr ? sc?.cta_subtitle : (sc?.cta_subtitle_en || sc?.cta_subtitle),
                  isAr ? "انضم إلى آلاف الطلاب واحصل على أفضل تجربة تعلم" : "Join thousands of students and get the best learning experience",
                  { tenantCfg: themeCtx?.config }
                )
              : isAr
                ? (sc?.cta_subtitle || "انضم إلى آلاف الطلاب واحصل على أفضل تجربة تعلم")
                : (sc?.cta_subtitle_en || "Join thousands of students and get the best learning experience")}
          </p>

          <div
            className={`flex flex-row flex-wrap gap-4 justify-center items-center ${isInView ? "reveal-visible" : "reveal-hidden"}`}
            style={{ animationDelay: "0.5s" }}
          >
            <Button
              asChild
              size="lg"
              className="w-auto shrink-0 bg-white text-medex-red hover:bg-gray-50 font-semibold px-8 shadow-xl group h-12 min-h-[48px] transition-transform duration-300 hover:scale-[1.03]"
            >
              <Link href={coursesBrowseHref} className="inline-flex w-auto items-center justify-center gap-2">
                {manaraTenant
                  ? manaraTenantCleanCopy(
                      isAr ? sc?.hero_cta_primary : (sc?.hero_cta_primary_en || sc?.hero_cta_primary),
                      isAr ? "ابدأ التعلم الآن" : "Start Learning Now",
                      { tenantCfg: themeCtx?.config }
                    )
                  : isAr
                    ? (sc?.hero_cta_primary || "ابدأ التعلم الآن")
                    : (sc?.hero_cta_primary_en || "Start Learning Now")}
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-auto shrink-0 border-2 border-white/30 text-white hover:bg-white/10 bg-transparent font-semibold px-8 backdrop-blur-sm h-12 min-h-[48px] transition-transform duration-300 hover:scale-[1.03]"
            >
              <CtaActionLink className="inline-flex w-auto items-center justify-center">
                {manaraTenant
                  ? manaraTenantCleanCopy(
                      isAr ? sc?.cta_button : (sc?.cta_button_en || sc?.cta_button),
                      isAr ? "سجل مجاناً" : "Register for Free",
                      { tenantCfg: themeCtx?.config }
                    )
                  : isAr
                    ? (sc?.cta_button || "سجل مجاناً")
                    : (sc?.cta_button_en || "Register for Free")}
              </CtaActionLink>
            </Button>
          </div>

          <div
            className={`mt-12 flex flex-wrap items-center justify-center gap-6 text-white/70 text-sm ${isInView ? "reveal-visible" : "reveal-hidden"}`}
            style={{ animationDelay: "0.7s" }}
          >
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              {manaraTenant
                ? manaraTenantCleanCopy(
                    isAr ? sc?.feature_1_title : (sc?.feature_1_title_en || sc?.feature_1_title),
                    isAr ? "محتوى متميز" : "Premium Content",
                    { tenantCfg: themeCtx?.config }
                  )
                : isAr
                  ? (sc?.feature_1_title || "محتوى متميز")
                  : (sc?.feature_1_title_en || "Premium Content")}
            </span>
            <span className="hidden sm:inline w-1 h-1 rounded-full bg-white/30" />
            <span className="flex items-center gap-1.5">
              <Shield className="w-4 h-4" />
              {manaraTenant
                ? manaraTenantCleanCopy(
                    isAr ? sc?.feature_2_title : (sc?.feature_2_title_en || sc?.feature_2_title),
                    isAr ? "شهادات معتمدة" : "Certified Diplomas",
                    { tenantCfg: themeCtx?.config }
                  )
                : isAr
                  ? (sc?.feature_2_title || "شهادات معتمدة")
                  : (sc?.feature_2_title_en || "Certified Diplomas")}
            </span>
            <span className="hidden sm:inline w-1 h-1 rounded-full bg-white/30" />
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              {manaraTenant
                ? manaraTenantCleanCopy(
                    isAr ? sc?.feature_6_title : (sc?.feature_6_title_en || sc?.feature_6_title),
                    isAr ? "مجتمع تعليمي" : "Learning Community",
                    { tenantCfg: themeCtx?.config }
                  )
                : isAr
                  ? (sc?.feature_6_title || "مجتمع تعليمي")
                  : (sc?.feature_6_title_en || "Learning Community")}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
