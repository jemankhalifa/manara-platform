"use client"

import { useState, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Link from "next/link"
import Image from "next/image"
import { Clock, BookOpen, Star, Play, Search, ArrowRight, ArrowLeft, Trophy } from "lucide-react"
// Course unenroll (student self-removal) temporarily disabled:
// import { Trash2, Loader2, AlertTriangle } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { safeStr, courseThumbnailUrl } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/hooks/use-theme-config"
import { CourseCompletionExamRequestButton } from "@/components/learning/course-completion-exam-request-button"
import { isCourseCompletionExamRequestEnabled } from "@/lib/course-completion-exam-request"
// Course unenroll (student self-removal) temporarily disabled:
// import {
//   AlertDialog,
//   AlertDialogAction,
//   AlertDialogCancel,
//   AlertDialogContent,
//   AlertDialogDescription,
//   AlertDialogFooter,
//   AlertDialogHeader,
//   AlertDialogTitle,
// } from "@/components/ui/alert-dialog"

type TabFilter = "all" | "inProgress" | "completed"

type CourseCard = {
  id: string
  enrollmentId: string
  canUnenroll: boolean
  thumbnail: string
  titleAr: string
  titleEn: string
  instructorAr: string
  instructorEn: string
  progress: number
  completedLessons: number
  lessons: number
  hours: number
  rating: number
}

export default function MyCoursesPage() {
  const { locale, dir } = useI18n()
  const { user } = useStore()
  const themeCtx = useThemeConfigOptional()
  const examRequestEnabled = isCourseCompletionExamRequestEnabled(themeCtx?.config?.enabled_features)
  const tenantContactEmail = themeCtx?.config?.contactEmail
  const platformName =
    themeCtx?.config?.business_name ||
    themeCtx?.config?.siteContent?.site_name ||
    (locale === "ar" ? "المنصة" : "Platform")
  const isRTL = dir === "rtl"
  const isAr = locale === "ar"
  const [activeTab, setActiveTab] = useState<TabFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  // Course unenroll (student self-removal) temporarily disabled:
  // const { user, showToast, refreshPurchased } = useStore()
  // const [confirmCourse, setConfirmCourse] = useState<CourseCard | null>(null)
  // const [cancelling, setCancelling] = useState(false)
  // const { data: apiCourses, refetch } = useApi<any[]>(() => api.getEnrolledCourses())
  const { data: apiCourses } = useApi<any[]>(() => api.getEnrolledCourses())

  const toStringOrName = (val: unknown): string => {
    if (typeof val === "string") return val
    if (val && typeof val === "object" && "name" in val && typeof (val as { name?: unknown }).name === "string")
      return String((val as { name: string }).name)
    return ""
  }

  const myCourses = useMemo(() => {
    if (!apiCourses || !Array.isArray(apiCourses)) return []
    return apiCourses.map((enrollment: Record<string, unknown>) => {
      const c = enrollment.course as Record<string, unknown> | undefined
      const instructor = c?.instructor
      const instructorName = toStringOrName(instructor) || toStringOrName(c?.instructorAr) || toStringOrName(c?.instructorEn) || ""
      const progress = Number(enrollment.progress ?? 0)
      const enrollmentId = String(enrollment.id ?? "")
      // Course unenroll (student self-removal) temporarily disabled:
      // const source = String(enrollment.source ?? "")
      // const canUnenroll = Boolean(enrollmentId) && !enrollmentId.startsWith("global-sub-") && source !== "global_subscription"
      const canUnenroll = false
      return {
        id: (c?.id ?? enrollment.courseId) as string,
        enrollmentId,
        canUnenroll,
        thumbnail: courseThumbnailUrl(c?.thumbnail),
        titleAr: (c?.titleAr as string) ?? (c?.title as string) ?? "",
        titleEn: (c?.titleEn as string) ?? (c?.title as string) ?? "",
        instructorAr: instructorName,
        instructorEn: instructorName,
        progress,
        completedLessons: Math.round((progress / 100) * 50),
        lessons: 50,
        hours: Number(c?.duration ?? 20),
        rating: Number(c?.averageRating ?? 4.5),
      } satisfies CourseCard
    })
  }, [apiCourses])

  const filteredCourses = useMemo(() => {
    let result = myCourses
    if (activeTab === "inProgress") result = result.filter((c) => c.progress < 100)
    if (activeTab === "completed") result = result.filter((c) => c.progress >= 100)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(
        (c) =>
          c.titleAr.includes(q) ||
          c.titleEn.toLowerCase().includes(q) ||
          c.instructorAr.includes(q) ||
          c.instructorEn.toLowerCase().includes(q)
      )
    }
    return result
  }, [myCourses, activeTab, searchQuery])

  const tabs: { key: TabFilter; label: string; count: number }[] = [
    { key: "all", label: isAr ? "الكل" : "All", count: myCourses.length },
    { key: "inProgress", label: isAr ? "قيد التعلم" : "In Progress", count: myCourses.filter((c) => c.progress < 100).length },
    { key: "completed", label: isAr ? "مكتملة" : "Completed", count: myCourses.filter((c) => c.progress >= 100).length },
  ]

  // Course unenroll (student self-removal) temporarily disabled:
  // const openUnenrollWarning = (course: CourseCard) => {
  //   const title = isAr ? course.titleAr : course.titleEn
  //   showToast(
  //     isAr
  //       ? `تحذير: إزالة تسجيلك من «${title}» ستلغي وصولك للدورة. أكّد للمتابعة.`
  //       : `Warning: removing your enrollment from “${title}” will revoke course access. Confirm to continue.`,
  //     "warning"
  //   )
  //   setConfirmCourse(course)
  // }
  //
  // const handleConfirmUnenroll = async () => {
  //   if (!confirmCourse?.enrollmentId) return
  //   setCancelling(true)
  //   try {
  //     const res = await api.cancelMyEnrollment(confirmCourse.enrollmentId)
  //     if (res.success) {
  //       showToast(
  //         isAr ? "تم إلغاء تسجيلك في الدورة" : "Your enrollment has been removed",
  //         "success"
  //       )
  //       setConfirmCourse(null)
  //       await refetch()
  //       await refreshPurchased()
  //     } else {
  //       showToast(res.message || (isAr ? "فشل إلغاء التسجيل" : "Failed to remove enrollment"), "error")
  //     }
  //   } catch {
  //     showToast(isAr ? "حدث خطأ" : "Something went wrong", "error")
  //   } finally {
  //     setCancelling(false)
  //   }
  // }

  return (
    <div dir={dir} className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-extrabold text-[#0F172A]">
            {isAr ? "دوراتي" : "My Courses"}
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            {isAr
              ? `${myCourses.length} دورات مسجلة`
              : `${myCourses.length} courses enrolled`}
          </p>
        </div>
        <Link href="/courses">
          <Button className="rounded-xl bg-primary text-white gap-2 shadow-lg shadow-primary/25 hover:bg-primary-hover">
            {isAr ? "تصفح المزيد" : "Browse More"}
            {isRTL ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
          </Button>
        </Link>
      </motion.div>

      {/* Tabs + Search */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col sm:flex-row items-start sm:items-center gap-4"
      >
        <div className="flex items-center gap-1 rounded-2xl border border-[#E2E8F0]/60 bg-white p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                activeTab === tab.key
                  ? "bg-primary text-white shadow-md shadow-primary/20"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
              <span
                className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                  activeTab === tab.key ? "bg-white/20 text-white" : "bg-[#F1F5F9] text-[#94A3B8]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-xs">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? "ابحث في دوراتك..." : "Search courses..."}
            className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white ps-10 pe-4 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
          />
        </div>
      </motion.div>

      {/* Course grid */}
      <AnimatePresence mode="wait">
        {filteredCourses.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white py-20"
          >
            <BookOpen className="h-12 w-12 text-[#E2E8F0] mb-4" />
            <p className="text-sm font-medium text-[#94A3B8]">
              {searchQuery
                ? (isAr ? "لا توجد نتائج" : "No results found")
                : (isAr ? "لم تسجل في أي دورة بعد" : "No courses enrolled yet")}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
            {filteredCourses.map((course, i) => {
              const isComplete = course.progress >= 100
              return (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  whileHover={{ y: -4, transition: { duration: 0.2 } }}
                  className="group overflow-hidden rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm transition-all hover:border-primary/15 hover:shadow-lg"
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-video overflow-hidden bg-[#F1F5F9]">
                    <Image
                      src={course.thumbnail}
                      alt={isAr ? course.titleAr : course.titleEn}
                      fill
                      className="object-contain transition-transform duration-500 group-hover:scale-105"
                      unoptimized
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    {/* Progress overlay */}
                    <div className="absolute bottom-0 inset-x-0 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-white font-bold text-base truncate pe-4">
                          {isAr ? course.titleAr : course.titleEn}
                        </h3>
                        <span className={`shrink-0 text-sm font-extrabold ${isComplete ? "text-emerald-400" : "text-white"}`}>
                          {course.progress}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${course.progress}%` }}
                          transition={{ duration: 1, delay: 0.3 + i * 0.1, ease: "easeOut" }}
                          className={`h-full rounded-full ${isComplete ? "bg-emerald-400" : "bg-gradient-to-r from-primary to-primary/90"}`}
                        />
                      </div>
                    </div>

                    {/* Status badge */}
                    {isComplete && (
                      <div className="absolute top-3 end-3 flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg">
                        <Trophy className="w-3 h-3" />
                        {isAr ? "مكتمل" : "Complete"}
                      </div>
                    )}

                    {/* Play overlay */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <motion.div
                        whileHover={{ scale: 1.1 }}
                        className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/30"
                      >
                        <Play className="h-6 w-6 text-white ms-0.5" />
                      </motion.div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <p className="text-xs text-[#94A3B8] mb-3">{safeStr(isAr ? course.instructorAr : course.instructorEn)}</p>

                    <div className="flex items-center gap-4 mb-4">
                      <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                        <BookOpen className="w-3.5 h-3.5 text-primary" />
                        <span className="font-semibold text-[#0F172A]">{course.completedLessons}</span>
                        <span>/ {course.lessons}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span>{course.hours} {isAr ? "ساعة" : "hrs"}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-semibold text-[#0F172A]">{course.rating}</span>
                      </div>
                    </div>

                    {isComplete && examRequestEnabled && tenantContactEmail ? (
                      <CourseCompletionExamRequestButton
                        locale={locale}
                        contactEmail={tenantContactEmail}
                        studentName={user?.name ?? ""}
                        studentEmail={user?.email ?? ""}
                        courseTitle={isAr ? course.titleAr : course.titleEn}
                        courseId={String(course.id)}
                        platformName={platformName}
                        size="sm"
                        className="mb-3"
                      />
                    ) : null}

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Link href={`/learning/${course.id}`} className="block flex-1">
                        <Button
                          className={`w-full h-11 rounded-xl gap-2 font-semibold shadow-md transition-all ${
                            isComplete
                              ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20"
                              : "bg-primary hover:bg-primary-hover text-white shadow-primary/25"
                          }`}
                        >
                          {isComplete
                            ? (isAr ? "مراجعة الدورة" : "Review Course")
                            : (isAr ? "متابعة التعلم" : "Continue Learning")}
                          {isRTL ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                        </Button>
                      </Link>
                      {/* Course unenroll (student self-removal) temporarily disabled:
                      {course.canUnenroll ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => openUnenrollWarning(course)}
                          className="h-11 rounded-xl gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 sm:px-4"
                          aria-label={isAr ? "إلغاء التسجيل" : "Remove enrollment"}
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="sm:hidden">{isAr ? "إلغاء التسجيل" : "Leave"}</span>
                        </Button>
                      ) : null}
                      */}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Course unenroll (student self-removal) temporarily disabled:
      <AlertDialog open={!!confirmCourse} onOpenChange={(open) => { if (!open && !cancelling) setConfirmCourse(null) }}>
        <AlertDialogContent dir={dir}>
          <AlertDialogHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
              <AlertTriangle className="h-6 w-6 text-amber-600" />
            </div>
            <AlertDialogTitle className="text-center">
              {isAr ? "تأكيد إلغاء التسجيل" : "Confirm remove enrollment"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              {isAr
                ? `هل أنت متأكد من إلغاء تسجيلك في «${confirmCourse?.titleAr ?? ""}»؟ ستفقد الوصول إلى محتوى الدورة. يمكنك التسجيل مرة أخرى لاحقاً إن كانت الدورة متاحة.`
                : `Are you sure you want to leave “${confirmCourse?.titleEn ?? ""}”? You will lose access to this course. You may enroll again later if the course is available.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-center gap-2">
            <AlertDialogCancel disabled={cancelling}>
              {isAr ? "رجوع" : "Go back"}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelling}
              onClick={(e) => {
                e.preventDefault()
                void handleConfirmUnenroll()
              }}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {cancelling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                isAr ? "نعم، إلغاء التسجيل" : "Yes, remove enrollment"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      */}
    </div>
  )
}
