"use client"

import React, { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { useApi, api } from "@/hooks/use-api"
import { motion, AnimatePresence } from "framer-motion"
import {
  BookOpen,
  Search,
  Plus,
  Star,
  Users,
  DollarSign,
  Eye,
  Edit,
  Trash2,
  MoreHorizontal,
  CheckCircle,
  EyeOff,
  Grid3X3,
  List,
  Loader2,
  AlertTriangle,
  BarChart3,
  GraduationCap,
  Layers,
  TrendingUp,
  PlayCircle,
  Crown,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { useStore } from "@/lib/store"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import { formatCurrency as formatMoneyWithCode } from "@/lib/currency"
import CourseImage from "@/components/admin/courses/course-image"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useAdminI18n } from "@/hooks/use-admin-i18n"
import { useCourseLevels } from "@/hooks/use-course-levels"
import { getCourseLevelLabel } from "@/lib/course-levels"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const stagger = { animate: { transition: { staggerChildren: 0.04 } } }

interface CourseItem {
  id: string
  title: string
  titleAr: string
  instructor: string
  thumbnail: string
  students: number
  rating: number
  price: number
  currency?: string
  status: "published" | "draft" | "hidden" | "pending" | "review" | "upcoming"
  category: string
  description: string
  featured: boolean
  revenue: number
  totalRevenue?: number
  revenueByPaymentMethod?: Record<string, number>
  lessonsCount: number
  level: string
}

function CourseActionsMenu({
  course,
  t,
  tx,
  onToggleFeatured,
  onApprove,
  onStatusToggle,
  onRequestDelete,
}: {
  course: CourseItem
  t: (key: string) => string
  tx: (ar: string, en: string) => string
  onToggleFeatured: (c: CourseItem) => void | Promise<void>
  onApprove: (c: CourseItem) => void | Promise<void>
  onStatusToggle: (c: CourseItem) => void | Promise<void>
  onRequestDelete: (c: CourseItem) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 transition-colors"
          aria-label={t("common.more")}
        >
          <MoreHorizontal className="w-4 h-4 text-slate-400" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-[min(100vw-1.5rem,15rem)] sm:w-56 rounded-xl border border-slate-200/60 bg-white p-1 shadow-xl z-[200] text-start"
      >
        <DropdownMenuItem
          className={cn(
            "gap-2.5 rounded-lg px-3 py-2 text-sm cursor-pointer",
            course.featured
              ? "text-amber-600 focus:bg-amber-50 focus:text-amber-700"
              : "text-slate-700 focus:bg-slate-50",
          )}
          onSelect={() => void onToggleFeatured(course)}
        >
          <Crown className="w-3.5 h-3.5 shrink-0" />
          {course.featured ? t("courses.hideFromHomepage") : t("courses.showOnHomepage")}
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="p-0 focus:bg-transparent">
          <Link
            href={`/admin/courses/${course.id}/edit`}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none hover:bg-slate-50"
          >
            <Edit className="w-3.5 h-3.5 shrink-0" />
            {t("courses.editCourse")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="p-0 focus:bg-transparent">
          <Link
            href={`/admin/courses/${course.id}`}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none hover:bg-slate-50"
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            {t("courses.analytics")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="p-0 focus:bg-transparent">
          <Link
            href={`/admin/courses/${course.id}/content`}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none hover:bg-slate-50"
          >
            <PlayCircle className="w-3.5 h-3.5 shrink-0" />
            {t("courses.addLesson")}
          </Link>
        </DropdownMenuItem>
        {course.status === "review" || course.status === "pending" ? (
          <DropdownMenuItem
            className="gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-emerald-600 focus:bg-emerald-50 focus:text-emerald-700 cursor-pointer"
            onSelect={() => void onApprove(course)}
          >
            <CheckCircle className="w-3.5 h-3.5 shrink-0" />
            {t("courses.approve")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            className="gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 focus:bg-slate-50 cursor-pointer"
            onSelect={() => void onStatusToggle(course)}
          >
            {course.status === "published" ? (
              <>
                <EyeOff className="w-3.5 h-3.5 shrink-0" /> {t("courses.hide")}
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 shrink-0" /> {t("courses.publish")}
              </>
            )}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 focus:bg-slate-50 cursor-pointer"
          onSelect={() => window.open("/courses/" + course.id, "_blank")}
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          {t("common.preview")}
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-slate-100" />
        <DropdownMenuItem
          className="gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 focus:bg-red-50 focus:text-red-700 cursor-pointer"
          onSelect={() => onRequestDelete(course)}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          {t("courses.deleteCourse")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function CoursesPage() {
  const { t, tx, locale } = useAdminI18n()
  const themeCtx = useThemeConfigOptional()
  const courseLevels = useCourseLevels(themeCtx?.isCourseFieldEnabled("level") ?? false)
  const { showToast } = useStore()
  const { formatCurrency } = usePlatformCurrency()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null)
  const [deleting, setDeleting] = useState(false)

  const paramsRef = useRef({ search, statusFilter })
  paramsRef.current = { search, statusFilter }
  const { data: coursesRes, loading, refetch } = useApi(() =>
    api.getAdminCourses({
      search: paramsRef.current.search || undefined,
      status: paramsRef.current.statusFilter !== "all" ? paramsRef.current.statusFilter : undefined,
    })
  )
  useEffect(() => { refetch() }, [search, statusFilter])

  const courses: CourseItem[] = (() => {
    const raw = coursesRes as any
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : null
    if (!list || list.length === 0) return []
    return list.map((c: any) => ({
      id: c.id,
      title: c.title ?? "",
      titleAr: c.titleAr ?? c.title ?? "",
      instructor: typeof c.instructor === "string" ? c.instructor : c.instructor?.name ?? "",
      thumbnail: c.thumbnail ?? c.imageUrl ?? c.uploadedImage ?? "",
      students: c.students ?? c._count?.enrollments ?? 0,
      rating: c.rating ?? 0,
      price: c.price ?? 0,
      currency: c.currency ?? "USD",
      status: ((c.status ?? "published").toLowerCase()) as CourseItem["status"],
      category: c.category ?? "",
      description: c.description ?? "",
      featured: c.featured ?? false,
      revenue: c.revenue ?? (c.students ?? 0) * (c.price ?? 0),
      totalRevenue: c.totalRevenue,
      revenueByPaymentMethod: c.revenueByPaymentMethod ?? {},
      lessonsCount: c.lessonsCount ?? c._count?.lessons ?? 0,
      level: c.level ?? "beginner",
    }))
  })()

  const filtered = courses.filter((c) => {
    const matchSearch =
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.titleAr.toLowerCase().includes(search.toLowerCase()) ||
      c.instructor.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === "all" || c.status === statusFilter
    return matchSearch && matchStatus
  })

  const totalStudents = courses.reduce((a, c) => a + c.students, 0)
  const totalRevenue = courses.reduce((a, c) => a + c.revenue, 0)
  const publishedCount = courses.filter((c) => c.status === "published").length
  const reviewCount = courses.filter((c) => c.status === "review" || c.status === "pending").length

  const statusConfig: Record<string, { label: string; bg: string; dot: string }> = {
    published: { label: t("courses.statusPublished"), bg: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
    draft: { label: t("courses.statusDraft"), bg: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
    hidden: { label: t("courses.statusHidden"), bg: "bg-red-50 text-red-600", dot: "bg-red-400" },
    upcoming: { label: t("courses.statusUpcoming"), bg: "bg-cyan-50 text-cyan-700", dot: "bg-cyan-500" },
    pending: { label: t("courses.statusPending"), bg: "bg-amber-50 text-amber-700", dot: "bg-amber-400" },
    review: { label: t("courses.statusReview"), bg: "bg-amber-50 text-amber-700", dot: "bg-amber-400" },
  }

  const getPaymentMethodLabel = (key: string) => {
    const labels: Record<string, string> = {
      card: t("courses.paymentCard"),
      stripe: tx("Stripe", "Stripe"),
      payment_request: t("courses.paymentRequest"),
      bank_transfer: t("courses.paymentBank"),
      cash: t("courses.paymentCash"),
      other: t("courses.paymentOther"),
    }
    return labels[key] || key
  }

  const getLevelLabel = (level: string) =>
    getCourseLevelLabel(level, courseLevels, locale === "ar" ? "ar" : "en") || level

  const stats = [
    { label: t("courses.statsTotal"), value: courses.length, icon: BookOpen, color: "from-blue-500 to-blue-600", bg: "bg-blue-50" },
    { label: t("courses.statsPublished"), value: publishedCount, icon: CheckCircle, color: "from-emerald-500 to-emerald-600", bg: "bg-emerald-50" },
    { label: t("courses.statsStudents"), value: totalStudents.toLocaleString(), icon: Users, color: "from-violet-500 to-violet-600", bg: "bg-violet-50" },
    { label: t("courses.statsRevenue"), value: formatCurrency(totalRevenue), icon: TrendingUp, color: "from-amber-500 to-amber-600", bg: "bg-amber-50" },
  ]

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.request("/admin/courses/" + deleteTarget.id, { method: "DELETE" })
      showToast(t("courses.deleteSuccess"))
      setDeleteTarget(null)
      refetch()
    } catch {
      showToast(t("courses.deleteFailed"), "error")
    } finally {
      setDeleting(false)
    }
  }

  const handleStatusToggle = async (course: CourseItem) => {
    try {
      const newStatus = course.status === "published" ? "hidden" : "published"
      const res = await api.updateCourseStatus(course.id, newStatus.toUpperCase())
      if (res.success) {
        showToast(t("courses.statusUpdated"))
        refetch()
      } else showToast(res.message || t("courses.statusUpdateFailed"), "error")
    } catch {
      showToast(t("courses.statusUpdateFailed"), "error")
    }
  }

  const handleApproveCourse = async (course: CourseItem) => {
    try {
      const res = await api.updateCourseStatus(course.id, "PUBLISHED")
      if (res.success) {
        showToast(t("courses.approved"))
        refetch()
      } else showToast(res.message || t("courses.approveFailed"), "error")
    } catch {
      showToast(t("courses.approveFailed"), "error")
    }
  }

  const handleToggleFeatured = async (course: CourseItem) => {
    try {
      const res = await api.updateAdminCourse(course.id, { featured: !course.featured })
      if (res.success) {
        showToast(course.featured ? t("courses.featuredOff") : t("courses.featuredOn"))
        refetch()
      } else showToast(res.message || t("courses.featuredToggleFailed"), "error")
    } catch {
      showToast(t("courses.featuredToggleFailed"), "error")
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
        <p className="text-sm text-slate-400">{t("courses.loadingCourses")}</p>
      </div>
    )
  }

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
      {/* Header */}
      <motion.div variants={fadeUp} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t("courses.title")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("courses.subtitle")}</p>
        </div>
        <Link href="/admin/courses/new">
          <Button className="gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/25 h-11 px-6">
            <Plus className="w-4 h-4" />
            {t("courses.createNewCourse")}
          </Button>
        </Link>
      </motion.div>

      {/* Pending Approval Banner */}
      {reviewCount > 0 && (
        <motion.div variants={fadeUp} className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="font-bold text-amber-800">
                {reviewCount}{" "}
                {reviewCount === 1 ? t("courses.courseCount") : t("courses.coursesCount")}{" "}
                {t("courses.pendingReview")}
              </p>
              <p className="text-sm text-amber-700">{t("courses.pendingBannerDesc")}</p>
            </div>
          </div>
          <button
            onClick={() => setStatusFilter("review")}
            className="rounded-xl bg-amber-600 text-white px-4 py-2 text-sm font-semibold hover:bg-amber-700 transition-colors"
          >
            {t("courses.viewPendingCourses")}
          </button>
        </motion.div>
      )}

      {/* Stats */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div
            key={i}
            variants={fadeUp}
            className="relative overflow-hidden bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.bg} mb-3`}>
              <s.icon className="w-5 h-5 text-current" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
            <div className={`absolute -top-4 -left-4 w-20 h-20 rounded-full bg-gradient-to-br ${s.color} opacity-[0.07]`} />
          </motion.div>
        ))}
      </motion.div>

      {/* Filters */}
      <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2.5 flex-1 max-w-md border border-slate-200/60">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("courses.searchPlaceholder")}
              className="bg-transparent text-sm outline-none w-full text-slate-900 placeholder:text-slate-400"
            />
            {search && (
              <button onClick={() => setSearch("")} className="text-slate-400 hover:text-slate-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1 bg-slate-50 rounded-xl p-1 border border-slate-200/60">
              {[
                { value: "all", label: t("common.all") },
                { value: "review", label: t("courses.filterReview") },
                { value: "published", label: t("courses.filterPublished") },
                { value: "upcoming", label: t("courses.filterUpcoming") },
                { value: "draft", label: t("courses.filterDraft") },
                { value: "hidden", label: t("courses.filterHidden") },
              ].map((item) => (
                <button
                  key={item.value}
                  onClick={() => setStatusFilter(item.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                    statusFilter === item.value
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex border border-slate-200/60 rounded-xl overflow-hidden">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2.5 transition-colors ${
                  viewMode === "grid" ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-50"
                }`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2.5 transition-colors ${
                  viewMode === "list" ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-50"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Empty State */}
      {filtered.length === 0 && !loading ? (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-16 flex flex-col items-center justify-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 mb-5">
            <GraduationCap className="w-10 h-10 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">{t("courses.noCourses")}</h3>
          <p className="text-sm text-slate-400 mt-2 max-w-sm">
            {search || statusFilter !== "all"
              ? t("common.tryAdjustSearch")
              : t("courses.emptyHint")}
          </p>
          {!search && statusFilter === "all" && (
            <Link href="/admin/courses/new">
              <Button className="gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white mt-5">
                <Plus className="w-4 h-4" /> {t("courses.createNewCourse")}
              </Button>
            </Link>
          )}
        </motion.div>
      ) : viewMode === "grid" ? (
        /* Grid View */
        <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((course) => (
            <motion.div
              key={course.id}
              variants={fadeUp}
              whileHover={{ y: -4 }}
              className="bg-white rounded-2xl border border-slate-200/60 shadow-sm group hover:shadow-lg hover:border-slate-300/60 transition-all duration-300"
            >
              {/* Image — rounded top only; card must not use overflow-hidden or the action menu is clipped */}
              <div className="relative h-52 overflow-hidden bg-slate-100 rounded-t-2xl">
                <CourseImage
                  src={course.thumbnail}
                  alt={course.titleAr || course.title}
                  className="group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                {/* Status Badge */}
                <div className="absolute top-3 start-3">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold backdrop-blur-sm ${statusConfig[course.status]?.bg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusConfig[course.status]?.dot}`} />
                    {statusConfig[course.status]?.label}
                  </span>
                </div>

                {/* Featured */}
                {course.featured && (
                  <div className="absolute top-3 end-3">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/90 text-white text-[10px] font-semibold backdrop-blur-sm">
                      <Crown className="w-3 h-3" /> {t("courses.featuredBadge")}
                    </span>
                  </div>
                )}

                {/* Quick Actions Overlay */}
                <div className="absolute bottom-3 start-3 end-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                  <Link href={`/admin/courses/${course.id}`} className="flex-1">
                    <Button size="sm" className="w-full rounded-lg bg-white/90 text-slate-900 hover:bg-white backdrop-blur-sm h-8 text-xs">
                      <BarChart3 className="w-3 h-3 ml-1" /> {t("courses.analytics")}
                    </Button>
                  </Link>
                  <Link href={`/admin/courses/${course.id}/content`} className="flex-1">
                    <Button size="sm" className="w-full rounded-lg bg-white/90 text-slate-900 hover:bg-white backdrop-blur-sm h-8 text-xs">
                      <Layers className="w-3 h-3 ml-1" /> {t("courses.content")}
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{course.titleAr || course.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{course.instructor}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      href={`/admin/courses/${course.id}/edit`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200/60 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                      title={t("common.edit")}
                      aria-label={t("common.edit")}
                    >
                      <Edit className="w-4 h-4" />
                    </Link>
                    <CourseActionsMenu
                      course={course}
                      t={t}
                      tx={tx}
                      onToggleFeatured={handleToggleFeatured}
                      onApprove={handleApproveCourse}
                      onStatusToggle={handleStatusToggle}
                      onRequestDelete={(c) =>
                        setDeleteTarget({ id: c.id, title: c.titleAr || c.title })
                      }
                    />
                  </div>
                </div>

                {/* Category + Level */}
                <div className="flex items-center gap-2 mb-3">
                  {course.category && (
                    <Badge variant="secondary" className="text-[10px] bg-slate-100 text-slate-600 hover:bg-slate-100">
                      {course.category}
                    </Badge>
                  )}
                  {course.level && (
                    <Badge variant="secondary" className="text-[10px] bg-blue-50 text-blue-600 hover:bg-blue-50">
                      {getLevelLabel(course.level)}
                    </Badge>
                  )}
                </div>

                {/* Stats Row */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {course.students}
                    </span>
                    {course.rating > 0 && (
                      <span className="flex items-center gap-1 text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-current" /> {course.rating}
                      </span>
                    )}
                    {course.lessonsCount > 0 && (
                      <span className="flex items-center gap-1">
                        <PlayCircle className="w-3.5 h-3.5" /> {course.lessonsCount}
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-bold text-blue-600">
                    {course.price === 0 ? t("courses.free") : formatMoneyWithCode(course.price, course.currency)}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        /* List View */
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-slate-200/60 shadow-sm">
          <div className="overflow-x-auto overflow-y-visible">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <th className="text-start px-5 py-3.5 font-semibold">{t("courses.thCourse")}</th>
                  <th className="text-start px-3 py-3.5 font-semibold">{t("courses.thInstructor")}</th>
                  <th className="text-start px-3 py-3.5 font-semibold">{t("courses.thStudents")}</th>
                  <th className="text-start px-3 py-3.5 font-semibold">{t("courses.thRevenue")}</th>
                  <th className="text-start px-3 py-3.5 font-semibold">{t("courses.thPrice")}</th>
                  <th className="text-start px-3 py-3.5 font-semibold">{t("courses.thStatus")}</th>
                  <th className="text-start px-3 py-3.5 font-semibold">{t("courses.thVisibility")}</th>
                  <th className="text-start px-3 py-3.5 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((course) => (
                  <tr key={course.id} className="border-t border-slate-100 hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-[72px] overflow-hidden rounded-lg shrink-0 bg-slate-100">
                          <CourseImage src={course.thumbnail} alt={course.titleAr || course.title} />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/courses/${course.id}`}
                            className="text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors line-clamp-1"
                          >
                            {course.titleAr || course.title}
                          </Link>
                          <div className="flex items-center gap-2 mt-0.5">
                            {course.category && (
                              <span className="text-[10px] text-slate-400">{course.category}</span>
                            )}
                            {course.featured && (
                              <span className="text-[10px] text-amber-500 flex items-center gap-0.5">
                                <Crown className="w-2.5 h-2.5" /> {t("courses.featuredBadge")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-sm text-slate-600">{course.instructor}</td>
                    <td className="px-3 py-3.5">
                      <span className="text-sm font-medium text-slate-900">{course.students.toLocaleString()}</span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className="text-sm font-semibold text-emerald-600 cursor-help"
                        title={
                          Object.keys(course.revenueByPaymentMethod || {}).length > 0
                            ? `${t("courses.revenueByPaymentMethod")}:\n${Object.entries(course.revenueByPaymentMethod!)
                                .map(([k, v]) => `${getPaymentMethodLabel(k)}: ${formatCurrency(v)}`)
                                .join("\n")}`
                            : undefined
                        }
                      >
                        {formatCurrency(course.revenue)}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="text-sm font-bold text-blue-600">
                        {course.price === 0 ? t("courses.free") : formatMoneyWithCode(course.price, course.currency)}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${statusConfig[course.status]?.bg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusConfig[course.status]?.dot}`} />
                        {statusConfig[course.status]?.label}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <Switch
                        checked={course.status === "published"}
                        onCheckedChange={() => handleStatusToggle(course)}
                        className="data-[state=checked]:bg-emerald-500"
                      />
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <Link
                          href={`/admin/courses/${course.id}/edit`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200/60 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                          title={t("common.edit")}
                          aria-label={t("common.edit")}
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <CourseActionsMenu
                          course={course}
                          t={t}
                          tx={tx}
                          onToggleFeatured={handleToggleFeatured}
                          onApprove={handleApproveCourse}
                          onStatusToggle={handleStatusToggle}
                          onRequestDelete={(c) =>
                            setDeleteTarget({ id: c.id, title: c.titleAr || c.title })
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Floating Add Button (Mobile) */}
      <Link href="/admin/courses/new" className="fixed bottom-6 left-6 z-40 lg:hidden">
        <Button className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-600/30 p-0">
          <Plus className="w-6 h-6" />
        </Button>
      </Link>

      {/* Delete Dialog */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm"
            >
              <div className="p-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 mx-auto mb-4">
                  <AlertTriangle className="w-7 h-7 text-red-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{t("courses.deleteCourse")}</h3>
                <p className="text-sm text-slate-500 mt-2">
                  {t("courses.deleteConfirm")}{" "}
                  <span className="font-semibold text-slate-900">{deleteTarget.title}</span>
                  {tx("؟ ", "? ")}{t("courses.cannotUndo")}
                </p>
              </div>
              <div className="p-5 border-t border-slate-100 flex gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="rounded-xl"
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="rounded-xl bg-red-500 hover:bg-red-600 text-white"
                >
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : t("common.delete")}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
