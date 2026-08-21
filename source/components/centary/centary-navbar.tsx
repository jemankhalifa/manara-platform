"use client"

import Link from "next/link"
import Image from "next/image"
import { useState, useEffect } from "react"
import { Menu, X, Globe } from "lucide-react"
import { CENTARY, centaryT, type CentaryLocale } from "@/lib/centary-content"
import { cn } from "@/lib/utils"

interface CentaryNavbarProps {
  locale: CentaryLocale
  onLocaleChange: (locale: CentaryLocale) => void
}

export function CentaryNavbar({ locale, onLocaleChange }: CentaryNavbarProps) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const isRTL = locale === "ar"
  const t = (key: string) => centaryT(locale, key)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const toggleLocale = () => onLocaleChange(locale === "ar" ? "en" : "ar")

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "bg-white/95 shadow-lg shadow-[#072A52]/5 backdrop-blur-md"
          : "bg-transparent"
      )}
    >
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <Image
            src={CENTARY.logo}
            alt={CENTARY.name}
            width={140}
            height={48}
            className="h-10 w-auto sm:h-12 object-contain"
            priority
          />
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <Link
            href="/"
            className="text-sm font-semibold transition-colors hover:text-[#FAAC0A]"
            style={{ color: scrolled ? CENTARY.colors.navy : "#fff" }}
          >
            {t("nav.home")}
          </Link>
          <Link
            href="/search"
            className="text-sm font-semibold transition-colors hover:text-[#FAAC0A]"
            style={{ color: scrolled ? CENTARY.colors.navy : "#fff" }}
          >
            {t("nav.search")}
          </Link>
          <Link
            href="/contact"
            className="text-sm font-semibold transition-colors hover:text-[#FAAC0A]"
            style={{ color: scrolled ? CENTARY.colors.navy : "#fff" }}
          >
            {t("nav.contact")}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            className={cn(
              "hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all",
              scrolled
                ? "border border-[#072A52]/15 text-[#072A52] hover:bg-[#072A52]/5"
                : "border border-white/30 text-white hover:bg-white/10"
            )}
            aria-label="Toggle language"
          >
            <Globe className="h-3.5 w-3.5" />
            {locale === "ar" ? "EN" : "عربي"}
          </button>

          <Link
            href="/contact"
            className="hidden sm:inline-flex rounded-full px-5 py-2 text-sm font-bold transition-all hover:scale-105 hover:shadow-lg"
            style={{
              background: CENTARY.colors.gold,
              color: CENTARY.colors.navy,
            }}
          >
            {t("nav.contact")}
          </Link>

          <button
            type="button"
            className={cn(
              "md:hidden rounded-lg p-2",
              scrolled ? "text-[#072A52]" : "text-white"
            )}
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {open && (
        <div
          className="md:hidden border-t border-[#072A52]/10 bg-white px-4 py-4 shadow-xl"
          dir={isRTL ? "rtl" : "ltr"}
        >
          <div className="flex flex-col gap-3">
            <Link href="/" className="rounded-lg px-3 py-2 font-semibold text-[#072A52] hover:bg-[#072A52]/5" onClick={() => setOpen(false)}>
              {t("nav.home")}
            </Link>
            <Link href="/search" className="rounded-lg px-3 py-2 font-semibold text-[#072A52] hover:bg-[#072A52]/5" onClick={() => setOpen(false)}>
              {t("nav.search")}
            </Link>
            <Link href="/contact" className="rounded-lg px-3 py-2 font-semibold text-[#072A52] hover:bg-[#072A52]/5" onClick={() => setOpen(false)}>
              {t("nav.contact")}
            </Link>
            <button
              type="button"
              onClick={() => { toggleLocale(); setOpen(false) }}
              className="flex items-center gap-2 rounded-lg px-3 py-2 font-semibold text-[#072A52] hover:bg-[#072A52]/5"
            >
              <Globe className="h-4 w-4" />
              {locale === "ar" ? "English" : "العربية"}
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
