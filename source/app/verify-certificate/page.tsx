"use client"

import { useState, FormEvent } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { Shield, Search, Award, ArrowLeft, ArrowRight } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/hooks/use-theme-config"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function VerifyCertificateLandingPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const [certId, setCertId] = useState("")
  const [error, setError] = useState<string | null>(null)

  const platformName = branding.platformName || themeCtx?.config?.business_name || (isAr ? "المنصة" : "Institute")

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = certId.trim()
    if (!trimmed) {
      setError(isAr ? "أدخل رقم الشهادة" : "Enter a certificate ID")
      return
    }
    setError(null)
    const encoded = encodeURIComponent(trimmed)
    router.push(`/verify-certificate/${encoded}`)
  }

  const BackIcon = isAr ? ArrowRight : ArrowLeft

  return (
    <div
      className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex flex-col"
      dir={dir}
    >
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-primary transition-colors"
          >
            <BackIcon className="h-4 w-4" />
            {isAr ? "العودة للموقع" : "Back to site"}
          </Link>
          <span className="text-sm font-semibold text-slate-800 truncate max-w-[50%]">
            {platformName}
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg"
        >
          <div className="text-center mb-8">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Shield className="h-7 w-7" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {isAr ? "التحقق من الشهادة" : "Verify a certificate"}
            </h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
              {isAr
                ? `أدخل رقم الشهادة (Certificate ID) للتحقق من صحة إتمام الدورة — للموظفين وأصحاب العمل والجهات الرسمية.`
                : `Enter the certificate ID to confirm course completion issued by ${platformName} — for employers and official verification.`}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-lg shadow-slate-200/50 space-y-5"
          >
            <div>
              <label htmlFor="cert-id" className="block text-sm font-semibold text-slate-800 mb-2">
                {isAr ? "رقم الشهادة" : "Certificate ID"}
              </label>
              <div className="relative">
                <Award className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="cert-id"
                  value={certId}
                  onChange={(e) => {
                    setCertId(e.target.value)
                    if (error) setError(null)
                  }}
                  placeholder={isAr ? "مثال: CERT-XXXX-XXXX" : "e.g. CERT-XXXX-XXXX"}
                  className="ps-10 h-12 rounded-xl text-base font-mono"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
              <p className="mt-2 text-xs text-slate-500">
                {isAr
                  ? "يظهر الرقم على الشهادة الصادرة من المنصة (Certificate #)."
                  : "The ID is printed on the certificate (Certificate #)."}
              </p>
            </div>

            <Button type="submit" className="w-full h-12 rounded-xl gap-2 text-base font-semibold">
              <Search className="h-4 w-4" />
              {isAr ? "تحقق الآن" : "Verify now"}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            {isAr
              ? "النتيجة تعرض اسم المتعلم والدورة وتاريخ الإصدار دون بيانات حساسة."
              : "Results show learner name, course, and issue date — no private account data."}
          </p>
        </motion.div>
      </main>
    </div>
  )
}
