"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Menu, X } from "lucide-react"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { getDashboardPath } from "@/lib/utils"
import { resolveTenantNavbarLogoUrl } from "@/lib/tenant-branding"
import { DNESAT_COLORS, DNESAT_NAV_LINKS, DNESAT_SITE_NAME } from "@/lib/dnesat"

type Props = {
  onOpenAuth: (mode: "login" | "register" | "instructor") => void
  transparentOverHero?: boolean
}

export function DnesatNavbar({ onOpenAuth, transparentOverHero = true }: Props) {
  const { isLoggedIn, user } = useStore()
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const solid = !transparentOverHero || scrolled
  const logoSrc =
    resolveTenantNavbarLogoUrl(themeCtx?.config) ||
    (themeCtx?.config?.logo_url || branding.logo || "").trim()

  return (
    <header
      className={`${transparentOverHero ? "fixed" : "sticky"} inset-x-0 top-0 z-50 transition-all duration-300`}
      style={{
        backgroundColor: solid ? DNESAT_COLORS.white : "transparent",
        boxShadow: solid ? "0 4px 24px rgba(35,31,64,0.08)" : "none",
      }}
    >
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          {logoSrc ? (
            <Image src={logoSrc} alt={DNESAT_SITE_NAME} width={44} height={44} className="h-11 w-11 object-contain" />
          ) : (
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-extrabold text-white"
              style={{ backgroundColor: DNESAT_COLORS.primary }}
            >
              DNE
            </span>
          )}
          <span
            className="hidden text-sm font-extrabold tracking-tight sm:block"
            style={{ color: solid ? DNESAT_COLORS.dark : "#fff" }}
          >
            {DNESAT_SITE_NAME}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {DNESAT_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-2 text-sm font-semibold transition-colors hover:opacity-80"
              style={{ color: solid ? DNESAT_COLORS.heading : "#fff" }}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {isLoggedIn && user ? (
            <Link
              href={getDashboardPath(user.role)}
              className="rounded-full px-4 py-2 text-sm font-bold transition-transform hover:scale-105"
              style={{ color: solid ? DNESAT_COLORS.primary : "#fff" }}
            >
              Dashboard
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="rounded-full px-4 py-2 text-sm font-semibold transition-transform hover:scale-105"
                style={{ color: solid ? DNESAT_COLORS.primary : "#fff" }}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth("register")}
                className="rounded-full px-5 py-2.5 text-sm font-bold text-white transition-transform hover:scale-105"
                style={{ backgroundColor: DNESAT_COLORS.accent }}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth("instructor")}
                className="hidden rounded-full border px-3 py-2 text-xs font-semibold lg:inline-flex"
                style={{
                  borderColor: solid ? DNESAT_COLORS.primary : "rgba(255,255,255,0.5)",
                  color: solid ? DNESAT_COLORS.primary : "#fff",
                }}
              >
                Register As Instructor
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 md:hidden"
          style={{ color: solid ? DNESAT_COLORS.dark : "#fff" }}
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t bg-white px-4 py-4 md:hidden" style={{ borderColor: DNESAT_COLORS.border }}>
          <div className="flex flex-col gap-1">
            {DNESAT_NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-3 text-sm font-semibold"
                style={{ color: DNESAT_COLORS.heading }}
              >
                {link.label}
              </Link>
            ))}
            {isLoggedIn && user ? (
              <Link
                href={getDashboardPath(user.role)}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-3 text-sm font-bold"
                style={{ color: DNESAT_COLORS.primary }}
              >
                Dashboard
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  className="rounded-xl px-3 py-3 text-left text-sm font-semibold"
                  style={{ color: DNESAT_COLORS.primary }}
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenAuth("login")
                  }}
                >
                  Login
                </button>
                <button
                  type="button"
                  className="mt-1 rounded-full py-3 text-sm font-bold text-white"
                  style={{ backgroundColor: DNESAT_COLORS.accent }}
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenAuth("register")
                  }}
                >
                  Register
                </button>
                <button
                  type="button"
                  className="rounded-xl px-3 py-3 text-left text-sm font-semibold"
                  style={{ color: DNESAT_COLORS.primary }}
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenAuth("instructor")
                  }}
                >
                  Register As Instructor
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
