"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search,
  Building2,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  MapPin,
  Sparkles,
  Loader2,
} from "lucide-react"
import { CENTARY, centaryT, type CentaryLocale } from "@/lib/centary-content"
import { CENTARY_THEME } from "@/lib/centary-theme"
import { searchPublicCenters, buildTenantPlatformUrl, type PublicCenter } from "@/lib/centers-search"
import { CentaryNavbar } from "./centary-navbar"
import { CentaryFooter } from "./centary-footer"
import { CentaryShell } from "./centary-shell"
import { cn } from "@/lib/utils"

export function CentarySearchPage() {
  const searchParams = useSearchParams()
  const initialQ = searchParams?.get("q") || ""
  const inputRef = useRef<HTMLInputElement>(null)

  const [locale, setLocale] = useState<CentaryLocale>("ar")
  const [query, setQuery] = useState(initialQ)
  const [results, setResults] = useState<PublicCenter[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)

  const isRTL = locale === "ar"
  const t = (key: string) => centaryT(locale, key)
  const Arrow = isRTL ? ArrowLeft : ArrowRight

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = isRTL ? "rtl" : "ltr"
  }, [locale, isRTL])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const runSearch = useCallback(async (q: string) => {
    const trimmed = q.trim()
    setLoading(true)
    setSearched(true)
    setSelectedIndex(0)
    try {
      const centers = await searchPublicCenters(trimmed, 30)
      setResults(centers)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      runSearch(query)
    }, 350)
    return () => clearTimeout(timer)
  }, [query, runSearch])

  useEffect(() => {
    if (initialQ) setQuery(initialQ)
  }, [initialQ])

  const openCenter = (center: PublicCenter) => {
    const url = buildTenantPlatformUrl(center)
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault()
      openCenter(results[selectedIndex])
    }
  }

  return (
    <CentaryShell dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#f4f6f9]">
      <CentaryNavbar locale={locale} onLocaleChange={setLocale} />

      {/* Hero search zone */}
      <section
        className="relative pt-28 pb-12 overflow-hidden"
        style={{
          background: `linear-gradient(155deg, ${CENTARY_THEME.navy} 0%, ${CENTARY_THEME.navyLight} 50%, #0a4480 100%)`,
        }}
      >
        <div className="absolute inset-0 opacity-[0.08] bg-[radial-gradient(circle_at_20%_30%,#FAAC0A_0%,transparent_50%)]" />
        <div className="absolute inset-0 opacity-[0.05] bg-[linear-gradient(rgba(250,172,10,0.4)_1px,transparent_1px),linear-gradient(90deg,rgba(250,172,10,0.4)_1px,transparent_1px)] bg-[size:48px_48px]" />

        <div className="relative mx-auto max-w-3xl px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold mb-4"
              style={{ background: "rgba(250,172,10,0.15)", color: CENTARY_THEME.gold }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Centary Search
            </span>
            <h1 className="text-3xl font-black text-white sm:text-4xl lg:text-5xl">
              {t("search.pageTitle")}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-base text-white/65 sm:text-lg">
              {t("search.pageSubtitle")}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative"
          >
            <div
              className={cn(
                "flex items-center gap-3 rounded-2xl border-2 bg-white p-2 shadow-2xl shadow-black/20 transition-all",
                "border-transparent focus-within:border-[#FAAC0A] focus-within:ring-4 focus-within:ring-[#FAAC0A]/20"
              )}
            >
              <Search className={cn("h-6 w-6 shrink-0 text-[#072A52]/35", isRTL ? "mr-1" : "ml-1")} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t("search.placeholder")}
                className={cn(
                  "h-14 flex-1 bg-transparent text-lg font-medium text-[#072A52] outline-none placeholder:text-[#072A52]/35",
                  isRTL ? "text-right" : "text-left"
                )}
              />
              {loading && <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#FAAC0A] me-2" />}
            </div>
            <p className="mt-3 text-xs text-white/45">{t("search.hint")}</p>
          </motion.div>
        </div>
      </section>

      {/* Results */}
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 pb-20">
        {!searched && !query.trim() && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl border border-dashed border-[#072A52]/15 bg-white/60 py-16 text-center"
          >
            <Search className="mx-auto h-12 w-12 text-[#072A52]/20 mb-4" />
            <p className="text-[#072A52]/50 font-medium">{t("search.noQuery")}</p>
          </motion.div>
        )}

        {searched && !loading && results.length > 0 && (
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#072A52]/50">
              {t("search.results")}
            </h2>
            <span className="text-xs font-semibold text-[#072A52]/40">
              {results.length} {t("search.count")}
            </span>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {searched && !loading && results.length === 0 && query.trim() && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-[#072A52]/8 bg-white p-10 text-center shadow-sm"
            >
              <Building2 className="mx-auto h-14 w-14 text-[#072A52]/15 mb-4" />
              <p className="text-lg font-bold text-[#072A52]">{t("search.noResults")}</p>
              <p className="mt-2 text-sm text-[#072A52]/50">{t("search.noResultsHint")}</p>
              <Link
                href="/contact"
                className="mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition-all hover:scale-105"
                style={{ background: CENTARY_THEME.gold, color: CENTARY_THEME.navy }}
              >
                {t("nav.contact")}
                <Arrow className="h-4 w-4" />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-3">
          {results.map((center, index) => {
            const selected = index === selectedIndex
            const url = buildTenantPlatformUrl(center)
            return (
              <motion.button
                key={center.id}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                onClick={() => openCenter(center)}
                onMouseEnter={() => setSelectedIndex(index)}
                className={cn(
                  "group w-full text-start rounded-2xl border bg-white p-4 sm:p-5 transition-all duration-200",
                  selected
                    ? "border-[#FAAC0A] shadow-lg shadow-[#FAAC0A]/15 ring-2 ring-[#FAAC0A]/20"
                    : "border-[#072A52]/8 hover:border-[#072A52]/20 hover:shadow-md"
                )}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      "flex h-14 w-14 shrink-0 items-center justify-center rounded-xl overflow-hidden transition-transform group-hover:scale-105",
                      !center.logoUrl && "bg-[#FAAC0A]/15"
                    )}
                  >
                    {center.logoUrl ? (
                      <Image
                        src={center.logoUrl}
                        alt={center.name}
                        width={56}
                        height={56}
                        className="h-full w-full object-cover"
                        unoptimized
                      />
                    ) : (
                      <Building2 className="h-6 w-6" style={{ color: CENTARY_THEME.navy }} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black truncate" style={{ color: CENTARY_THEME.navy }}>
                        {center.name}
                      </h3>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                        style={{ background: "rgba(7,42,82,0.08)", color: CENTARY_THEME.navy }}
                        dir="ltr"
                      >
                        {center.subdomain}
                      </span>
                    </div>
                    {center.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-[#072A52]/55">{center.description}</p>
                    )}
                    {center.address && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#072A52]/40">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{center.address}</span>
                      </p>
                    )}
                    <p className="mt-1 text-[10px] text-[#072A52]/30 truncate" dir="ltr">
                      {url}
                    </p>
                  </div>

                  <div
                    className={cn(
                      "hidden sm:flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
                      selected
                        ? "text-[#072A52]"
                        : "text-[#072A52]/60 group-hover:text-[#072A52]"
                    )}
                    style={selected ? { background: CENTARY_THEME.gold } : { background: "rgba(7,42,82,0.05)" }}
                  >
                    {t("search.open")}
                    <ExternalLink className="h-4 w-4" />
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>

        {results.length > 0 && (
          <p className="mt-6 text-center text-xs text-[#072A52]/35">{t("search.enter")}</p>
        )}
      </section>

      <CentaryFooter locale={locale} />
    </CentaryShell>
  )
}
