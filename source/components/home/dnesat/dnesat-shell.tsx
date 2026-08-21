"use client"

import { useCallback, useState, type ReactNode } from "react"
import { DnesatNavbar } from "@/components/home/dnesat/dnesat-navbar"
import { DnesatFooter } from "@/components/home/dnesat/dnesat-footer"
import { DnesatAuthModal } from "@/components/home/dnesat/dnesat-auth-modal"

type AuthMode = "login" | "register" | "instructor"

type ShellProps = {
  children: ReactNode
  transparentNav?: boolean
}

export function DnesatShell({ children, transparentNav = false }: ShellProps) {
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>("login")

  const openAuth = useCallback((mode: AuthMode) => {
    setAuthMode(mode)
    setAuthOpen(true)
  }, [])

  return (
    <div className="min-h-screen bg-white">
      <DnesatNavbar onOpenAuth={openAuth} transparentOverHero={transparentNav} />
      {children}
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
