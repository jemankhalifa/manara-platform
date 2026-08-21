"use client"

import { useState, useEffect, lazy, Suspense, type ReactNode } from "react"
import { Navbar } from "@/components/navbar/navbar"
import { MedexHeroSection } from "@/components/home/medex-hero-section"
import { HomeDbCategoriesGrid } from "@/components/home/home-db-categories-grid"
import WhyEmbryoBloomSection from "@/components/home/why-embryobloom-section"
import EmbryobloomSupportSection from "@/components/home/embryobloom-support-section"
import { Footer } from "@/components/footer/footer"
import { fetchInstructorsEnabledDeduped, readInstructorsEnabledFromStorage } from "@/lib/instructors-enabled-once"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import HomeGlobalPlansSection from "@/components/home/home-global-plans-section"
import { MarketingPageBuilderSection } from "@/components/page-builder/marketing-page-builder-section"
import ScrollRevealSection from "@/components/home/scroll-reveal-section"
import { isManaraInstituteTenantHost, isManaraInstituteTenantConfig } from "@/lib/is-manara-institute-tenant"
import { isEmbryobloomAcademyHostname, isEmbryobloomAcademyConfig } from "@/lib/is-embryobloom-academy-tenant"
import { isPhysicsCodeTenant } from "@/lib/is-physics-code-tenant"
import { isGoalsTargetsTenant } from "@/lib/goals-targets"
import { isSpeakoraTenant, isSpeakoraTenantHost } from "@/lib/is-speakora-tenant"
import { isAresTenant } from "@/lib/is-ares-tenant"
import { isTmceduTenant, isTmceduTenantHost } from "@/lib/tmcedu"
import { isMathapexTenant, isMathapexTenantHost } from "@/lib/mathapex"
import { isDneSatTenant } from "@/lib/is-dne-sat-tenant"

// Tenant-specific homepages/heroes are code-split so each tenant only ships its own.
const MedexHeroSectionV2 = lazy(() =>
  import("@/components/home/medex-hero-section-v2").then((m) => ({ default: m.MedexHeroSectionV2 }))
)
const MathapexHomePage = lazy(() =>
  import("@/components/mathapex/mathapex-home-page").then((m) => ({ default: m.MathapexHomePage }))
)
const DnesatHeroSection = lazy(() =>
  import("@/components/home/dnesat/dnesat-hero-section").then((m) => ({ default: m.DnesatHeroSection }))
)
const SpeakoraHomePage = lazy(() =>
  import("@/components/home/speakora/speakora-home-page").then((m) => ({ default: m.SpeakoraHomePage }))
)
const TmceduHomeSections = lazy(() =>
  import("@/components/home/tmcedu/tmcedu-home-sections").then((m) => ({ default: m.TmceduHomeSections }))
)
const GoalsTargetsHomeSections = lazy(() =>
  import("@/components/home/goals-targets-home-sections").then((m) => ({ default: m.GoalsTargetsHomeSections }))
)
const GoalsTargetsHeroSection = lazy(() =>
  import("@/components/home/goals-targets-hero-section").then((m) => ({ default: m.GoalsTargetsHeroSection }))
)
const ManaraCertificateVerifySection = lazy(() =>
  import("@/components/home/manara-certificate-verify-section").then((m) => ({ default: m.ManaraCertificateVerifySection }))
)

const LatestProductsSection = lazy(() => import("@/components/home/latest-products-section"))
const ServicesInfographicSection = lazy(() => import("@/components/home/services-infographic-section"))
const PersonalPartnersCarouselSection = lazy(() =>
  import("@/components/home/personal-partners-carousel-section")
)
const CorporatePartnersCarouselSection = lazy(() =>
  import("@/components/home/corporate-partners-carousel-section")
)
const PartnersSection = lazy(() => import("@/components/home/partners-section"))
const FeatureSection = lazy(() => import("@/components/features/feature-section"))
const CoursesSection = lazy(() => import("@/components/courses/courses-section"))
const InstructorsSection = lazy(() => import("@/components/instructors/instructors-section"))
const UpcomingCoursesSection = lazy(() => import("@/components/home/upcoming-courses-section"))
const MasterclassesShowcaseSection = lazy(() => import("@/components/home/masterclasses-showcase-section"))
const HomeFaqSection = lazy(() => import("@/components/home/home-faq-section"))
const TestimonialsSection = lazy(() => import("@/components/testimonials/testimonials-section").then((m) => ({ default: m.TestimonialsSection })))
const CTASection = lazy(() => import("@/components/cta/cta-section").then((m) => ({ default: m.CTASection })))
const AboutPreviewSection = lazy(() => import("@/components/home/about-preview-section"))

const SectionFallback = () => <div className="min-h-[300px] bg-[var(--color-body-bg)]" aria-hidden />

function themeConfigLooksLikeMoneyMap(
  cfg:
    | { business_name?: string; siteContent?: { site_name?: string } }
    | undefined
): boolean {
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

export function TenantHomePage({ serverHero }: { serverHero?: ReactNode }) {
  const [instructorsEnabled, setInstructorsEnabled] = useState(true)
  const themeCtx = useThemeConfigOptional()
  const tenantReady = themeCtx?.ready ?? true
  const sectionConfig = themeCtx?.config?.sectionConfig
  const generalSettings = themeCtx?.config?.generalSettings
  const homeLayout = themeCtx?.config?.siteContent?.home_layout || "1"
  const subscriptionsEnabled = themeCtx?.config?.enabled_features?.subscriptions === true
  const aresHomeTenant = isAresTenant(themeCtx?.config, themeCtx?.config?.tenantRequestHost)
  const [isMoneyMapTenant, setIsMoneyMapTenant] = useState(false)
  const [embryoBloomHostOnly, setEmbryoBloomHostOnly] = useState(() =>
    typeof window !== "undefined" ? isEmbryobloomAcademyHostname(window.location.hostname) : false
  )
  const [isManaraTenant, setIsManaraTenant] = useState(false)
  const [goalsTargetsHost, setGoalsTargetsHost] = useState(false)
  const [speakoraHost, setSpeakoraHost] = useState(false)
  const [tmceduHost, setTmceduHost] = useState(false)
  const [mathapexHost, setMathapexHost] = useState(false)
  const isEmbryoBloomTenant =
    embryoBloomHostOnly || isEmbryobloomAcademyConfig(themeCtx?.config)

  const isSectionVisible = (key: string) => {
    if (!sectionConfig) return true
    return (sectionConfig as Record<string, boolean>)[key] !== false
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase()
      setIsMoneyMapTenant(
        host.includes("money-map.") ||
          /money[-_.]?map/i.test(host) ||
          host.replace(/-/g, "").includes("moneymap")
      )
      setEmbryoBloomHostOnly(isEmbryobloomAcademyHostname(window.location.hostname))
      setIsManaraTenant(isManaraInstituteTenantHost(window.location.hostname))
      setGoalsTargetsHost(isGoalsTargetsTenant(host, themeCtx?.config?.business_name, themeCtx?.config?.siteContent?.site_name))
      setSpeakoraHost(isSpeakoraTenantHost(host))
      setTmceduHost(isTmceduTenantHost(host))
      setMathapexHost(isMathapexTenantHost(host))
    }
  }, [themeCtx?.config?.business_name, themeCtx?.config?.siteContent?.site_name])

  const speakoraHome =
    speakoraHost ||
    isSpeakoraTenant(themeCtx?.config, typeof window !== "undefined" ? window.location.hostname : "")

  const goalsTargetsHome =
    goalsTargetsHost ||
    isGoalsTargetsTenant(
      typeof window !== "undefined" ? window.location.hostname : "",
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name
    )

  const tmceduHome =
    tmceduHost ||
    isTmceduTenant(
      typeof window !== "undefined" ? window.location.hostname : "",
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name
    )

  const mathapexHome =
    mathapexHost ||
    isMathapexTenant(
      typeof window !== "undefined" ? window.location.hostname : "",
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name
    )

  const dnesatHost =
    typeof window !== "undefined" ? window.location.hostname : ""
  const dnesatHeroOnly = isDneSatTenant(themeCtx?.config, dnesatHost)

  const moneyMapHome =
    isMoneyMapTenant || themeConfigLooksLikeMoneyMap(themeCtx?.config)

  const manaraHome =
    isManaraTenant || isManaraInstituteTenantConfig(themeCtx?.config)

  useEffect(() => {
    const syncFromStorage = () => {
      const v = readInstructorsEnabledFromStorage()
      if (v !== null) setInstructorsEnabled(v)
    }
    void fetchInstructorsEnabledDeduped().then(setInstructorsEnabled).catch(() => {})
    window.addEventListener("instructors-toggle", syncFromStorage)
    window.addEventListener("storage", syncFromStorage)
    return () => {
      window.removeEventListener("instructors-toggle", syncFromStorage)
      window.removeEventListener("storage", syncFromStorage)
    }
  }, [])

  const showInstructors = instructorsEnabled
    && isSectionVisible("instructors")
    && generalSettings?.multi_trainer !== false

  if (!tenantReady) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[var(--color-body-bg)]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-2 border-gray-200 border-t-gray-500 animate-spin" />
          <div className="h-2 w-40 rounded bg-gray-100 animate-pulse" />
        </div>
      </main>
    )
  }

  if (speakoraHome) {
    return (
      <main className="relative min-h-screen bg-white">
        <Navbar />
        <Suspense fallback={<SectionFallback />}>
          <SpeakoraHomePage />
        </Suspense>
        <Footer />
      </main>
    )
  }

  if (tmceduHome) {
    return (
      <main className="relative min-h-screen bg-[var(--color-body-bg)]">
        <Navbar />
        <Suspense fallback={<SectionFallback />}>
          <TmceduHomeSections />
        </Suspense>
        <Footer />
      </main>
    )
  }

  if (mathapexHome) {
    return (
      <Suspense fallback={<SectionFallback />}>
        <MathapexHomePage />
      </Suspense>
    )
  }

  return (
    <main className="relative min-h-screen bg-[var(--color-body-bg)]">
      <Navbar />
      {isSectionVisible("hero") &&
        (serverHero ??
          (dnesatHeroOnly ? (
            <Suspense fallback={<SectionFallback />}>
              <DnesatHeroSection />
            </Suspense>
          ) : goalsTargetsHome ? (
            <Suspense fallback={<SectionFallback />}>
              <GoalsTargetsHeroSection />
            </Suspense>
          ) : homeLayout === "2" ? (
            <Suspense fallback={<SectionFallback />}>
              <MedexHeroSectionV2 />
            </Suspense>
          ) : (
            <MedexHeroSection />
          )))}
      {goalsTargetsHome && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <Suspense fallback={<SectionFallback />}>
            <GoalsTargetsHomeSections />
          </Suspense>
        </ScrollRevealSection>
      )}
      {subscriptionsEnabled && !moneyMapHome && !goalsTargetsHome && !aresHomeTenant && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <HomeGlobalPlansSection />
        </ScrollRevealSection>
      )}
      {isSectionVisible("why_embryobloom") && !manaraHome && !goalsTargetsHome && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <WhyEmbryoBloomSection />
        </ScrollRevealSection>
      )}
      {isSectionVisible("categories") && !goalsTargetsHome && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <HomeDbCategoriesGrid />
        </ScrollRevealSection>
      )}
      {isSectionVisible("services") && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <ServicesInfographicSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {isSectionVisible("latest_products") && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <LatestProductsSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {isSectionVisible("personal_partners") && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <PersonalPartnersCarouselSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {isSectionVisible("corporate_partners") && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <CorporatePartnersCarouselSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {isSectionVisible("partners") && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <PartnersSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {isSectionVisible("features") && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <FeatureSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {mathapexHome && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <MathapexBooksSection />
        </ScrollRevealSection>
      )}
      {isSectionVisible("courses") && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            {mathapexHome ? <MathapexCoursesSection /> : <CoursesSection />}
          </ScrollRevealSection>
        </Suspense>
      )}
      {isMoneyMapTenant && isSectionVisible("masterclasses") && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <UpcomingCoursesSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {/* Page Builder blocks for Home appear under Featured Courses */}
      {!goalsTargetsHome && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <MarketingPageBuilderSection pageKey="home" />
        </ScrollRevealSection>
      )}
      {isSectionVisible("embryobloom_support") && !manaraHome && !goalsTargetsHome && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <EmbryobloomSupportSection />
        </ScrollRevealSection>
      )}
      {showInstructors && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            {!isMoneyMapTenant && <InstructorsSection />}
          </ScrollRevealSection>
        </Suspense>
      )}
      {isSectionVisible("about") && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <AboutPreviewSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {isSectionVisible("cta") && !goalsTargetsHome && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <CTASection />
          </ScrollRevealSection>
        </Suspense>
      )}
      {isMoneyMapTenant && isSectionVisible("faq_home") && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            <HomeFaqSection embeddedOnMoneyMapHome />
          </ScrollRevealSection>
        </Suspense>
      )}
      {subscriptionsEnabled && moneyMapHome && !aresHomeTenant && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <HomeGlobalPlansSection />
        </ScrollRevealSection>
      )}
      {manaraHome && (
        <ScrollRevealSection enabled={isEmbryoBloomTenant}>
          <Suspense fallback={<SectionFallback />}>
            <ManaraCertificateVerifySection />
          </Suspense>
        </ScrollRevealSection>
      )}
      {isSectionVisible("testimonials") && !goalsTargetsHome && !isPhysicsCodeTenant("", themeCtx?.config) && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection enabled={isEmbryoBloomTenant}>
            {mathapexHome ? <MathapexTestimonialsSection /> : <TestimonialsSection />}
          </ScrollRevealSection>
        </Suspense>
      )}
      <Footer />
    </main>
  )
}
