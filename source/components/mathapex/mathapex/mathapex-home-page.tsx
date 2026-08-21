"use client"

import { lazy, Suspense } from "react"
import { Navbar } from "@/components/navbar/navbar"
import { MathapexHeroSection } from "@/components/mathapex/mathapex-hero-section"
import { MathapexBooksSection } from "@/components/mathapex/mathapex-books-section"
// import { MathapexTestsSection } from "@/components/mathapex/mathapex-tests-section"
import { MathapexCoursesSection } from "@/components/mathapex/mathapex-courses-section"
import { MathapexTestimonialsSection } from "@/components/mathapex/mathapex-testimonials-section"
import { MathapexFooter } from "@/components/mathapex/mathapex-footer"
import { MathapexSiteShell } from "@/components/mathapex/mathapex-site-shell"
import ScrollRevealSection from "@/components/home/scroll-reveal-section"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

const FeatureSection = lazy(() => import("@/components/features/feature-section"))

const SectionFallback = () => <div className="min-h-[200px] bg-white" aria-hidden />

export function MathapexHomePage() {
  const themeCtx = useThemeConfigOptional()
  const sectionConfig = themeCtx?.config?.sectionConfig
  const isSectionVisible = (key: string) => {
    if (!sectionConfig) return true
    return (sectionConfig as Record<string, boolean>)[key] !== false
  }

  return (
    <MathapexSiteShell>
      <Navbar />
      {isSectionVisible("hero") && (
        <ScrollRevealSection>
          <MathapexHeroSection />
        </ScrollRevealSection>
      )}
      {isSectionVisible("features") && (
        <Suspense fallback={<SectionFallback />}>
          <ScrollRevealSection>
            <FeatureSection />
          </ScrollRevealSection>
        </Suspense>
      )}
      <ScrollRevealSection>
        <MathapexBooksSection />
      </ScrollRevealSection>
      {isSectionVisible("courses") && (
        <ScrollRevealSection>
          <MathapexCoursesSection />
        </ScrollRevealSection>
      )}
      {/* Hidden per request: tests section on home
      <ScrollRevealSection>
        <MathapexTestsSection />
      </ScrollRevealSection>
      */}
      {isSectionVisible("testimonials") && (
        <ScrollRevealSection>
          <MathapexTestimonialsSection />
        </ScrollRevealSection>
      )}
      <MathapexFooter />
    </MathapexSiteShell>
  )
}
