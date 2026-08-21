"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Lock, Globe, ArrowLeft, CheckCircle } from "lucide-react"
import { api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  getTmceduLoginBrandTitle,
  isTmceduTenant,
  TMCEDU_LOGIN_BRAND_ASPECT,
  TMCEDU_LOGIN_BRAND_IMAGE,
} from "@/lib/tmcedu"
import { TmceduBrandLogo } from "@/components/brand/tmcedu-brand-logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

function ResetPasswordInner() {
  const { locale, dir, setLocale } = useI18n()
  const themeCtx = useThemeConfigOptional()
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams?.get("token") || ""

  const tmceduUi =
    typeof window !== "undefined" &&
    (window.location.hostname.includes("tmcedu-com") ||
      window.location.hostname.replace(/-/g, "").includes("tmceducom")) ||
    isTmceduTenant(
      typeof window !== "undefined" ? window.location.host : "",
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name,
    )

  const brandLabel = tmceduUi
    ? getTmceduLoginBrandTitle(themeCtx?.config?.siteContent)
    : locale === "ar"
      ? "أكاديمية أنمكا"
      : "Anmka Academy"

  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isRTL = dir === "rtl"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      setError(locale === "ar" ? "رابط غير صالح" : "Invalid reset link")
      return
    }
    if (password.length < 8) {
      setError(locale === "ar" ? "كلمة المرور 8 أحرف على الأقل" : "Password must be at least 8 characters")
      return
    }
    if (password !== confirm) {
      setError(locale === "ar" ? "كلمتا المرور غير متطابقتين" : "Passwords do not match")
      return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await api.resetPasswordWithToken(token, password)
      if (res.success) {
        setDone(true)
        setTimeout(() => router.push("/login"), 2500)
      } else {
        setError(res.message || (locale === "ar" ? "فشل إعادة التعيين" : "Reset failed"))
      }
    } catch {
      setError(locale === "ar" ? "خطأ في الشبكة" : "Network error")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-6 py-12 overflow-hidden" dir={dir}>
      <button
        onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
        className="fixed top-6 z-50 flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-gray-700 shadow-lg backdrop-blur-sm"
        style={isRTL ? { left: 24 } : { right: 24 }}
      >
        <Globe className="h-4 w-4" />
        {locale === "ar" ? "English" : "العربية"}
      </button>

      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white/90 p-8 shadow-xl sm:p-10">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          {tmceduUi ? (
            <TmceduBrandLogo
              src={TMCEDU_LOGIN_BRAND_IMAGE}
              height={56}
              aspectRatio={TMCEDU_LOGIN_BRAND_ASPECT}
              tone="light"
              className="mx-auto !object-contain !object-center"
            />
          ) : null}
          <span className="text-lg font-bold text-gray-900">{brandLabel}</span>
        </div>

        {done ? (
          <div className="space-y-4 text-center">
            <CheckCircle className="mx-auto h-14 w-14 text-green-500" />
            <p className="text-lg font-semibold text-gray-900">
              {locale === "ar" ? "تم تحديث كلمة المرور" : "Password updated"}
            </p>
            <p className="text-sm text-gray-500">
              {locale === "ar" ? "جاري التحويل لتسجيل الدخول..." : "Redirecting to login..."}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-6 flex justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Lock className="h-8 w-8 text-primary" />
              </div>
            </div>
            <h1 className="mb-2 text-center text-2xl font-bold text-gray-900">
              {locale === "ar" ? "كلمة مرور جديدة" : "New password"}
            </h1>
            <p className="mb-6 text-center text-sm text-gray-500">
              {locale === "ar" ? "أدخل كلمة المرور الجديدة" : "Enter your new password"}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <p className="text-center text-sm text-red-500">{error}</p>}
              <div className="space-y-2">
                <Label htmlFor="password">{locale === "ar" ? "كلمة المرور" : "Password"}</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm">{locale === "ar" ? "تأكيد كلمة المرور" : "Confirm password"}</Label>
                <Input
                  id="confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <Button type="submit" disabled={saving} className="h-11 w-full">
                {saving
                  ? locale === "ar"
                    ? "جاري الحفظ..."
                    : "Saving..."
                  : locale === "ar"
                    ? "حفظ كلمة المرور"
                    : "Save password"}
              </Button>
            </form>
          </>
        )}

        <div className="mt-6 flex justify-center">
          <Link href="/login" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary">
            <ArrowLeft className={`h-4 w-4 ${isRTL ? "rotate-180" : ""}`} />
            {locale === "ar" ? "العودة لتسجيل الدخول" : "Back to login"}
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-400">...</div>}>
      <ResetPasswordInner />
    </Suspense>
  )
}
