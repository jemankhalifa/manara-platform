"use client"

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense, lazy } from "react"
import { ThemeConfigContext, type ThemeConfigContextValue } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { DEFAULT_TENANT_THEME, DEFAULT_SITE_CONTENT, type TenantThemeConfig } from "@/lib/tenant-theme"
import { applyTenantThemeToDocument } from "@/lib/apply-tenant-theme"
import { Navbar } from "@/components/navbar/navbar"
import { MedexHeroSection } from "@/components/home/medex-hero-section"
import { TmceduHeroSection } from "@/components/home/tmcedu/tmcedu-hero-section"
import { isTmceduTenant } from "@/lib/tmcedu"
import { HomeCategoryGrid } from "@/components/home/home-category-grid"
import { Footer } from "@/components/footer/footer"
import { SpeakoraFooter } from "@/components/home/speakora/speakora-footer"
import { isSpeakoraTenant } from "@/lib/is-speakora-tenant"
import { SpeakoraHeroSection } from "@/components/home/speakora/speakora-hero-section"
import { SpeakoraValuePropsBar } from "@/components/home/speakora/speakora-value-props-bar"
import { SpeakoraCoursesSection } from "@/components/home/speakora/speakora-courses-section"
import { SpeakoraWhySection } from "@/components/home/speakora/speakora-why-section"
import { SpeakoraAboutSection } from "@/components/home/speakora/speakora-about-section"
import { SpeakoraTestimonialsSection } from "@/components/home/speakora/speakora-testimonials-section"
import { SpeakoraCtaBanner } from "@/components/home/speakora/speakora-cta-banner"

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
const TestimonialsSection = lazy(() =>
  import("@/components/testimonials/testimonials-section").then((m) => ({ default: m.TestimonialsSection }))
)
const CTASection = lazy(() =>
  import("@/components/cta/cta-section").then((m) => ({ default: m.CTASection }))
)
const AboutPreviewSection = lazy(() => import("@/components/home/about-preview-section"))

const SECTION_LABELS: Record<string, string> = {
  navbar: "شريط التنقل",
  hero: "البانر الرئيسي",
  categories: "التصنيفات",
  latest_products: "أحدث المنتجات",
  services: "الخدمات (خطوات)",
  personal_partners: "شركاء أفراد",
  corporate_partners: "شركاء مؤسسات",
  partners: "الشركاء",
  features: "المميزات",
  courses: "الدورات",
  instructors: "المدربون",
  about: "من نحن",
  testimonials: "قالوا عنا",
  cta: "دعوة للعمل",
  footer: "الفوتر",
  speakora_hero: "بانر Speakora",
  speakora_value_props: "شريط المميزات",
  speakora_courses: "الكورسات",
  speakora_why: "لماذا Speakora",
  speakora_about: "عن المدرسة",
  speakora_testimonials: "آراء الطلاب",
  speakora_cta: "احجز الآن",
}

const SPEAKORA_DEFAULT_SECTION_ORDER = [
  "navbar",
  "speakora_hero",
  "speakora_value_props",
  "speakora_courses",
  "speakora_why",
  "speakora_about",
  "speakora_testimonials",
  "speakora_cta",
  "footer",
]

const DEFAULT_SECTION_ORDER = [
  "navbar", "hero", "categories", "services", "latest_products",
  "personal_partners", "corporate_partners", "partners",
  "features", "courses", "instructors", "about", "cta", "testimonials", "footer",
]

function SectionWrapper({
  id, selected, hovered, onHover, onClick, siteContent, children,
}: {
  id: string
  selected: boolean
  hovered: boolean
  onHover: (id: string | null) => void
  onClick: (id: string) => void
  siteContent: Record<string, string>
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (selected && ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "center" })
    }
  }, [selected])

  const overrideStyle: React.CSSProperties = { ...sectionSurfaceStyle(siteContent, id) }
  const borderRad = siteContent[`${id}_border_radius`]
  if (borderRad) overrideStyle.borderRadius = `${borderRad}px`
  const textAlign = siteContent[`${id}_text_align`]
  if (textAlign === "center" || textAlign === "left" || textAlign === "right") {
    overrideStyle.textAlign = textAlign
  }

  const hasOverrides = Object.keys(overrideStyle).length > 0

  return (
    <div
      ref={ref}
      data-section-id={id}
      className="relative group/section"
      onMouseEnter={() => onHover(id)}
      onMouseLeave={() => onHover(null)}
      onClick={(e) => { e.stopPropagation(); onClick(id) }}
      style={{ cursor: "pointer", ...overrideStyle, position: "relative" }}
    >
      <div className="pointer-events-none">{children}</div>
      <div
        className={`absolute inset-0 z-[100] pointer-events-none transition-all duration-150 ${
          selected
            ? "ring-2 ring-inset ring-violet-500 bg-violet-500/[0.04]"
            : hovered
              ? "ring-2 ring-inset ring-violet-300/60 bg-violet-500/[0.02]"
              : ""
        }`}
      >
        <div
          className={`absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-lg backdrop-blur-sm transition-all duration-150 ${
            selected
              ? "bg-violet-600 text-white scale-100 opacity-100"
              : hovered
                ? "bg-white/95 text-violet-700 border border-violet-200 scale-100 opacity-100"
                : "scale-95 opacity-0"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-current opacity-60" />
          {SECTION_LABELS[id] || id}
        </div>
      </div>
    </div>
  )
}

const SectionFallback = () => <div className="min-h-[200px] bg-white animate-pulse" aria-hidden />

interface CustomElement {
  id: string
  type: "button" | "image"
  section: string
  text_ar?: string
  text_en?: string
  link?: string
  style?: "primary" | "secondary" | "outline"
  src?: string
  alt?: string
}

function CustomElementsRenderer({
  sectionId, elements, primary,
}: {
  sectionId: string
  elements: CustomElement[]
  primary: string
}) {
  const sectionElements = elements.filter((e) => e.section === sectionId)
  if (sectionElements.length === 0) return null

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 py-4 px-6">
      {sectionElements.map((el) => {
        if (el.type === "button") {
          const isOutline = el.style === "outline"
          const isSecondary = el.style === "secondary"
          return (
            <a
              key={el.id}
              href={el.link || "#"}
              onClick={(e) => e.preventDefault()}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                isOutline
                  ? "border-2 bg-transparent"
                  : isSecondary
                    ? "bg-gray-100 text-gray-800"
                    : "text-white shadow-lg"
              }`}
              style={
                isOutline
                  ? { borderColor: primary, color: primary }
                  : isSecondary
                    ? {}
                    : { backgroundColor: primary }
              }
            >
              {el.text_ar || el.text_en || "زر"}
            </a>
          )
        }
        if (el.type === "image") {
          return (
            <img
              key={el.id}
              src={el.src || ""}
              alt={el.alt || ""}
              className="max-h-40 rounded-xl object-contain border border-gray-100"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
            />
          )
        }
        return null
      })}
    </div>
  )
}

export default function EditorPreviewPage() {
  const [config, setConfig] = useState<TenantThemeConfig>({
    ...DEFAULT_TENANT_THEME,
    siteContent: { ...DEFAULT_SITE_CONTENT },
  })
  const [selectedSection, setSelectedSection] = useState<string | null>(null)
  const [hoveredSection, setHoveredSection] = useState<string | null>(null)
  const [interactiveMode, setInteractiveMode] = useState(false)
  const [customElements, setCustomElements] = useState<CustomElement[]>([])

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      const data = e.data
      if (!data || typeof data.type !== "string") return
      switch (data.type) {
        case "EDITOR_INIT":
        case "EDITOR_CONFIG_UPDATE": {
          setConfig((prev) => ({
            ...prev,
            siteContent: { ...DEFAULT_SITE_CONTENT, ...(data.siteContent || {}) },
            theme: { ...DEFAULT_TENANT_THEME.theme, ...(data.theme || {}) },
            sectionConfig: { ...DEFAULT_TENANT_THEME.sectionConfig, ...(data.sectionConfig || {}) },
            pageConfig: { ...DEFAULT_TENANT_THEME.pageConfig, ...(data.pageConfig || {}) },
            enabled_features: {
              ...DEFAULT_TENANT_THEME.enabled_features,
              ...(data.enabled_features || {}),
            },
            primary_color: data.theme?.primary_color || prev.primary_color,
            logo_url: data.logo || prev.logo_url,
            business_name: data.business_name || prev.business_name,
            tenantRequestHost: data.tenant_subdomain
              ? `${String(data.tenant_subdomain).replace(/\.e\.anmka\.com$/i, "")}.e.anmka.com`
              : prev.tenantRequestHost,
          }))
          if (data.customElements) {
            setCustomElements(data.customElements)
          }
          break
        }
        case "EDITOR_SELECT_SECTION":
          setSelectedSection(data.sectionId || null)
          break
        case "EDITOR_SET_INTERACTIVE":
          setInteractiveMode(!!data.interactive)
          if (data.interactive) {
            setSelectedSection(null)
            setHoveredSection(null)
          }
          break
      }
    }
    window.addEventListener("message", handler)
    window.parent.postMessage({ type: "PREVIEW_READY" }, "*")
    return () => window.removeEventListener("message", handler)
  }, [])

  useEffect(() => {
    applyTenantThemeToDocument(config)
  }, [config])

  useEffect(() => {
    if (interactiveMode) return
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.closest("a")) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    document.addEventListener("click", handler, true)
    return () => document.removeEventListener("click", handler, true)
  }, [interactiveMode])

  const handleSectionClick = useCallback(
    (sectionId: string) => {
      if (interactiveMode) return
      setSelectedSection(sectionId)
      window.parent.postMessage({ type: "SECTION_CLICKED", sectionId }, "*")
    },
    [interactiveMode]
  )

  const isSectionVisible = useCallback(
    (key: string) => (config.sectionConfig as any)[key] !== false,
    [config.sectionConfig]
  )

  const contextValue: ThemeConfigContextValue = useMemo(
    () => ({
      config,
      loading: false,
      refreshing: false,
      ready: true,
      error: null,
      refresh: async () => {},
      isFeatureEnabled: (key) => (config.enabled_features as any)?.[key] === true,
      isCourseFieldEnabled: (key) => config.course_field_controls?.[key] === true,
    }),
    [config]
  )

  const tmceduPreview = useMemo(
    () =>
      isTmceduTenant(
        config.tenantRequestHost ||
          (typeof window !== "undefined" ? window.location.hostname : ""),
        config.business_name,
        config.siteContent?.site_name
      ),
    [config.business_name, config.siteContent?.site_name, config.tenantRequestHost]
  )

  const speakoraPreview = useMemo(
    () => isSpeakoraTenant(config, config.tenantRequestHost),
    [config, config.tenantRequestHost]
  )

  const sectionOrder = useMemo(() => {
    try {
      const saved = config.siteContent?.section_order_json
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          const hasSpeakora = parsed.some((id: string) => String(id).startsWith("speakora_"))
          if (speakoraPreview && !hasSpeakora) {
            return SPEAKORA_DEFAULT_SECTION_ORDER
          }
          const middle = parsed.filter((id: string) => id !== "navbar" && id !== "footer")
          return ["navbar", ...middle, "footer"]
        }
      }
    } catch {}
    return speakoraPreview ? SPEAKORA_DEFAULT_SECTION_ORDER : DEFAULT_SECTION_ORDER
  }, [config.siteContent?.section_order_json, speakoraPreview])

  const primary = config.theme?.primary_color || config.primary_color || "#EB2D3C"
  const sc = config.siteContent || {}

  const wrapperProps = (id: string) => ({
    id,
    selected: !interactiveMode && selectedSection === id,
    hovered: !interactiveMode && hoveredSection === id,
    onHover: interactiveMode ? (() => {}) as any : setHoveredSection,
    onClick: handleSectionClick,
    siteContent: sc,
  })

  const SECTION_MAP: Record<string, { visible: boolean; component: React.ReactNode }> = speakoraPreview
    ? {
        navbar: { visible: true, component: <Navbar /> },
        speakora_hero: { visible: true, component: <SpeakoraHeroSection /> },
        speakora_value_props: { visible: true, component: <SpeakoraValuePropsBar /> },
        speakora_courses: { visible: true, component: <SpeakoraCoursesSection /> },
        speakora_why: { visible: true, component: <SpeakoraWhySection /> },
        speakora_about: { visible: true, component: <SpeakoraAboutSection /> },
        speakora_testimonials: { visible: true, component: <SpeakoraTestimonialsSection /> },
        speakora_cta: { visible: true, component: <SpeakoraCtaBanner /> },
        footer: { visible: true, component: <SpeakoraFooter /> },
      }
    : {
    navbar: { visible: true, component: <Navbar /> },
    hero: {
      visible: isSectionVisible("hero"),
      component: tmceduPreview ? <TmceduHeroSection /> : <MedexHeroSection />,
    },
    categories: { visible: isSectionVisible("categories"), component: <HomeCategoryGrid /> },
    latest_products: { visible: isSectionVisible("latest_products"), component: <Suspense fallback={<SectionFallback />}><LatestProductsSection /></Suspense> },
    services: { visible: isSectionVisible("services"), component: <Suspense fallback={<SectionFallback />}><ServicesInfographicSection /></Suspense> },
    personal_partners: { visible: isSectionVisible("personal_partners"), component: <Suspense fallback={<SectionFallback />}><PersonalPartnersCarouselSection /></Suspense> },
    corporate_partners: { visible: isSectionVisible("corporate_partners"), component: <Suspense fallback={<SectionFallback />}><CorporatePartnersCarouselSection /></Suspense> },
    partners: { visible: isSectionVisible("partners"), component: <Suspense fallback={<SectionFallback />}><PartnersSection /></Suspense> },
    features: { visible: isSectionVisible("features"), component: <Suspense fallback={<SectionFallback />}><FeatureSection /></Suspense> },
    courses: { visible: isSectionVisible("courses"), component: <Suspense fallback={<SectionFallback />}><CoursesSection /></Suspense> },
    instructors: { visible: isSectionVisible("instructors"), component: <Suspense fallback={<SectionFallback />}><InstructorsSection /></Suspense> },
    about: { visible: isSectionVisible("about"), component: <Suspense fallback={<SectionFallback />}><AboutPreviewSection /></Suspense> },
    testimonials: { visible: isSectionVisible("testimonials"), component: <Suspense fallback={<SectionFallback />}><TestimonialsSection /></Suspense> },
    cta: { visible: isSectionVisible("cta"), component: <Suspense fallback={<SectionFallback />}><CTASection /></Suspense> },
    footer: { visible: true, component: <Footer /> },
  }

  return (
    <ThemeConfigContext.Provider value={contextValue}>
      <style>{`
        body { margin: 0 !important; padding: 0 !important; }
        .fixed.bottom-0.inset-x-0.z-50 { display: none !important; }
      `}</style>
      <main className="relative bg-white min-h-screen" dir="rtl">
        {sectionOrder.map((id) => {
          const entry = SECTION_MAP[id]
          if (!entry || !entry.visible) return null
          return (
            <React.Fragment key={id}>
              <SectionWrapper {...wrapperProps(id)}>
                {entry.component}
              </SectionWrapper>
              <CustomElementsRenderer sectionId={id} elements={customElements} primary={primary} />
            </React.Fragment>
          )
        })}
      </main>
    </ThemeConfigContext.Provider>
  )
}
