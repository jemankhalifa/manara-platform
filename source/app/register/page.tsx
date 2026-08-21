"use client"

import { useEffect, useMemo, useState, Suspense } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import {
  GraduationCap,
  Globe,
  BookOpen,
  Zap,
  Shield,
  School,
  Baby,
  UserCircle,
  ArrowRight,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { getDashboardPath } from "@/lib/utils"
import type { UserRole } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { normalizeRegistrationConfig } from "@/lib/tenant-theme"
import { getPostAuthLandingPath } from "@/lib/is-physics-code-tenant"
import {
  getTmceduLoginBrandTitle,
  isTmceduTenant,
  TMCEDU_LOGIN_BRAND_ASPECT,
  TMCEDU_LOGIN_BRAND_IMAGE,
} from "@/lib/tmcedu"
import { TmceduBrandLogo } from "@/components/brand/tmcedu-brand-logo"
import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { isDnesatTenantSkinActive } from "@/lib/is-dne-sat-tenant"
import { DnesatRegisterPage } from "@/components/dnesat/dnesat-register-page"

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

const roleFieldVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { duration: 0.5, delay: 0.3 + i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
}

const roleOptions: {
  value: UserRole
  icon: typeof GraduationCap
  labelAr: string
  labelEn: string
  descAr: string
  descEn: string
}[] = [
  {
    value: "student",
    icon: GraduationCap,
    labelAr: "طالب",
    labelEn: "Student",
    descAr: "سجّل في المجموعات وتعلّم مهارات جديدة",
    descEn: "Enroll in courses and learn new skills",
  },
  {
    value: "parent",
    icon: Baby,
    labelAr: "ولي أمر",
    labelEn: "Parent",
    descAr: "تابع تقدم أطفالك ودرجاتهم",
    descEn: "Track your children's progress and grades",
  },
  {
    value: "teacher",
    icon: School,
    labelAr: "معلم",
    labelEn: "Teacher",
    descAr: "أنشئ محتوى تعليمي وتفاعل مع الطلاب",
    descEn: "Create educational content and interact with students",
  },
  {
    value: "instructor",
    icon: UserCircle,
    labelAr: "مدرب",
    labelEn: "Instructor",
    descAr: "قدّم الدورات وأدر محتواك التعليمي",
    descEn: "Deliver courses and manage your teaching content",
  },
]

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

export default function RegisterPage() {
  const themeCtx = useThemeConfigOptional()
  const [host, setHost] = useState(() =>
    typeof window !== "undefined" ? window.location.host : ""
  )
  useEffect(() => {
    if (typeof window !== "undefined") setHost(window.location.host)
  }, [])
  if (host && isDnesatTenantSkinActive(themeCtx?.config, host)) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center">...</div>}>
        <DnesatRegisterPage />
      </Suspense>
    )
  }
  return <RegisterPageInner />
}

function RegisterPageInner() {
  const { t, locale, dir, setLocale } = useI18n()
  const { isLoggedIn, user, hydrated } = useStore()
  const { branding } = usePlatformBranding()
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const isRTL = dir === "rtl"
  const tenantHost = typeof window !== "undefined" ? window.location.host : ""
  const registrationEnabled = themeCtx?.config?.registration_enabled !== false
  const regConfig = normalizeRegistrationConfig(themeCtx?.config?.registrationConfig)
  const tenantLogoUrl = (themeCtx?.config?.logo_url || "").trim()
  const tenantBusinessNameRaw = (themeCtx?.config?.business_name || "").trim()
  const logoAlt = tenantBusinessNameRaw || branding.platformName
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
  const brandTitle = tmceduUi
    ? getTmceduLoginBrandTitle(themeCtx?.config?.siteContent)
    : tenantBusinessNameRaw || branding.platformName

  const visibleRoleOptions = useMemo(
    () => roleOptions.filter((r) => regConfig[r.value as keyof typeof regConfig] === true),
    [regConfig],
  )

  useEffect(() => {
    if (hydrated && isLoggedIn && user) {
      router.push(getPostAuthLandingPath(user.role, tenantHost, themeCtx?.config) || getDashboardPath(user.role))
    }
  }, [hydrated, isLoggedIn, user, router, tenantHost, themeCtx?.config])

  useEffect(() => {
    if (themeCtx?.ready && !registrationEnabled) {
      router.replace("/login")
    }
  }, [themeCtx?.ready, registrationEnabled, router])

  if (themeCtx?.ready && !registrationEnabled) return null

  return (
    <div className="relative flex min-h-screen" dir={dir}>
      {/* Full-screen animated background — matches login */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[var(--surface-auth)]">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 20% 50%, rgba(37, 99, 235, 0.12) 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 80% 30%, rgba(14, 165, 233, 0.08) 0%, transparent 50%), radial-gradient(ellipse 50% 40% at 50% 80%, rgba(139, 92, 246, 0.06) 0%, transparent 45%)",
          }}
        />
        {orbs.map((orb, i) => (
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
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        {floatingParticles.map((p) => (
          <m.div
            key={p.id}
            className="absolute rounded-full bg-white/20"
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
            animate={{ y: [0, -30, 0], opacity: [0, 0.6, 0] }}
            transition={{ duration: p.duration, repeat: Infinity, ease: "easeInOut", delay: p.delay }}
          />
        ))}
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

      {/* Language toggle */}
      <m.button
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
        className="fixed top-6 z-50 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 backdrop-blur-xl transition-all hover:border-white/20 hover:bg-white/10 hover:text-white"
        style={isRTL ? { left: 24 } : { right: 24 }}
      >
        <Globe className="h-4 w-4" />
        {locale === "ar" ? "English" : "العربية"}
      </m.button>

      {/* Left side — branding (same as login) */}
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
            <m.div className="relative mx-auto mb-10" style={{ width: logoRingSize, height: logoRingSize }}>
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
                  <img src={logoSrc} alt={logoAlt} className="h-16 w-16 object-contain" />
                </div>
              </m.div>
            </m.div>
          )}

          <m.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
            <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-white">{brandTitle}</h1>
            <p className="mx-auto max-w-sm text-lg leading-relaxed text-white/50">
              {locale === "ar" ? "منصة تعليمية متكاملة" : "An integrated educational platform"}
            </p>
          </m.div>

          <div className="mt-12 flex items-center justify-center gap-8">
            {(moneyMapUi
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
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <span className="text-xs font-medium text-white/40">
                  {locale === "ar" ? item.labelAr : item.labelEn}
                </span>
              </m.div>
            ))}
          </div>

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
                <div className="text-2xl font-bold text-white">{stat.value}</div>
                <div className="text-xs text-white/30">
                  {locale === "ar" ? stat.labelAr : stat.labelEn}
                </div>
              </m.div>
            ))}
          </m.div>
        </div>
      </div>

      {/* Right side — role picker */}
      <div className="relative z-10 flex w-full items-center justify-center px-6 py-12 lg:w-1/2">
        <m.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="w-full max-w-md"
        >
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.03] p-8 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-10">
            <div className="pointer-events-none absolute -top-24 start-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-secondary/15 blur-[80px]" />
            <m.div
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />

            <m.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="mb-8 text-center"
            >
              <m.div
                className={
                  tmceduUi
                    ? "mx-auto mb-4 flex min-h-[4.5rem] w-[min(16rem,85vw)] items-center justify-center rounded-2xl border border-white/15 bg-white/95 px-4 py-3 lg:hidden"
                    : "mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-primary/20 to-primary/20 lg:hidden"
                }
                animate={{ rotate: [0, 3, -3, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                {tmceduUi ? (
                  <TmceduBrandLogo
                    src={logoSrc}
                    height={48}
                    aspectRatio={TMCEDU_LOGIN_BRAND_ASPECT}
                    tone="light"
                    className="mx-auto !object-contain !object-center"
                  />
                ) : (
                  <GraduationCap className="h-7 w-7 text-white" />
                )}
              </m.div>
              <h1 className="mb-2 text-2xl font-bold text-white sm:text-3xl">
                {locale === "ar" ? "اختر نوع الحساب" : "Choose Account Type"}
              </h1>
              <p className="text-sm text-white/40">
                {locale === "ar"
                  ? "حدد دورك في المنصة للبدء في التسجيل"
                  : "Select your role on the platform to start registration"}
              </p>
            </m.div>

            {visibleRoleOptions.length === 0 ? (
              <m.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-xl border border-white/10 bg-white/5 p-4 text-center text-sm text-white/60"
              >
                {locale === "ar"
                  ? "التسجيل غير متاح حالياً. تواصل مع الإدارة."
                  : "Registration is not available. Please contact support."}
              </m.p>
            ) : (
              <div className="space-y-3">
                {visibleRoleOptions.map((role, i) => (
                  <m.div key={role.value} custom={i} variants={roleFieldVariants} initial="hidden" animate="visible">
                    <Link href={`/register/${role.value}`} className="block">
                      <div className="group relative flex w-full items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 text-start transition-all duration-300 hover:border-primary/30 hover:bg-white/[0.05]">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-secondary/25 to-primary/15 transition-transform group-hover:scale-105">
                          <role.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-white">
                            {locale === "ar" ? role.labelAr : role.labelEn}
                          </p>
                          <p className="mt-0.5 text-xs text-white/35">
                            {locale === "ar" ? role.descAr : role.descEn}
                          </p>
                        </div>
                        <ArrowRight
                          className={`h-4 w-4 shrink-0 text-white/30 transition-all group-hover:text-primary group-hover:translate-x-0.5 ${isRTL ? "rotate-180 group-hover:-translate-x-0.5" : ""}`}
                        />
                      </div>
                    </Link>
                  </m.div>
                ))}
              </div>
            )}

            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="mt-7 text-center text-sm text-white/35"
            >
              {t("auth.register.hasAccount")}{" "}
              <Link href="/login" className="font-semibold text-primary transition-colors hover:text-medex-red-light">
                {t("auth.register.login")}
              </Link>
            </m.p>
          </div>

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
