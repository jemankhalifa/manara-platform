"use client"

import { useState, useMemo, useEffect, Suspense } from "react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isMathapexTenant } from "@/lib/mathapex"
import { MathapexCoursesPage } from "@/components/mathapex/mathapex-courses-page"
import { isDnesatTenantSkinActive } from "@/lib/is-dne-sat-tenant"
import { DnesatCoursesPage } from "@/components/dnesat/dnesat-courses-page"
import { useRouter, useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Search, BookOpen, GraduationCap, Star, Users, Sparkles, Download, X } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { MarketingPageBuilderSection } from "@/components/page-builder/marketing-page-builder-section"
import CourseCard from "@/components/courses/course-card"
import { Input } from "@/components/ui/input"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  isManaraInstituteTenantConfig,
  MANARA_COURSES_HERO_SUBTITLE,
} from "@/lib/is-manara-institute-tenant"
import { MANARA_OFF_TOPIC_RE } from "@/lib/manara-i18n-overrides"
import {
  isEmbryobloomAcademyConfig,
  isEmbryobloomAcademyHostname,
} from "@/lib/is-embryobloom-academy-tenant"
import { isTenantPageEnabled } from "@/lib/tenant-theme"
import { isGoalsTargetsTenant } from "@/lib/goals-targets"
import { siteContentLocaleTextStrict } from "@/lib/site-content-text"

type SortOption = "popular" | "newest" | "priceAsc" | "priceDesc" | "rating"
type PublicCourseStatus = "PUBLISHED" | "UPCOMING"

interface PlatformCategory {
  id: string
  name: string
  nameEn?: string
  slug: string
  children?: { id: string; name: string; nameEn?: string; slug: string }[]
}

const heroParticles = Array.from({ length: 5 }, (_, i) => ({
  id: i,
  x: ((i * 17 + 13) % 97) + 1,
  y: ((i * 23 + 7) % 93) + 2,
  size: 2 + ((i * 11) % 8) / 10,
  duration: 6 + ((i * 7) % 4),
  delay: (i * 2) % 3,
}))

const heroStats = [
  { value: "200+", statKey: "courses", icon: BookOpen },
  { value: "50+", statKey: "instructors", icon: GraduationCap },
  { value: "15K+", statKey: "students", icon: Users },
  { value: "4.8", statKey: "rating", icon: Star },
]

/** Courses hero — modest figures for EmbryoBloom tenant only. */
const embryobloomHeroStats = [
  { value: "12+", statKey: "courses", icon: BookOpen },
  { value: "5+", statKey: "instructors", icon: GraduationCap },
  { value: "800+", statKey: "students", icon: Users },
  { value: "4.8", statKey: "rating", icon: Star },
]

function CoursesPageContent() {
  const { locale, dir, t } = useI18n()
  const searchParams = useSearchParams()
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const tenantThemeReady = themeCtx?.ready ?? true
  const coursesPageAllowed =
    isTenantPageEnabled(themeCtx?.config?.pageConfig, "courses") &&
    (themeCtx?.isFeatureEnabled("courses") ?? true)
  const tenantHost =
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  const tenantHostname =
    typeof window !== "undefined" ? window.location.hostname.toLowerCase() : ""
  const tenantBusinessName = (themeCtx?.config?.business_name || "")
    .toLowerCase()
    .trim()
  const isMoneyMapTenant =
    tenantHost.includes("money-map.e.anmka.com") ||
    tenantBusinessName.includes("money map")
  /** Host + branding — works on custom domain, www, and platform subdomain. */
  const isEmbryobloomTenant =
    isEmbryobloomAcademyHostname(tenantHostname) || isEmbryobloomAcademyConfig(themeCtx?.config)
  const isManaraInstituteTenant =
    tenantHost.includes("manara-institute.") || isManaraInstituteTenantConfig(themeCtx?.config)
  const goalsTargetsTenant = isGoalsTargetsTenant(
    tenantHost,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name,
  )
  const brochureEnabled = themeCtx?.isFeatureEnabled("brochure") ?? false
  const coursesBrochurePdfUrl = String((sc as any)?.courses_brochure_pdf_url || "").trim()
  const resolvedCoursesBrochurePdfUrl =
    toSameOriginUploadSrc(coursesBrochurePdfUrl) || coursesBrochurePdfUrl
  const brochureGateKey = "embryobloom_courses_brochure_gate_seen"
  const [showBrochureGate, setShowBrochureGate] = useState(false)

  useEffect(() => {
    if (!brochureEnabled || !isEmbryobloomTenant || !resolvedCoursesBrochurePdfUrl) return
    if (typeof window === "undefined") return
    const seen = window.sessionStorage.getItem(brochureGateKey) === "1"
    setShowBrochureGate(!seen)
  }, [brochureEnabled, isEmbryobloomTenant, resolvedCoursesBrochurePdfUrl])

  const dismissBrochureGate = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(brochureGateKey, "1")
    }
    setShowBrochureGate(false)
  }

  const coursesHeroStats = useMemo(
    () => (goalsTargetsTenant ? [] : isEmbryobloomTenant ? embryobloomHeroStats : heroStats),
    [isEmbryobloomTenant, goalsTargetsTenant]
  )

  const [search, setSearch] = useState("")
  const [category, setCategory] = useState<string>("all")
  const [sort, setSort] = useState<SortOption>("popular")
  const [statusFilter, setStatusFilter] = useState<PublicCourseStatus>("PUBLISHED")
  const [categories, setCategories] = useState<PlatformCategory[]>([])

  useEffect(() => {
    const cat = searchParams.get("category")
    setCategory(cat || "all")

    const status = (searchParams.get("status") || "").toLowerCase().trim()
    // Money Map nav links use ?status=upcoming; treat everything else as available courses.
    setStatusFilter(status === "upcoming" ? "UPCOMING" : "PUBLISHED")
  }, [searchParams])

  useEffect(() => {
    if (!tenantThemeReady) return
    if (!coursesPageAllowed) router.replace("/categories")
  }, [tenantThemeReady, coursesPageAllowed, router])

  useEffect(() => {
    api.request<PlatformCategory[]>("/settings/categories?service=platform").then((res) => {
      if (res.success && Array.isArray(res.data)) setCategories(res.data)
    }).catch(() => {})
  }, [])

  const categoryCollator = useMemo(
    () => new Intl.Collator(locale === "ar" ? "ar" : "en", { sensitivity: "base", numeric: true }),
    [locale]
  )

  const categoryOptions = useMemo(() => {
    const all = { slug: "all", name: locale === "ar" ? "جميع الفئات" : "All", nameEn: "All" }
    const flat: { slug: string; name: string; nameEn?: string }[] = []
    for (const c of categories) {
      flat.push({ slug: c.slug, name: c.name, nameEn: c.nameEn || c.name })
      if (c.children?.length) {
        for (const child of c.children) {
          flat.push({ slug: child.slug, name: `${c.name} › ${child.name}`, nameEn: child.nameEn || child.name })
        }
      }
    }
    const orderedFlat =
      isEmbryobloomTenant && flat.length > 0
        ? [...flat].sort((a, b) =>
            categoryCollator.compare(
              locale === "ar" ? a.name : (a.nameEn || a.name),
              locale === "ar" ? b.name : (b.nameEn || b.name)
            )
          )
        : flat
    return [all, ...orderedFlat]
  }, [categories, locale, isEmbryobloomTenant, categoryCollator])

  /** Display label for a course category slug (EmbryoBloom ascending sort). */
  const categoryLabelForSlug = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of categories) {
      map.set(c.slug, locale === "ar" ? c.name : (c.nameEn || c.name))
      if (c.children?.length) {
        for (const child of c.children) {
          map.set(
            child.slug,
            locale === "ar" ? `${c.name} › ${child.name}` : (child.nameEn || child.name)
          )
        }
      }
    }
    return (slug: string) => map.get(slug) || slug
  }, [categories, locale])

  const { data: apiCourses, loading } = useApi(
    () =>
      api.getCourses({
        search: search || undefined,
        category: category !== "all" ? category : undefined,
        sort,
        status: statusFilter,
      }),
    { deps: [search, category, sort, statusFilter] }
  )
  const { data: subscriptionStatus } = useApi(() => api.getMySubscriptionStatus(), { immediate: true })

  const toStringOrName = (val: unknown): string => {
    if (typeof val === "string") return val
    if (val && typeof val === "object" && "name" in val && typeof (val as { name?: unknown }).name === "string")
      return String((val as { name: string }).name)
    return ""
  }

  const getCategorySlug = (val: unknown): string => {
    if (typeof val === "string") return val
    if (val && typeof val === "object" && "slug" in val && typeof (val as { slug?: unknown }).slug === "string")
      return String((val as { slug: string }).slug)
    return toStringOrName(val) || ""
  }

  const coursesFromApi = useMemo(() => {
    if (apiCourses && Array.isArray(apiCourses) && apiCourses.length > 0) {
      return apiCourses.map((c: Record<string, unknown>) => {
        const instructorObj = c.instructor as { name?: string; avatar?: string } | undefined
        const durationMinutes = Number(c.duration ?? 0)
        const hoursFromDuration = durationMinutes > 0 ? Math.round(durationMinutes / 60) : 0
        return {
          id: String(c.id ?? c.slug ?? ""),
          thumbnail: (c.thumbnail as string) || "/course-1.png",
          titleAr: (c.titleAr as string) || (c.title as string) || "",
          titleEn: (c.titleEn as string) || (c.title as string) || "",
          instructorAr: toStringOrName(c.instructorAr) || (instructorObj?.name ?? "") || "",
          instructorEn: toStringOrName(c.instructorEn) || (instructorObj?.name ?? "") || "",
          instructorAvatar:
            toSameOriginUploadSrc(
              resolveImageUrl(
                (c.instructorAvatar as string) || (instructorObj?.avatar as string) || "",
                ""
              )
            ) || "/user-avatar.png",
          rating: Number(c.averageRating ?? c.rating ?? 4.5),
          students: Number(c.totalStudents ?? c.students ?? c.enrollmentCount ?? 0),
          price: Number((c.discountPrice ?? c.price) ?? 0),
          originalPrice: Number(c.originalPrice ?? c.price ?? 0),
          category: getCategorySlug(c.category) || (typeof c.category === "string" ? c.category : "programming"),
          level: (c.level as string) || "beginner",
          hours: Number(c.hours ?? 0) || hoursFromDuration,
          lessons: Number(c.lessonsCount ?? c.lessons ?? 0),
          sections: Number(c.chaptersCount ?? c.sections ?? 0),
          currency: ((c.currency as string) || "").trim() || undefined,
          updatedAt: (c.updatedAt as string) || "",
          language: (c.language as string) || "en",
          descriptionAr: (c.descriptionAr as string) || "",
          descriptionEn: (c.descriptionEn as string) || "",
          status: String(c.status ?? "PUBLISHED").toUpperCase() as PublicCourseStatus,
        }
      })
    }
    return null
  }, [apiCourses])

  const sourceCourses = coursesFromApi ?? []
  const hasGlobalAccess = Boolean((subscriptionStatus as any)?.hasGlobal)

  const filtered = useMemo(() => {
    let result = [...sourceCourses]

    // Defensive client-side status filtering to ensure `?status=upcoming`
    // only renders upcoming courses even if the API response is mixed.
    result = result.filter((c) => c.status === statusFilter)

    if (category !== "all") {
      result = result.filter((c) => c.category === category)
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(
        (c) =>
          c.titleAr.toLowerCase().includes(q) ||
          c.titleEn.toLowerCase().includes(q) ||
          c.instructorAr.toLowerCase().includes(q) ||
          c.instructorEn.toLowerCase().includes(q)
      )
    }

    const secondarySort = (a: (typeof result)[0], b: (typeof result)[0]): number => {
      switch (sort) {
        case "popular":
          return b.students - a.students
        case "newest":
          return (b.updatedAt || "").localeCompare(a.updatedAt || "")
        case "priceAsc":
          return a.price - b.price
        case "priceDesc":
          return b.price - a.price
        case "rating":
          return b.rating - a.rating
        default:
          return 0
      }
    }

    if (isEmbryobloomTenant) {
      result.sort((a, b) => {
        const byCat = categoryCollator.compare(
          categoryLabelForSlug(a.category),
          categoryLabelForSlug(b.category)
        )
        if (byCat !== 0) return byCat
        return secondarySort(a, b)
      })
    } else {
      result.sort(secondarySort)
    }

    return result
  }, [
    sourceCourses,
    statusFilter,
    category,
    search,
    sort,
    isEmbryobloomTenant,
    categoryCollator,
    categoryLabelForSlug,
  ])

  const textReveal = {
    hidden: { opacity: 0, y: 30 },
    visible: (i: number) => ({
      opacity: 1, y: 0,
      transition: { duration: 0.5, delay: i * 0.08, ease: [0.25, 0.46, 0.45, 0.94] },
    }),
  }

  const coursesPageHeroTitle = goalsTargetsTenant
    ? siteContentLocaleTextStrict(sc, locale, "courses_title", "courses_title_en")
    : siteContentLocaleTextStrict(sc, locale, "courses_page_hero_title", "courses_page_hero_title_en")
  const coursesPageHeroSubtitle = (() => {
    if (goalsTargetsTenant) {
      return siteContentLocaleTextStrict(sc, locale, "courses_subtitle", "courses_subtitle_en")
    }
    const raw = siteContentLocaleTextStrict(
      sc,
      locale,
      "courses_page_hero_subtitle",
      "courses_page_hero_subtitle_en"
    )
    if (isManaraInstituteTenant) {
      const looksOffTopic =
        !raw ||
        MANARA_OFF_TOPIC_RE.test(raw)
      if (looksOffTopic) {
        return MANARA_COURSES_HERO_SUBTITLE[locale === "ar" ? "ar" : "en"]
      }
    }
    return raw
  })()
  const isUpcomingOnly = statusFilter === "UPCOMING"
  const resolvedHeroTitle = isUpcomingOnly
    ? (locale === "ar" ? "الكورسات القادمة" : "Upcoming Courses")
    : coursesPageHeroTitle

  const gtCoursesTheme = goalsTargetsTenant || isMoneyMapTenant

  return (
    <div dir={dir} className={gtCoursesTheme ? "min-h-screen bg-[#0b1220]" : "min-h-screen bg-white"}>
      <Navbar />

      {/* Hero section */}
      <AnimatePresence>
        {showBrochureGate && (
          <motion.div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              className="w-full max-w-xl rounded-3xl border border-[#E2E8F0]/80 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-medex-red">
                    {locale === "ar" ? "بروشور الدورات" : "Courses Brochure"}
                  </p>
                  <h3 className="mt-1 text-2xl font-bold text-[#0F172A]">
                    {locale === "ar" ? "حمّل البروشور قبل تصفح الدورات" : "Download brochure before browsing courses"}
                  </h3>
                  <p className="mt-2 text-sm text-[#64748B]">
                    {locale === "ar"
                      ? "تعرّف على المسارات والمحتوى التدريبي ثم ابدأ الاستكشاف."
                      : "Review the learning tracks and program details, then start exploring."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissBrochureGate}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
                  aria-label={locale === "ar" ? "إغلاق" : "Close"}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={resolvedCoursesBrochurePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex h-11 items-center rounded-xl bg-medex-red px-5 text-sm font-semibold text-white hover:bg-medex-red-dark"
                >
                  <Download className="me-2 h-4 w-4" />
                  {locale === "ar" ? "تحميل البروشور" : "Download brochure"}
                </a>
                <button
                  type="button"
                  onClick={dismissBrochureGate}
                  className="inline-flex h-11 items-center rounded-xl border border-[#CBD5E1] px-5 text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                >
                  {locale === "ar" ? "تخطي والاستمرار" : "Skip and continue"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <section className="relative overflow-hidden pt-28 pb-24">
        <div className="pointer-events-none absolute inset-0">
          <div
            className={`absolute inset-0 ${
              gtCoursesTheme
                ? goalsTargetsTenant
                  ? "bg-gradient-to-b from-[#081827] via-[#102D44] to-[#081827]"
                  : "bg-gradient-to-b from-[#0b1220] via-[#111827] to-[#0b1220]"
                : "bg-gradient-to-b from-gray-50 via-white to-gray-50"
            }`}
          />
          <motion.div
              className={`absolute -top-32 start-[-8%] h-[500px] w-[500px] rounded-full blur-[120px] ${
                gtCoursesTheme ? "bg-cyan-400/15" : "bg-red-50/50"
              }`}
              style={{ willChange: "opacity" }}
              animate={{ opacity: [0.3, 0.5, 0.3] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `linear-gradient(rgba(235,45,60,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(235,45,60,0.5) 1px, transparent 1px)`,
              backgroundSize: "60px 60px",
            }}
          />
        </div>

        <motion.div className="container relative mx-auto px-4" initial="hidden" animate="visible">
          <div className="mx-auto max-w-3xl text-center">
            {resolvedHeroTitle ? (
            <motion.h1
              variants={textReveal}
              custom={1}
              className={`mb-5 text-4xl font-bold leading-[1.15] tracking-tight md:text-5xl lg:text-6xl font-display ${
                gtCoursesTheme ? "text-slate-100" : "text-medex-dark"
              }`}
            >
              {resolvedHeroTitle}
            </motion.h1>
            ) : null}
            {coursesPageHeroSubtitle ? (
              <motion.p
                variants={textReveal}
                custom={2}
                className={`mx-auto mb-10 max-w-xl text-lg leading-relaxed ${
                  gtCoursesTheme ? "text-slate-300" : "text-gray-500"
                }`}
              >
                {coursesPageHeroSubtitle}
              </motion.p>
            ) : (
              <motion.div variants={textReveal} custom={2} className="mb-10" />
            )}
            <motion.div
              variants={textReveal}
              custom={3}
              className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-3 sm:gap-4"
            >
              {coursesHeroStats.map((stat, i) => {
                const Icon = stat.icon
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 0.8 + i * 0.1, duration: 0.5, ease: "backOut" }}
                    whileHover={{ scale: 1.05, y: -2 }}
                    className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 backdrop-blur-sm ${
                      isMoneyMapTenant
                        ? "border border-slate-700 bg-slate-900/90 shadow-[0_6px_20px_rgba(2,6,23,0.35)]"
                        : "border border-gray-200 bg-white shadow-sm"
                    }`}
                  >
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${isMoneyMapTenant ? "bg-teal-500/15" : "bg-red-50"}`}>
                      <Icon className={`h-5 w-5 ${isMoneyMapTenant ? "text-teal-300" : "text-medex-red/70"}`} />
                    </div>
                    <div className="text-start">
                      <p className={`text-sm font-bold ${isMoneyMapTenant ? "text-slate-100" : "text-medex-dark"}`}>{stat.value}</p>
                      <p className={`text-xs ${isMoneyMapTenant ? "text-slate-400" : "text-gray-400"}`}>{t(`coursesPage.stats.${stat.statKey}`)}</p>
                    </div>
                  </motion.div>
                )
              })}
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* Search & filters */}
      <div className="container mx-auto px-4 -mt-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="rounded-[24px] bg-white border border-gray-200 shadow-sm p-6 mb-8"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("coursesPage.search")}
                className="h-14 rounded-2xl border-gray-200 bg-gray-50 ps-12 text-base text-medex-dark placeholder:text-gray-400 focus:border-medex-red/30 focus:ring-medex-red/10"
              />
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
                <SelectTrigger className="h-12 w-full sm:w-[200px] rounded-2xl border-gray-200 bg-white text-medex-dark">
                  <SelectValue placeholder={t("coursesPage.sort")} />
                </SelectTrigger>
                <SelectContent className="bg-white border-gray-200 text-medex-dark">
                  <SelectItem value="popular">{t("coursesPage.sortOptions.popular")}</SelectItem>
                  <SelectItem value="newest">{t("coursesPage.sortOptions.newest")}</SelectItem>
                  <SelectItem value="priceAsc">{t("coursesPage.sortOptions.priceAsc")}</SelectItem>
                  <SelectItem value="priceDesc">{t("coursesPage.sortOptions.priceDesc")}</SelectItem>
                  <SelectItem value="rating">{t("coursesPage.sortOptions.rating")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </motion.div>

        {/* Category pills - horizontal scroll on mobile */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mb-8 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0"
        >
          <div className="flex gap-2 min-w-max lg:flex-wrap lg:min-w-0">
            {categoryOptions.map((cat) => {
              const active = category === cat.slug
              const label = locale === "ar" ? cat.name : (cat.nameEn || cat.name)
              return (
                <motion.button
                  key={cat.slug}
                  onClick={() => setCategory(cat.slug)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`rounded-2xl px-6 py-3 text-sm font-bold transition-all whitespace-nowrap ${
                    active
                      ? "bg-medex-red text-white shadow-lg"
                      : "bg-white text-gray-500 border border-gray-200 hover:border-medex-red/30 hover:text-medex-red"
                  }`}
                >
                  {label}
                </motion.button>
              )
            })}
          </div>
        </motion.div>

        <div className="mb-6 text-sm text-gray-500">
          {t("coursesPage.showing")}{" "}
          <span className="font-bold text-medex-dark">{filtered.length}</span>{" "}
          {t("coursesPage.of")}{" "}
          <span className="font-bold text-medex-dark">{sourceCourses.length}</span>{" "}
          {t("coursesPage.results")}
        </div>

        <AnimatePresence mode="wait">
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-medex-red border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center justify-center py-24 rounded-3xl bg-gray-50 border border-gray-200"
            >
              <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-3xl bg-red-50">
                <Search className="h-10 w-10 text-medex-red/50" />
              </div>
              <p className="text-xl font-bold text-medex-dark">{t("coursesPage.noResults")}</p>
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
            >
              {filtered.map((course, i) => (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.06 }}
                >
                  <CourseCard
                    course={course}
                    hasGlobalAccess={hasGlobalAccess}
                    variant={isUpcomingOnly ? "upcoming" : "default"}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Footer />
    </div>
  )
}

export default function CoursesPage() {
  const themeCtx = useThemeConfigOptional()
  const [host, setHost] = useState("")
  useEffect(() => {
    if (typeof window !== "undefined") setHost(window.location.hostname)
  }, [])
  const mathapexTenant = isMathapexTenant(
    host,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const dnesatTenant = isDnesatTenantSkinActive(themeCtx?.config, host)

  if (dnesatTenant) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#ff5b5c] border-t-transparent" />
          </div>
        }
      >
        <DnesatCoursesPage />
      </Suspense>
    )
  }

  if (mathapexTenant) {
    return (
      <>
        <MarketingPageBuilderSection pageKey="courses" />
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
            </div>
          }
        >
          <MathapexCoursesPage />
        </Suspense>
      </>
    )
  }

  return (
    <>
      <MarketingPageBuilderSection pageKey="courses" />
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-2 border-medex-red border-t-transparent" /></div>}>
        <CoursesPageContent />
      </Suspense>
    </>
  )
}
