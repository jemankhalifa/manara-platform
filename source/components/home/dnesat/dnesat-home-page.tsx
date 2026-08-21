"use client"

import { useState, useCallback } from "react"
import { DnesatNavbar } from "@/components/home/dnesat/dnesat-navbar"
import { DnesatFooter } from "@/components/home/dnesat/dnesat-footer"
import { DnesatAuthModal } from "@/components/home/dnesat/dnesat-auth-modal"
import { DnesatHeroSection } from "@/components/home/dnesat/dnesat-hero-section"
import { DnesatAboutSection } from "@/components/home/dnesat/dnesat-about-section"
import { DnesatProgramsSection } from "@/components/home/dnesat/dnesat-programs-section"
import { DnesatStatsSection } from "@/components/home/dnesat/dnesat-stats-section"
import { DnesatResultsSection } from "@/components/home/dnesat/dnesat-results-section"
import { DnesatTestimonialsSection } from "@/components/home/dnesat/dnesat-testimonials-section"

type AuthMode = "login" | "register" | "instructor"

export function DnesatHomePage() {
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>("login")

  const openAuth = useCallback((mode: AuthMode) => {
    setAuthMode(mode)
    setAuthOpen(true)
  }, [])

  return (
    <div className="bg-white">
      <DnesatNavbar onOpenAuth={openAuth} transparentOverHero />
      <DnesatHeroSection onOpenAuth={openAuth} />
      <DnesatAboutSection />
      <DnesatProgramsSection onOpenAuth={openAuth} />
      <DnesatStatsSection />
      <DnesatResultsSection />
      <DnesatTestimonialsSection />
      <DnesatFooter />
      <DnesatAuthModal
        open={authOpen}
        mode={authMode}
        onClose={() => setAuthOpen(false)}
        onModeChange={setAuthMode}
      />
    </div>
  )
}
