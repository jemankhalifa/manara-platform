"use client"

import { useCallback, useState } from "react"
import { DnesatNavbar } from "@/components/home/dnesat/dnesat-navbar"
import { DnesatAuthModal } from "@/components/home/dnesat/dnesat-auth-modal"

type AuthMode = "login" | "register" | "instructor"

/** Drop-in replacement for shared Navbar on dnesat public pages (e.g. course detail). */
export function DnesatNavbarBridge({ transparentOverHero = false }: { transparentOverHero?: boolean }) {
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>("login")
  const openAuth = useCallback((mode: AuthMode) => {
    setAuthMode(mode)
    setAuthOpen(true)
  }, [])

  return (
    <>
      <DnesatNavbar onOpenAuth={openAuth} transparentOverHero={transparentOverHero} />
      <DnesatAuthModal
        open={authOpen}
        mode={authMode}
        onClose={() => setAuthOpen(false)}
        onModeChange={setAuthMode}
      />
    </>
  )
}
