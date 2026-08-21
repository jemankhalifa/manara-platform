"use client"

import React, { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { usePathname, useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  LayoutDashboard,
  BookOpen,
  Award,
  User,
  CreditCard,
  Heart,
  LogOut,
  Menu,
  X,
  Globe,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Bell,
  Search,
  FileQuestion,
  ClipboardList,
  ShoppingBag,
  MessageSquare,
  Users,
  Video,
  Trophy,
  Code2,
  CalendarDays,
  PlayCircle,
  ListChecks,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { safeStr, getDashboardPath } from "@/lib/utils"
import { getApiBase } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import type { TenantFeatureKey } from "@/lib/tenant-theme"
import { isMathapexTenantHost } from "@/lib/mathapex"
import DashboardAiChat from "@/components/dashboard/dashboard-ai-chat"

const SIDEBAR_FEATURE: Partial<Record<string, TenantFeatureKey>> = {
  liveSessions: "live_sessions",
  recordedSessions: "recorded_sessions",
  schedule: "schedule",
  portfolio: "student_portfolio",
  assignments: "assignments",
  comprehensiveExams: "exams",
  examResults: "exams",
  certificates: "certificates",
  communities: "community",
  messages: "messages",
  gamification: "gamification",
}

const sidebarItemsBase = [
  { key: "overview", path: "/dashboard", icon: LayoutDashboard, color: "from-primary to-primary/90" },
  { key: "myCourses", path: "/dashboard/courses", icon: BookOpen, color: "from-primary to-primary/90" },
  { key: "liveSessions", path: "/dashboard/live-sessions", icon: Video, color: "from-[#F59E0B] to-[#FBBF24]" },
  { key: "recordedSessions", path: "/dashboard/recorded-sessions", icon: PlayCircle, color: "from-[#6366F1] to-[#818CF8]" },
  { key: "quizzes", path: "/dashboard/quizzes", icon: ListChecks, color: "from-[#0EA5E9] to-[#38BDF8]", mathapexOnly: true as const },
  { key: "schedule", path: "/dashboard/schedule", icon: CalendarDays, color: "from-[#059669] to-[#34D399]" },
  { key: "portfolio", path: "/dashboard/portfolio", icon: Code2, color: "from-[#8B5CF6] to-[#A78BFA]" },
  { key: "purchases", path: "/dashboard/purchases", icon: ShoppingBag, color: "from-[#10B981] to-[#34D399]" },
  { key: "notifications", path: "/dashboard/notifications", icon: Bell, color: "from-[#F59E0B] to-[#FBBF24]" },
  { key: "assignments", path: "/dashboard/assignments", icon: ClipboardList, color: "from-[#F59E0B] to-[#FBBF24]" },
  { key: "comprehensiveExams", path: "/dashboard/comprehensive-exams", icon: FileQuestion, color: "from-[#8B5CF6] to-[#A78BFA]" },
  { key: "examResults", path: "/dashboard/exam-results", icon: ClipboardList, color: "from-[#6366F1] to-[#818CF8]" },
  { key: "certificates", path: "/dashboard/certificates", icon: Award, color: "from-[#8B5CF6] to-[#A78BFA]" },
  { key: "gamification", path: "/dashboard/gamification", icon: Trophy, color: "from-[#F59E0B] to-[#FBBF24]" },
  { key: "messages", path: "/dashboard/messages", icon: MessageSquare, color: "from-[#10B981] to-[#34D399]" },
  { key: "communities", path: "/dashboard/communities", icon: Users, color: "from-[#8B5CF6] to-[#A78BFA]" },
  { key: "profile", path: "/dashboard/profile", icon: User, color: "from-[#F59E0B] to-[#FBBF24]" },
  { key: "billing", path: "/dashboard/billing", icon: CreditCard, color: "from-[#059669] to-[#34D399]" },
  { key: "wishlist", path: "/dashboard/wishlist", icon: Heart, color: "from-[#EC4899] to-[#F472B6]" },
]

const API_BASE = getApiBase()

function getTenantHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {}
  return { "X-Tenant-Host": window.location.host }
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { locale, dir, setLocale, t } = useI18n()
  const { user, isLoggedIn, hydrated, logout, purchasedCourses } = useStore()
  const { branding } = usePlatformBranding()
  const themeCtx = useThemeConfigOptional()
  const mathapexSuiteEnabled =
    themeCtx?.isFeatureEnabled("mathapex_student_experience_v1") ?? false
  const [mathapexHost, setMathapexHost] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [chatEnabled, setChatEnabled] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)
  const isRTL = dir === "rtl"

  useEffect(() => {
    if (typeof window !== "undefined") {
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    fetch(`${API_BASE}/settings/chat-status`, {
      headers: getTenantHeaders(),
    })
      .then((r) => r.json())
      .then((json) => setChatEnabled(json?.enabled !== false))
      .catch(() => setChatEnabled(true))
    const onToggle = () => setChatEnabled(localStorage.getItem("lms_chat_enabled") !== "false")
    window.addEventListener("chat-toggle", onToggle)
    return () => window.removeEventListener("chat-toggle", onToggle)
  }, [])

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("lms_token") : null
    if (!token) return
    const fetchUnread = () => {
      fetch(`${API_BASE}/notifications/unread-count`, {
        headers: {
          Authorization: `Bearer ${token}`,
          ...getTenantHeaders(),
        },
      })
        .then((r) => r.json())
        .then((json) => {
          const c = json?.data?.count ?? 0
          setUnreadCount(c)
        })
        .catch(() => {})
    }
    fetchUnread()
    const interval = setInterval(fetchUnread, 30000)
    return () => clearInterval(interval)
  }, [hydrated, isLoggedIn])

  const sidebarItems = useMemo(() => {
    const base = chatEnabled
      ? sidebarItemsBase
      : sidebarItemsBase.filter((i) => i.key !== "messages" && i.key !== "communities")
    return base.filter((item) => {
      const fk = SIDEBAR_FEATURE[item.key]
      if (fk && !(themeCtx?.isFeatureEnabled(fk) ?? true)) return false
      if ("mathapexOnly" in item && item.mathapexOnly && !mathapexHost && !mathapexSuiteEnabled) return false
      return true
    })
  }, [chatEnabled, themeCtx, mathapexHost, mathapexSuiteEnabled])

  useEffect(() => {
    if (!hydrated) return
    if (!isLoggedIn || !user) {
      router.replace("/login?redirect=/dashboard")
      return
    }
    const rolePath = getDashboardPath(user.role)
    if (rolePath !== "/dashboard") {
      router.replace(rolePath)
      return
    }
  }, [hydrated, isLoggedIn, user, router])

  if (!hydrated || !isLoggedIn || !user || getDashboardPath(user.role) !== "/dashboard") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-pulse text-[#64748B]">...</div>
      </div>
    )
  }

  const isActive = (path: string) => {
    if (path === "/dashboard") return pathname === "/dashboard"
    return pathname?.startsWith(path) ?? false
  }

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="p-5 pb-4">
        <Link href="/" className="flex items-center gap-3 group">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="relative w-10 h-10 overflow-hidden rounded-2xl shadow-lg ring-1 ring-black/5 bg-white"
            style={{ boxShadow: `0 10px 40px ${branding.headerColor}20` }}
          >
            <Image src={branding.logo} alt={branding.platformName} fill className="object-contain" sizes="40px" />
          </motion.div>
          <span className="font-extrabold text-lg tracking-tight" style={{ color: branding.headerColor }}>
            {branding.platformName}
          </span>
        </Link>
      </div>

      {/* User card */}
      <div className="mx-4 mb-4 rounded-2xl bg-gradient-to-br from-[#1d2856]/10 to-[#f65404]/5 border border-[#1d2856]/15 p-4">
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-12 overflow-hidden rounded-xl ring-2 ring-[#1d2856]/25">
            <Image
              src={user?.avatar || "/user-avatar.png"}
              alt={safeStr(user?.name)}
              fill
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-sm text-[#0F172A] truncate">{safeStr(user?.name, locale === "ar" ? "طالب" : "Student")}</p>
            <p className="text-xs text-[#64748B]">{purchasedCourses.length} {locale === "ar" ? "دورات" : "courses"}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full bg-[#E2E8F0] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "65%" }}
              transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
              className="h-full rounded-full bg-gradient-to-r from-[#1d2856] to-[#f65404]"
            />
          </div>
          <span className="text-[10px] font-bold text-[#1d2856]">65%</span>
        </div>
        <p className="text-[10px] text-[#94A3B8] mt-1">{locale === "ar" ? "مستوى التقدم الإجمالي" : "Overall Progress"}</p>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {sidebarItems.map((item, i) => {
          const active = isActive(item.path)
          return (
            <motion.div
              key={item.key}
              initial={{ opacity: 0, x: isRTL ? 20 : -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 + 0.1 }}
            >
              <Link
                href={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`group flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-primary text-white shadow-lg shadow-primary/25"
                    : "text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                }`}
              >
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all ${
                  active ? "bg-white/20" : "bg-[#F1F5F9] group-hover:bg-white"
                }`}>
                  <item.icon className={`w-4 h-4 ${active ? "text-white" : "text-[#94A3B8] group-hover:text-primary"}`} />
                </div>
                {item.key === "examResults" && mathapexSuiteEnabled
                  ? locale === "ar"
                    ? "نتائج التقييمات"
                    : "Assessment Results"
                  : item.key === "comprehensiveExams" && (mathapexHost || mathapexSuiteEnabled)
                    ? locale === "ar"
                      ? "تجارب سابقة"
                      : "Past Trials"
                    : item.key === "quizzes" && (mathapexHost || mathapexSuiteEnabled)
                      ? locale === "ar"
                        ? "الاختبارات القصيرة"
                        : "Quizzes"
                      : t(`dashboard.${item.key}`)}
                {active && (
                  <motion.div
                    layoutId="active-indicator"
                    className="ms-auto h-2 w-2 rounded-full bg-white"
                  />
                )}
              </Link>
            </motion.div>
          )
        })}
      </nav>

      {!mathapexSuiteEnabled && (
        <div className="mx-4 mb-3">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary/90 p-4 text-white">
            <div className="pointer-events-none absolute -top-6 -end-6 h-24 w-24 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-4 -start-4 h-16 w-16 rounded-full bg-white/10" />
            <div className="relative z-10">
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-bold">{locale === "ar" ? "ترقية الباقة" : "Upgrade Plan"}</span>
              </div>
              <p className="text-[11px] text-white/70 mb-3 leading-relaxed">
                {locale === "ar" ? "احصل على وصول غير محدود لجميع الدورات" : "Get unlimited access to all courses"}
              </p>
              <Link href="/courses">
                <button className="w-full rounded-xl bg-white/20 backdrop-blur-sm py-2 text-xs font-bold hover:bg-white/30 transition-colors">
                  {locale === "ar" ? "اكتشف المزيد" : "Explore"}
                </button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Logout */}
      <div className="px-3 pb-4 border-t border-[#E2E8F0] pt-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50 transition-all"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50">
            <LogOut className="w-4 h-4" />
          </div>
          {t("dashboard.logout")}
        </button>
      </div>
    </div>
  )

  return (
    <div dir={dir} className="min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-[280px] lg:flex-col bg-white border-e border-[#E2E8F0]/60 z-40">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: isRTL ? 300 : -300 }}
              animate={{ x: 0 }}
              exit={{ x: isRTL ? 300 : -300 }}
              transition={{ type: "spring", damping: 25, stiffness: 250 }}
              className="fixed inset-y-0 w-[280px] bg-white z-50 lg:hidden shadow-2xl"
              style={{ [isRTL ? "right" : "left"]: 0 }}
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="lg:ms-[280px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-2xl border-b border-[#E2E8F0]/60">
          <div className="flex items-center justify-between px-6 h-[72px]">
            <div className="flex items-center gap-4">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden flex items-center justify-center w-10 h-10 rounded-xl hover:bg-[#F1F5F9] transition-colors"
              >
                <Menu className="w-5 h-5 text-[#0F172A]" />
              </motion.button>
              <div>
                <h1 className="text-lg font-bold text-[#0F172A]">{t("dashboard.title")}</h1>
                <p className="text-xs text-[#94A3B8] hidden sm:block">
                  {locale === "ar" ? "إدارة حسابك ودوراتك" : "Manage your account and courses"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/dashboard/notifications">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="relative flex items-center justify-center w-10 h-10 rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC]/60 text-[#64748B] hover:border-primary/20 hover:bg-white hover:text-primary transition-all"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </motion.button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
                className="gap-2 rounded-xl text-[#64748B] hover:text-primary hover:bg-primary/5"
              >
                <Globe className="w-4 h-4" />
                {locale === "ar" ? "EN" : "عر"}
              </Button>
              <div className="hidden sm:flex items-center gap-2.5 ms-2 rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC]/60 px-3 py-1.5">
                <div className="relative h-8 w-8 overflow-hidden rounded-lg">
                  <Image src={user?.avatar || "/user-avatar.png"} alt="" fill className="object-cover" />
                </div>
                <span className="text-sm font-semibold text-[#0F172A] max-w-[100px] truncate">{safeStr(user?.name)}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="p-5 pb-28 sm:p-6 sm:pb-28 lg:p-8 lg:pb-8">{children}</main>
      </div>
      <DashboardAiChat />
    </div>
  )
}
