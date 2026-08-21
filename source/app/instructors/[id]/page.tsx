"use client"

import React, { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import {
  Star,
  Users,
  BookOpen,
  Award,
  Globe,
  MapPin,
  Calendar,
  CheckCircle,
  ExternalLink,
  GraduationCap,
  Loader2,
  Play,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n"
import { api } from "@/hooks/use-api"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isMoneyMapTenantConfig, isMoneyMapTenantHost } from "@/lib/is-money-map-tenant"
import { cn, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

interface InstructorCourse {
  id: string
  title: string
  titleAr?: string
  slug: string
  thumbnail?: string
  price: number
  discountPrice?: number
  currency?: string
  level?: string
  category?: string
  totalStudents: number
  averageRating: number
  totalReviews: number
  chaptersCount: number
  enrollmentsCount: number
}

interface Instructor {
  id: string
  name: string
  avatar?: string
  bio?: string
  role: string
  city?: string
  country?: string
  createdAt: string
  specialty?: string
  website?: string
  twitter?: string
  totalStudents: number
  totalCourses: number
  averageRating: number
  verified: boolean
  courses: InstructorCourse[]
}

const fadeUp = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }

function PageShell({
  children,
  isDarkShell,
}: {
  children: React.ReactNode
  isDarkShell: boolean
}) {
  return (
    <div
      className={cn(
        "min-h-screen",
        isDarkShell ? "bg-[#0b1220]" : "bg-[var(--color-body-bg)] bg-[#F8FAFC]"
      )}
    >
      {children}
    </div>
  )
}

export default function InstructorProfilePage() {
  const params = useParams()
  const router = useRouter()
  const { locale } = useI18n()
  const { formatCurrency } = usePlatformCurrency()
  const themeCtx = useThemeConfigOptional()
  const isAr = locale === "ar"
  const dir = isAr ? "rtl" : "ltr"
  const [instructor, setInstructor] = useState<Instructor | null>(null)
  const [loading, setLoading] = useState(true)
  const [instructorsEnabled, setInstructorsEnabled] = useState(true)

  const tenantHost =
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  const isMoneyMapTenant =
    isMoneyMapTenantConfig(themeCtx?.config) || isMoneyMapTenantHost(tenantHost)

  const titleClass = isMoneyMapTenant ? "text-slate-100" : "text-[#1d2856]"
  const subtitleClass = isMoneyMapTenant ? "text-slate-300" : "text-[#64748B]"
  const mutedClass = isMoneyMapTenant ? "text-slate-400" : "text-[#94A3B8]"
  const cardClass = isMoneyMapTenant
    ? "rounded-2xl border border-slate-700 bg-[#111827]"
    : "rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"
  const statCardClass = isMoneyMapTenant
    ? "rounded-2xl border border-slate-700 bg-[#111827] p-5 text-center hover:border-teal-400/30 transition-colors"
    : "rounded-2xl border border-[#E2E8F0] bg-white p-5 text-center shadow-sm hover:border-primary/25 transition-colors"
  const courseCardClass = isMoneyMapTenant
    ? "group rounded-2xl border border-slate-700 bg-[#111827] overflow-hidden hover:border-teal-400/40 hover:-translate-y-1 transition-all duration-300"
    : "group rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm hover:border-primary/30 hover:shadow-md hover:-translate-y-1 transition-all duration-300"

  useEffect(() => {
    api.getInstructorsStatus().then((r) => {
      if (r.success && r.data) setInstructorsEnabled(r.data.enabled === true)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!instructorsEnabled) router.replace("/")
  }, [instructorsEnabled, router])

  useEffect(() => {
    if (!params.id) return
    setLoading(true)
    api
      .request(`/courses/instructors/${params.id}`)
      .then((res) => {
        if (res.success && res.data) setInstructor(res.data as Instructor)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [params.id])

  if (loading) {
    return (
      <>
        <Navbar />
        <PageShell isDarkShell={isMoneyMapTenant}>
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className={cn("h-10 w-10 animate-spin", isMoneyMapTenant ? "text-teal-400" : "text-primary")} />
              <p className={cn("text-sm", subtitleClass)}>
                {isAr ? "جاري التحميل..." : "Loading..."}
              </p>
            </div>
          </div>
        </PageShell>
      </>
    )
  }

  if (!instructor) {
    return (
      <>
        <Navbar />
        <PageShell isDarkShell={isMoneyMapTenant}>
          <div className="flex min-h-[60vh] items-center justify-center px-4">
            <div className={cn("text-center max-w-md p-8", cardClass)}>
              <GraduationCap className={cn("mx-auto mb-4 h-16 w-16", mutedClass)} />
              <h1 className={cn("text-xl font-bold", titleClass)}>
                {isAr ? "المدرب غير موجود" : "Instructor not found"}
              </h1>
              <Link href="/courses">
                <Button className="mt-4 rounded-xl">{isAr ? "تصفح الدورات" : "Browse Courses"}</Button>
              </Link>
            </div>
          </div>
        </PageShell>
        <Footer />
      </>
    )
  }

  const joinDate = new Date(instructor.createdAt)
  const joinYear = joinDate.getFullYear()
  const joinMonth = joinDate.toLocaleString(isAr ? "ar" : "en", { month: "long" })
  const avatarUrl =
    toSameOriginUploadSrc(resolveImageUrl(instructor.avatar, "")) || "/user-avatar.png"

  const stats = [
    { icon: BookOpen, value: instructor.totalCourses, label: isAr ? "دورة" : "Courses" },
    {
      icon: Users,
      value: (instructor.totalStudents ?? 0).toLocaleString(isAr ? "ar-EG" : "en-US"),
      label: isAr ? "طالب" : "Students",
    },
    {
      icon: Star,
      value: instructor.averageRating > 0 ? instructor.averageRating.toFixed(1) : "—",
      label: isAr ? "التقييم" : "Rating",
    },
    { icon: Award, value: instructor.courses.length, label: isAr ? "دورة منشورة" : "Published" },
  ]

  return (
    <>
      <Navbar />
      <PageShell isDarkShell={isMoneyMapTenant}>
        {/* Hero */}
        <section className="relative overflow-hidden pt-28 pb-16">
          <div
            className={cn(
              "absolute inset-0",
              isMoneyMapTenant
                ? "bg-gradient-to-b from-[#0f172a] via-[#111827] to-transparent"
                : "bg-gradient-to-b from-primary/5 to-transparent"
            )}
          />
          <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col items-center text-center"
            >
              <div className="relative mb-6">
                <div
                  className={cn(
                    "relative h-32 w-32 overflow-hidden rounded-3xl sm:h-40 sm:w-40",
                    isMoneyMapTenant ? "ring-4 ring-slate-600" : "ring-4 ring-primary/15"
                  )}
                >
                  <Image
                    src={avatarUrl}
                    alt={instructor.name}
                    fill
                    className="object-cover"
                    sizes="160px"
                  />
                </div>
                {instructor.verified && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring", stiffness: 400 }}
                    className="absolute -bottom-2 -end-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg"
                  >
                    <CheckCircle className="h-5 w-5" />
                  </motion.div>
                )}
              </div>

              <div className="mb-2 flex flex-wrap items-center justify-center gap-3">
                <h1 className={cn("text-3xl font-extrabold tracking-tight sm:text-4xl", titleClass)}>
                  {instructor.name}
                </h1>
                {instructor.verified && (
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-xs",
                      isMoneyMapTenant
                        ? "border-slate-600 bg-slate-800 text-slate-200"
                        : "border-primary/20 bg-primary/10 text-primary"
                    )}
                  >
                    {isAr ? "موثق" : "Verified"}
                  </Badge>
                )}
              </div>

              {instructor.specialty && (
                <p className={cn("mb-4 text-lg font-medium", subtitleClass)}>{instructor.specialty}</p>
              )}

              <div
                className={cn(
                  "mb-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm",
                  mutedClass
                )}
              >
                {(instructor.city || instructor.country) && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 shrink-0 opacity-70" />
                    {[instructor.city, instructor.country].filter(Boolean).join(", ")}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 shrink-0 opacity-70" />
                  {isAr ? `انضم في ${joinMonth} ${joinYear}` : `Joined ${joinMonth} ${joinYear}`}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 shrink-0 opacity-70" />
                  {instructor.role === "TEACHER"
                    ? isAr
                      ? "معلم"
                      : "Teacher"
                    : isAr
                      ? "مدرب"
                      : "Instructor"}
                </span>
              </div>

              {instructor.bio && (
                <p
                  className={cn(
                    "mb-6 max-w-2xl text-sm leading-relaxed",
                    subtitleClass
                  )}
                >
                  {instructor.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                {instructor.website && (
                  <a href={instructor.website} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" className="gap-1.5 rounded-xl">
                      <Globe className="h-4 w-4" />
                      {isAr ? "الموقع" : "Website"}
                    </Button>
                  </a>
                )}
                {instructor.twitter && (
                  <a
                    href={`https://twitter.com/${instructor.twitter}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" size="sm" className="gap-1.5 rounded-xl">
                      <ExternalLink className="h-4 w-4" />@{instructor.twitter}
                    </Button>
                  </a>
                )}
              </div>
            </motion.div>

            <motion.div
              variants={stagger}
              initial="hidden"
              animate="show"
              className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4"
            >
              {stats.map((stat, i) => (
                <motion.div key={i} variants={fadeUp} whileHover={{ y: -4 }} className={statCardClass}>
                  <div
                    className={cn(
                      "mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl",
                      isMoneyMapTenant ? "bg-slate-800 text-teal-300" : "bg-primary/10 text-primary"
                    )}
                  >
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <p className={cn("text-2xl font-extrabold", titleClass)}>{stat.value}</p>
                  <p className={cn("mt-0.5 text-xs font-medium", mutedClass)}>{stat.label}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Courses */}
        <div className="container mx-auto px-4 pb-24 sm:px-6 lg:px-8 sm:pb-14">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div className="mb-8 flex items-center gap-3">
              <div
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl",
                  isMoneyMapTenant ? "bg-slate-800 text-teal-300" : "bg-primary/10 text-primary"
                )}
              >
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h2 className={cn("text-xl font-extrabold", titleClass)}>
                  {isAr ? `دورات ${instructor.name}` : `${instructor.name}'s Courses`}
                </h2>
                <p className={cn("text-xs", mutedClass)}>
                  {instructor.courses.length}{" "}
                  {isAr ? "دورات متاحة" : "courses available"}
                </p>
              </div>
            </div>

            {instructor.courses.length === 0 ? (
              <div className={cn("py-20 text-center", cardClass)}>
                <BookOpen className={cn("mx-auto mb-3 h-14 w-14", mutedClass)} />
                <p className={cn("text-sm", subtitleClass)}>
                  {isAr ? "لا توجد دورات منشورة حالياً" : "No published courses yet"}
                </p>
              </div>
            ) : (
              <motion.div
                variants={stagger}
                initial="hidden"
                animate="show"
                className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {instructor.courses.map((course) => {
                  const title = isAr && course.titleAr ? course.titleAr : course.title
                  const thumbUrl =
                    toSameOriginUploadSrc(resolveImageUrl(course.thumbnail || "", "")) ||
                    "/course-1.png"
                  const hasDiscount =
                    course.discountPrice != null && course.discountPrice < course.price
                  return (
                    <motion.div key={course.id} variants={fadeUp}>
                      <Link href={`/courses/${course.slug || course.id}`}>
                        <article className={courseCardClass}>
                          <div
                            className={cn(
                              "relative aspect-video overflow-hidden",
                              isMoneyMapTenant ? "bg-slate-900" : "bg-[#F1F5F9]"
                            )}
                          >
                            <Image
                              src={thumbUrl}
                              alt={title}
                              fill
                              className="object-cover transition duration-500 group-hover:scale-105"
                              sizes="(max-width: 640px) 100vw, 33vw"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/30">
                              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white opacity-0 shadow-lg transition group-hover:opacity-100">
                                <Play className="ms-0.5 h-5 w-5 text-primary" fill="currentColor" />
                              </div>
                            </div>
                            {course.level && (
                              <div className="absolute start-3 top-3">
                                <span
                                  className={cn(
                                    "rounded-lg px-2.5 py-1 text-[10px] font-bold backdrop-blur-sm",
                                    isMoneyMapTenant
                                      ? "bg-slate-900/80 text-slate-100"
                                      : "bg-white/90 text-[#0F172A]"
                                  )}
                                >
                                  {course.level === "beginner"
                                    ? isAr
                                      ? "مبتدئ"
                                      : "Beginner"
                                    : course.level === "intermediate"
                                      ? isAr
                                        ? "متوسط"
                                        : "Intermediate"
                                      : course.level === "advanced"
                                        ? isAr
                                          ? "متقدم"
                                          : "Advanced"
                                        : course.level}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="p-5">
                            {course.category && (
                              <span
                                className={cn(
                                  "rounded-md px-2.5 py-0.5 text-[10px] font-semibold",
                                  isMoneyMapTenant
                                    ? "bg-slate-800 text-slate-300"
                                    : "bg-primary/10 text-primary"
                                )}
                              >
                                {course.category}
                              </span>
                            )}
                            <h3
                              className={cn(
                                "mt-2.5 mb-3 line-clamp-2 text-sm font-bold leading-snug group-hover:text-primary",
                                titleClass
                              )}
                            >
                              {title}
                            </h3>
                            <div className={cn("mb-4 flex items-center gap-4 text-xs", mutedClass)}>
                              <span className="inline-flex items-center gap-1">
                                <Users className="h-3.5 w-3.5" />{" "}
                                {course.totalStudents ?? course.enrollmentsCount ?? 0}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <BookOpen className="h-3.5 w-3.5" /> {course.chaptersCount ?? 0}{" "}
                                {isAr ? "فصل" : "ch."}
                              </span>
                              {course.averageRating > 0 && (
                                <span className="inline-flex items-center gap-1 text-amber-500">
                                  <Star className="h-3.5 w-3.5 fill-amber-400" />{" "}
                                  {course.averageRating.toFixed(1)}
                                </span>
                              )}
                            </div>
                            <div
                              className={cn(
                                "flex items-center justify-between border-t pt-3.5",
                                isMoneyMapTenant ? "border-slate-700" : "border-[#E2E8F0]"
                              )}
                            >
                              <div className="flex items-center gap-2">
                                <span className={cn("text-lg font-extrabold", titleClass)}>
                                  {(hasDiscount ? course.discountPrice! : course.price) === 0
                                    ? isAr
                                      ? "مجاني"
                                      : "Free"
                                    : formatCurrency(
                                        hasDiscount ? course.discountPrice! : course.price
                                      )}
                                </span>
                                {hasDiscount && (
                                  <span className={cn("text-xs line-through", mutedClass)}>
                                    {formatCurrency(course.price)}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-semibold text-primary transition group-hover:translate-x-0.5">
                                {isAr ? "عرض الدورة ←" : "View →"}
                              </span>
                            </div>
                          </div>
                        </article>
                      </Link>
                    </motion.div>
                  )
                })}
              </motion.div>
            )}
          </motion.div>
        </div>
      </PageShell>
      <Footer />
    </>
  )
}
