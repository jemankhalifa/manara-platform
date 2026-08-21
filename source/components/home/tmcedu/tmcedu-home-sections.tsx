"use client"

import { lazy, Suspense, type ReactNode } from "react"
import ScrollRevealSection from "@/components/home/scroll-reveal-section"
import HomeGlobalPlansSection from "@/components/home/home-global-plans-section"
import { SuccessStoriesBlock } from "@/components/page-builder/blocks/success-stories-block"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  getHomeSuccessStoriesBlock,
  parseTmceduHomeSectionOrder,
  type TmceduHomeSectionId,
} from "@/lib/tmcedu"
import { TmceduHeroSection } from "@/components/home/tmcedu/tmcedu-hero-section"
import { TmceduServicesSection } from "@/components/home/tmcedu/tmcedu-services-section"
import { TmceduStudentProjectsSection } from "@/components/home/tmcedu/tmcedu-student-projects-section"
import { TmceduTrustSection } from "@/components/home/tmcedu/tmcedu-trust-section"
import { TmceduStudentLeaderboardSection } from "@/components/home/tmcedu/tmcedu-student-leaderboard-section"
import { TmceduTestimonialsSection } from "@/components/home/tmcedu/tmcedu-testimonials-section"
import { TmceduFaqSection } from "@/components/home/tmcedu/tmcedu-faq-section"

const AboutPreviewSection = lazy(() => import("@/components/home/about-preview-section"))
const CTASection = lazy(() => import("@/components/cta/cta-section").then((m) => ({ default: m.CTASection })))

const SectionFallback = () => <div className="min-h-[300px] bg-[var(--color-body-bg)]" aria-hidden />

export function TmceduHomeSections() {
  const themeCtx = useThemeConfigOptional()
  const sectionConfig = themeCtx?.config?.sectionConfig as Record<string, boolean> | undefined
  const sc = themeCtx?.config?.siteContent
  const themeReady = themeCtx?.ready ?? true
  const subscriptionsEnabled =
    !themeReady || themeCtx?.config?.enabled_features?.subscriptions === true
  const successStoriesBlock = getHomeSuccessStoriesBlock(themeCtx?.config?.pageBuilderConfig)

  const isSectionVisible = (key: string) => {
    if (!themeReady || !sectionConfig) return true
    return sectionConfig[key] !== false
  }

  const sectionEntries: Record<
    TmceduHomeSectionId,
    { visible: boolean; node: ReactNode }
  > = {
    hero: {
      visible: isSectionVisible("hero"),
      node: <TmceduHeroSection />,
    },
    about: {
      visible: isSectionVisible("about"),
      node: (
        <Suspense fallback={<SectionFallback />}>
          <AboutPreviewSection />
        </Suspense>
      ),
    },
    services: {
      visible: isSectionVisible("services"),
      node: <TmceduServicesSection />,
    },
    global_plans: {
      visible: subscriptionsEnabled,
      node: <HomeGlobalPlansSection />,
    },
    student_projects: {
      visible: isSectionVisible("student_projects"),
      node: <TmceduStudentProjectsSection />,
    },
    personal_partners: {
      visible: isSectionVisible("personal_partners"),
      node: <TmceduTrustSection />,
    },
    corporate_partners: {
      visible: isSectionVisible("corporate_partners"),
      node: <TmceduStudentLeaderboardSection />,
    },
    success_stories: {
      visible: Boolean(successStoriesBlock),
      node: successStoriesBlock ? <SuccessStoriesBlock block={successStoriesBlock} /> : null,
    },
    testimonials: {
      visible: isSectionVisible("testimonials"),
      node: <TmceduTestimonialsSection />,
    },
    faq_home: {
      visible: isSectionVisible("faq_home"),
      node: <TmceduFaqSection />,
    },
    cta: {
      visible: isSectionVisible("cta"),
      node: (
        <Suspense fallback={<SectionFallback />}>
          <CTASection />
        </Suspense>
      ),
    },
  }

  const order = parseTmceduHomeSectionOrder(sc?.section_order_json)

  return (
    <>
      {order.map((id) => {
        const entry = sectionEntries[id]
        if (!entry?.visible || !entry.node) return null
        return (
          <ScrollRevealSection key={id} enabled={false}>
            {entry.node}
          </ScrollRevealSection>
        )
      })}
    </>
  )
}
