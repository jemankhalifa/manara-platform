"use client"

import { useState, FormEvent } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { m, useInView } from "framer-motion"
import { useRef } from "react"
import { Shield, Search, Award, ExternalLink } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  isManaraInstituteTenantConfig,
  isManaraInstituteTenantHost,
} from "@/lib/is-manara-institute-tenant"

export function ManaraCertificateVerifySection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-60px" })
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const [certId, setCertId] = useState("")
  const [error, setError] = useState<string | null>(null)

  const manaraTenant =
    (typeof window !== "undefined" && isManaraInstituteTenantHost(window.location.hostname)) ||
    isManaraInstituteTenantConfig(themeCtx?.config)

  if (!manaraTenant) return null

  const platformName =
    branding.platformName || themeCtx?.config?.business_name || (isAr ? "معهد المنارة" : "Manara Institute")

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = certId.trim()
    if (!trimmed) {
      setError(isAr ? "أدخل رقم الشهادة" : "Enter a certificate ID")
      return
    }
    setError(null)
    router.push(`/verify-certificate/${encodeURIComponent(trimmed)}`)
  }

  return (
    <section
      ref={ref}
      className="py-14 sm:py-20 px-4 bg-[var(--color-body-bg)]"
      dir={dir}
      aria-labelledby="manara-cert-verify-heading"
    >
      <m.div
        initial={{ opacity: 0, y: 24 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="container mx-auto max-w-4xl"
      >
        <div className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-lg shadow-slate-200/40">
          <div className="grid md:grid-cols-[1fr_1.1fr] gap-0">
            <div className="bg-gradient-to-br from-[#102D44] to-[#0EA5E9] p-8 sm:p-10 text-white flex flex-col justify-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                <Shield className="h-6 w-6" />
              </div>
              <h2 id="manara-cert-verify-heading" className="text-2xl sm:text-3xl font-black leading-tight">
                {isAr ? "التحقق من الشهادة" : "Certificate verification"}
              </h2>
              <p className="mt-3 text-sm text-white/85 leading-relaxed max-w-md">
                {isAr
                  ? `تحقق من صحة شهادات ${platformName} — للموظفين وأصحاب العمل والجهات الرسمية.`
                  : `Confirm credentials issued by ${platformName} — for employers, HR teams, and official checks.`}
              </p>
              <ul className="mt-6 space-y-2 text-sm text-white/80">
                <li className="flex items-start gap-2">
                  <Award className="h-4 w-4 mt-0.5 shrink-0" />
                  {isAr ? "اسم المتعلم والدورة وتاريخ الإصدار" : "Learner name, course, and issue date"}
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="h-4 w-4 mt-0.5 shrink-0" />
                  {isAr ? "بدون بيانات حساب خاصة" : "No private account data exposed"}
                </li>
              </ul>
            </div>

            <div className="p-8 sm:p-10 flex flex-col justify-center">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="home-cert-id" className="block text-sm font-semibold text-slate-800 mb-2">
                    {isAr ? "رقم الشهادة (Certificate ID)" : "Certificate ID"}
                  </label>
                  <div className="relative">
                    <Award className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    <Input
                      id="home-cert-id"
                      value={certId}
                      onChange={(e) => {
                        setCertId(e.target.value)
                        if (error) setError(null)
                      }}
                      placeholder={isAr ? "مثال: CERT-XXXX-XXXX" : "e.g. CERT-XXXX-XXXX"}
                      className="ps-10 h-12 rounded-xl text-base font-mono border-slate-200"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                  {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
                  <p className="mt-2 text-xs text-slate-500">
                    {isAr
                      ? "الرقم مطبوع على الشهادة الصادرة من المنصة."
                      : "Printed on the certificate issued by the platform."}
                  </p>
                </div>

                <Button type="submit" className="w-full h-12 rounded-xl gap-2 text-base font-semibold">
                  <Search className="h-4 w-4" />
                  {isAr ? "تحقق الآن" : "Verify now"}
                </Button>
              </form>

              <Link
                href="/verify-certificate"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#0EA5E9] hover:text-[#102D44] transition-colors"
              >
                {isAr ? "صفحة التحقق الكاملة" : "Full verification page"}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </m.div>
    </section>
  )
}
