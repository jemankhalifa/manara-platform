"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { motion as m } from "framer-motion"
import { Mail, Lock, Eye, EyeOff, Globe, Shield, Building2, Zap, ArrowRight, ArrowLeft } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { CENTARY, type CentaryLocale } from "@/lib/centary-content"
import { CENTARY_THEME } from "@/lib/centary-theme"
import { CentaryShell } from "@/components/centary/centary-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"

export function SuperAdminLogin() {
  const { locale: globalLocale, setLocale: setGlobalLocale } = useI18n()
  const [locale, setLocale] = useState<CentaryLocale>("ar")
  const { login, isLoggedIn, user, logout } = useStore()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState(CENTARY.superAdminEmail)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState("")

  const isRTL = locale === "ar"
  const Arrow = isRTL ? ArrowLeft : ArrowRight

  useEffect(() => {
    setLocale(globalLocale === "ar" ? "ar" : "en")
  }, [globalLocale])

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = isRTL ? "rtl" : "ltr"
  }, [locale, isRTL])

  useEffect(() => {
    if (!isLoggedIn || !user) return
    if (user.role === "super_admin" || user.role === "SUPER_ADMIN") {
      const redirectTo = searchParams?.get("redirect")
      router.replace(redirectTo && redirectTo.startsWith("/super-admin") ? redirectTo : "/super-admin")
    }
  }, [isLoggedIn, user, router, searchParams])

  const toggleLocale = () => {
    const next = locale === "ar" ? "en" : "ar"
    setLocale(next)
    setGlobalLocale(next)
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!email.trim()) {
      setError(locale === "ar" ? "البريد الإلكتروني مطلوب" : "Email is required")
      return
    }
    const loggedUser = await login(email, password, { superAdminOnly: true })
    if (!loggedUser) {
      setError(
        locale === "ar"
          ? "تحقق من البيانات أو أن الحساب مشرف رئيسي"
          : "Check credentials or use a super admin account"
      )
    }
  }

  const features = [
    { icon: Shield, ar: "صلاحيات كاملة", en: "Full control" },
    { icon: Building2, ar: "إدارة السناتر", en: "Center management" },
    { icon: Zap, ar: "تكوين آمن", en: "Secure setup" },
  ]

  return (
    <CentaryShell dir={isRTL ? "rtl" : "ltr"} className="min-h-screen">
      <div className="relative flex min-h-screen">
        {/* Background */}
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            background: `linear-gradient(145deg, ${CENTARY_THEME.navy} 0%, ${CENTARY_THEME.navyLight} 55%, #0a4480 100%)`,
          }}
        />
        <div className="pointer-events-none fixed inset-0 opacity-[0.07] bg-[radial-gradient(circle_at_70%_30%,#FAAC0A_0%,transparent_45%)]" />
        <div className="pointer-events-none fixed inset-0 opacity-[0.04] bg-[linear-gradient(rgba(250,172,10,0.35)_1px,transparent_1px),linear-gradient(90deg,rgba(250,172,10,0.35)_1px,transparent_1px)] bg-[size:56px_56px]" />

        <m.button
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={toggleLocale}
          className="fixed top-6 z-50 flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/15"
          style={isRTL ? { left: 24 } : { right: 24 }}
        >
          <Globe className="h-4 w-4" />
          {locale === "ar" ? "English" : "العربية"}
        </m.button>

        {/* Brand panel */}
        <div className="relative hidden w-1/2 flex-col items-center justify-center lg:flex">
          <m.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="relative z-10 max-w-md px-12 text-center"
          >
            <div className="relative mx-auto mb-8 inline-block">
              <div
                className="absolute -inset-3 rounded-2xl blur-xl opacity-40"
                style={{ background: CENTARY_THEME.gold }}
              />
              <Image
                src={CENTARY.logo}
                alt={CENTARY.name}
                width={320}
                height={120}
                className="relative rounded-xl shadow-2xl"
                priority
              />
            </div>

            <h1 className="mb-3 text-3xl font-black text-white">
              {locale === "ar" ? "لوحة تحكم Centary" : "Centary Control Panel"}
            </h1>
            <p className="text-base leading-relaxed text-white/65">
              {locale === "ar"
                ? "بوابة المشرف الرئيسي — إدارة السناتر والمنصات من مكان واحد"
                : "Super admin portal — manage all centers and platforms from one place"}
            </p>

            <div className="mt-10 flex justify-center gap-8">
              {features.map((item, i) => (
                <m.div
                  key={i}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="flex flex-col items-center gap-2"
                >
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15"
                    style={{ background: CENTARY_THEME.goldMuted }}
                  >
                    <item.icon className="h-5 w-5 text-[#FAAC0A]" />
                  </div>
                  <span className="text-xs font-medium text-white/50">
                    {locale === "ar" ? item.ar : item.en}
                  </span>
                </m.div>
              ))}
            </div>
          </m.div>
        </div>

        {/* Form panel */}
        <div className="relative z-10 flex w-full items-center justify-center px-6 py-16 lg:w-1/2">
          <m.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md"
          >
            <div className="mb-6 flex justify-center lg:hidden">
              <Image src={CENTARY.logo} alt={CENTARY.name} width={180} height={64} className="h-14 w-auto" />
            </div>

            <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur-xl sm:p-10">
              <div className="mb-8 text-center">
                <div
                  className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl lg:hidden"
                  style={{ background: CENTARY_THEME.goldMuted }}
                >
                  <Shield className="h-7 w-7 text-[#FAAC0A]" />
                </div>
                <h2 className="text-2xl font-black text-white sm:text-3xl">
                  {locale === "ar" ? "دخول المشرف الرئيسي" : "Super Admin Sign In"}
                </h2>
                <p className="mt-2 text-sm text-white/50">
                  {locale === "ar"
                    ? "للمشرفين الرئيسيين فقط — إدارة منصة Centary"
                    : "Super administrators only — Centary platform management"}
                </p>
              </div>

              {isLoggedIn && user && user.role !== "super_admin" && user.role !== "SUPER_ADMIN" && (
                <div className="mb-6 rounded-xl border border-[#FAAC0A]/30 bg-[#FAAC0A]/10 p-4 text-center text-sm text-white/90">
                  <p className="mb-3">
                    {locale === "ar"
                      ? "أنت مسجّل بحساب غير مشرف رئيسي. سجّل الخروج ثم ادخل بحساب المشرف."
                      : "You are signed in with a non–super-admin account. Sign out first."}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-white/20 bg-white/5 text-white hover:bg-white/10"
                    onClick={() => logout({ silent: true })}
                  >
                    {locale === "ar" ? "تسجيل الخروج" : "Sign out"}
                  </Button>
                </div>
              )}

              <form className="space-y-5" onSubmit={handleLogin}>
                <div className="space-y-2">
                  <Label htmlFor="sa-email" className="text-sm font-medium text-white/70">
                    {locale === "ar" ? "البريد الإلكتروني" : "Email"}
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                    <Input
                      id="sa-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={CENTARY.superAdminEmail}
                      className="h-12 border-white/10 bg-white/5 ps-11 text-white placeholder:text-white/25 focus:border-[#FAAC0A]/50 focus:ring-[#FAAC0A]/20"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sa-password" className="text-sm font-medium text-white/70">
                    {locale === "ar" ? "كلمة المرور" : "Password"}
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                    <Input
                      id="sa-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-12 border-white/10 bg-white/5 pe-11 ps-11 text-white placeholder:text-white/25 focus:border-[#FAAC0A]/50 focus:ring-[#FAAC0A]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute end-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="remember"
                    checked={remember}
                    onCheckedChange={(c) => setRemember(c === true)}
                    className="border-white/25 data-[state=checked]:border-[#FAAC0A] data-[state=checked]:bg-[#FAAC0A]"
                  />
                  <Label htmlFor="remember" className="cursor-pointer text-sm text-white/50">
                    {locale === "ar" ? "تذكرني" : "Remember me"}
                  </Label>
                </div>

                {error && (
                  <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-center text-sm text-red-200">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  className="group h-12 w-full rounded-xl text-base font-bold transition-all hover:scale-[1.01]"
                  style={{ background: CENTARY_THEME.gold, color: CENTARY_THEME.navy }}
                >
                  <span className="flex items-center justify-center gap-2">
                    {locale === "ar" ? "تسجيل الدخول" : "Sign In"}
                    <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Button>
              </form>

              <p className="mt-6 text-center text-xs text-white/35">
                <Link href="/" className="font-semibold text-[#FAAC0A] hover:underline">
                  {locale === "ar" ? "← العودة للموقع" : "← Back to website"}
                </Link>
              </p>
            </div>
          </m.div>
        </div>
      </div>
    </CentaryShell>
  )
}
