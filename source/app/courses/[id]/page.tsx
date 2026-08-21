"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import { useApi, api } from "@/hooks/use-api"
import {
  Star,
  Users,
  Clock,
  PlayCircle,
  Heart,
  ShoppingCart,
  BookOpen,
  Globe,
  BarChart3,
  CalendarDays,
  FileText,
  Download,
  Award,
  Infinity as InfinityIcon,
  CheckCircle2,
  Lock,
  Loader2,
  Dna,
  Bot,
  FlaskConical,
  Target,
  ShieldCheck,
  Trophy,
  Rocket,
  Banknote,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { formatCurrency } from "@/lib/currency"
import { useThemeConfigOptional } from "@/hooks/use-theme-config"
import { getCourseLevelLabel } from "@/lib/course-levels"
import { cn, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { confirmCartHasLine } from "@/lib/confirm-cart-line"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { AnimatedPageHero } from "@/components/ui/animated-page-hero"
import { isPhysicsCodeTenant } from "@/lib/is-physics-code-tenant"
import { isMoneyMapTenantConfig, isMoneyMapTenantHost } from "@/lib/is-money-map-tenant"
import { isGoalsTargetsTenant } from "@/lib/goals-targets"
import { InstructorExpertCard } from "@/components/instructors/instructor-expert-card"
import {
  isEmbryobloomAcademyConfig,
  isEmbryobloomAcademyHostname,
} from "@/lib/is-embryobloom-academy-tenant"
import { formatCourseLanguagesDisplay, formatCourseUpdatedLabel } from "@/lib/course-languages"
import { lessonDurationMinutesToSeconds } from "@/lib/lesson-duration"
import { CourseDiscussionSection } from "@/components/courses/course-discussion-section"
import { CourseInstructorSection } from "@/components/courses/course-instructor-section"
import { CourseMetadataSection } from "@/components/courses/course-metadata-section"
import { CourseDetailsSection } from "@/components/courses/course-details-section"
import { CourseLearningOutcomesSection } from "@/components/courses/course-learning-outcomes-section"
import { DemoClassBookingSection } from "@/components/courses/demo-class-booking-section"

/** URLs for downloadable / viewable materials on free lessons (same-origin for tenant subdomains). */
function normalizedLessonAssetHref(raw: string): string {
  const u = raw.trim()
  if (!u) return ""
  return toSameOriginUploadSrc(u) || resolveImageUrl(u)
}

/** Primary PDF URL + supplementary attachments from curriculum API; dedupes by normalized href. */
function freeLessonMaterialLinks(
  lesson: {
    pdfUrl?: string | null
    attachments?: Array<{ id?: string; name?: string; url?: string | null }> | null
  }
): { key: string; href: string; fileName?: string }[] {
  const out: { key: string; href: string; fileName?: string }[] = []
  const seen = new Set<string>()
  const push = (raw: string | undefined | null, key: string, fileName?: string) => {
    const href = normalizedLessonAssetHref(String(raw ?? ""))
    if (!href || seen.has(href)) return
    seen.add(href)
    out.push({ key, href, fileName })
  }
  if (lesson.pdfUrl?.trim()) push(lesson.pdfUrl, "lesson-pdf")
  for (const a of lesson.attachments || []) {
    const raw = a?.url
    if (!raw?.trim()) continue
    push(raw, `att-${a.id || raw}`, a.name?.trim() || undefined)
  }
  return out
}

/** Admin stores lesson duration in whole minutes; show as mm:ss of that length. */
function formatCurriculumDuration(d: unknown): string {
  if (typeof d === "string") {
    if (d.includes(":")) return d
    const asNum = Number.parseInt(d, 10)
    if (!Number.isNaN(asNum)) d = asNum
    else return "0:00"
  }
  const minutes = typeof d === "number" && Number.isFinite(d) ? Math.max(0, Math.floor(d)) : 0
  const sec = lessonDurationMinutesToSeconds(minutes)
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, "0")}`
}

/** Stored lesson duration is minutes → seconds for totals and comparisons. */
function lessonStoredDurationToSeconds(d: unknown): number {
  if (typeof d === "string") {
    if (d.includes(":")) {
      const parts = d.split(":")
      if (parts.length === 2) {
        const m = Number.parseInt(parts[0], 10)
        const s = Number.parseInt(parts[1], 10)
        if (!Number.isNaN(m) && !Number.isNaN(s)) return Math.max(0, m * 60 + s)
      }
      const asNum = Number.parseInt(d, 10)
      if (!Number.isNaN(asNum)) return lessonDurationMinutesToSeconds(asNum)
      return 0
    }
  }
  if (typeof d === "number" && Number.isFinite(d)) return lessonDurationMinutesToSeconds(d)
  return 0
}

function formatCourseHoursDisplay(hours: number, locale: string): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-US", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  }).format(hours)
}

/** Stats bar / hero: show minutes when under 1 hour so short lessons are not rounded to "0 hours". */
function formatCourseTotalDurationDisplay(
  totalContentSeconds: number,
  fallbackMetaHours: number,
  locale: string,
  t: (key: string) => string
): string {
  if (totalContentSeconds > 0) {
    if (totalContentSeconds < 3600) {
      const mins = Math.max(1, Math.round(totalContentSeconds / 60))
      return `${new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-US").format(mins)} ${t("singleCourse.minutesTotal")}`
    }
    const h = totalContentSeconds / 3600
    return `${formatCourseHoursDisplay(h, locale)} ${t("singleCourse.totalHours")}`
  }
  if (fallbackMetaHours > 0) {
    return `${formatCourseHoursDisplay(fallbackMetaHours, locale)} ${t("singleCourse.totalHours")}`
  }
  return `0 ${t("singleCourse.totalHours")}`
}

/** Sidebar line under "This course includes" (total learning time from lesson lengths). */
function formatCourseIncludesDurationLine(
  totalContentSeconds: number,
  fallbackMetaHours: number,
  locale: string,
  t: (key: string) => string
): string {
  if (totalContentSeconds > 0) {
    if (totalContentSeconds < 3600) {
      const mins = Math.max(1, Math.round(totalContentSeconds / 60))
      return `${new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-US").format(mins)} ${t("singleCourse.minutesTotal")} ${t("singleCourse.learningContentHoursSuffix")}`
    }
    return `${formatCourseHoursDisplay(totalContentSeconds / 3600, locale)} ${t("singleCourse.learningContentHours")}`
  }
  if (fallbackMetaHours > 0) {
    return `${formatCourseHoursDisplay(fallbackMetaHours, locale)} ${t("singleCourse.learningContentHours")}`
  }
  return ""
}

function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-[${size}px] w-[${size}px] ${
            i < Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          }`}
          style={{ width: size, height: size }}
        />
      ))}
    </div>
  )
}

export default function SingleCoursePage() {
  const { locale, dir, t } = useI18n()
  const params = useParams()
  const router = useRouter()
  const courseId = params.id as string
  const { addToCart, isInCart, isPurchased, enrollFree, toggleWishlist, isWishlisted, isLoggedIn, showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const [isEmbryobloomTenant, setIsEmbryobloomTenant] = useState(false)
  const [tenantHost, setTenantHost] = useState("")
  const [moneyMapHost, setMoneyMapHost] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    setIsEmbryobloomTenant(isEmbryobloomAcademyHostname(window.location.hostname))
    setTenantHost(window.location.hostname)
    setMoneyMapHost(isMoneyMapTenantHost(window.location.hostname))
  }, [])

  const isEmbryobloomAcademyTenant =
    isEmbryobloomTenant || isEmbryobloomAcademyConfig(themeCtx?.config)

  const goalsTargetsTenant = isGoalsTargetsTenant(
    tenantHost,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name,
  )

  const freePreviewLessonsEnabled =
    themeCtx?.isFeatureEnabled("free_preview_lessons") === true

  const { data: apiCourse } = useApi(() => api.getCourse(courseId), { deps: [courseId] })
  const { data: apiCurriculum } = useApi(() => api.getCourseCurriculum(courseId), { deps: [courseId] })
  const { data: apiReviews, refetch: refetchReviews } = useApi(() => api.getCourseReviews(courseId), { deps: [courseId] })
  const { data: subscriptionStatusRes } = useApi(() => api.getMySubscriptionStatus(courseId), { deps: [courseId] })
  const { data: coursePlansRes } = useApi(() => api.getCoursePlans(courseId), { deps: [courseId] })

  const toStringOrName = (val: unknown): string => {
    if (typeof val === "string") return val
    if (val && typeof val === "object" && "name" in val && typeof (val as { name?: unknown }).name === "string")
      return String((val as { name: string }).name)
    return ""
  }

  const curriculumContentSeconds = useMemo(() => {
    const raw = apiCurriculum as {
      chapters?: Array<{ lessons?: Array<{ duration?: unknown }> }>
    } | null
    let sec = 0
    for (const ch of raw?.chapters ?? []) {
      for (const l of ch.lessons ?? []) {
        sec += lessonStoredDurationToSeconds(l.duration)
      }
    }
    return sec
  }, [apiCurriculum])

  const course = useMemo(() => {
    if (apiCourse && typeof apiCourse === "object") {
      const c = apiCourse as Record<string, unknown>
      const inst = c.instructor as Record<string, unknown> | undefined
      const instProfile = inst?.instructorProfile as Record<string, unknown> | undefined
      const rawIncludes = c.includesStats as Record<string, unknown> | undefined
      const apiSecRaw = Number(rawIncludes?.totalContentSeconds)
      const apiSec = Number.isFinite(apiSecRaw) && apiSecRaw > 0 ? apiSecRaw : 0
      const includesStats =
        rawIncludes && typeof rawIncludes === "object"
          ? {
              totalContentSeconds: apiSec,
              contentHours: Number(
                rawIncludes.contentHours ?? rawIncludes.videoHours ?? 0
              ),
              videoHoursFromLessons: Number(rawIncludes.videoHoursFromLessons ?? 0),
              articlesCount: Number(rawIncludes.articlesCount ?? 0),
              downloadableResourcesCount: Number(rawIncludes.downloadableResourcesCount ?? 0),
            }
          : null
      const metaDurationMinutes = Number(c.durationMinutes ?? c.duration ?? 0)
      const metaDurationHours = metaDurationMinutes / 60
      const totalContentSeconds = Math.max(curriculumContentSeconds, apiSec)
      const fromApiHours = includesStats?.contentHours ?? 0
      const hours =
        totalContentSeconds > 0
          ? totalContentSeconds / 3600
          : fromApiHours > 0
            ? fromApiHours
            : metaDurationHours
      return {
        id: String(c.id ?? courseId),
        thumbnail: (c.thumbnail as string) || "/course-1.png",
        titleAr: (c.titleAr as string) || (c.title as string) || "",
        titleEn: (c.titleEn as string) || (c.title as string) || "",
        instructorAr: toStringOrName(c.instructorAr) || toStringOrName(inst?.name) || toStringOrName(c.instructor) || "",
        instructorEn: toStringOrName(c.instructorEn) || toStringOrName(inst?.name) || toStringOrName(c.instructor) || "",
        instructorAvatar:
          toSameOriginUploadSrc(
            resolveImageUrl(
              (c.instructorAvatar as string) || (inst?.avatar as string) || "",
              ""
            )
          ) || "/user-avatar.png",
        rating: Number(c.averageRating ?? c.rating ?? 4.5),
        students: Number(c.totalStudents ?? c.students ?? c.enrollmentCount ?? 0),
        price: Number((c.discountPrice ?? c.price) ?? 0),
        originalPrice: Number(c.originalPrice ?? c.price ?? 0),
        category: (c.category as string) || "programming",
        level: (c.level as string) || "beginner",
        minAge: c.minAge as number | null | undefined,
        maxAge: c.maxAge as number | null | undefined,
        ageLabel: c.ageLabel as string | null | undefined,
        courseDetails: c.courseDetails as string | null | undefined,
        courseDetailsAr: c.courseDetailsAr as string | null | undefined,
        learningOutcomesList: (c.learningOutcomesList as string[] | undefined) ?? [],
        learningOutcomesListAr: (c.learningOutcomesListAr as string[] | undefined) ?? [],
        durationMinutes: metaDurationMinutes,
        hours,
        lessons: Number(c.lessons ?? c.lessonsCount ?? 0),
        sections: Number(c.sections ?? c.chaptersCount ?? 0),
        updatedAt: (c.updatedAt as string) || "",
        language: (c.language as string) || "ar",
        descriptionAr: (c.descriptionAr as string) || (c.description as string) || "",
        descriptionEn: (c.descriptionEn as string) || (c.description as string) || "",
        instructorBio: (inst?.bio as string) || "",
        instructorId: inst?.id != null ? String(inst.id) : "",
        instructorTotalCourses: Number(inst?._count?.courses ?? instProfile?.totalCourses ?? 0),
        instructorSpecialty: (instProfile?.specialty as string) || "",
        instructorOtherCourses: Array.isArray(inst?.otherCourses)
          ? (inst.otherCourses as Array<{
              id: string
              title: string
              titleAr?: string | null
              slug: string
              thumbnail?: string | null
              price: number
              averageRating?: number
              totalStudents?: number
            }>)
          : [],
        instructorContact: (inst?.contact as { email?: string; whatsapp?: string } | undefined) ?? undefined,
        slug: (c.slug as string) || "",
        brochureUrl: (c.brochureUrl as string) || "",
        includesStats,
        totalContentSeconds,
        durationMetaHours: metaDurationHours,
        currency: String(c.currency ?? "").trim() || undefined,
      }
    }
    return null
  }, [apiCourse, courseId, curriculumContentSeconds])

  const curriculum = useMemo(() => {
    const raw = apiCurriculum as {
      freePreviewLessonsEnabled?: boolean
      chapters?: Array<{
        id?: string
        title?: string
        titleAr?: string
        titleEn?: string
        price?: number | null
        isFree?: boolean
        lessons?: Array<{
          id?: string
          title?: string
          titleAr?: string
          titleEn?: string
          price?: number | null
          duration?: string | number
          type?: string
          pdfUrl?: string | null
          attachments?: Array<{ id?: string; name?: string; url?: string }>
          free?: boolean
          isFree?: boolean
          isPreview?: boolean
          videoUrl?: string | null
          hasAccess?: boolean
        }>
      }>
    } | null
    const previewActive =
      freePreviewLessonsEnabled && raw?.freePreviewLessonsEnabled !== false
    if (raw?.chapters && Array.isArray(raw.chapters)) {
      return raw.chapters.map((s) => ({
        id: s.id || "",
        titleAr: s.titleAr || s.title || "",
        titleEn: s.titleEn || s.title || "",
        price: s.price ?? null,
        isFree: s.isFree ?? false,
        lessons: (s.lessons || []).map((l) => ({
          id: l.id || "",
          titleAr: l.titleAr || l.title || "",
          titleEn: l.titleEn || l.title || "",
          price: l.price ?? null,
          duration: formatCurriculumDuration(l.duration ?? 0),
          type: typeof l.type === "string" ? l.type : "VIDEO",
          pdfUrl: l.pdfUrl ?? undefined,
          attachments: Array.isArray(l.attachments) ? l.attachments : [],
          free:
            previewActive &&
            (((l.isFree ?? l.free ?? false) || (l.isPreview ?? false)) as boolean),
          videoUrl: l.videoUrl ?? null,
          hasAccess: l.hasAccess ?? false,
        })),
      }))
    }
    return []
  }, [apiCurriculum, freePreviewLessonsEnabled])

  const reviews = useMemo(() => {
    if (apiReviews && Array.isArray(apiReviews) && apiReviews.length > 0) {
      return apiReviews.map((r: { id?: string; user?: { name?: string }; rating?: number; comment?: string; createdAt?: string }) => ({
        id: r.id || "",
        nameAr: toStringOrName(r.user?.name) || "",
        nameEn: toStringOrName(r.user?.name) || "",
        avatar: "/user-avatar.png",
        rating: r.rating ?? 5,
        dateAr: r.createdAt ? new Date(r.createdAt).toLocaleDateString("ar-SA", { month: "short", day: "numeric" }) : "",
        dateEn: r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "",
        textAr: r.comment || "",
        textEn: r.comment || "",
      }))
    }
    return []
  }, [apiReviews])

  const [activeTab, setActiveTab] = useState("content")
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState("")
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [subscriptionCheckoutUnavailable, setSubscriptionCheckoutUnavailable] = useState(false)

  if (!course) {
    return (
      <div dir={dir} className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className="text-xl font-bold text-gray-500">
            {t("coursesPage.noResults")}
          </p>
        </div>
        <Footer />
      </div>
    )
  }

  const title = locale === "ar" ? course.titleAr : course.titleEn
  const instructor =
    locale === "ar" ? course.instructorAr : course.instructorEn
  const instructorDisplayName =
    typeof instructor === "string" ? instructor : String((instructor as { name?: string })?.name ?? "")
  const description =
    locale === "ar" ? course.descriptionAr : course.descriptionEn
  const isFree = (course.price ?? 0) === 0
  const isDiscounted =
    !isFree && course.originalPrice > 0 && course.originalPrice > course.price
  const purchased = isPurchased(course.id)
  const inCart = isInCart(course.id)
  const wishlisted = isWishlisted(course.id)
  const subscriptionsEnabled = themeCtx?.isFeatureEnabled("subscriptions") ?? false
  const brochureEnabled = themeCtx?.isFeatureEnabled("brochure") ?? false
  const courseDiscussionsEnabled = themeCtx?.isFeatureEnabled("course_discussions") === true
  const courseInstructorProfileEnabled =
    themeCtx?.isFeatureEnabled("course_instructor_profile") === true
  const courseLevelEnabled = themeCtx?.isCourseFieldEnabled("level") ?? false
  const formatCourseDurationMinutes = (minutes: number) => {
    if (minutes < 60) {
      return `${new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-US").format(minutes)} ${t("singleCourse.minutesTotal")}`
    }
    return formatCourseHoursDisplay(minutes / 60, locale)
  }
  const courseIsEnrolled = Boolean((apiCourse as { isEnrolled?: boolean } | null)?.isEnrolled)
  const subscriptionStatus = (subscriptionStatusRes as any) || {}
  const coursePlans = Array.isArray(coursePlansRes) ? (coursePlansRes as any[]) : []
  const hasSubscriptionAccess = Boolean(subscriptionStatus?.hasGlobal || subscriptionStatus?.hasCourse)
  const canAccessCourseNow = purchased || hasSubscriptionAccess
  const coursePurchaseEnabled =
    themeCtx?.config?.generalSettings?.course_purchase_enabled === true
  const chapterPurchaseEnabled = themeCtx?.config?.generalSettings?.chapter_purchase_enabled === true
  const lessonPurchaseEnabled = themeCtx?.config?.generalSettings?.lesson_purchase_enabled === true

  const totalLessons = curriculum.reduce(
    (acc, s) => acc + s.lessons.length,
    0
  )

  const levelLabel = getCourseLevelLabel(
    course.level,
    themeCtx?.config?.course_levels,
    locale === "ar" ? "ar" : "en"
  ) || t(`singleCourse.${course.level}`)
  const isIvfProgramLayout =
    courseId === "08c4e822-f494-4026-9f59-6027032df110" ||
    `${title} ${description}`.toLowerCase().includes("ivf lab training program")

  const heroTitle = isIvfProgramLayout ? "IVF Lab Training Program" : title
  const heroSubtitle = isIvfProgramLayout
    ? "Master the science and practice of clinical embryology through a structured, real-world training experience."
    : description

  const resolvedCourseThumb = (
    toSameOriginUploadSrc(resolveImageUrl(course.thumbnail, "")) ||
    course.thumbnail ||
    ""
  ).trim()
  const physicsCodeCourseHeroImage =
    !isIvfProgramLayout &&
    isPhysicsCodeTenant(tenantHost, themeCtx?.config) &&
    resolvedCourseThumb
      ? resolvedCourseThumb
      : undefined

  const isMoneyMapTenant = isMoneyMapTenantConfig(themeCtx?.config) || moneyMapHost

  const ivfHighlights = [
    "3 Levels (Basic - Advanced - Professional)",
    "Hands-on + AI Simulation",
    "Certified Program",
    "Real IVF Lab Approach",
  ]

  const ivfStructure = [
    {
      level: "Level 1 - Foundation (40 Hours)",
      color: "border-emerald-200 bg-emerald-50/60",
      items: [
        "Lab Environment",
        "Basics of Andrology",
        "IVF & ICSI Fundamentals",
        "Embryo Development",
        "Intro to Hands-on Lab Work",
      ],
    },
    {
      level: "Level 2 - Advanced (20 Hours)",
      color: "border-amber-200 bg-amber-50/60",
      items: [
        "Deep ICSI Understanding",
        "Fertilization Failure",
        "Culture Systems",
        "Troubleshooting",
        "Embryo Vitrification",
      ],
    },
    {
      level: "Level 3 - Professional (20 Hours)",
      color: "border-rose-200 bg-rose-50/60",
      items: [
        "Complex Cases",
        "Decision Making",
        "Lab Optimization",
        "Real IVF Scenarios",
        "PGT Principles",
      ],
    },
  ]

  const handleOpenReviewModal = () => {
    if (!isLoggedIn) {
      router.push("/login")
      return
    }
    if (!purchased) {
      showToast(locale === "ar" ? "يجب التسجيل في الدورة أولاً لكتابة تقييم" : "You must enroll in the course first to write a review", "error")
      return
    }
    setShowReviewModal(true)
    setReviewRating(5)
    setReviewComment("")
  }

  const globalBrochureUrl = String((themeCtx?.config?.siteContent as Record<string, unknown> | undefined)?.courses_brochure_pdf_url || "").trim()
  const brochureSource = String(course.brochureUrl || "").trim() || globalBrochureUrl
  const brochureHref = toSameOriginUploadSrc(brochureSource) || brochureSource
  const brochureQuery = new URLSearchParams({
    courseId: course.id,
    courseSlug: course.slug || "",
    courseTitle: title || "",
    brochureUrl: brochureHref,
  })
  const brochurePageHref = `/brochure?${brochureQuery.toString()}`

  const handleSubmitReview = async () => {
    if (!reviewComment.trim()) {
      showToast(locale === "ar" ? "اكتب تعليقك" : "Please write your comment", "error")
      return
    }
    setReviewSubmitting(true)
    try {
      const res = await api.createReview(courseId, reviewRating, reviewComment.trim())
      if (res?.success) {
        setShowReviewModal(false)
        refetchReviews()
        showToast(locale === "ar" ? "تم إرسال تقييمك للمراجعة" : "Your review has been submitted for approval", "success")
      } else {
        showToast(res?.message || (locale === "ar" ? "فشل في إرسال التقييم" : "Failed to submit review"), "error")
      }
    } catch {
      showToast(locale === "ar" ? "فشل في إرسال التقييم" : "Failed to submit review", "error")
    } finally {
      setReviewSubmitting(false)
    }
  }

  return (
    <div dir={dir} className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero */}
      <AnimatedPageHero
        badge={isIvfProgramLayout ? "IVF Program" : t(`coursesPage.categories.${course.category}`)}
        title={heroTitle}
        subtitle={heroSubtitle}
        dark
        heroImageSrc={physicsCodeCourseHeroImage}
        heroImageAlt={heroTitle}
        heroImageFullBackground={!!physicsCodeCourseHeroImage}
      >
        {isIvfProgramLayout ? (
          <div className="mt-7 space-y-6">
            <div className="mx-auto max-w-3xl rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-[0.12em] text-white/70">Price</p>
              <p className="mt-1 text-3xl font-extrabold text-white sm:text-4xl">Starting from $800</p>
              <div className="mt-4 grid gap-2 text-start sm:grid-cols-2">
                {ivfHighlights.map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-white/90">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button className="h-12 rounded-xl bg-medex-red px-7 text-base font-bold text-white hover:bg-medex-red-dark">
                Enroll Now
              </Button>
              {isEmbryobloomAcademyTenant && brochureEnabled && (
                <Button asChild variant="outline" className="h-12 rounded-xl border-white/30 bg-white/10 px-7 text-base font-semibold text-white hover:bg-white/20">
                  <Link href={brochurePageHref}>
                    <Download className="me-2 h-4 w-4" />
                    {locale === "ar" ? "حمّل البروشور" : "Download Brochure"}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        ) : isMoneyMapTenant ? (
          <div className="mt-8 flex w-full justify-center px-2">
            <InstructorExpertCard
              variant="standalone"
              instructorName={instructorDisplayName}
              tagline={
                locale === "ar"
                  ? `${t(`coursesPage.categories.${course.category}`)} — ${t("singleCourse.instructor")}`
                  : `Your guide — ${t(`coursesPage.categories.${course.category}`)}`
              }
              photoUrl={course.instructorAvatar}
              href={course.instructorId ? `/instructors/${course.instructorId}` : undefined}
              dir={dir}
            />
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm text-white/80">
            <div className="flex items-center gap-2">
              <Avatar className="h-9 w-9 border-2 border-white/30">
                <AvatarImage src={course.instructorAvatar} />
                <AvatarFallback>{typeof instructor === "string" ? instructor[0] : ""}</AvatarFallback>
              </Avatar>
              <span className="font-semibold text-white">{typeof instructor === "string" ? instructor : String((instructor as { name?: string })?.name ?? "")}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-bold text-white">{course.rating}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              <span>{course.students.toLocaleString()} {t("bestCourses.students")}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>
                {formatCourseTotalDurationDisplay(
                  course.totalContentSeconds,
                  course.durationMetaHours,
                  locale,
                  t
                )}
              </span>
            </div>
            {isEmbryobloomAcademyTenant && brochureEnabled && (
              <Button asChild variant="outline" className="ms-2 h-10 rounded-xl border-white/30 bg-white/10 px-5 text-white hover:bg-white/20">
                <Link href={brochurePageHref}>
                  <Download className="me-2 h-4 w-4" />
                  {locale === "ar" ? "تحميل البروشور" : "Download Brochure"}
                </Link>
              </Button>
            )}
          </div>
        )}
      </AnimatedPageHero>

      {isIvfProgramLayout && (
        <section className="container mx-auto space-y-8 px-4 py-14 sm:space-y-10 sm:py-16">
          <div className="rounded-3xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
            <div className="mb-4 flex items-center gap-2 text-medex-red">
              <FlaskConical className="h-5 w-5" />
              <h2 className="text-2xl font-extrabold text-gray-900">Program Overview</h2>
            </div>
            <p className="max-w-4xl leading-8 text-gray-700">
              This program is designed to bridge the gap between theoretical knowledge and real IVF lab practice.
              Through a structured journey across three levels, you will develop strong technical skills, clinical understanding, and decision-making ability required in embryology labs.
            </p>
          </div>

          <div className="rounded-3xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
            <div className="mb-6 flex items-center gap-2 text-medex-red">
              <BookOpen className="h-5 w-5" />
              <h2 className="text-2xl font-extrabold text-gray-900">Program Structure</h2>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              {ivfStructure.map((block) => (
                <article key={block.level} className={cn("rounded-2xl border p-5", block.color)}>
                  <h3 className="mb-4 text-lg font-extrabold text-gray-900">{block.level}</h3>
                  <ul className="space-y-2 text-sm text-gray-700">
                    {block.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-medex-red" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
              <div className="mb-4 flex items-center gap-2 text-medex-red">
                <Bot className="h-5 w-5" />
                <h2 className="text-2xl font-extrabold text-gray-900">AI-Powered Clinical Training</h2>
              </div>
              <p className="leading-8 text-gray-700">
                Experience real-life IVF scenarios through advanced AI-based simulations that train your clinical thinking, troubleshooting skills, and decision-making in complex lab situations.
              </p>
            </div>
            <div className="rounded-3xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
              <div className="mb-4 flex items-center gap-2 text-medex-red">
                <Target className="h-5 w-5" />
                <h2 className="text-2xl font-extrabold text-gray-900">What You Will Learn</h2>
              </div>
              <ul className="space-y-3 text-sm text-gray-700">
                {[
                  "IVF lab workflow from A to Z",
                  "ICSI and fertilization principles",
                  "Embryo culture and grading",
                  "Troubleshooting lab errors",
                  "Clinical decision-making skills",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
              <div className="mb-4 flex items-center gap-2 text-medex-red">
                <Users className="h-5 w-5" />
                <h2 className="text-2xl font-extrabold text-gray-900">Who Is This For</h2>
              </div>
              <ul className="space-y-3 text-sm text-gray-700">
                {[
                  "Biotechnology students & graduates",
                  "Lab specialists",
                  "Doctors entering IVF field",
                  "Beginners & intermediate embryologists",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
              <div className="mb-4 flex items-center gap-2 text-medex-red">
                <ShieldCheck className="h-5 w-5" />
                <h2 className="text-2xl font-extrabold text-gray-900">Certification</h2>
              </div>
              <p className="leading-8 text-gray-700">
                Upon successful completion, participants will receive a certified IVF training program validating their knowledge and practical understanding in IVF lab techniques.
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
            <div className="mb-4 flex items-center gap-2 text-medex-red">
              <Trophy className="h-5 w-5" />
              <h2 className="text-2xl font-extrabold text-gray-900">Why This Course</h2>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "Real IVF-based training approach",
                "Designed by experienced professionals",
                "Combines theory + practice + AI",
                "Focus on confidence, not memorization",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                  <span className="text-amber-500">⭐</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl bg-medex-dark px-7 py-10 text-center shadow-xl sm:px-10">
            <div className="mb-3 flex items-center justify-center gap-2 text-medex-red">
              <Rocket className="h-5 w-5" />
              <p className="text-sm font-semibold uppercase tracking-[0.12em]">Final CTA</p>
            </div>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">Start Your IVF Career Today</h2>
            <Button className="mt-5 h-12 rounded-xl bg-medex-red px-8 text-base font-bold text-white hover:bg-medex-red-dark">
              Enroll Now
            </Button>
            <p className="mt-3 text-sm text-white/80">Limited seats available to maintain high training quality</p>
          </div>
        </section>
      )}

      {/* Content - RTL-aware layout */}
      <div className="container mx-auto px-4 py-10">
        <div className={`flex flex-col gap-8 lg:flex-row ${dir === "rtl" ? "lg:flex-row-reverse" : ""}`}>
          {/* Main content - first on desktop for LTR, second for RTL */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex-1 min-w-0 order-2 lg:order-1"
          >
            {/* Stats bar */}
            <div className="mb-6 flex flex-wrap items-center gap-6 rounded-[20px] border border-gray-100 bg-white p-5 shadow-sm" dir={dir}>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <BookOpen className="h-5 w-5 shrink-0 text-medex-red" />
                <span className="font-bold text-gray-800">
                  {curriculum.length}
                </span>{" "}
                {t("singleCourse.sections")}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <PlayCircle className="h-5 w-5 text-medex-red" />
                <span className="font-bold text-gray-800">{totalLessons}</span>{" "}
                {t("singleCourse.lessons")}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="h-5 w-5 text-medex-red" />
                <span className="font-bold text-gray-800">
                  {formatCourseTotalDurationDisplay(
                    course.totalContentSeconds,
                    course.durationMetaHours,
                    locale,
                    t
                  )}
                </span>
              </div>
            </div>

            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
              dir={dir}
            >
              <TabsList className="mb-6 h-auto w-full justify-start gap-1 rounded-[20px] bg-white p-1.5 shadow-sm">
                <TabsTrigger
                  value="content"
                  className="rounded-2xl px-5 py-2.5 text-sm font-semibold data-[state=active]:bg-medex-red data-[state=active]:text-white"
                >
                  {t("singleCourse.courseContent")}
                </TabsTrigger>
                <TabsTrigger
                  value="about"
                  className="rounded-2xl px-5 py-2.5 text-sm font-semibold data-[state=active]:bg-medex-red data-[state=active]:text-white"
                >
                  {t("singleCourse.aboutCourse")}
                </TabsTrigger>
                <TabsTrigger
                  value="instructor"
                  className="rounded-2xl px-5 py-2.5 text-sm font-semibold data-[state=active]:bg-medex-red data-[state=active]:text-white"
                >
                  {t("singleCourse.instructor")}
                </TabsTrigger>
                <TabsTrigger
                  value="reviews"
                  className="rounded-2xl px-5 py-2.5 text-sm font-semibold data-[state=active]:bg-medex-red data-[state=active]:text-white"
                >
                  {t("singleCourse.reviews")}
                </TabsTrigger>
                {courseDiscussionsEnabled && (
                  <TabsTrigger
                    value="discussion"
                    className="rounded-2xl px-5 py-2.5 text-sm font-semibold data-[state=active]:bg-medex-red data-[state=active]:text-white"
                  >
                    {locale === "ar" ? "الأسئلة" : "Q&A"}
                  </TabsTrigger>
                )}
              </TabsList>

              {/* Course Content Tab */}
              <TabsContent value="content">
                <div className="rounded-[20px] border border-gray-100 bg-white p-6 shadow-sm" dir={dir}>
                  <Accordion
                    type="multiple"
                    defaultValue={["section-0"]}
                    className="space-y-3"
                  >
                    {curriculum.map((section, sIdx) => {
                      const effectiveChapterPrice = Number(section.price ?? course.price ?? 0)
                      return (
                      <AccordionItem
                        key={sIdx}
                        value={`section-${sIdx}`}
                        className="overflow-hidden rounded-2xl border border-gray-100"
                      >
                        <AccordionTrigger className="px-5 py-4 hover:no-underline">
                          <div className="flex w-full items-center justify-between gap-4">
                            <span className="text-start font-bold text-gray-800 flex-1">
                              {locale === "ar"
                                ? section.titleAr
                                : section.titleEn}
                            </span>
                            <div className="shrink-0 flex items-center gap-2">
                              {chapterPurchaseEnabled && !canAccessCourseNow && !section.isFree && effectiveChapterPrice > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 rounded-xl border-medex-red text-medex-red hover:bg-medex-red/5"
                                  onClick={async (e) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    if (!section.id) return
                                    if (!isLoggedIn) {
                                      showToast(locale === "ar" ? "سجّل الدخول لإضافة الفصل للسلة" : "Sign in to add this section to your cart", "error")
                                      router.push(`/login?returnUrl=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : `/courses/${courseId}`)}`)
                                      return
                                    }
                                    const res = await api.addToCart({ chapterId: section.id, quantity: 1 })
                                    if (!res.success) {
                                      showToast(
                                        res.message || (locale === "ar" ? "تعذر الإضافة للسلة" : "Could not add to cart"),
                                        "error"
                                      )
                                      return
                                    }
                                    const ok = await confirmCartHasLine({ chapterId: section.id })
                                    if (!ok) {
                                      showToast(
                                        locale === "ar"
                                          ? "تعذر التأكد من السلة. حدّث الصفحة أو حاول مجدداً."
                                          : "Could not confirm the cart. Refresh or try again.",
                                        "error"
                                      )
                                      return
                                    }
                                    try {
                                      window.dispatchEvent(new Event("cart-update"))
                                    } catch {
                                      /* ignore */
                                    }
                                    router.push("/cart")
                                  }}
                                >
                                  {locale === "ar" ? "شراء الفصل" : "Buy chapter"}
                                </Button>
                              )}
                              <span className="text-xs text-gray-400">
                                {section.lessons.length} {t("singleCourse.lessons")}
                              </span>
                            </div>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-5 pb-4">
                          <ul className="space-y-2">
                            {section.lessons.map((lesson) => {
                              const effectiveLessonPrice = Number(
                                lesson.price ?? section.price ?? course.price ?? 0
                              )
                              const materialLinks = lesson.free
                                ? freeLessonMaterialLinks({
                                    pdfUrl: lesson.pdfUrl,
                                    attachments: lesson.attachments,
                                  })
                                : []

                              return (
                              <li
                                key={lesson.id}
                                className="rounded-xl bg-gray-50 px-4 py-3 transition-colors hover:bg-gray-100"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                {/* ترتيب RTL: من اليمين لليسار = أيقونة ثم العنوان ثم مجاني ثم المدة */}
                                <div className="flex items-center gap-3 min-w-0 flex-1" dir={dir}>
                                  {(lesson.pdfUrl?.trim() || (lesson.attachments?.length ?? 0) > 0) &&
                                  lesson.free ? (
                                    <FileText className="h-5 w-5 shrink-0 text-violet-600" />
                                  ) : lesson.free ? (
                                    <PlayCircle className="h-5 w-5 shrink-0 text-medex-red" />
                                  ) : (
                                    <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                                  )}
                                  <span className="text-sm font-medium text-gray-700 truncate">
                                    {locale === "ar"
                                      ? lesson.titleAr
                                      : lesson.titleEn}
                                  </span>
                                  {lesson.free && (
                                    <Badge className="border-0 bg-emerald-50 text-[10px] font-bold text-emerald-600 shrink-0">
                                      {t("bestCourses.free")}
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                                <span className="text-xs text-gray-400 tabular-nums">
                                  {lesson.duration}
                                </span>
                                {lessonPurchaseEnabled && !canAccessCourseNow && !lesson.free && lesson.id && (
                                  <div className="flex items-center gap-2 shrink-0">
                                    {effectiveLessonPrice > 0 && (
                                      <span className="text-xs font-semibold text-gray-700">
                                        {formatCurrency(effectiveLessonPrice, course.currency, locale === "ar" ? "ar" : "en")}
                                      </span>
                                    )}
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-8 rounded-xl border-medex-red text-medex-red hover:bg-medex-red/5"
                                      onClick={async (e) => {
                                        e.preventDefault()
                                        e.stopPropagation()
                                        if (!isLoggedIn) {
                                          showToast(locale === "ar" ? "سجّل الدخول لإضافة الدرس للسلة" : "Sign in to add this lesson to your cart", "error")
                                          router.push(`/login?returnUrl=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : `/courses/${courseId}`)}`)
                                          return
                                        }
                                        const res = await api.addToCart({ lessonId: lesson.id, quantity: 1 })
                                        if (!res.success) {
                                          showToast(
                                            res.message || (locale === "ar" ? "تعذر الإضافة للسلة" : "Could not add to cart"),
                                            "error"
                                          )
                                          return
                                        }
                                        const ok = await confirmCartHasLine({ lessonId: lesson.id })
                                        if (!ok) {
                                          showToast(
                                            locale === "ar"
                                              ? "تعذر التأكد من السلة. حدّث الصفحة أو حاول مجدداً."
                                              : "Could not confirm the cart. Refresh or try again.",
                                            "error"
                                          )
                                          return
                                        }
                                        try {
                                          window.dispatchEvent(new Event("cart-update"))
                                        } catch {
                                          /* ignore */
                                        }
                                        router.push("/cart")
                                      }}
                                    >
                                      {locale === "ar" ? "شراء الدرس" : "Buy lesson"}
                                    </Button>
                                  </div>
                                )}
                                </div>
                                </div>
                                {lesson.free &&
                                  lesson.hasAccess &&
                                  !canAccessCourseNow &&
                                  (lesson.type?.toUpperCase() === "VIDEO" ||
                                    Boolean(lesson.videoUrl?.trim())) && (
                                    <div className="mt-2 border-t border-gray-200/80 pt-2" dir={dir}>
                                      <Button
                                        size="sm"
                                        className="h-8 gap-1.5 rounded-lg bg-medex-red text-xs font-semibold text-white hover:bg-medex-red/90"
                                        asChild
                                      >
                                        <Link
                                          href={`/learning/${courseId}?lesson=${encodeURIComponent(lesson.id)}`}
                                        >
                                          <PlayCircle className="h-3.5 w-3.5" />
                                          {locale === "ar" ? "معاينة مجانية" : "Watch free preview"}
                                        </Link>
                                      </Button>
                                    </div>
                                  )}
                                {lesson.free && materialLinks.length > 0 && (
                                  <div
                                    className="mt-2 flex flex-wrap gap-2 border-t border-gray-200/80 pt-2"
                                    dir={dir}
                                  >
                                    {materialLinks.map((f) => {
                                      const isPdf =
                                        f.href.toLowerCase().includes(".pdf") ||
                                        f.key === "lesson-pdf"
                                      const label =
                                        f.fileName ||
                                        (isPdf
                                          ? locale === "ar"
                                            ? "عرض / تحميل PDF"
                                            : "View / download PDF"
                                          : locale === "ar"
                                            ? "تحميل الملف"
                                            : "Download file")
                                      return (
                                        <Button
                                          key={f.key}
                                          variant="outline"
                                          size="sm"
                                          className="h-8 gap-1.5 rounded-lg border-violet-200 bg-white text-xs font-semibold text-violet-800 hover:bg-violet-50"
                                          asChild
                                        >
                                          <a
                                            href={f.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            download={f.fileName || undefined}
                                            aria-label={label}
                                          >
                                            {isPdf ? (
                                              <FileText className="h-3.5 w-3.5" />
                                            ) : (
                                              <Download className="h-3.5 w-3.5" />
                                            )}
                                            <span className="max-w-[200px] truncate">{label}</span>
                                          </a>
                                        </Button>
                                      )
                                    })}
                                  </div>
                                )}
                              </li>
                              )
                            })}
                          </ul>
                        </AccordionContent>
                      </AccordionItem>
                    );
                    })}
                  </Accordion>
                </div>
              </TabsContent>

              {/* About Tab */}
              <TabsContent value="about">
                <div className="rounded-[20px] border border-gray-100 bg-white p-6 shadow-sm">
                  <h3 className="mb-4 text-xl font-bold text-gray-800">
                    {t("singleCourse.aboutCourse")}
                  </h3>
                  <p className="mb-6 leading-relaxed text-gray-600">
                    {description}
                  </p>

                  <div className="mb-6">
                    <CourseMetadataSection
                      course={course}
                      locale={locale}
                      levelLabel={levelLabel}
                      formatDuration={formatCourseDurationMinutes}
                    />
                  </div>

                  <CourseDetailsSection
                    courseDetails={course.courseDetails}
                    courseDetailsAr={course.courseDetailsAr}
                    locale={locale}
                  />

                  <div className="my-6">
                    <CourseLearningOutcomesSection
                      outcomes={course.learningOutcomesList}
                      outcomesAr={course.learningOutcomesListAr}
                      locale={locale}
                    />
                  </div>

                  <div
                    className={cn(
                      "grid gap-4",
                      isEmbryobloomAcademyTenant ? "sm:grid-cols-3" : "sm:grid-cols-2"
                    )}
                  >
                    {courseLevelEnabled && (
                    <div className="rounded-2xl bg-gray-50 p-4 text-center">
                      <BarChart3 className="mx-auto mb-2 h-6 w-6 text-medex-red" />
                      <p className="text-xs text-gray-500">
                        {t("singleCourse.level")}
                      </p>
                      <p className="font-bold text-gray-800">{levelLabel}</p>
                    </div>
                    )}
                    {isEmbryobloomAcademyTenant && (
                      <div className="rounded-2xl bg-gray-50 p-4 text-center">
                        <Globe className="mx-auto mb-2 h-6 w-6 text-medex-red" />
                        <p className="text-xs text-gray-500">
                          {t("singleCourse.language")}
                        </p>
                        <p className="font-bold text-gray-800">
                          {formatCourseLanguagesDisplay(course.language, locale === "ar")}
                        </p>
                      </div>
                    )}
                    <div className="rounded-2xl bg-gray-50 p-4 text-center">
                      <CalendarDays className="mx-auto mb-2 h-6 w-6 text-medex-red" />
                      <p className="text-xs text-gray-500">
                        {t("singleCourse.lastUpdated")}
                      </p>
                      <p className="font-bold text-gray-800">
                        {formatCourseUpdatedLabel(course.updatedAt, locale === "ar")}
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Instructor Tab */}
              <TabsContent value="instructor">
                {courseInstructorProfileEnabled && course.instructorId ? (
                  <CourseInstructorSection
                    locale={locale}
                    dir={dir}
                    instructorName={instructorDisplayName}
                    instructorAvatar={course.instructorAvatar}
                    instructorBio={course.instructorBio}
                    instructorId={course.instructorId}
                    specialty={course.instructorSpecialty}
                    rating={course.rating}
                    students={course.students}
                    totalCourses={course.instructorTotalCourses}
                    otherCourses={course.instructorOtherCourses}
                    contact={course.instructorContact}
                  />
                ) : isMoneyMapTenant ? (
                  <InstructorExpertCard
                    variant="standalone"
                    instructorName={instructorDisplayName}
                    tagline={`${t(`coursesPage.categories.${course.category}`)} · ${t("singleCourse.instructor")}`}
                    photoUrl={course.instructorAvatar}
                    bio={
                      course.instructorBio
                        ? course.instructorBio
                        : locale === "ar"
                          ? "مدرب متمرس بخبرة في المجال. شغوف بالتعليم ومساعدة الطلاب على تحقيق أهدافهم المهنية."
                          : "An experienced instructor passionate about teaching and helping students achieve their career goals."
                    }
                    href={course.instructorId ? `/instructors/${course.instructorId}` : undefined}
                    dir={dir}
                    stats={{
                      rating: course.rating,
                      students: course.students,
                      courses: course.instructorTotalCourses ?? 0,
                    }}
                  />
                ) : (
                <div className="rounded-[20px] border border-gray-100 bg-white p-6 shadow-sm">
                  <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                    <Avatar className="h-20 w-20 border-4 border-medex-red/20">
                      <AvatarImage src={course.instructorAvatar} />
                      <AvatarFallback className="text-xl font-bold">
                        {typeof instructor === "string" ? instructor[0] : ""}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">
                        {typeof instructor === "string" ? instructor : String(instructor?.name ?? "")}
                      </h3>
                      <p className="mb-3 text-sm text-gray-500">
                        {t(`coursesPage.categories.${course.category}`)}{" "}
                        {t("singleCourse.instructor")}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1.5">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          <span className="font-bold">{course.rating}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users className="h-4 w-4 text-gray-400" />
                          <span>
                            {course.students.toLocaleString()}{" "}
                            {t("bestCourses.students")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="h-4 w-4 text-gray-400" />
                          <span>
                            {course.instructorTotalCourses ?? 0} {t("hero.courses")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Separator className="my-5" />

                  <p className="leading-relaxed text-gray-600">
                    {course.instructorBio
                      ? course.instructorBio
                      : locale === "ar"
                        ? "مدرب متمرس بخبرة في المجال. شغوف بالتعليم ومساعدة الطلاب على تحقيق أهدافهم المهنية."
                        : "An experienced instructor passionate about teaching and helping students achieve their career goals."}
                  </p>
                </div>
                )}
              </TabsContent>

              {courseDiscussionsEnabled && (
                <TabsContent value="discussion">
                  <CourseDiscussionSection
                    courseId={courseId}
                    locale={locale}
                    dir={dir}
                    canPostHint={canAccessCourseNow || courseIsEnrolled}
                  />
                </TabsContent>
              )}

              {/* Reviews Tab */}
              <TabsContent value="reviews">
                <div className="rounded-[20px] border border-gray-100 bg-white p-6 shadow-sm">
                  <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="mb-1 flex items-center gap-3">
                        <span className="text-4xl font-extrabold text-gray-800">
                          {course.rating}
                        </span>
                        <div>
                          <StarRating rating={course.rating} size={18} />
                          <p className="mt-0.5 text-xs text-gray-500">
                            ({reviews.length} {t("singleCourse.reviews")})
                          </p>
                        </div>
                      </div>
                    </div>
                    <Button onClick={handleOpenReviewModal} className="rounded-[20px] bg-medex-red font-bold hover:bg-medex-red-dark">
                      {t("singleCourse.writeReview")}
                    </Button>
                  </div>

                  {/* Rating breakdown */}
                  <div className="mb-6 space-y-2">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const count = reviews.filter(
                        (r) => r.rating === star
                      ).length
                      const pct =
                        reviews.length > 0
                          ? (count / reviews.length) * 100
                          : 0
                      return (
                        <div key={star} className="flex items-center gap-3">
                          <div className="flex w-12 items-center gap-1 text-sm">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            <span>{star}</span>
                          </div>
                          <Progress value={pct} className="h-2 flex-1" />
                          <span className="w-10 text-end text-xs text-gray-500">
                            {Math.round(pct)}%
                          </span>
                        </div>
                      )
                    })}
                  </div>

                  <Separator className="my-5" />

                  <div className="space-y-5">
                    {reviews.map((review) => (
                      <motion.div
                        key={review.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-2xl bg-gray-50 p-5"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={resolveImageUrl(review.avatar)} />
                              <AvatarFallback>
                                {(locale === "ar"
                                  ? review.nameAr
                                  : review.nameEn)[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-bold text-gray-800">
                                {locale === "ar"
                                  ? review.nameAr
                                  : review.nameEn}
                              </p>
                              <p className="text-xs text-gray-400">
                                {locale === "ar"
                                  ? review.dateAr
                                  : review.dateEn}
                              </p>
                            </div>
                          </div>
                          <StarRating rating={review.rating} size={14} />
                        </div>
                        <p className="text-sm leading-relaxed text-gray-600">
                          {locale === "ar" ? review.textAr : review.textEn}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="mt-8">
              <DemoClassBookingSection courseId={courseId} locale={locale} />
            </div>
          </motion.div>

          {/* Sidebar - sticky purchase card */}
          <motion.aside
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="w-full lg:w-[380px] shrink-0 order-1 lg:order-2"
          >
            <div className="sticky top-24 overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-xl">
              <div className="relative aspect-video overflow-hidden bg-gray-100 lg:hidden">
                <Image src={course.thumbnail} alt={title} fill className="object-cover object-center" sizes="100vw" />
              </div>
              <div className="p-6">
                <div className="mb-5 flex items-baseline gap-3">
                  {isFree ? (
                    <Badge className="border-0 bg-emerald-50 px-4 py-1.5 text-lg font-bold text-emerald-600">
                      {t("bestCourses.free")}
                    </Badge>
                  ) : (
                    <>
                      <span className="text-3xl font-extrabold text-medex-red">
                        {formatCurrency(course.price, course.currency, locale === "ar" ? "ar" : "en")}
                      </span>
                      {isDiscounted && (
                        <span className="text-lg text-gray-400 line-through">
                          {formatCurrency(course.originalPrice, course.currency, locale === "ar" ? "ar" : "en")}
                        </span>
                      )}
                    </>
                  )}
                </div>
                {subscriptionStatus?.hasGlobal && (
                  <div className="mb-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700">
                    {locale === "ar" ? "وصول عبر الخطة العامة" : "Access via global plan"}
                  </div>
                )}
                {!subscriptionStatus?.hasGlobal && subscriptionStatus?.hasCourse && (
                  <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                    {locale === "ar" ? "مشترك حتى" : "Subscribed until"} {new Date(subscriptionStatus.courseSubscription.endDate).toLocaleDateString()}
                  </div>
                )}
                {goalsTargetsTenant && !canAccessCourseNow && !isFree && (
                  <div className="mb-4 flex gap-3 rounded-xl border border-[#38BDF8]/30 bg-[#F0F9FF] px-3 py-3 text-sm text-[#102D44]">
                    <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-[#0EA5E9]" aria-hidden />
                    <p className="leading-6">
                      {locale === "ar"
                        ? "أضف الدورة للسلة ثم أكمل الدفع — فريقنا يفعّل وصولك بعد التأكيد اليدوي."
                        : "Add this course to your cart and complete checkout — our team activates access after manual confirmation."}
                    </p>
                  </div>
                )}
                {canAccessCourseNow ? (
                  <Link href={`/learning/${course.id}`}>
                    <Button className="mb-3 h-13 w-full rounded-2xl bg-emerald-500 text-base font-bold hover:bg-emerald-600">
                      {locale === "ar" ? "ابدأ التعلم" : "Start Learning"}
                    </Button>
                  </Link>
                ) : isFree ? (
                  <Button
                    onClick={async () => {
                      if (!isLoggedIn) {
                        router.push("/login")
                        return
                      }
                      const id = (course.id || courseId)?.trim()
                      if (!id) return
                      const ok = await enrollFree(id)
                      if (ok) router.push(`/learning/${course.id}`)
                    }}
                    className="mb-3 h-13 w-full rounded-2xl bg-emerald-500 text-base font-bold hover:bg-emerald-600"
                  >
                    {locale === "ar" ? "سجّل مجاناً" : "Enroll Free"}
                  </Button>
                ) : coursePurchaseEnabled ? (
                  <>
                    <Button
                      onClick={() => { addToCart(course.id); router.push("/cart") }}
                      className="mb-3 h-13 w-full rounded-2xl bg-medex-red text-base font-bold hover:bg-medex-red-dark"
                    >
                      {t("singleCourse.enrollNow")}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={inCart}
                      onClick={() => addToCart(course.id)}
                      className="mb-3 h-13 w-full rounded-2xl border-medex-red text-base font-bold text-medex-red hover:bg-medex-red/5 disabled:opacity-60"
                    >
                      <ShoppingCart className="me-2 h-5 w-5" />
                      {inCart ? (locale === "ar" ? "في السلة ✓" : "In Cart ✓") : t("singleCourse.addToCart")}
                    </Button>
                  </>
                ) : null}
                {!goalsTargetsTenant && !purchased && !isFree && !subscriptionStatus?.hasGlobal && !subscriptionStatus?.hasCourse && subscriptionsEnabled && coursePlans.length > 0 && (
                  <div className="mt-4 rounded-2xl border border-cyan-900/60 bg-[#0B1226] p-3.5">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-extrabold text-slate-100">
                        {locale === "ar" ? "خطط اشتراك الدورة" : "Course Subscription Plans"}
                      </p>
                      <Badge className="border-0 bg-teal-500/20 text-teal-300">
                        {coursePlans.length} {locale === "ar" ? "خطة" : "plans"}
                      </Badge>
                    </div>

                    <div className="space-y-2.5">
                      {coursePlans.map((plan: any) => (
                        <div key={plan.id} className="rounded-xl border border-cyan-900/70 bg-[#0F1B3D] p-3 shadow-sm">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-100">{plan.name}</p>
                              <div className="mt-1 flex items-center gap-2 text-xs text-slate-300">
                                <CalendarDays className="h-3.5 w-3.5" />
                                <span>
                                  {plan.durationDays} {locale === "ar" ? "يوم" : "days"}
                                </span>
                              </div>
                            </div>
                            <span className="shrink-0 text-base font-extrabold text-medex-red">
                              {formatCurrency(plan.price, course.currency, locale === "ar" ? "ar" : "en")}
                            </span>
                          </div>

                          <Button
                            disabled={subscriptionCheckoutUnavailable}
                            onClick={async () => {
                              if (subscriptionCheckoutUnavailable) return
                              if (!isLoggedIn) {
                                router.push("/login")
                                return
                              }
                              const res = await api.createCheckoutSession(
                                [{ type: "COURSE_SUBSCRIPTION", coursePlanId: plan.id }],
                                undefined,
                                `${window.location.origin}/courses/${courseId}`
                              )
                              if (res.success && (res as any).data?.url) {
                                window.location.href = (res as any).data.url
                                return
                              }
                              if ((res as any)?.message?.includes("Stripe is not configured")) {
                                setSubscriptionCheckoutUnavailable(true)
                                const fallback = await api.subscribeToCoursePlan(plan.id)
                                if (fallback.success) {
                                  showToast(
                                    locale === "ar"
                                      ? "تم تفعيل الاشتراك بنجاح"
                                      : "Subscription activated successfully",
                                    "success"
                                  )
                                  router.push(`/learning/${course.id}`)
                                  return
                                }
                                showToast(
                                  (fallback as any)?.message ||
                                    (locale === "ar"
                                      ? "تعذر تفعيل الاشتراك حالياً"
                                      : "Failed to activate subscription"),
                                  "error"
                                )
                                return
                              }
                              showToast(
                                (res as any)?.message ||
                                  (locale === "ar"
                                    ? "تعذر إنشاء جلسة الدفع حالياً"
                                    : "Failed to start checkout"),
                                "error"
                              )
                            }}
                            className="mt-3 h-10 w-full rounded-xl bg-medex-red font-bold text-white hover:bg-medex-red-dark disabled:bg-slate-600 disabled:text-slate-200"
                          >
                            {subscriptionCheckoutUnavailable
                              ? (locale === "ar" ? "غير متاح حالياً" : "Unavailable")
                              : (locale === "ar" ? "اشترك الآن" : "Subscribe Now")}
                          </Button>
                        </div>
                      ))}
                    </div>
                    {subscriptionCheckoutUnavailable && (
                      <p className="mt-2 text-center text-xs text-amber-300">
                        {locale === "ar"
                          ? "تنبيه: بوابة الدفع غير مفعلة حالياً على هذا المشروع."
                          : "Notice: Payment gateway is not configured for this project."}
                      </p>
                    )}
                  </div>
                )}
                <Button
                  variant="ghost"
                  onClick={() => toggleWishlist(course.id)}
                  className={cn("h-13 w-full rounded-2xl text-base font-semibold", wishlisted ? "text-rose-500" : "text-gray-600 hover:text-rose-500")}
                >
                  <Heart className={cn("me-2 h-5 w-5", wishlisted && "fill-rose-500")} />
                  {wishlisted ? (locale === "ar" ? "في المفضلة ♥" : "Wishlisted ♥") : t("singleCourse.addToWishlist")}
                </Button>
                <Separator className="my-5" />
                <h4 className="mb-4 text-sm font-bold text-gray-800">{t("singleCourse.includes")}</h4>
                <ul className="space-y-3 text-sm text-gray-600">
                  {(course.totalContentSeconds > 0 || course.durationMetaHours > 0) && (
                    <li className="flex items-center gap-3">
                      <PlayCircle className="h-5 w-5 shrink-0 text-medex-red" />
                      <span>
                        {formatCourseIncludesDurationLine(
                          course.totalContentSeconds,
                          course.durationMetaHours,
                          locale,
                          t
                        )}
                      </span>
                    </li>
                  )}
                  {course.includesStats != null && course.includesStats.articlesCount > 0 && (
                    <li className="flex items-center gap-3">
                      <FileText className="h-5 w-5 shrink-0 text-medex-red" />
                      <span>
                        {course.includesStats.articlesCount} {t("singleCourse.articles")}
                      </span>
                    </li>
                  )}
                  {course.includesStats != null && course.includesStats.downloadableResourcesCount > 0 && (
                    <li className="flex items-center gap-3">
                      <Download className="h-5 w-5 shrink-0 text-medex-red" />
                      <span>
                        {course.includesStats.downloadableResourcesCount} {t("singleCourse.resources")}
                      </span>
                    </li>
                  )}
                  <li className="flex items-center gap-3">
                    <Award className="h-5 w-5 shrink-0 text-medex-red" />
                    <span>{t("singleCourse.certificate")}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <InfinityIcon className="h-5 w-5 shrink-0 text-medex-red" />
                    <span>{t("singleCourse.lifetimeAccess")}</span>
                  </li>
                </ul>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>

      {isEmbryobloomAcademyTenant && brochureEnabled && (
        <section className="container mx-auto px-4 pb-10">
          <div className="rounded-3xl border border-[#E2E8F0]/80 bg-white p-6 text-center shadow-sm">
            <p className="text-sm text-[#64748B]">
              {locale === "ar"
                ? "ما زلت تقارن الخيارات؟ حمّل البروشور الكامل قبل القرار."
                : "Still exploring? Download the full brochure before deciding."}
            </p>
            <Button asChild className="mt-3 h-11 rounded-xl bg-medex-red px-6 text-white hover:bg-medex-red-dark">
              <Link href={brochurePageHref}>
                <Download className="me-2 h-4 w-4" />
                {locale === "ar" ? "تحميل البروشور الكامل" : "Download Full Brochure"}
              </Link>
            </Button>
          </div>
        </section>
      )}

      <Dialog open={showReviewModal} onOpenChange={setShowReviewModal}>
        <DialogContent className="sm:max-w-md" dir={dir}>
          <DialogHeader>
            <DialogTitle>{t("singleCourse.writeReview")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium block mb-2">
                {locale === "ar" ? "التقييم" : "Rating"}
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setReviewRating(s)}
                    className={`p-2 rounded-lg transition-colors ${
                      reviewRating >= s
                        ? "bg-amber-100 text-amber-600"
                        : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                    }`}
                  >
                    <Star className={`w-6 h-6 ${reviewRating >= s ? "fill-amber-400" : ""}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium block mb-2">
                {locale === "ar" ? "التعليق" : "Comment"}
              </label>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={locale === "ar" ? "اكتب تقييمك..." : "Write your review..."}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm min-h-[100px] resize-y"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReviewModal(false)}>
              {locale === "ar" ? "إلغاء" : "Cancel"}
            </Button>
            <Button
              onClick={handleSubmitReview}
              disabled={reviewSubmitting}
              className="bg-medex-red hover:bg-medex-red-dark"
            >
              {reviewSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {locale === "ar" ? "إرسال" : "Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  )
}
