"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { BookOpen, Loader2 } from "lucide-react"
import { api } from "@/hooks/use-api"
import { normalizeApiList, resolveImageUrl } from "@/lib/utils"
import { DNESAT_COLORS, DNESAT_COURSE_FILTERS } from "@/lib/dnesat"
import { DnesatShell } from "@/components/home/dnesat/dnesat-shell"

type CourseCard = {
  id: string
  slug?: string
  title: string
  description: string
  thumbnail: string
  categorySlug: string
  categoryName: string
}

function mapCourse(c: Record<string, unknown>): CourseCard {
  const cat = (c.category || c.Category || {}) as Record<string, unknown>
  const thumb = String(c.thumbnail || c.image || c.coverImage || "")
  return {
    id: String(c.id ?? ""),
    slug: String(c.slug ?? "") || undefined,
    title: String(c.titleEn || c.title || c.titleAr || "Course"),
    description: String(c.shortDescription || c.description || c.excerpt || "").replace(/<[^>]+>/g, "").slice(0, 140),
    thumbnail: resolveImageUrl(thumb) || "",
    categorySlug: String(cat.slug || c.categorySlug || "").toLowerCase(),
    categoryName: String(cat.nameEn || cat.name || c.categoryName || ""),
  }
}

export function DnesatCoursesPage() {
  const searchParams = useSearchParams()
  const initial = (searchParams?.get("category") || "").toLowerCase()
  const [category, setCategory] = useState(initial)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [courses, setCourses] = useState<CourseCard[]>([])

  useEffect(() => {
    setCategory((searchParams?.get("category") || "").toLowerCase())
  }, [searchParams])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError("")
      try {
        const res = await api.getCourses({
          status: "PUBLISHED",
          limit: 100,
          sort: "newest",
          ...(category ? { category } : {}),
        })
        if (!res.success) {
          if (!cancelled) setError(res.message || "Failed to load courses")
          return
        }
        const list = normalizeApiList<Record<string, unknown>>(res.data).map(mapCourse)
        if (!cancelled) setCourses(list)
      } catch {
        if (!cancelled) setError("Failed to load courses")
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [category])

  const filtered = useMemo(() => {
    if (!category) return courses
    return courses.filter((c) => {
      const blob = `${c.categorySlug} ${c.categoryName} ${c.title}`.toLowerCase()
      return blob.includes(category) || c.categorySlug === category
    })
  }, [courses, category])

  return (
    <DnesatShell>
      <main className="pt-24 pb-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em]" style={{ color: DNESAT_COLORS.accent }}>
            Courses
          </p>
          <h1 className="mb-3 text-3xl font-extrabold sm:text-4xl" style={{ color: DNESAT_COLORS.heading }}>
            Explore Our Courses
          </h1>
          <p className="mb-8 max-w-2xl" style={{ color: DNESAT_COLORS.body }}>
            Filter by SAT, EST, or ACT and start preparing with DNE SAT ACADEMY.
          </p>

          <div className="mb-8 flex flex-wrap gap-2">
            {DNESAT_COURSE_FILTERS.map((f) => {
              const active = (f.category || "") === category
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCategory(f.category)}
                  className="rounded-full px-4 py-2 text-sm font-bold transition-transform hover:scale-105"
                  style={{
                    backgroundColor: active ? DNESAT_COLORS.accent : DNESAT_COLORS.shade,
                    color: active ? "#fff" : DNESAT_COLORS.heading,
                  }}
                >
                  {f.label}
                </button>
              )
            })}
          </div>

          {loading && (
            <div className="flex min-h-[240px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" style={{ color: DNESAT_COLORS.primary }} />
            </div>
          )}

          {!loading && error && (
            <p className="rounded-xl border px-4 py-6 text-center text-sm" style={{ color: DNESAT_COLORS.accent, borderColor: DNESAT_COLORS.border }}>
              {error}
            </p>
          )}

          {!loading && !error && filtered.length === 0 && (
            <p className="rounded-xl px-4 py-10 text-center" style={{ backgroundColor: DNESAT_COLORS.shade, color: DNESAT_COLORS.body }}>
              No courses found in this category yet.
            </p>
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((course) => (
                <article
                  key={course.id}
                  className="overflow-hidden rounded-2xl border bg-white shadow-sm"
                  style={{ borderColor: DNESAT_COLORS.border }}
                >
                  <div className="relative aspect-[16/10] bg-[#edf5f8]">
                    {course.thumbnail ? (
                      <Image src={course.thumbnail} alt={course.title} fill className="object-cover" sizes="(max-width:768px) 100vw, 33vw" />
                    ) : (
                      <div className="flex h-full items-center justify-center" style={{ color: DNESAT_COLORS.primary }}>
                        <BookOpen className="h-10 w-10" />
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <h2 className="mb-2 line-clamp-2 text-lg font-extrabold" style={{ color: DNESAT_COLORS.heading }}>
                      {course.title}
                    </h2>
                    <p className="mb-4 line-clamp-3 text-sm" style={{ color: DNESAT_COLORS.body }}>
                      {course.description || "View course details and enroll."}
                    </p>
                    <Link
                      href={`/courses/${course.slug || course.id}`}
                      className="inline-flex rounded-full px-5 py-2.5 text-sm font-bold text-white transition-transform hover:scale-105"
                      style={{ backgroundColor: DNESAT_COLORS.accent }}
                    >
                      View Course
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
    </DnesatShell>
  )
}
