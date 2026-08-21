import Image from "next/image"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle,
  Download,
  GraduationCap,
  Shield,
  Star,
} from "lucide-react"
import type { Locale } from "@/lib/i18n"
import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { getCoursesBrowseHref } from "@/lib/tenant-theme"
import { cn } from "@/lib/utils"
import { isManaraInstituteTenantConfig } from "@/lib/is-manara-institute-tenant"
import { isAresTenant } from "@/lib/is-ares-tenant"
import {
  ENGLIZAWY_BRAND_COLOR,
  isEnglizawyTenant,
} from "@/lib/is-englizawy-tenant"
import {
  isCatalogFeatureEnabled,
  resolveCompanyProfilePdfUrl,
} from "@/lib/catalog-download"
import { MANARA_HERO_FALLBACK, manaraTenantCleanCopy } from "@/lib/manara-i18n-overrides"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { parseHeroFeatureCards } from "@/lib/site-content-grids"
import {
  DEFAULT_HERO_FEATURE_CARDS,
  isExternalHeroFeatureHref,
  normalizeHeroFeatureHref,
} from "@/lib/hero-feature-cards"
import { resolveLucideIcon } from "@/lib/lucide-icon-map"
import {
  MEDEX_HERO_V2_HEIGHT,
  MEDEX_HERO_V2_IMAGE_SIZES,
  MEDEX_HERO_V2_WIDTH,
  normalizeHeroLcpSrc,
} from "@/lib/hero-lcp"
import { toSameOriginUploadSrc } from "@/lib/utils"

const features = DEFAULT_HERO_FEATURE_CARDS

type MedexHeroV2StaticProps = {
  config: TenantThemeConfig
  locale: Locale
  dir: "rtl" | "ltr"
}

/** Server-rendered hero (layout v2) so LCP image paints before client JS hydrates. */
export function MedexHeroV2Static({ config, locale, dir }: MedexHeroV2StaticProps) {
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const sc = config.siteContent
  const coursesBrowseHref = getCoursesBrowseHref(config.pageConfig)
  const heroSecondaryHref = coursesBrowseHref === "/courses" ? "/courses" : "/contact"
  const host = config.tenantRequestHost || ""
  const aresTenant = isAresTenant(config, host)
  const englizawyTenant = isEnglizawyTenant(config, host)
  const catalogFeatureOn = isCatalogFeatureEnabled(sc)
  const companyProfilePdfUrl = resolveCompanyProfilePdfUrl(sc)
  const showCatalogCta = catalogFeatureOn && Boolean(companyProfilePdfUrl)
  const manaraTenant = isManaraInstituteTenantConfig(config)
  const mh = MANARA_HERO_FALLBACK[isAr ? "ar" : "en"]
  const platformName = config.business_name || config.siteContent?.site_name || ""

  const displayHeroBadge = manaraTenant
    ? manaraTenantCleanCopy(
        siteContentLocaleText(sc, locale, "hero_badge", "hero_badge_en"),
        mh.badge,
        { tenantCfg: config },
      )
    : siteContentLocaleText(sc, locale, "hero_badge", "hero_badge_en")
  const displayHeroTitle = manaraTenant
    ? manaraTenantCleanCopy(
        siteContentLocaleText(sc, locale, "hero_title", "hero_title_en"),
        mh.title,
        { tenantCfg: config },
      )
    : siteContentLocaleText(sc, locale, "hero_title", "hero_title_en")
  const displayHeroSubtitle = manaraTenant
    ? manaraTenantCleanCopy(
        siteContentLocaleText(sc, locale, "hero_subtitle", "hero_subtitle_en"),
        mh.subtitle,
        { tenantCfg: config },
      )
    : siteContentLocaleText(sc, locale, "hero_subtitle", "hero_subtitle_en")

  const heroImage = normalizeHeroLcpSrc(sc?.hero_image || "")
  const heroImageAlt = isAr
    ? (sc?.hero_title || platformName)
    : (sc?.hero_title_en || platformName)
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight
  const configuredCards = parseHeroFeatureCards(sc?.hero_features_json).filter((c) => c.enabled !== false)
  const displayCards = (configuredCards.length ? configuredCards : features).filter(
    (c) => (isAr ? c.title_ar : c.title_en) || (isAr ? c.desc_ar : c.desc_en),
  )

  return (
    <section className="relative overflow-hidden bg-[var(--color-body-bg)]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-32 right-0 h-[500px] w-[500px] rounded-full opacity-[0.06]"
          style={{ background: "var(--color-primary)" }}
        />
        <div
          className="absolute bottom-0 left-0 h-[400px] w-[400px] -translate-x-1/3 translate-y-1/3 rounded-full opacity-[0.04]"
          style={{ background: "var(--color-primary)" }}
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-4 sm:px-6 lg:px-20 lg:pb-6">
        <div
          className={cn(
            "flex flex-col gap-10 lg:flex-row lg:items-center lg:gap-16",
            isRtl ? "lg:flex-row" : "lg:flex-row-reverse",
          )}
        >
          <div className="relative flex-shrink-0 lg:w-[46%]">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {heroImage ? (
                <div className="relative mx-auto max-w-md overflow-hidden rounded-3xl bg-[color-mix(in_srgb,var(--color-body-text)_6%,var(--color-body-bg))] shadow-2xl lg:max-w-none">
                  <Image
                    src={toSameOriginUploadSrc(heroImage) || heroImage}
                    alt={heroImageAlt}
                    width={MEDEX_HERO_V2_WIDTH}
                    height={MEDEX_HERO_V2_HEIGHT}
                    priority
                    fetchPriority="high"
                    sizes={MEDEX_HERO_V2_IMAGE_SIZES}
                    quality={75}
                    className="h-[320px] w-full object-cover sm:h-[400px] lg:h-[480px]"
                  />
                </div>
              ) : (
                <div
                  className="flex h-[320px] w-full items-center justify-center rounded-3xl sm:h-[400px] lg:h-[480px]"
                  style={{ background: "color-mix(in srgb, var(--color-primary) 8%, transparent)" }}
                >
                  <GraduationCap className="h-24 w-24 opacity-20" style={{ color: "var(--color-primary)" }} />
                </div>
              )}

              <div
                className={cn(
                  "absolute -top-4 z-10 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl",
                  isRtl ? "-left-4 sm:-left-8" : "-right-4 sm:-right-8",
                )}
              >
                <BookOpen
                  className="h-10 w-10 shrink-0 rounded-xl p-2.5"
                  style={{
                    color: "var(--color-primary)",
                    background: "color-mix(in srgb, var(--color-primary) 12%, transparent)",
                  }}
                  aria-hidden
                />
                <div>
                  <p className="text-sm font-bold text-gray-800">
                    {isAr ? (sc?.feature_3_title || "تعلم عملي") : (sc?.feature_3_title_en || "Practical Learning")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500">
                    {isAr ? "مشاريع تطبيقية وحالات واقعية" : "Real-world projects & case studies"}
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "absolute -bottom-4 z-10 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl",
                  isRtl ? "-right-4 sm:-right-8" : "-left-4 sm:-left-8",
                )}
              >
                <CheckCircle className="h-10 w-10 shrink-0 rounded-xl bg-green-50 p-2.5 text-green-600" aria-hidden />
                <div>
                  <p className="text-sm font-bold text-gray-800">
                    {isAr ? (sc?.feature_2_title || "شهادات معتمدة") : (sc?.feature_2_title_en || "Certified Diplomas")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500">
                    {isAr ? "عزز سيرتك المهنية بشهادات موثوقة" : "Boost your career with trusted credentials"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className={cn("flex-1 text-center lg:text-start", isRtl ? "lg:text-right" : "lg:text-left")}>
            <div
              className={cn(
                "mb-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold",
                "border-[var(--color-primary)]/30 bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] text-[var(--color-primary)]",
              )}
            >
              <Shield className="h-4 w-4 shrink-0" />
              {displayHeroBadge}
            </div>

            <h1 className="font-medex mb-5 text-4xl font-bold leading-[1.15] tracking-tight text-body-theme sm:text-5xl lg:text-[3.4rem] xl:text-6xl">
              {displayHeroTitle}
            </h1>

            <p className="mx-auto mb-8 max-w-lg whitespace-pre-line text-base leading-relaxed text-body-theme-muted sm:text-lg lg:mx-0">
              {displayHeroSubtitle}
            </p>

            <div
              className={cn(
                "mb-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap",
                "justify-center lg:justify-start",
                isRtl ? "lg:justify-end" : "lg:justify-start",
              )}
            >
              {aresTenant ? (
                <>
                  {showCatalogCta && (
                    <a
                      href={companyProfilePdfUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-13 items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-90 active:scale-[0.98] sm:text-base"
                      style={{
                        background: "var(--color-primary)",
                        boxShadow: "0 4px 20px color-mix(in srgb, var(--color-primary) 30%, transparent)",
                      }}
                    >
                      <Download className="h-5 w-5 shrink-0" />
                      {isAr ? "الملف التعريفي / الكتالوج" : "Company Profile/Catalog"}
                    </a>
                  )}
                  <Link
                    href="/free-consultation"
                    className="inline-flex h-13 items-center justify-center gap-2 rounded-xl border-2 px-7 py-3.5 text-sm font-semibold transition hover:opacity-80 active:scale-[0.98] sm:text-base"
                    style={{
                      borderColor: "var(--color-primary)",
                      color: "var(--color-primary)",
                      background: "transparent",
                    }}
                  >
                    {isAr ? "احجز استشارتك الآن" : "Book Your Consultation Now"}
                  </Link>
                </>
              ) : showCatalogCta ? (
                <>
                  <a
                    href={companyProfilePdfUrl}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-13 items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-90 active:scale-[0.98] sm:text-base"
                    style={{
                      background: "var(--color-primary)",
                      boxShadow: "0 4px 20px color-mix(in srgb, var(--color-primary) 30%, transparent)",
                    }}
                  >
                    <Download className="h-5 w-5 shrink-0" />
                    {isAr ? "الملف التعريفي / الكتالوج" : "Company Profile/Catalog"}
                  </a>
                  <Link
                    href={heroSecondaryHref}
                    className="inline-flex h-13 items-center justify-center gap-2 rounded-xl border-2 px-7 py-3.5 text-sm font-semibold transition hover:opacity-80 active:scale-[0.98] sm:text-base"
                    style={{
                      borderColor: "var(--color-primary)",
                      color: "var(--color-primary)",
                      background: "transparent",
                    }}
                  >
                    {isAr ? "تواصل معنا" : "Contact Us"}
                    <ArrowIcon className="h-5 w-5 shrink-0" />
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href={coursesBrowseHref}
                    className="inline-flex h-13 items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-90 active:scale-[0.98] sm:text-base"
                    style={{
                      background: "var(--color-primary)",
                      boxShadow: "0 4px 20px color-mix(in srgb, var(--color-primary) 30%, transparent)",
                    }}
                  >
                    <GraduationCap className="h-5 w-5 shrink-0" />
                    {isAr
                      ? (sc?.hero_cta_primary || "استكشف الدورات")
                      : (sc?.hero_cta_primary_en || "Explore Courses")}
                  </Link>
                  <Link
                    href={heroSecondaryHref}
                    className="inline-flex h-13 items-center justify-center gap-2 rounded-xl border-2 px-7 py-3.5 text-sm font-semibold transition hover:opacity-80 active:scale-[0.98] sm:text-base"
                    style={{
                      borderColor: "var(--color-primary)",
                      color: "var(--color-primary)",
                      background: "transparent",
                    }}
                  >
                    {isAr
                      ? (sc?.hero_cta_secondary || "للمنظمات")
                      : (sc?.hero_cta_secondary_en || "For Organizations")}
                  </Link>
                </>
              )}
            </div>

            <div
              className={cn(
                "flex items-center gap-3",
                "justify-center lg:justify-start",
                isRtl ? "flex-row-reverse lg:flex-row lg:justify-end" : "lg:justify-start",
              )}
            >
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-9 w-9 rounded-full border-2 border-white"
                    style={{
                      background: `color-mix(in srgb, var(--color-primary) ${30 + i * 15}%, var(--color-secondary))`,
                    }}
                  />
                ))}
              </div>
              <div className={isRtl ? "text-right" : "text-left"}>
                <div className="mb-0.5 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-xs leading-tight text-body-theme-muted">
                  {isAr
                    ? "انضم إلى آلاف المتعلمين\nوطوّر مهاراتك عند الطلب."
                    : "Join thousands of learners\nand grow your skills on demand."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {displayCards.length > 0 ? (
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div
            className={cn(
              "grid grid-cols-2 gap-4",
              displayCards.length >= 5 ? "sm:grid-cols-3 lg:grid-cols-5" : "sm:grid-cols-4",
            )}
          >
            {displayCards.map((f, idx) => {
              const Icon = resolveLucideIcon(f.icon, GraduationCap)
              const accentColor = englizawyTenant ? ENGLIZAWY_BRAND_COLOR : "var(--color-primary)"
              const cardKey = `${f.title_en || f.title_ar || "card"}-${idx}`
              const href = normalizeHeroFeatureHref(f.href, host)
              const cardClassName = cn(
                "flex flex-col items-center gap-3 rounded-2xl px-4 py-5 text-center transition hover:shadow-md",
                englizawyTenant
                  ? "border border-[#b94b7a]/20 bg-white shadow-sm"
                  : "border border-[var(--color-body-text)]/8 bg-[color-mix(in_srgb,var(--color-body-text)_3%,var(--color-body-bg))]",
                href && "cursor-pointer hover:-translate-y-0.5",
              )
              const cardBody = (
                <>
                  <Icon
                    className="h-12 w-12 rounded-full p-3"
                    style={{
                      color: accentColor,
                      background: englizawyTenant
                        ? `color-mix(in srgb, ${ENGLIZAWY_BRAND_COLOR} 12%, white)`
                        : "color-mix(in srgb, var(--color-primary) 12%, transparent)",
                    }}
                    aria-hidden
                  />
                  <p
                    className={cn("text-sm font-semibold leading-snug", !englizawyTenant && "text-body-theme")}
                    style={englizawyTenant ? { color: ENGLIZAWY_BRAND_COLOR } : undefined}
                  >
                    {isAr ? f.title_ar : f.title_en}
                  </p>
                  <p
                    className={cn("mt-1 text-[11px] leading-relaxed", !englizawyTenant && "text-body-theme-muted")}
                    style={englizawyTenant ? { color: ENGLIZAWY_BRAND_COLOR } : undefined}
                  >
                    {isAr ? f.desc_ar : f.desc_en}
                  </p>
                </>
              )

              if (href && isExternalHeroFeatureHref(href)) {
                return (
                  <a
                    key={cardKey}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cardClassName}
                  >
                    {cardBody}
                  </a>
                )
              }

              if (href) {
                return (
                  <Link key={cardKey} href={href} className={cardClassName}>
                    {cardBody}
                  </Link>
                )
              }

              return (
                <div key={cardKey} className={cardClassName}>
                  {cardBody}
                </div>
              )
            })}
          </div>
        </div>
      ) : null}
    </section>
  )
}
