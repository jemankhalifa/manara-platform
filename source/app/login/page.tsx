"use client"

import { useState, useEffect, Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { m } from "framer-motion"
import {
  GraduationCap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Globe,
  Sparkles,
  BookOpen,
  Zap,
  Shield,
  Building2,
  ArrowRight,
  Phone,
  Key,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { cn, getDashboardPath } from "@/lib/utils"
import {
  getPostAuthLandingPath,
  normalizePhysicsCodeStudentRedirect,
} from "@/lib/is-physics-code-tenant"
import type { UserRole } from "@/lib/store"
import type { TenantThemeConfig } from "@/lib/tenant-theme"
import {
  getTmceduLoginBrandTitle,
  isTmceduTenant,
  TMCEDU_COLORS,
  TMCEDU_LOGIN_BACKGROUND,
  TMCEDU_LOGIN_BRAND_ASPECT,
  TMCEDU_LOGIN_BRAND_IMAGE,
  TMCEDU_LOGIN_ORBS,
} from "@/lib/tmcedu"
import { TmceduBrandLogo } from "@/components/brand/tmcedu-brand-logo"
import { isDnesatTenantSkinActive } from "@/lib/is-dne-sat-tenant"
import { DnesatLoginPage } from "@/components/dnesat/dnesat-login-page"

function isMoneyMapTenant(cfg: Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("money-map") ||
    bn.includes("money map") ||
    sn.includes("money-map") ||
    sn.includes("money map") ||
    blob.includes("moneymap")
  )
}
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"

const orbs = [
  { x: "10%", y: "15%", size: 320, color: "rgba(37, 99, 235, 0.15)", delay: 0, duration: 12 },
  { x: "75%", y: "70%", size: 280, color: "rgba(14, 165, 233, 0.12)", delay: 3, duration: 14 },
  { x: "50%", y: "40%", size: 200, color: "rgba(139, 92, 246, 0.08)", delay: 6, duration: 10 },
  { x: "85%", y: "10%", size: 160, color: "rgba(37, 99, 235, 0.06)", delay: 2, duration: 16 },
]

const floatingParticles = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 3 + 1.5,
  duration: Math.random() * 8 + 6,
  delay: Math.random() * 5,
}))

const formFieldVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { duration: 0.5, delay: 0.3 + i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
}

function LoginPageInner() {
  const { t, locale, dir, setLocale } = useI18n()
  const { login, loginWithCode, isLoggedIn, user, logout } = useStore()
  const { branding } = usePlatformBranding()
  const themeCtx = useThemeConfigOptional()
  const router = useRouter()
  const searchParams = useSearchParams()
  const isSuperPortal = searchParams?.get("portal") === "super-admin"
  const tenantLogoUrl = (themeCtx?.config?.logo_url || "").trim()
  const tenantBusinessNameRaw = (themeCtx?.config?.business_name || "").trim()
  const logoAlt = tenantBusinessNameRaw || branding.platformName
  const tenantLoginMethod = !isSuperPortal ? (themeCtx?.config?.loginConfig?.method ?? "both") : "email"
  const accessCodesEnabled = !isSuperPortal && themeCtx?.isFeatureEnabled("access_codes") === true
  const registrationEnabled = themeCtx?.config?.registration_enabled !== false
  const [loginMode, setLoginMode] = useState<"credentials" | "code">("credentials")
  const [accessCode, setAccessCode] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email")
  const [identifier, setIdentifier] = useState("")
  const [focusedField, setFocusedField] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [moneyMapHost, setMoneyMapHost] = useState(false)
  const [tmceduHost, setTmceduHost] = useState(false)
  useEffect(() => {
    setMoneyMapHost(typeof window !== "undefined" && window.location.hostname.includes("money-map"))
    setTmceduHost(
      typeof window !== "undefined" &&
        (window.location.hostname.includes("tmcedu-com") ||
          window.location.hostname.replace(/-/g, "").includes("tmceducom")),
    )
  }, [])
  const moneyMapUi = isMoneyMapTenant(themeCtx?.config) || moneyMapHost
  const tmceduUi =
    tmceduHost ||
    isTmceduTenant(
      typeof window !== "undefined" ? window.location.host : "",
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name,
    )
  const logoSrc = tmceduUi ? TMCEDU_LOGIN_BRAND_IMAGE : tenantLogoUrl || branding.logo
  const logoRingSize = tmceduUi ? 380 : 160
  const loginLogoHeight = tmceduUi ? 72 : 64
  const loginBrandTitle = tmceduUi
    ? getTmceduLoginBrandTitle(themeCtx?.config?.siteContent)
    : tenantBusinessNameRaw || branding.platformName
  const authOrbs = tmceduUi ? TMCEDU_LOGIN_ORBS : orbs
  const authMeshBackground = tmceduUi
    ? TMCEDU_LOGIN_BACKGROUND.mesh
    : "radial-gradient(ellipse 80% 60% at 20% 50%, rgba(37, 99, 235, 0.12) 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 80% 30%, rgba(14, 165, 233, 0.08) 0%, transparent 50%), radial-gradient(ellipse 50% 40% at 50% 80%, rgba(139, 92, 246, 0.06) 0%, transparent 45%)"
  const fieldIconClass = (field: string) =>
    tmceduUi
      ? focusedField === field
        ? "text-[#21aee6]"
        : "text-[#0a1628]/35"
      : focusedField === field
        ? "text-primary"
        : "text-white/25"
  const formCardClass = cn(
    "relative overflow-hidden rounded-3xl p-8 shadow-2xl backdrop-blur-xl sm:p-10",
    tmceduUi
      ? "border border-[#0a1628]/12 bg-white/80 shadow-[#0a1628]/10"
      : "border border-white/[0.08] bg-white/[0.03] shadow-black/20",
  )
  const formTitleClass = tmceduUi ? "mb-2 text-2xl font-bold text-[#0a1628] sm:text-3xl" : "mb-2 text-2xl font-bold text-white sm:text-3xl"
  const formSubtitleClass = tmceduUi ? "text-sm text-[#0a1628]/60" : "text-sm text-white/40"
  const formLabelClass = tmceduUi ? "text-sm font-medium text-[#0a1628]/75" : "text-sm font-medium text-white/60"
  const formInputClass = cn(
    "h-12 ps-11 transition-all duration-300",
    tmceduUi
      ? "border-[#0a1628]/20 bg-white text-[#0a1628] placeholder:text-[#0a1628]/35 focus:border-[#21aee6] focus:bg-white focus:ring-1 focus:ring-[#21aee6]/30"
      : "border-white/[0.08] bg-white/[0.03] text-white placeholder:text-white/20 focus:border-primary/50 focus:bg-white/[0.05] focus:ring-1 focus:ring-primary/25",
  )
  const formToggleWrapClass = cn(
    "flex rounded-xl p-1",
    tmceduUi ? "border border-[#0a1628]/12 bg-white/55" : "border border-white/[0.08] bg-white/[0.02]",
  )
  const formToggleActiveClass = tmceduUi
    ? "bg-[#21aee6]/15 text-[#0a1628]"
    : "bg-secondary/20 text-white"
  const formToggleInactiveClass = tmceduUi
    ? "text-[#0a1628]/45 hover:text-[#0a1628]/70"
    : "text-white/40 hover:text-white/60"
  const formMutedTextClass = tmceduUi ? "text-sm font-normal text-[#0a1628]/60" : "text-sm font-normal text-white/40"
  const formFooterTextClass = tmceduUi ? "mt-7 text-center text-sm text-[#0a1628]/55" : "mt-7 text-center text-sm text-white/35"
  const formFieldGlowClass = tmceduUi ? "pointer-events-none absolute inset-0 rounded-md border border-[#21aee6]/45" : "pointer-events-none absolute inset-0 rounded-md border border-primary/35"
  const passwordToggleClass = tmceduUi
    ? "absolute end-3.5 top-1/2 -translate-y-1/2 text-[#0a1628]/35 transition-colors hover:text-[#0a1628]/65"
    : "absolute end-3.5 top-1/2 -translate-y-1/2 text-white/25 transition-colors hover:text-white/50"
  const checkboxClass = tmceduUi
    ? "border-[#0a1628]/25 data-[state=checked]:bg-[#21aee6] data-[state=checked]:border-[#21aee6]"
    : "border-white/20 data-[state=checked]:bg-secondary data-[state=checked]:border-secondary"
  const forgotLinkClass = tmceduUi
    ? "text-sm font-medium text-[#0a1628] transition-colors hover:text-[#21aee6]"
    : "text-sm font-medium text-primary transition-colors hover:text-medex-red-light"
  const registerLinkClass = tmceduUi
    ? "font-semibold text-[#21aee6] transition-colors hover:text-[#0a1628]"
    : "font-semibold text-primary transition-colors hover:text-medex-red-light"

  useEffect(() => {
    if (isSuperPortal) {
      setAuthMethod("email")
      return
    }
    if (tenantLoginMethod === "email") setAuthMethod("email")
    else if (tenantLoginMethod === "phone") setAuthMethod("phone")
    else setAuthMethod("email")
  }, [isSuperPortal, tenantLoginMethod])

  useEffect(() => {
    if (!isLoggedIn || !user) return
    const tenantHost = typeof window !== "undefined" ? window.location.host : ""
    const tenantCfg = themeCtx?.config
    if (isSuperPortal) {
      if (user.role === "super_admin") {
        const redirectTo = searchParams?.get("redirect")
        router.replace(
          redirectTo && redirectTo.startsWith("/super-admin") ? redirectTo : "/super-admin"
        )
      }
      return
    }
    if (user.role === "super_admin") {
      router.replace("/super-admin")
      return
    }
    const rawRedirect =
      searchParams?.get("redirect") || searchParams?.get("returnUrl") || null
    const redirectTo = normalizePhysicsCodeStudentRedirect(
      rawRedirect,
      user.role,
      tenantHost,
      tenantCfg,
    )
    const allowedRedirects = [
      "/",
      "/super-admin",
      "/admin",
      "/instructor-dashboard",
      "/teacher-dashboard",
      "/parent-dashboard",
      "/dashboard",
      "/categories",
      "/courses",
      "/cart",
      "/checkout",
      "/learning",
    ]
    if (redirectTo && allowedRedirects.some((p) => redirectTo === p || redirectTo.startsWith(`${p}/`))) {
      const valid =
        (user.role === "super_admin" && redirectTo.startsWith("/super-admin")) ||
        (user.role === "admin" && redirectTo.startsWith("/admin")) ||
        (user.role === "instructor" && redirectTo.startsWith("/instructor-dashboard")) ||
        (user.role === "teacher" && redirectTo.startsWith("/teacher-dashboard")) ||
        (user.role === "parent" && redirectTo.startsWith("/parent-dashboard")) ||
        (user.role === "student" &&
          (redirectTo === "/" ||
            redirectTo.startsWith("/dashboard") ||
            redirectTo.startsWith("/categories") ||
            redirectTo.startsWith("/courses") ||
            redirectTo.startsWith("/cart") ||
            redirectTo.startsWith("/checkout") ||
            redirectTo.startsWith("/learning")))
      if (valid) {
        router.push(redirectTo)
        return
      }
    }
    router.push(getPostAuthLandingPath(user.role, tenantHost, tenantCfg))
  }, [isLoggedIn, user, router, searchParams, isSuperPortal, themeCtx?.config])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    const useEmail =
      isSuperPortal ||
      tenantLoginMethod === "email" ||
      (tenantLoginMethod === "both" && authMethod === "email")
    const loginId = useEmail ? email : identifier
    if (!loginId) {
      setError(
        useEmail
          ? (locale === "ar" ? "البريد الإلكتروني مطلوب" : "Email is required")
          : (locale === "ar" ? "رقم الهاتف مطلوب" : "Phone number is required")
      )
      return
    }
    const loggedUser = await login(loginId, password, { superAdminOnly: isSuperPortal })
    if (!loggedUser) {
      setError(
        isSuperPortal
          ? locale === "ar"
            ? "تحقق من البيانات أو أن الحساب مشرف رئيسي"
            : "Check credentials or use a super admin account"
          : locale === "ar"
            ? "بيانات الدخول غير صحيحة"
            : "Invalid credentials"
      )
    }
  }

  const handleCodeLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!accessCode.trim()) {
      setError(locale === "ar" ? "رمز الدخول مطلوب" : "Access code is required")
      return
    }
    const loggedUser = await loginWithCode(accessCode)
    if (!loggedUser) {
      setError(locale === "ar" ? "رمز الدخول غير صحيح أو منتهي" : "Invalid or expired access code")
    }
  }

  const isRTL = dir === "rtl"

  const showEmailField =
    isSuperPortal ||
    tenantLoginMethod === "email" ||
    (tenantLoginMethod === "both" && authMethod === "email")
  const showPhoneField =
    !isSuperPortal &&
    (tenantLoginMethod === "phone" || (tenantLoginMethod === "both" && authMethod === "phone"))

  return (
    <div className="relative flex min-h-screen" dir={dir}>
      {/* Full-screen animated background */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          background: tmceduUi ? TMCEDU_LOGIN_BACKGROUND.base : "var(--surface-auth)",
        }}
      >
        {/* Gradient mesh */}
        <div
          className="absolute inset-0"
          style={{ background: authMeshBackground }}
        />
        {/* Animated orbs */}
        {authOrbs.map((orb, i) => (
          <m.div
            key={i}
            className="absolute rounded-full"
            style={{
              left: orb.x,
              top: orb.y,
              width: orb.size,
              height: orb.size,
              background: `radial-gradient(circle, ${orb.color} 0%, transparent 70%)`,
              filter: "blur(60px)",
            }}
            animate={{
              scale: [1, 1.3, 1],
              opacity: [0.4, 0.8, 0.4],
              x: [0, i % 2 === 0 ? 40 : -40, 0],
              y: [0, i % 2 === 0 ? -30 : 30, 0],
            }}
            transition={{ duration: orb.duration, repeat: Infinity, ease: "easeInOut", delay: orb.delay }}
          />
        ))}
        {/* Grid */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: tmceduUi
              ? `linear-gradient(${TMCEDU_COLORS.navy} 1px, transparent 1px), linear-gradient(90deg, ${TMCEDU_COLORS.navy} 1px, transparent 1px)`
              : "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        {/* Floating particles */}
        {floatingParticles.map((p) => (
          <m.div
            key={p.id}
            className={tmceduUi ? "absolute rounded-full bg-white/50" : "absolute rounded-full bg-white/20"}
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
            animate={{ y: [0, -30, 0], opacity: [0, 0.6, 0] }}
            transition={{ duration: p.duration, repeat: Infinity, ease: "easeInOut", delay: p.delay }}
          />
        ))}
        {/* Diagonal beams */}
        <m.div
          className="absolute -top-[20%] start-[30%] h-[140%] w-px rotate-[25deg] bg-gradient-to-b from-transparent via-secondary/15 to-transparent"
          animate={{ opacity: [0, 0.6, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        />
        <m.div
          className="absolute -top-[20%] start-[60%] h-[140%] w-px rotate-[25deg] bg-gradient-to-b from-transparent via-primary/10 to-transparent"
          animate={{ opacity: [0, 0.4, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        />
      </div>

      {/* Language Toggle */}
      <m.button
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
        className={`fixed top-6 z-50 flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium backdrop-blur-xl transition-all ${
          tmceduUi
            ? "border-[#0a1628]/15 bg-white/55 text-[#0a1628]/85 hover:border-[#0a1628]/25 hover:bg-white/70 hover:text-[#0a1628]"
            : "border-white/10 bg-white/5 text-white/80 hover:border-white/20 hover:bg-white/10 hover:text-white"
        }`}
        style={isRTL ? { left: 24 } : { right: 24 }}
      >
        <Globe className="h-4 w-4" />
        {locale === "ar" ? "English" : "العربية"}
      </m.button>

      {/* Left side - Branding */}
      <div className="relative hidden w-1/2 items-center justify-center lg:flex">
        <div className="relative z-10 px-16 text-center">
          {tmceduUi ? (
            <m.div
              className="relative mx-auto mb-10 flex w-[min(22rem,90vw)] items-center justify-center rounded-3xl border border-white/15 bg-white/95 px-5 py-4"
              animate={{ scale: [1, 1.02, 1] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <TmceduBrandLogo
                src={logoSrc}
                height={loginLogoHeight}
                aspectRatio={TMCEDU_LOGIN_BRAND_ASPECT}
                tone="light"
                priority
                className="mx-auto !object-contain !object-center"
              />
            </m.div>
          ) : (
            <m.div
              className="relative mx-auto mb-10"
              style={{ width: logoRingSize, height: logoRingSize }}
            >
              <m.div
                className="absolute inset-0 rounded-full border border-secondary/35"
                animate={{ rotate: 360 }}
                transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
              />
              <m.div
                className="absolute inset-3 rounded-full border border-dashed border-primary/30"
                animate={{ rotate: -360 }}
                transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
              />
              <m.div
                className="absolute inset-6 rounded-full border border-white/12"
                animate={{ rotate: 360 }}
                transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
              />
              <m.div
                className="absolute inset-0 flex items-center justify-center"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/15 bg-white/95">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoSrc}
                    alt={logoAlt}
                    className="h-16 w-16 object-contain"
                  />
                </div>
              </m.div>
            </m.div>
          )}

          {/* Brand text */}
          <m.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <h1 className={`mb-4 text-4xl font-extrabold tracking-tight ${tmceduUi ? "text-[#0a1628]" : "text-white"}`}>
              {loginBrandTitle}
            </h1>
            <p className={`mx-auto max-w-sm text-lg leading-relaxed ${tmceduUi ? "text-[#0a1628]/70" : "text-white/50"}`}>
              {isSuperPortal
                ? locale === "ar"
                  ? "بوابة إدارية — إدارة المنصات والمستأجرين"
                  : "Administrative access — manage platforms and tenants"
                : locale === "ar"
                  ? "منصة تعليمية متكاملة"
                  : "An integrated educational platform"}
            </p>
          </m.div>

          {/* Features row */}
          <div className="mt-12 flex items-center justify-center gap-8">
            {(isSuperPortal
              ? [
                  { icon: Shield, labelAr: "صلاحيات كاملة", labelEn: "Full control" },
                  { icon: Building2, labelAr: "إدارة المنصات", labelEn: "Platform management" },
                  { icon: Zap, labelAr: "تكوين آمن", labelEn: "Secure configuration" },
                ]
              : moneyMapUi
                ? [
                    { icon: BookOpen, labelAr: "دورات مالية واقتصادية", labelEn: "Financial & economic courses" },
                    { icon: Zap, labelAr: "تدريب احترافي", labelEn: "Professional Training" },
                    { icon: Shield, labelAr: "مجتمع تعليمي", labelEn: "Learning Community" },
                  ]
                : [
                    { icon: BookOpen, labelAr: "محتوى تعليمي متنوع", labelEn: "Diverse learning content" },
                    { icon: Zap, labelAr: "تدريب احترافي", labelEn: "Professional Training" },
                    { icon: Shield, labelAr: "مجتمع تعليمي", labelEn: "Learning Community" },
                  ]
            ).map((item, i) => (
              <m.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + i * 0.15, duration: 0.5 }}
                className="flex flex-col items-center gap-2"
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${tmceduUi ? "border-[#0a1628]/10 bg-white/45" : "border-white/10 bg-white/5"}`}>
                  <item.icon className={`h-5 w-5 ${tmceduUi ? "text-[#21aee6]" : "text-primary"}`} />
                </div>
                <span className={`text-xs font-medium ${tmceduUi ? "text-[#0a1628]/65" : "text-white/40"}`}>
                  {locale === "ar" ? item.labelAr : item.labelEn}
                </span>
              </m.div>
            ))}
          </div>

          {/* Stats */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="mt-14 flex items-center justify-center gap-10"
          >
            {(moneyMapUi
              ? [
                  { value: "1000+", labelAr: "عملاء سعداء", labelEn: "Happy Clients" },
                  { value: "4.8", labelAr: "تقييم عام", labelEn: "Global Rating" },
                  { value: "500+", labelAr: "ساعات تدريبية", labelEn: "Training hours" },
                ]
              : [
                  { value: "1000+", labelAr: "عملاء سعداء", labelEn: "Happy Clients" },
                  { value: "4.8", labelAr: "تقييم عام", labelEn: "Global Rating" },
                  { value: "500+", labelAr: "مسار تدريبي", labelEn: "Training paths" },
                ]
            ).map((stat, i) => (
              <m.div
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.3 + i * 0.1 }}
                className="text-center"
              >
                <div className={`text-2xl font-bold ${tmceduUi ? "text-[#0a1628]" : "text-white"}`}>{stat.value}</div>
                <div className={`text-xs ${tmceduUi ? "text-[#0a1628]/55" : "text-white/30"}`}>
                  {locale === "ar" ? stat.labelAr : stat.labelEn}
                </div>
              </m.div>
            ))}
          </m.div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="relative z-10 flex w-full items-center justify-center px-6 py-12 lg:w-1/2">
        <m.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="w-full max-w-md"
        >
          {/* Glass card */}
          <div className={formCardClass}>
            {/* Card glow */}
            <div className="pointer-events-none absolute -top-24 start-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-secondary/15 blur-[80px]" />

            {/* Top shimmer */}
            <m.div
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Header */}
            <m.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="mb-8 text-center"
            >
              <m.div
                className={cn(
                  "mx-auto mb-4 flex items-center justify-center rounded-2xl border lg:hidden",
                  tmceduUi
                    ? "min-h-[4.5rem] w-[min(16rem,85vw)] border-[#0a1628]/12 bg-white/70 px-4 py-3"
                    : "h-14 w-14 border-white/10 bg-gradient-to-br from-primary/20 to-primary/20",
                )}
                animate={{ rotate: [0, 3, -3, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                {isSuperPortal ? (
                  <Shield className={cn("h-7 w-7", tmceduUi ? "text-[#0a1628]" : "text-white")} />
                ) : tmceduUi ? (
                  <TmceduBrandLogo
                    src={logoSrc}
                    height={48}
                    aspectRatio={TMCEDU_LOGIN_BRAND_ASPECT}
                    tone="light"
                    className="mx-auto !object-contain !object-center"
                  />
                ) : (
                  <GraduationCap className={cn("h-7 w-7", tmceduUi ? "text-[#0a1628]" : "text-white")} />
                )}
              </m.div>
              <h1 className={formTitleClass}>
                {isSuperPortal
                  ? locale === "ar"
                    ? "دخول المشرف الرئيسي"
                    : "Super Admin Sign In"
                  : t("auth.login.title")}
              </h1>
              <p className={formSubtitleClass}>
                {isSuperPortal
                  ? locale === "ar"
                    ? "هذه البوابة لمشرفي النظام فقط — لا يمكن للطلاب أو المدراء المحليين استخدامها من هنا"
                    : "Super administrators only — students and tenant admins must use their own login URL"
                  : t("auth.login.subtitle")}
              </p>
            </m.div>

            {isSuperPortal && isLoggedIn && user && user.role !== "super_admin" && (
              <m.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-center text-sm text-white/90"
              >
                <p className="mb-3">
                  {locale === "ar"
                    ? "أنت مسجّل بحساب ليس مشرفاً رئيسياً. سجّل الخروج ثم ادخل بحساب المشرف الرئيسي."
                    : "You are signed in with a non–super-admin account. Sign out, then sign in with a super admin account."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="border-white/20 bg-white/5 text-white hover:bg-white/10"
                  onClick={() => logout({ silent: true })}
                >
                  {locale === "ar" ? "تسجيل الخروج" : "Sign out"}
                </Button>
              </m.div>
            )}

            {/* Form */}
            {accessCodesEnabled && (
              <m.div custom={0} variants={formFieldVariants} initial="hidden" animate="visible" className={cn("mb-5", formToggleWrapClass)}>
                <button
                  type="button"
                  onClick={() => { setLoginMode("credentials"); setError("") }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    loginMode === "credentials"
                      ? formToggleActiveClass
                      : formToggleInactiveClass
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  {t("auth.login.credentialsTab")}
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginMode("code"); setError("") }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    loginMode === "code"
                      ? formToggleActiveClass
                      : formToggleInactiveClass
                  }`}
                >
                  <Key className="h-3.5 w-3.5" />
                  {t("auth.login.codeTab")}
                </button>
              </m.div>
            )}

            {loginMode === "code" && accessCodesEnabled ? (
            <form className="space-y-5" onSubmit={handleCodeLogin}>
              <m.div custom={1} variants={formFieldVariants} initial="hidden" animate="visible" className="space-y-2">
                <Label htmlFor="accessCode" className={formLabelClass}>
                  {t("auth.login.accessCode")}
                </Label>
                <div className="relative">
                  <Key
                    className={`pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-300 ${fieldIconClass("accessCode")}`}
                  />
                  <Input
                    id="accessCode"
                    type="text"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                    onFocus={() => setFocusedField("accessCode")}
                    onBlur={() => setFocusedField(null)}
                    placeholder={t("auth.login.accessCodePlaceholder")}
                    className={cn(formInputClass, "uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal")}
                    autoComplete="off"
                  />
                </div>
              </m.div>

              {error && (
                <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-red-400 text-center">
                  {error}
                </m.p>
              )}

              <m.div custom={2} variants={formFieldVariants} initial="hidden" animate="visible">
                <Button
                  type="submit"
                  className="h-12 w-full rounded-xl bg-gradient-to-r from-secondary to-primary text-base font-semibold text-white shadow-lg shadow-primary/25 transition-all hover:shadow-primary/40"
                >
                  {t("auth.login.codeButton")}
                </Button>
              </m.div>
            </form>
            ) : (
            <form className="space-y-5" onSubmit={handleLogin}>
              {/* Auth method toggle — only when tenant allows both */}
              {!isSuperPortal && tenantLoginMethod === "both" && (
              <m.div custom={0} variants={formFieldVariants} initial="hidden" animate="visible" className={formToggleWrapClass}>
                <button
                  type="button"
                  onClick={() => setAuthMethod("email")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    authMethod === "email"
                      ? formToggleActiveClass
                      : formToggleInactiveClass
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  {locale === "ar" ? "البريد الإلكتروني" : "Email"}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMethod("phone")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    authMethod === "phone"
                      ? formToggleActiveClass
                      : formToggleInactiveClass
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  {locale === "ar" ? "رقم الهاتف" : "Phone"}
                </button>
              </m.div>
              )}

              {/* Email / Phone field — follows tenant loginConfig */}
              {showEmailField && (
                <m.div custom={0.5} variants={formFieldVariants} initial="hidden" animate="visible" className="space-y-2">
                  <Label htmlFor="email" className={formLabelClass}>
                    {t("auth.login.email")}
                  </Label>
                  <div className="relative">
                    <Mail
                      className={`pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-300 ${fieldIconClass("email")}`}
                    />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={() => setFocusedField("email")}
                      onBlur={() => setFocusedField(null)}
                      placeholder={t("auth.login.email")}
                      className={formInputClass}
                    />
                    {focusedField === "email" && (
                      <m.div
                        layoutId="field-glow-email"
                        className={formFieldGlowClass}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    )}
                  </div>
                </m.div>
              )}
              {showPhoneField && (
                <m.div custom={0.5} variants={formFieldVariants} initial="hidden" animate="visible" className="space-y-2">
                  <Label htmlFor="phone" className={formLabelClass}>
                    {locale === "ar" ? "رقم الهاتف" : "Phone Number"}
                  </Label>
                  <div className="relative">
                    <Phone
                      className={`pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-300 ${fieldIconClass("phone")}`}
                    />
                    <Input
                      id="phone"
                      type="tel"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      onFocus={() => setFocusedField("phone")}
                      onBlur={() => setFocusedField(null)}
                      placeholder={locale === "ar" ? "+966 5XX XXX XXXX" : "+1 (555) 000-0000"}
                      className={formInputClass}
                      dir="ltr"
                    />
                    {focusedField === "phone" && (
                      <m.div
                        layoutId="field-glow-phone"
                        className={formFieldGlowClass}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    )}
                  </div>
                </m.div>
              )}

              {/* Password */}
              <m.div custom={1} variants={formFieldVariants} initial="hidden" animate="visible" className="space-y-2">
                <Label htmlFor="password" className={formLabelClass}>
                  {t("auth.login.password")}
                </Label>
                <div className="relative">
                  <Lock
                    className={`pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-300 ${fieldIconClass("password")}`}
                  />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocusedField("password")}
                    onBlur={() => setFocusedField(null)}
                    placeholder={t("auth.login.password")}
                    className={cn(formInputClass, "pe-11")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={passwordToggleClass}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </m.div>

              {/* Remember + Forgot */}
              <m.div
                custom={2}
                variants={formFieldVariants}
                initial="hidden"
                animate="visible"
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="remember"
                    checked={remember}
                    onCheckedChange={(checked) => setRemember(checked === true)}
                    className={checkboxClass}
                  />
                  <Label htmlFor="remember" className={cn("cursor-pointer", formMutedTextClass)}>
                    {t("auth.login.remember")}
                  </Label>
                </div>
                <Link
                  href="/forgot-password"
                  className={forgotLinkClass}
                >
                  {t("auth.login.forgot")}
                </Link>
              </m.div>

              {error && (
                <m.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-sm text-red-500 font-medium text-center bg-red-50 rounded-xl py-2.5 px-4 border border-red-100">
                  {error}
                </m.p>
              )}

              {/* Submit */}
              <m.div custom={3} variants={formFieldVariants} initial="hidden" animate="visible">
                <Button
                  type="submit"
                  className="group relative h-12 w-full overflow-hidden rounded-xl bg-gradient-to-r from-secondary to-primary text-base font-semibold text-white shadow-lg shadow-secondary/35 transition-all hover:shadow-xl hover:shadow-secondary/40"
                >
                  <m.div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    animate={{ x: ["-100%", "200%"] }}
                    transition={{ duration: 3, repeat: Infinity, repeatDelay: 4, ease: "easeInOut" }}
                  />
                  <span className="relative flex items-center justify-center gap-2">
                    {t("auth.login.button")}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                  </span>
                </Button>
              </m.div>
            </form>
            )}

            {!isSuperPortal && loginMode !== "code" && registrationEnabled && (
                <m.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.7 }}
                  className={formFooterTextClass}
                >
                  {t("auth.login.noAccount")}{" "}
                  <Link href="/register" className={registerLinkClass}>
                    {t("auth.login.register")}
                  </Link>
                </m.p>
            )}
          </div>

          {/* Bottom accent */}
          <m.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 1, duration: 0.8 }}
            className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-secondary to-primary opacity-60"
          />
        </m.div>
      </div>
    </div>
  )
}

function LoginPageRouter() {
  const themeCtx = useThemeConfigOptional()
  const searchParams = useSearchParams()
  const [host, setHost] = useState(() =>
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  )
  useEffect(() => {
    if (typeof window !== "undefined") setHost(window.location.host.toLowerCase())
  }, [])
  const isSuperPortal = searchParams?.get("portal") === "super-admin"
  if (!isSuperPortal && host && isDnesatTenantSkinActive(themeCtx?.config, host)) {
    return <DnesatLoginPage />
  }
  return <LoginPageInner />
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-pulse text-gray-400">...</div></div>}>
      <LoginPageRouter />
    </Suspense>
  )
}
