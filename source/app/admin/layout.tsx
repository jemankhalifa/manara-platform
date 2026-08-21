"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  LayoutDashboard,
  LayoutGrid,
  Users,
  Presentation,
  BookOpen,
  FileText,
  Award,
  UserPlus,
  MessageSquare,
  Bell,
  FileEdit,
  FolderOpen,
  Shield,
  BarChart3,
  Settings,
  Star,
  LogOut,
  Menu,
  Search,
  Globe,
  ChevronDown,
  Tag,
  Ticket,
  ShoppingBag,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Percent,
  CalendarDays,
  CalendarRange,
  MapPin,
  Layers,
  Trophy,
  Target,
  Gift,
  Key,
  Newspaper,
  LayoutTemplate,
  ListChecks,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { adminNavLabels } from "@/lib/admin-i18n"
import { useStore } from "@/lib/store"
import { safeStr, getDashboardPath } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isAresTenant, isAresTenantHost } from "@/lib/is-ares-tenant"
import { isTmceduTenant, isTmceduTenantHost } from "@/lib/tmcedu"
import { isMathapexTenant, isMathapexTenantHost } from "@/lib/mathapex"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import api from "@/lib/api"

type InAppNotification = {
  id: string
  title: string
  message: string
  type: string
  read: boolean
  link?: string | null
  createdAt: string
}

type NavGroup = {
  titleKey: string
  items: { key: string; path: string; icon: any }[]
}

const navGroups: NavGroup[] = [
  {
    titleKey: "main",
    items: [{ key: "dashboard", path: "/admin", icon: LayoutDashboard }],
  },
  {
    titleKey: "usersSection",
    items: [
      { key: "users", path: "/admin/users", icon: Users },
      { key: "instructors", path: "/admin/instructors", icon: Presentation },
      { key: "students", path: "/admin/students", icon: GraduationCap },
      { key: "studentRequests", path: "/admin/students/requests", icon: UserPlus },
      { key: "accessCodes", path: "/admin/access-codes", icon: Key },
    ],
  },
  {
    titleKey: "coursesSection",
    items: [
      { key: "courses", path: "/admin/courses", icon: BookOpen },
      { key: "courseDiscussions", path: "/admin/course-discussions", icon: MessageSquare },
      { key: "categories", path: "/admin/categories", icon: Tag },
      { key: "courseLevels", path: "/admin/course-levels", icon: Layers },
      { key: "enrollments", path: "/admin/enrollments", icon: UserPlus },
      { key: "enrollStudent", path: "/admin/enroll-student", icon: GraduationCap },
    ],
  },
  {
    titleKey: "examsSection",
    items: [
      { key: "questionBank", path: "/admin/question-bank", icon: ClipboardList },
      { key: "quizzes", path: "/admin/quizzes", icon: ListChecks },
      { key: "comprehensiveExams", path: "/admin/comprehensive-exams", icon: GraduationCap },
      { key: "tests", path: "/admin/tests", icon: FileText },
      { key: "assignments", path: "/admin/assignments", icon: FileText },
      { key: "studentResults", path: "/admin/student-results", icon: BarChart3 },
      { key: "studentProjects", path: "/admin/student-projects", icon: GraduationCap },
    ],
  },
  {
    titleKey: "storeSection",
    items: [
      { key: "store", path: "/admin/store", icon: ShoppingBag },
      { key: "coupons", path: "/admin/coupons", icon: Ticket },
      { key: "payouts", path: "/admin/payouts", icon: CreditCard },
      { key: "commission", path: "/admin/commission", icon: Percent },
    ],
  },
  {
    titleKey: "subscriptionsSection",
    items: [
      { key: "globalPlans", path: "/admin/global-plans", icon: CreditCard },
    ],
  },
  {
    titleKey: "contentSection",
    items: [
      { key: "homepage", path: "/admin/homepage", icon: LayoutGrid },
      { key: "hero", path: "/admin/hero", icon: LayoutTemplate },
      { key: "content", path: "/admin/content", icon: FileEdit },
      { key: "books", path: "/admin/books", icon: BookOpen },
      { key: "points", path: "/admin/points", icon: Star },
      { key: "blog", path: "/admin/blog", icon: Newspaper },
      { key: "files", path: "/admin/files", icon: FolderOpen },
    ],
  },
  {
    titleKey: "qualitySection",
    items: [
      { key: "reviews", path: "/admin/reviews", icon: Star },
      { key: "brochureLeads", path: "/admin/brochure-leads", icon: FileText },
      { key: "demoBookings", path: "/admin/demo-bookings", icon: CalendarDays },
      { key: "freeWorkshopSlots", path: "/admin/free-workshop-slots", icon: CalendarRange },
      { key: "freeWorkshopBookings", path: "/admin/free-workshop-bookings", icon: CalendarDays },
      { key: "events", path: "/admin/events", icon: CalendarRange },
      { key: "eventRegistrations", path: "/admin/event-registrations", icon: Users },
      { key: "consultationLeads", path: "/admin/consultation-leads", icon: MessageSquare },
      { key: "inquiryForms", path: "/admin/inquiry-forms", icon: ClipboardList },
      { key: "inquirySubmissions", path: "/admin/inquiry-submissions", icon: ClipboardList },
      { key: "instructorApplications", path: "/admin/instructor-applications", icon: GraduationCap },
      { key: "certificates", path: "/admin/certificates", icon: Award },
    ],
  },
  {
    titleKey: "gamificationSection",
    items: [
      { key: "gamificationBadges", path: "/admin/gamification/badges", icon: Trophy },
      { key: "gamificationChallenges", path: "/admin/gamification/challenges", icon: Target },
      { key: "gamificationRewards", path: "/admin/gamification/rewards", icon: Gift },
      { key: "gamificationLeaderboard", path: "/admin/gamification/leaderboard", icon: BarChart3 },
      { key: "gamificationSettings", path: "/admin/gamification/settings", icon: Settings },
    ],
  },
  {
    titleKey: "communicationSection",
    items: [
      { key: "messages", path: "/admin/messages", icon: MessageSquare },
      { key: "communities", path: "/admin/communities", icon: UserPlus },
      { key: "notifications", path: "/admin/notifications", icon: Bell },
    ],
  },
  {
    titleKey: "systemSection",
    items: [
      { key: "roles", path: "/admin/roles", icon: Shield },
      { key: "reports", path: "/admin/reports", icon: BarChart3 },
      { key: "settings", path: "/admin/settings", icon: Settings },
      { key: "contactMap", path: "/admin/contact-map", icon: MapPin },
    ],
  },
]

const labels = adminNavLabels

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { locale, dir, setLocale } = useI18n()
  const { user, isLoggedIn, hydrated, logout } = useStore()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifItems, setNotifItems] = useState<InAppNotification[]>([])
  const [notifLoading, setNotifLoading] = useState(false)
  const [markingAllNotifs, setMarkingAllNotifs] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const [instructorsEnabled, setInstructorsEnabled] = useState(true)
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const subscriptionsEnabled = themeCtx?.isFeatureEnabled("subscriptions") ?? false
  const brochureEnabled = themeCtx?.isFeatureEnabled("brochure") ?? false
  const courseDiscussionsEnabled = themeCtx?.isFeatureEnabled("course_discussions") === true
  const demoBookingEnabled = themeCtx?.isCourseFieldEnabled("demo_class_booking") ?? false
  const eventsWorkshopsEnabled = themeCtx?.isFeatureEnabled("events_workshops") ?? false
  const gamificationEnabled = themeCtx?.isFeatureEnabled("gamification") ?? false
  const studentPortfolioEnabled = themeCtx?.isFeatureEnabled("student_portfolio") ?? false
  const courseLevelEnabled = themeCtx?.isCourseFieldEnabled("level") ?? false
  const contactMapEnabled = themeCtx?.isFeatureEnabled("contact_map") === true
  const inquiryFormsEnabled = themeCtx?.isFeatureEnabled("contact_inquiry_forms") === true
  const accessCodesEnabled = themeCtx?.isFeatureEnabled("access_codes") === true
  const [aresHost, setAresHost] = useState(false)
  const [tmceduHost, setTmceduHost] = useState(false)
  const [mathapexHost, setMathapexHost] = useState(false)
  const aresTenant =
    aresHost || isAresTenant(themeCtx?.config, themeCtx?.config?.tenantRequestHost)
  const tmceduTenant =
    tmceduHost ||
    isTmceduTenant(
      themeCtx?.config?.tenantRequestHost,
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name
    )
  const mathapexTenant =
    mathapexHost ||
    isMathapexTenant(
      themeCtx?.config?.tenantRequestHost,
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name
    )
  const isRTL = dir === "rtl"
  const adminSiteName =
    branding.platformName ||
    (locale === "ar" ? "أكاديمية أنمكا" : "Anmka Academy")

  useEffect(() => {
    if (typeof window !== "undefined") {
      setAresHost(isAresTenantHost(window.location.hostname))
      setTmceduHost(isTmceduTenantHost(window.location.hostname))
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    const fetchStatus = () => {
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://e.anmka.com/api"}/settings/instructors-status`)
        .then((r) => r.json())
        .then((json) => setInstructorsEnabled(json?.enabled !== false))
        .catch(() => setInstructorsEnabled(true))
    }
    fetchStatus()
    window.addEventListener("instructors-toggle", fetchStatus)
    return () => window.removeEventListener("instructors-toggle", fetchStatus)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    if (!isLoggedIn || !user) {
      router.replace("/login?redirect=/admin")
      return
    }
    if (user.role !== "admin" && user.role !== "ADMIN" && user.role !== "super_admin" && user.role !== "SUPER_ADMIN") {
      router.replace(getDashboardPath(user.role))
      return
    }
  }, [hydrated, isLoggedIn, user, router])

  const loadUnreadCount = useCallback(async () => {
    const res = await api.getUnreadCount()
    if (res.success && res.data && typeof (res.data as { count?: number }).count === "number") {
      setUnreadCount(Math.max(0, (res.data as { count: number }).count))
    }
  }, [])

  const loadNotifPreview = useCallback(async () => {
    setNotifLoading(true)
    try {
      const res = await api.getNotifications({ page: 1, limit: 20 })
      const raw = res.data as unknown
      const list = Array.isArray(raw) ? raw : (raw as { data?: InAppNotification[] })?.data ?? []
      setNotifItems(Array.isArray(list) ? list : [])
    } finally {
      setNotifLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!hydrated || !isLoggedIn || !user) return
    loadUnreadCount()
  }, [hydrated, isLoggedIn, user, pathname, loadUnreadCount])

  useEffect(() => {
    if (!notifOpen) return
    loadNotifPreview()
  }, [notifOpen, loadNotifPreview])

  useEffect(() => {
    if (!notifOpen && !profileOpen) return
    const onDocMouseDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (notifOpen && notifRef.current && !notifRef.current.contains(t)) setNotifOpen(false)
      if (profileOpen && profileRef.current && !profileRef.current.contains(t)) setProfileOpen(false)
    }
    document.addEventListener("mousedown", onDocMouseDown)
    return () => document.removeEventListener("mousedown", onDocMouseDown)
  }, [notifOpen, profileOpen])

  const isAdminRole = user?.role === "admin" || user?.role === "ADMIN" || user?.role === "super_admin" || user?.role === "SUPER_ADMIN"
  if (!hydrated || !isLoggedIn || !user || !isAdminRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-pulse text-[#64748B]">...</div>
      </div>
    )
  }

  const isActive = (path: string) => {
    if (path === "/admin") return pathname === "/admin"
    return pathname.startsWith(path)
  }

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  const instructorRelatedKeys = ["instructors", "studentRequests", "payouts", "commission"]
  const subscriptionRelatedKeys = ["globalPlans"]
  const brochureRelatedKeys = ["brochureLeads"]
  const demoBookingRelatedKeys = ["demoBookings"]
  const eventsWorkshopsRelatedKeys = ["events", "eventRegistrations"]
  const gamificationRelatedKeys = [
    "gamificationBadges",
    "gamificationChallenges",
    "gamificationRewards",
    "gamificationLeaderboard",
    "gamificationSettings",
  ]
  const studentPortfolioRelatedKeys = ["studentProjects"]
  const courseLevelRelatedKeys = ["courseLevels"]
  const contactMapRelatedKeys = ["contactMap"]
  const inquiryFormsRelatedKeys = ["inquiryForms", "inquirySubmissions"]
  const accessCodesRelatedKeys = ["accessCodes"]
  const courseDiscussionsRelatedKeys = ["courseDiscussions"]
  const aresRelatedKeys = ["consultationLeads"]
  const tmceduRelatedKeys = ["freeWorkshopSlots", "freeWorkshopBookings"]
  const mathapexRelatedKeys = ["books", "blog", "hero", "points", "tests", "quizzes"]
  const filteredNavGroups = navGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        if (!instructorsEnabled && instructorRelatedKeys.includes(item.key)) return false
        if (!subscriptionsEnabled && subscriptionRelatedKeys.includes(item.key)) return false
        if (!brochureEnabled && brochureRelatedKeys.includes(item.key)) return false
        if (!demoBookingEnabled && demoBookingRelatedKeys.includes(item.key)) return false
        if (!eventsWorkshopsEnabled && eventsWorkshopsRelatedKeys.includes(item.key)) return false
        if (!gamificationEnabled && gamificationRelatedKeys.includes(item.key)) return false
        if (!studentPortfolioEnabled && studentPortfolioRelatedKeys.includes(item.key)) return false
        if (!courseLevelEnabled && courseLevelRelatedKeys.includes(item.key)) return false
        if (!contactMapEnabled && contactMapRelatedKeys.includes(item.key)) return false
        if (!inquiryFormsEnabled && inquiryFormsRelatedKeys.includes(item.key)) return false
        if (!accessCodesEnabled && accessCodesRelatedKeys.includes(item.key)) return false
        if (!courseDiscussionsEnabled && courseDiscussionsRelatedKeys.includes(item.key)) return false
        if (!aresTenant && aresRelatedKeys.includes(item.key)) return false
        if (!tmceduTenant && tmceduRelatedKeys.includes(item.key)) return false
        if (!mathapexTenant && mathapexRelatedKeys.includes(item.key)) return false
        return true
      }),
    }))
    .filter((g) => g.items.length > 0)

  const SidebarNav = () => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0F172A] to-[#1E293B]">
      <div className="p-5 pb-4 border-b border-white/10">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="relative w-10 h-10 overflow-hidden rounded-xl ring-1 ring-white/20 bg-white">
            <Image
              src={branding.logo || "/medex-logo.png"}
              alt={adminSiteName}
              fill
              className="object-contain p-0.5"
              sizes="40px"
            />
          </div>
          <div>
            <span className="font-bold text-base text-white block">
              {adminSiteName}
            </span>
            <span className="text-[10px] text-[#94A3B8] font-medium">
              {locale === "ar" ? "لوحة الإدارة" : "Admin Panel"}
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10">
        {filteredNavGroups.map((group, gi) => (
          <div key={group.titleKey}>
            {group.items.length > 1 && (
              <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]/80">
                {locale === "ar" ? labels[group.titleKey]?.ar : labels[group.titleKey]?.en}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item, i) => {
                const active = isActive(item.path)
                const label = labels[item.key]
                const linkLabel =
                  (locale === "ar" ? label?.ar : label?.en) ||
                  label?.en ||
                  label?.ar ||
                  item.key
                return (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: isRTL ? 15 : -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: (gi * 5 + i) * 0.02 + 0.05 }}
                  >
                    <Link
                      href={item.path}
                      onClick={() => setMobileOpen(false)}
                      className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                        active
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                          : "text-[#94A3B8] hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all shrink-0 ${
                        active ? "bg-white/20" : "bg-white/5 group-hover:bg-white/10"
                      }`}>
                        <item.icon className="w-4 h-4" />
                      </div>
                      <span className="truncate">{linkLabel}</span>
                      {active && (
                        <motion.div
                          layoutId="admin-active"
                          className="ms-auto h-1.5 w-1.5 rounded-full bg-white shrink-0"
                        />
                      )}
                    </Link>
                  </motion.div>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium text-red-400 hover:bg-red-500/10 transition-all"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10">
            <LogOut className="w-4 h-4" />
          </div>
          {locale === "ar" ? "تسجيل الخروج" : "Logout"}
        </button>
      </div>
    </div>
  )

  return (
    <div dir={dir} className="min-h-screen bg-[#F8FAFC]">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:start-0 lg:flex lg:w-[270px] lg:flex-col z-40">
        <SidebarNav />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side={isRTL ? "right" : "left"} className="p-0 w-[270px] border-0">
          <SidebarNav />
        </SheetContent>
      </Sheet>

      <div className="lg:ps-[270px]">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-[#E2E8F0]/60">
          <div className="flex items-center justify-between px-4 sm:px-6 h-16">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden flex items-center justify-center w-10 h-10 rounded-xl hover:bg-[#F1F5F9] transition-colors"
              >
                <Menu className="w-5 h-5 text-[#0F172A]" />
              </button>
              <div className="hidden sm:flex items-center gap-2 bg-[#F1F5F9] rounded-xl px-3 py-2 w-[280px]">
                <Search className="w-4 h-4 text-[#94A3B8]" />
                <input
                  type="text"
                  placeholder={locale === "ar" ? "بحث..." : "Search..."}
                  className="bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none w-full"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
                className="gap-1.5 rounded-xl text-[#64748B] hover:text-primary hover:bg-primary/5 h-9"
              >
                <Globe className="w-4 h-4" />
                <span className="text-xs font-semibold">{locale === "ar" ? "EN" : "عر"}</span>
              </Button>

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  aria-expanded={notifOpen}
                  onClick={() => {
                    setNotifOpen((o) => !o)
                    setProfileOpen(false)
                  }}
                  className="relative flex items-center justify-center w-9 h-9 rounded-xl border border-[#E2E8F0]/60 text-[#64748B] hover:text-primary hover:border-primary/20 transition-all"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 ? (
                    <span className="absolute -top-1 -end-1 min-h-4 min-w-4 px-0.5 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center leading-none">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  ) : null}
                </button>
                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute end-0 top-full mt-2 w-[min(100vw-2rem,22rem)] max-h-[min(24rem,calc(100vh-6rem))] overflow-hidden flex flex-col rounded-xl shadow-lg border border-[#E2E8F0]/60 bg-white z-50"
                    >
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-[#E2E8F0]/60 bg-[#F8FAFC]">
                        <span className="text-sm font-semibold text-[#0F172A]">
                          {locale === "ar" ? "إشعاراتي" : "My notifications"}
                        </span>
                        <button
                          type="button"
                          disabled={markingAllNotifs || unreadCount === 0}
                          onClick={async () => {
                            setMarkingAllNotifs(true)
                            await api.markAllNotificationsRead()
                            setMarkingAllNotifs(false)
                            await loadUnreadCount()
                            await loadNotifPreview()
                          }}
                          className="text-xs font-medium text-primary hover:underline disabled:opacity-40 disabled:no-underline"
                        >
                          {locale === "ar" ? "تعليم الكل كمقروء" : "Mark all read"}
                        </button>
                      </div>
                      <div className="overflow-y-auto flex-1 py-1">
                        {notifLoading ? (
                          <div className="px-3 py-8 text-center text-sm text-[#64748B]">
                            {locale === "ar" ? "جاري التحميل…" : "Loading…"}
                          </div>
                        ) : notifItems.length === 0 ? (
                          <div className="px-3 py-8 text-center text-sm text-[#64748B]">
                            {locale === "ar" ? "لا توجد إشعارات" : "No notifications yet"}
                          </div>
                        ) : (
                          notifItems.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              className={
                                "w-full text-start px-3 py-2.5 hover:bg-[#F1F5F9] border-b border-[#F1F5F9] last:border-0 " +
                                (n.read ? "opacity-75" : "bg-primary/5")
                              }
                              onClick={async () => {
                                if (!n.read) {
                                  await api.markNotificationRead(n.id)
                                  await loadUnreadCount()
                                  setNotifItems((prev) =>
                                    prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
                                  )
                                }
                                if (n.link) {
                                  setNotifOpen(false)
                                  const href = n.link
                                  if (href.startsWith("http")) window.open(href, "_blank", "noopener,noreferrer")
                                  else router.push(href)
                                }
                              }}
                            >
                              <p className="text-xs font-semibold text-[#0F172A] line-clamp-1">{n.title}</p>
                              <p className="text-[11px] text-[#64748B] mt-0.5 line-clamp-2">{n.message}</p>
                            </button>
                          ))
                        )}
                      </div>
                      <div className="border-t border-[#E2E8F0]/60 px-3 py-2 bg-[#F8FAFC]">
                        <Link
                          href="/admin/notifications"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-medium text-primary hover:underline block text-center"
                        >
                          {locale === "ar" ? "إرسال إشعار للمستخدمين" : "Send notification to users"}
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => {
                    setProfileOpen(!profileOpen)
                    setNotifOpen(false)
                  }}
                  className="flex items-center gap-2 rounded-xl border border-[#E2E8F0]/60 px-2.5 py-1.5 hover:border-primary/20 transition-all"
                >
                  <div className="relative h-7 w-7 overflow-hidden rounded-lg">
                    <Image src={user?.avatar || "/user-avatar.png"} alt="" fill className="object-cover" />
                  </div>
                  <span className="hidden sm:block text-xs font-semibold text-[#0F172A] max-w-[80px] truncate">
                    {safeStr(user?.name, "Admin")}
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#94A3B8]" />
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute end-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-[#E2E8F0]/60 py-1 z-50"
                    >
                      <Link
                        href="/admin/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                      >
                        <Settings className="w-4 h-4" />
                        {locale === "ar" ? "الإعدادات" : "Settings"}
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 w-full"
                      >
                        <LogOut className="w-4 h-4" />
                        {locale === "ar" ? "تسجيل الخروج" : "Logout"}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 text-[#0F172A]">{children}</main>
      </div>
    </div>
  )
}
