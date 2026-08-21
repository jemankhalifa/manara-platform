"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import {
  BookOpen,
  Users,
  DollarSign,
  Star,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  BarChart3,
  Plus,
  Eye,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import { safeStr } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
}
const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
}

const monthLabels: Record<string, { en: string; ar: string }> = {
  Jan: { en: "Jan", ar: "يناير" },
  Feb: { en: "Feb", ar: "فبراير" },
  Mar: { en: "Mar", ar: "مارس" },
  Apr: { en: "Apr", ar: "أبريل" },
  May: { en: "May", ar: "مايو" },
  Jun: { en: "Jun", ar: "يونيو" },
  Jul: { en: "Jul", ar: "يوليو" },
  Aug: { en: "Aug", ar: "أغسطس" },
  Sep: { en: "Sep", ar: "سبتمبر" },
  Oct: { en: "Oct", ar: "أكتوبر" },
  Nov: { en: "Nov", ar: "نوفمبر" },
  Dec: { en: "Dec", ar: "ديسمبر" },
}

export default function InstructorDashboardPage() {
  const { locale, dir } = useI18n()
  const { formatCurrency } = usePlatformCurrency()
  const { user } = useStore()
  const isRTL = dir === "rtl"

  const { data: statsData } = useApi(() => api.getInstructorDashboardStats())
  const { data: revenueData } = useApi(() => api.getInstructorRevenueMonthly())
  const { data: enrollmentsData } = useApi(() => api.getInstructorRecentEnrollments())
  const { data: topCoursesData } = useApi(() => api.getInstructorTopCourses())

  const apiStats = statsData as { totalCourses?: number; totalStudents?: number; totalRevenue?: number; avgRating?: number } | null
  const revenueMonthsDisplay = (revenueData as Array<{ month?: string; value?: number }> | null)?.length
    ? (revenueData as Array<{ month?: string; value?: number }>).map(m => ({
        month: m.month ?? "Jan",
        monthAr: monthLabels[m.month ?? "Jan"]?.ar ?? m.month ?? "يناير",
        value: m.value ?? 0,
      }))
    : []
  const recentEnrollmentsDisplay = (enrollmentsData as any[] | null)?.length
    ? (enrollmentsData as any[]).map((e, i) => ({
        id: e.id ?? i + 1,
        nameEn: safeStr(e.studentName ?? e.name, "Student"),
        nameAr: safeStr(e.studentNameAr ?? e.nameAr, "طالب"),
        courseEn: safeStr(e.courseTitle ?? e.course, "Course"),
        courseAr: safeStr(e.courseTitleAr ?? e.courseAr, "دورة"),
        time: safeStr(e.time ?? e.createdAt, "recent"),
        timeAr: safeStr(e.timeAr ?? e.time ?? e.createdAt, "حديث"),
      }))
    : []
  const topCoursesDisplay = (topCoursesData as any[] | null)?.length
    ? (topCoursesData as any[]).map((c, i) => ({
        id: c.id ?? i + 1,
        titleEn: safeStr(c.title ?? c.name, "Course"),
        titleAr: safeStr(c.titleAr ?? c.nameAr, "دورة"),
        students: Number(c.totalStudents ?? c.students ?? 0) || 0,
        revenue: Number(c.revenue ?? 0) || 0,
        rating: Number(c.averageRating ?? c.rating ?? 0) || 0,
      }))
    : []

  const maxRevenue = revenueMonthsDisplay.length ? Math.max(...revenueMonthsDisplay.map(m => m.value), 1) : 1

  const stats = [
    { labelEn: "Total Courses", labelAr: "إجمالي الدورات", value: String(apiStats?.totalCourses ?? 0), icon: BookOpen, color: "from-[#059669] to-[#10B981]", bg: "bg-[#059669]/5", change: "" },
    { labelEn: "Total Students", labelAr: "إجمالي الطلاب", value: String(apiStats?.totalStudents ?? 0), icon: Users, color: "from-primary to-primary/90", bg: "bg-primary/5", change: "" },
    { labelEn: "Total Revenue", labelAr: "إجمالي الإيرادات", value: formatCurrency(apiStats?.totalRevenue ?? 0), icon: DollarSign, color: "from-emerald-500 to-emerald-400", bg: "bg-emerald-500/5", change: "" },
    { labelEn: "Average Rating", labelAr: "متوسط التقييم", value: String(apiStats?.avgRating ?? 0), icon: Star, color: "from-amber-500 to-amber-400", bg: "bg-amber-500/5", change: "" },
  ]

  return (
    <div dir={dir} className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#059669] to-[#10B981] p-7 sm:p-8 text-white"
      >
        <div className="pointer-events-none absolute inset-0">
          <motion.div
            className="absolute -top-20 end-[10%] h-[300px] w-[300px] rounded-full bg-white/10 blur-[100px]"
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute -bottom-16 start-[5%] h-[250px] w-[250px] rounded-full bg-white/5 blur-[80px]"
            animate={{ scale: [1.1, 1, 1.1], opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)", backgroundSize: "40px 40px" }}
          />
        </div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 overflow-hidden rounded-2xl ring-2 ring-white/20 shadow-xl">
              <Image src={user?.avatar || "/user-avatar.png"} alt="" fill className="object-cover" />
            </div>
            <div>
              <motion.p
                initial={{ opacity: 0, x: isRTL ? 10 : -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="text-sm text-white/60"
              >
                {locale === "ar" ? "مرحباً بعودتك" : "Welcome back"} 👋
              </motion.p>
              <motion.h2
                initial={{ opacity: 0, x: isRTL ? 10 : -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="text-2xl font-extrabold sm:text-3xl"
              >
                {safeStr(user?.name, locale === "ar" ? "مدرّس" : "Instructor")}
              </motion.h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/instructor-dashboard/courses/new">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 rounded-xl bg-white/20 backdrop-blur-sm px-5 py-3 text-sm font-bold hover:bg-white/30 transition-colors"
              >
                <Plus className="w-4 h-4" />
                {locale === "ar" ? "إنشاء دورة" : "Create Course"}
              </motion.button>
            </Link>
            <Link href="/instructor-dashboard/analytics">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 rounded-xl bg-white text-[#047857] px-5 py-3 text-sm font-bold hover:bg-white/90 transition-colors"
              >
                <Eye className="w-4 h-4" />
                {locale === "ar" ? "عرض التحليلات" : "View Analytics"}
              </motion.button>
            </Link>
          </div>
        </div>
      </motion.div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.labelEn}
            variants={fadeUp}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="group relative overflow-hidden rounded-2xl border border-[#E2E8F0]/60 bg-white p-5 shadow-sm transition-shadow hover:shadow-lg"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${stat.color} shadow-md`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.4 + i * 0.1, type: "spring" }}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 ${stat.bg}`}
              >
                <TrendingUp className="w-3 h-3 text-emerald-500" />
                <span className="text-[10px] font-bold text-emerald-600">{stat.change}</span>
              </motion.div>
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="text-3xl font-extrabold text-[#0F172A]"
            >
              {stat.value}
            </motion.p>
            <p className="text-xs text-[#94A3B8] mt-1 font-medium">
              {locale === "ar" ? stat.labelAr : stat.labelEn}
            </p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#059669]/10">
                <BarChart3 className="w-4 h-4 text-[#059669]" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A]">
                {locale === "ar" ? "الإيرادات الشهرية" : "Monthly Revenue"}
              </h3>
            </div>
            <span className="text-xs font-medium text-[#94A3B8]">
              {locale === "ar" ? "آخر 6 أشهر" : "Last 6 months"}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3 h-48">
            {revenueMonthsDisplay.map((m, i) => (
              <div key={m.month} className="flex flex-col items-center gap-2 flex-1">
                <span className="text-[10px] font-bold text-[#0F172A]">{formatCurrency(m.value)}</span>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${(m.value / maxRevenue) * 100}%` }}
                  transition={{ delay: 0.5 + i * 0.1, duration: 0.6, ease: "easeOut" }}
                  className={`w-full max-w-[40px] rounded-xl ${
                    i === revenueMonthsDisplay.length - 1
                      ? "bg-gradient-to-t from-[#047857] to-[#10B981] shadow-md shadow-[#059669]/20"
                      : "bg-[#F1F5F9] hover:bg-[#059669]/10 transition-colors"
                  }`}
                />
                <span className={`text-[10px] font-medium ${i === revenueMonthsDisplay.length - 1 ? "text-[#059669] font-bold" : "text-[#94A3B8]"}`}>
                  {locale === "ar" ? m.monthAr : m.month}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10">
                <Users className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <h4 className="text-sm font-bold text-[#0F172A]">
                {locale === "ar" ? "التسجيلات الأخيرة" : "Recent Enrollments"}
              </h4>
            </div>
          </div>
          <div className="space-y-3">
            {recentEnrollmentsDisplay.map((e, i) => (
              <motion.div
                key={e.id}
                initial={{ opacity: 0, x: isRTL ? 10 : -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.08 }}
                className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="relative h-9 w-9 overflow-hidden rounded-lg shrink-0">
                  <Image src="/user-avatar.png" alt="" fill className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#0F172A] truncate">
                    {locale === "ar" ? e.nameAr : e.nameEn}
                  </p>
                  <p className="text-[10px] text-[#94A3B8] truncate">
                    {locale === "ar" ? e.courseAr : e.courseEn}
                  </p>
                </div>
                <span className="text-[10px] text-[#94A3B8] shrink-0">
                  {locale === "ar" ? e.timeAr : e.time}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
              <Star className="w-4 h-4 text-amber-500" />
            </div>
            <h3 className="text-lg font-bold text-[#0F172A]">
              {locale === "ar" ? "الدورات الأكثر أداءً" : "Top Performing Courses"}
            </h3>
          </div>
          <Link href="/instructor-dashboard/courses">
            <Button variant="ghost" size="sm" className="gap-1.5 text-[#059669] hover:bg-[#059669]/5 rounded-xl font-semibold">
              {locale === "ar" ? "عرض الكل" : "View All"}
              {isRTL ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {topCoursesDisplay.map((course, i) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + i * 0.1 }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="rounded-xl border border-[#E2E8F0]/60 p-4 hover:border-[#059669]/20 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#059669] bg-[#059669]/10 px-2.5 py-1 rounded-lg">#{i + 1}</span>
                <div className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span className="text-xs font-bold text-[#0F172A]">{course.rating}</span>
                </div>
              </div>
              <h4 className="font-bold text-sm text-[#0F172A] mb-3">
                {locale === "ar" ? course.titleAr : course.titleEn}
              </h4>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#94A3B8]" />
                  <span className="text-xs text-[#64748B] font-medium">{course.students}</span>
                </div>
                <span className="text-xs font-bold text-emerald-600">{formatCurrency(course.revenue)}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
