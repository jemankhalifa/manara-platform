"use client"

import { useState, useMemo, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Search, BookOpen, GraduationCap, Star, Users } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { Navbar } from "@/components/navbar/navbar"
import { MathapexSiteShell } from "@/components/mathapex/mathapex-site-shell"
import { Footer } from "@/components/footer/footer"
import { mathapexContainer } from "@/lib/mathapex-theme"
import { Input } from "@/components/ui/input"
import { MathapexCourseCard } from "@/components/mathapex/mathapex-course-card"
import {
  mapApiCourseToMathapexItem,
  type MathapexCourseItem,
} from "@/components/mathapex/mathapex-course-types"

type SortOption = "popular" | "newest" | "priceAsc" | "priceDesc" | "rating"

interface PlatformCategory {
  id: string
  name: string
  nameEn?: string
  slug: string
  children?: { id: string; name: string; nameEn?: string; slug: string }[]
}

const heroStats = [
  { value: "200+", statKey: "courses", icon: BookOpen },
  { value: "50+", statKey: "instructors", icon: GraduationCap },
  { value: "15K+", statKey: "students", icon: Users },
  { value: "4.8", statKey: "rating", icon: Star },
]

function mapApiCourse(c: Record<string, unknown>): MathapexCourseItem {
  return mapApiCourseToMathapexItem(c)
}

export function MathapexCoursesPage() {
  const { locale, dir, t } = useI18n()
  const searchParams = useSearchParams()
  const isAr = locale === "ar"

  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("all")
  const [sort] = useState<SortOption>("popular")
  const [categories, setCategories] = useState<PlatformCategory[]>([])

  useEffect(() => {
    const cat = searchParams.get("category")
    setCategory(cat || "all")
  }, [searchParams])

  useEffect(() => {
    api.request<PlatformCategory[]>("/settings/categories?service=platform").then((res) => {
      if (res.success && Array.isArray(res.data)) setCategories(res.data)
    }).catch(() => {})
  }, [])

  const categoryOptions = useMemo(() => {
    const all = { slug: "all", name: isAr ? "جميع الفئات" : "All categories", nameEn: "All categories" }
    const flat: { slug: string; name: string; nameEn?: string }[] = []
    for (const c of categories) {
      flat.push({ slug: c.slug, name: c.name, nameEn: c.nameEn || c.name })
      if (c.children?.length) {
        for (const child of c.children) {
          flat.push({ slug: child.slug, name: `${c.name} › ${child.name}`, nameEn: child.nameEn || child.name })
        }
      }
    }
    return [all, ...flat]
  }, [categories, isAr])

  const { data: apiCourses, loading } = useApi(
    () =>
      api.getCourses({
        search: search || undefined,
        category: category !== "all" ? category : undefined,
        sort,
        status: "PUBLISHED",
      }),
    { deps: [search, category, sort] }
  )

  const { data: subscriptionStatus } = useApi(() => api.getMySubscriptionStatus(), { immediate: true })
  const hasGlobalAccess = Boolean((subscriptionStatus as { hasGlobal?: boolean })?.hasGlobal)

  const courses = useMemo(() => {
    if (!apiCourses || !Array.isArray(apiCourses)) return []
    return apiCourses.map((c) => mapApiCourse(c as Record<string, unknown>))
  }, [apiCourses])

  const filtered = useMemo(() => {
    let result = [...courses]
    if (category !== "all") {
      result = result.filter((c) => {
        const raw = apiCourses?.find((x: { id?: string }) => String(x.id) === c.id) as { category?: unknown } | undefined
        const slug =
          typeof raw?.category === "string"
            ? raw.category
            : raw?.category && typeof raw.category === "object" && "slug" in raw.category
              ? String((raw.category as { slug: string }).slug)
              : ""
        return slug === category
      })
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(
        (c) => c.titleAr.toLowerCase().includes(q) || c.titleEn.toLowerCase().includes(q)
      )
    }
    return result
  }, [courses, category, search, apiCourses])

  return (
    <MathapexSiteShell>
      <Navbar />

      <section className="relative overflow-hidden pt-28 pb-16">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white via-neutral-50 to-white" />
        <div className={`${mathapexContainer} relative`}>
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="mb-10 text-4xl font-bold text-black md:text-5xl">
              {isAr ? "الدورات التعليمية" : "Courses"}
            </h1>
            <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-3 sm:gap-4">
              {heroStats.map((stat, i) => {
                const Icon = stat.icon
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.08 }}
                    className="flex items-center gap-2.5 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-sm"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                      <Icon className="h-5 w-5 text-medex-red" />
                    </div>
                    <div className="text-start">
                      <p className="text-sm font-bold text-black">{stat.value}</p>
                      <p className="text-xs text-neutral-500">{t(`coursesPage.stats.${stat.statKey}`)}</p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <div className={`${mathapexContainer} pb-16`}>
        <div className="mb-8">
          <div className="flex flex-wrap gap-2">
            {categoryOptions.map((cat) => {
              const active = category === cat.slug
              const label = isAr ? cat.name : cat.nameEn || cat.name
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCategory(cat.slug)}
                  className={`whitespace-nowrap rounded-2xl px-5 py-2.5 text-sm font-bold transition-all ${
                    active
                      ? "bg-medex-red text-white shadow-md shadow-red-500/20"
                      : "border border-neutral-200 bg-white text-neutral-600 hover:border-medex-red/30 hover:text-medex-red"
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mb-6 text-sm text-neutral-500">
          {t("coursesPage.showing")}{" "}
          <span className="font-bold text-black">{filtered.length}</span>{" "}
          {t("coursesPage.of")}{" "}
          <span className="font-bold text-black">{courses.length}</span>{" "}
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white py-24"
            >
              <Search className="mb-4 h-10 w-10 text-neutral-400" />
              <p className="text-xl font-bold text-black">{t("coursesPage.noResults")}</p>
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3"
            >
              {filtered.map((course) => (
                <MathapexCourseCard key={course.id} course={course} hasGlobalAccess={hasGlobalAccess} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Footer />
    </MathapexSiteShell>
  )
}
