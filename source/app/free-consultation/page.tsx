"use client"

import { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { AnimatedPageHero } from "@/components/ui/animated-page-hero"
import { AresConsultationForm } from "@/components/consultation/ares-consultation-form"
import { AresConsultationExtras } from "@/components/consultation/ares-consultation-extras"
import GlobalPlansCardsSection from "@/components/subscriptions/global-plans-cards-section"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isAresTenant, isAresTenantHost } from "@/lib/is-ares-tenant"
import {
  programById,
  type ConsultationProgramId,
} from "@/lib/ares-consultation-programs"

const VALID_PROGRAM_IDS = new Set<ConsultationProgramId>([
  "discovery",
  "expert",
  "strategic",
  "executive",
])

function parseProgramId(value: string | null): ConsultationProgramId | "" {
  if (!value || !VALID_PROGRAM_IDS.has(value as ConsultationProgramId)) return ""
  return value as ConsultationProgramId
}

export default function FreeConsultationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--color-body-bg)]">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-gray-500" />
        </div>
      }
    >
      <FreeConsultationPageInner />
    </Suspense>
  )
}

function FreeConsultationPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const [aresHost, setAresHost] = useState(false)
  const [selectedProgram, setSelectedProgram] = useState<ConsultationProgramId | "">("")

  const aresTenant =
    aresHost || isAresTenant(themeCtx?.config, themeCtx?.config?.tenantRequestHost)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setAresHost(isAresTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!aresTenant) {
      router.replace("/")
    }
  }, [themeCtx, themeCtx?.loading, aresTenant, router])

  useEffect(() => {
    const fromUrl = parseProgramId(searchParams.get("program"))
    if (fromUrl) setSelectedProgram(fromUrl)
  }, [searchParams])

  const selectedProgramMeta = useMemo(
    () => (selectedProgram ? programById(selectedProgram) : undefined),
    [selectedProgram]
  )

  const selectedProgramLabel = selectedProgramMeta
    ? isAr
      ? `${selectedProgramMeta.number} — ${selectedProgramMeta.titleAr}`
      : `${selectedProgramMeta.number} — ${selectedProgramMeta.titleEn}`
    : undefined

  const handleSelectProgram = useCallback((id: ConsultationProgramId) => {
    setSelectedProgram(id)
    const el = document.getElementById("book-consultation")
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.set("program", id)
      window.history.replaceState(null, "", url.toString())
    }
  }, [])

  if (!themeCtx || themeCtx.loading || !aresTenant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-body-bg)]">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-gray-500" />
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-[var(--color-body-bg)]" dir={dir}>
      <Navbar />
      <AnimatedPageHero
        badge={isAr ? "برامج الاستشارة" : "Consultation Programs"}
        title={isAr ? "احجز استشارتك الآن" : "Book Your Consultation Now"}
        subtitle={
          isAr
            ? "اختر إحدى باقات الاستشارة أونلاين، ثم أكمل النموذج وسيتواصل معك خبراؤنا."
            : "Choose one of our online consultation programs, then complete the form and our experts will reach out."
        }
        compact
      />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-link)] hover:opacity-80"
        >
          <ArrowRight className={`h-4 w-4 ${dir === "rtl" ? "" : "rotate-180"}`} />
          {isAr ? "العودة للرئيسية" : "Back to home"}
        </Link>

        <GlobalPlansCardsSection
          mode="consultation"
          onSelectConsultationProgram={handleSelectProgram}
        />

        <AresConsultationExtras isAr={isAr} />

        <section id="book-consultation" className="mt-16 scroll-mt-24 border-t border-border pt-14">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <h2 className="text-xl font-bold text-foreground sm:text-2xl">
              {isAr ? "نموذج حجز الاستشارة" : "Consultation Booking Form"}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {isAr
                ? "املأ بياناتك وسيتواصل معك فريق Ares لتأكيد الموعد والبرنامج المناسب."
                : "Fill in your details and the Ares team will contact you to confirm your session and program."}
            </p>
          </div>
          <div className="mx-auto max-w-3xl">
            <AresConsultationForm
              locale={isAr ? "ar" : "en"}
              dir={dir}
              initialInterest={selectedProgram}
              selectedProgramLabel={selectedProgramLabel}
            />
          </div>
        </section>
      </div>
      <Footer />
    </main>
  )
}
