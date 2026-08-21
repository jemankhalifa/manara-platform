"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { BookOpen, Users, Star, Sparkles, GraduationCap, School } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { resolveImageUrl, cn, toSameOriginUploadSrc } from "@/lib/utils"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { MarketingPageBuilderSection } from "@/components/page-builder/marketing-page-builder-section"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { useTenantRouteGuard } from "@/lib/use-tenant-route-guard"
import { isMoneyMapTenantConfig, isMoneyMapTenantHost } from "@/lib/is-money-map-tenant"
import { isEmbryobloomAcademyConfig, isEmbryobloomAcademyHostname } from "@/lib/is-embryobloom-academy-tenant"
import {
  isManaraInstituteTenantConfig,
  MANARA_INSTRUCTORS_LISTING_SUBTITLE,
} from "@/lib/is-manara-institute-tenant"
import { InstructorExpertCard } from "@/components/instructors/instructor-expert-card"
import { ManaraInstructorApplicationForm } from "@/components/instructors/manara-instructor-application-form"
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNavButtons,
} from "@/components/ui/carousel"

type RoleFilter = "all" | "INSTRUCTOR" | "TEACHER"

type PublicTrainer = {
  id: string
  title: string
  titleAr?: string
  content?: string
  contentAr?: string
  slug?: string
  image?: string
  category?: string
  author?: string
}

export default function InstructorsPage() {
  const { locale, dir } = useI18n()
  const router = useRouter()
  const { ready: themeReady, allowed: instructorsPageAllowed } = useTenantRouteGuard("instructors", "instructors")
  const themeCtx = useThemeConfigOptional()
  const [embryobloomHost, setEmbryobloomHost] = useState(() =>
    typeof window !== "undefined" ? isEmbryobloomAcademyHostname(window.location.hostname) : false
  )
  const isEmbryobloomTenant = embryobloomHost || isEmbryobloomAcademyConfig(themeCtx?.config)
  const [publicTrainers, setPublicTrainers] = useState<PublicTrainer[]>([])
  const [publicTrainersLoading, setPublicTrainersLoading] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    setEmbryobloomHost(isEmbryobloomAcademyHostname(window.location.hostname))
  }, [])

  useEffect(() => {
    if (!isEmbryobloomTenant) {
      setPublicTrainers([])
      setPublicTrainersLoading(false)
      return
    }
    let cancelled = false
    setPublicTrainersLoading(true)
    api
      .getPublicTrainers()
      .then((res: { data?: unknown } | unknown[]) => {
        if (cancelled) return
        const r = res as { data?: unknown }
        const list = Array.isArray(r?.data) ? r.data : Array.isArray(res) ? res : []
        setPublicTrainers((list as PublicTrainer[]).filter((t) => t?.slug))
      })
      .catch(() => {
        if (!cancelled) setPublicTrainers([])
      })
      .finally(() => {
        if (!cancelled) setPublicTrainersLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isEmbryobloomTenant])

  const tenantHost =
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  const isMoneyMapTenant =
    isMoneyMapTenantConfig(themeCtx?.config) || isMoneyMapTenantHost(tenantHost)
  const isManaraInstituteTenant =
    tenantHost.includes("manara-institute.") || isManaraInstituteTenantConfig(themeCtx?.config)
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all")
  const [instructorsEnabled, setInstructorsEnabled] = useState(true)
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()

  useEffect(() => {
    api.getInstructorsStatus().then((r) => {
      if (r.success && r.data) setInstructorsEnabled(r.data.enabled === true)
    }).catch(() => {})
    const onToggle = () => api.getInstructorsStatus().then((r) => r.success && r.data && setInstructorsEnabled(r.data.enabled === true))
    window.addEventListener("instructors-toggle", onToggle)
    return () => window.removeEventListener("instructors-toggle", onToggle)
  }, [])

  useEffect(() => {
    if (themeReady && !instructorsPageAllowed) router.replace("/")
  }, [themeReady, instructorsPageAllowed, router])

  useEffect(() => {
    if (!instructorsEnabled) router.replace("/")
  }, [instructorsEnabled, router])

  const { data: apiInstructors, loading } = useApi(
    () =>
      isEmbryobloomTenant
        ? Promise.resolve({ success: true, data: [] })
        : api.listInstructors({ role: roleFilter === "all" ? undefined : roleFilter, limit: 100 }),
    { deps: [roleFilter, isEmbryobloomTenant] }
  )

  if ((themeReady && !instructorsPageAllowed) || !instructorsEnabled) return null

  const instructors = (() => {
    if (!apiInstructors || !Array.isArray(apiInstructors)) return []
    return apiInstructors.map((i: Record<string, unknown>) => ({
      id: String(i.id ?? ""),
      nameAr: (i.nameAr as string) || (i.name as string) || "",
      nameEn: (i.nameEn as string) || (i.name as string) || "",
      titleAr: (i.titleAr as string) || (i.title as string) || "",
      titleEn: (i.titleEn as string) || (i.title as string) || "",
      avatar: (i.avatar as string) || "/user-avatar.png",
      role: (i.role as string) || "INSTRUCTOR",
      courses: Number(i.courses ?? 0),
      students: Number(i.students ?? 0),
      rating: Number(i.rating ?? 4.5),
      bio: typeof i.bio === "string" ? String(i.bio).trim() : "",
    }))
  })()

  const listLoading = isEmbryobloomTenant ? publicTrainersLoading : loading
  const featuredPublicTrainer =
    isEmbryobloomTenant && publicTrainers.length > 0 ? publicTrainers[0] : null
  const publicTrainersGrid = featuredPublicTrainer ? publicTrainers.slice(1) : publicTrainers

  const roleFilters: { value: RoleFilter; labelAr: string; labelEn: string }[] = [
    { value: "all", labelAr: "الكل", labelEn: "All" },
    { value: "INSTRUCTOR", labelAr: "مدربون", labelEn: "Instructors" },
  ]

  return (
    <div dir={dir} className={isMoneyMapTenant ? "min-h-screen bg-[#0b1220]" : "min-h-screen bg-[#F8FAFC]"}>
      <Navbar />
      <MarketingPageBuilderSection pageKey="instructors" />

      <section className="relative overflow-hidden pt-28 pb-16">
        <div
          className={`absolute inset-0 ${
            isMoneyMapTenant
              ? "bg-gradient-to-b from-[#0f172a] via-[#111827] to-transparent"
              : "bg-gradient-to-b from-[#1d2856]/5 to-transparent"
          }`}
        />
        <div className="container relative mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div
              className={`mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
                isMoneyMapTenant
                  ? "border border-teal-400/30 bg-teal-500/10 text-teal-300"
                  : "border border-primary/20 bg-white/90 text-primary"
              }`}
            >
              <Sparkles className="h-4 w-4" />
              {locale === "ar" ? "المدربون" : "Instructors"}
            </div>
            <h1 className={`mb-4 text-4xl font-extrabold ${isMoneyMapTenant ? "text-slate-100" : "text-[#1d2856]"}`}>
              {isEmbryobloomTenant
                ? locale === "ar"
                  ? "تعرف على خبرائنا"
                  : "Meet Our Experts"
                : isManaraInstituteTenant
                  ? locale === "ar"
                    ? "تعرف على خبرائنا"
                    : "Meet Our Experts"
                  : locale === "ar"
                    ? "المدربون الذين يصنعون الفارق"
                    : "Trainers Who Make the Difference"}
            </h1>
            <p className={`mx-auto max-w-xl text-lg ${isMoneyMapTenant ? "text-slate-300" : "text-[#64748B]"}`}>
              {isEmbryobloomTenant
                ? locale === "ar"
                  ? "نفس الفريق الأكاديمي والسريري المعروض في صفحة من نحن."
                  : "The same clinical faculty featured on our About page."
                : isManaraInstituteTenant
                  ? MANARA_INSTRUCTORS_LISTING_SUBTITLE[locale === "ar" ? "ar" : "en"]
                  : locale === "ar"
                    ? "فريق من الخبراء والأكاديميين بخبرات عملية تساعدك على تحقيق تقدم حقيقي."
                    : "A team of experts and academics with practical experience to help you achieve real progress."}
            </p>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 pb-24">
        {!isEmbryobloomTenant && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-8 flex flex-wrap gap-2"
        >
          {roleFilters.map((f) => {
            const active = roleFilter === f.value
            return (
              <motion.button
                key={f.value}
                onClick={() => setRoleFilter(f.value)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`rounded-2xl px-6 py-3 text-sm font-bold transition-all ${
                  active
                    ? isMoneyMapTenant
                      ? "bg-slate-900 text-slate-100 border border-slate-700 shadow-lg"
                      : "bg-[#1d2856] text-white shadow-lg"
                    : isMoneyMapTenant
                      ? "bg-[#111827] text-slate-300 border border-slate-700 hover:border-teal-400/40 hover:text-teal-300"
                      : "bg-white text-[#64748B] border border-[#E2E8F0] hover:border-[#1d2856]/35 hover:text-[#1d2856]"
                }`}
              >
                {locale === "ar" ? f.labelAr : f.labelEn}
              </motion.button>
            )
          })}
        </motion.div>
        )}

        <AnimatePresence mode="wait">
          {listLoading ? (
            <div key="loading" className="flex justify-center py-16">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#1d2856] border-t-transparent" />
            </div>
          ) : isEmbryobloomTenant ? (
            publicTrainers.length === 0 ? (
              <motion.div
                key="empty-eb"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`flex flex-col items-center justify-center py-24 rounded-3xl ${
                  isMoneyMapTenant ? "bg-[#111827] border border-slate-700" : "bg-white border border-[#E2E8F0]"
                }`}
              >
                <GraduationCap className="h-16 w-16 text-[#94A3B8] mb-4" />
                <p className={`text-xl font-bold ${isMoneyMapTenant ? "text-slate-100" : "text-[#0F172A]"}`}>
                  {locale === "ar" ? "لا يوجد مدربون معروضون حالياً" : "No trainers listed yet"}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="emb-public-trainers"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mx-auto max-w-6xl"
              >
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
                  {featuredPublicTrainer && (
                    <motion.article
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45 }}
                      className="overflow-hidden rounded-3xl border border-[#E2E8F0]/70 bg-white shadow-md ring-1 ring-black/[0.03] sm:col-span-2 xl:col-span-4"
                    >
                      <div className="grid grid-cols-1 gap-0 lg:min-h-[min(28rem,50vw)] lg:grid-cols-2">
                        <div className="flex flex-col justify-center p-7 sm:p-10 lg:order-1">
                          <h3 className="mb-3 font-display text-2xl font-bold text-medex-dark sm:text-3xl lg:text-4xl">
                            {locale === "ar"
                              ? featuredPublicTrainer.titleAr || featuredPublicTrainer.title
                              : featuredPublicTrainer.title}
                          </h3>
                          <p className="mb-6 whitespace-pre-line text-base leading-relaxed text-[#475569]">
                            {locale === "ar"
                              ? featuredPublicTrainer.category || featuredPublicTrainer.author || "مدرب"
                              : featuredPublicTrainer.category || featuredPublicTrainer.author || "Trainer"}
                          </p>
                          {featuredPublicTrainer.slug && (
                            <Link
                              href={`/about/trainers/${featuredPublicTrainer.slug}`}
                              className="mt-2 inline-flex text-sm font-semibold text-medex-red transition-colors hover:text-red-700"
                            >
                              {locale === "ar" ? "عرض الملف الشخصي الكامل" : "View Full Profile"}
                            </Link>
                          )}
                        </div>
                        <div className="relative aspect-[4/5] min-h-[14rem] w-full bg-[#F8FAFC] sm:aspect-[16/10] lg:order-2 lg:aspect-auto lg:min-h-full">
                          <Image
                            src={
                              toSameOriginUploadSrc(featuredPublicTrainer.image || "") ||
                              featuredPublicTrainer.image ||
                              "/placeholder.png"
                            }
                            alt={
                              locale === "ar"
                                ? featuredPublicTrainer.titleAr || featuredPublicTrainer.title
                                : featuredPublicTrainer.title
                            }
                            fill
                            sizes="(max-width: 1024px) 100vw, 50vw"
                            className="object-contain object-center"
                            priority
                          />
                        </div>
                      </div>
                    </motion.article>
                  )}
                  {featuredPublicTrainer && (
                    <div className="-mt-2 mb-2 text-center sm:col-span-2 xl:col-span-4">
                      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-medex-red/85">
                        {locale === "ar" ? "تعرّف على فريقنا" : "Meet our team"}
                      </p>
                    </div>
                  )}
                  {publicTrainersGrid.map((trainer, i) => (
                    <motion.article
                      key={trainer.id}
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: i * 0.06 }}
                      className="overflow-hidden rounded-2xl border border-[#E2E8F0]/70 bg-white shadow-sm transition-all hover:border-medex-red/25 hover:shadow-md"
                    >
                      <div className="relative aspect-[4/5] w-full bg-[#F8FAFC]">
                        <Image
                          src={toSameOriginUploadSrc(trainer.image || "") || trainer.image || "/placeholder.png"}
                          alt={locale === "ar" ? trainer.titleAr || trainer.title : trainer.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-contain object-center"
                        />
                      </div>
                      <div className="p-5">
                        <h3 className="mb-2 text-lg font-bold text-medex-dark">
                          {locale === "ar" ? trainer.titleAr || trainer.title : trainer.title}
                        </h3>
                        <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-[#475569]">
                          {locale === "ar"
                            ? trainer.category || trainer.author || "مدرب"
                            : trainer.category || trainer.author || "Trainer"}
                        </p>
                        {trainer.slug ? (
                          <Link
                            href={`/about/trainers/${trainer.slug}`}
                            className="inline-flex text-sm font-semibold text-medex-red transition-colors hover:text-red-700"
                          >
                            {locale === "ar" ? "عرض الملف الشخصي" : "View Profile"}
                          </Link>
                        ) : null}
                      </div>
                    </motion.article>
                  ))}
                </div>
              </motion.div>
            )
          ) : instructors.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`flex flex-col items-center justify-center py-24 rounded-3xl ${
                isMoneyMapTenant ? "bg-[#111827] border border-slate-700" : "bg-white border border-[#E2E8F0]"
              }`}
            >
              <GraduationCap className="h-16 w-16 text-[#94A3B8] mb-4" />
              <p className={`text-xl font-bold ${isMoneyMapTenant ? "text-slate-100" : "text-[#0F172A]"}`}>
                {locale === "ar" ? "لا يوجد مدربون" : "No instructors found"}
              </p>
            </motion.div>
          ) : isMoneyMapTenant ? (
            <motion.div
              key="mm-instructors-carousel"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mx-auto max-w-6xl"
            >
              <div className="relative">
                {instructors.length > 1 && (
                  <CarouselNavButtons
                    carouselApi={carouselApi}
                    isRtl={locale === "ar"}
                    className="absolute end-0 top-0 z-10 hidden items-center gap-2 sm:flex"
                  />
                )}
                {instructors.length > 1 && (
                  <CarouselNavButtons
                    carouselApi={carouselApi}
                    isRtl={locale === "ar"}
                    className="mb-6 flex justify-center gap-2 sm:hidden"
                  />
                )}
                <Carousel
                  key={roleFilter}
                  setApi={setCarouselApi}
                  opts={{
                    align: instructors.length > 1 ? "center" : "start",
                    loop: instructors.length > 1,
                    direction: locale === "ar" ? "rtl" : "ltr",
                  }}
                  className={cn("w-full", instructors.length > 1 && "sm:pt-12")}
                >
                  <CarouselContent
                    className={instructors.length > 1 ? "-ml-0 -ms-4" : "-ml-0"}
                  >
                    {instructors.map((instructor, i) => {
                      const name = locale === "ar" ? instructor.nameAr : instructor.nameEn
                      const title = locale === "ar" ? instructor.titleAr : instructor.titleEn
                      return (
                        <CarouselItem
                          key={instructor.id}
                          className={cn(
                            instructors.length > 1
                              ? "basis-[88%] pl-0 ps-4 sm:basis-[72%] md:basis-1/2 lg:basis-1/3"
                              : "basis-full pl-0 ps-0 pe-0"
                          )}
                        >
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                          >
                            <InstructorExpertCard
                              variant="standalone"
                              className="w-1/2 mx-auto"
                              posterClassName="aspect-[8/7]"
                              instructorName={name}
                              tagline={
                                instructor.role === "TEACHER"
                                  ? locale === "ar"
                                    ? "معلّم"
                                    : "Teacher"
                                  : locale === "ar"
                                    ? "مدرب"
                                    : "Instructor"
                              }
                              bio={instructor.bio?.trim() || title?.trim() || undefined}
                              photoUrl={resolveImageUrl(instructor.avatar, "/user-avatar.png")}
                              href={`/instructors/${instructor.id}`}
                              dir={dir}
                              stats={{
                                rating: instructor.rating,
                                students: instructor.students,
                                courses: instructor.courses,
                              }}
                            />
                          </motion.div>
                        </CarouselItem>
                      )
                    })}
                  </CarouselContent>
                </Carousel>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {instructors.map((instructor, i) => {
                const name = locale === "ar" ? instructor.nameAr : instructor.nameEn
                const title = locale === "ar" ? instructor.titleAr : instructor.titleEn
                return (
                  <motion.div
                    key={instructor.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Link href={`/instructors/${instructor.id}`}>
                      <div className="group cursor-pointer rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition-all hover:border-primary/20 hover:shadow-lg">
                        <div className="flex items-start gap-4">
                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                            <Image
                              src={resolveImageUrl(instructor.avatar, "/user-avatar.png")}
                              alt={name}
                              width={64}
                              height={64}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute -bottom-1 -end-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow">
                              {instructor.role === "TEACHER" ? (
                                <School className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <GraduationCap className="h-3 w-3 text-blue-600" />
                              )}
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate font-bold text-[#0F172A] transition-colors group-hover:text-primary">
                              {name}
                            </h3>
                            <p className="truncate text-sm text-[#64748B]">{title}</p>
                            {instructor.bio?.trim() ? (
                              <p className="mt-1 line-clamp-2 text-xs text-[#94A3B8]">{instructor.bio}</p>
                            ) : null}
                            <div className="mt-2 flex items-center gap-3 text-xs text-[#94A3B8]">
                              <span className="flex items-center gap-1">
                                <BookOpen className="h-3.5 w-3.5" /> {instructor.courses}
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="h-3.5 w-3.5" /> {instructor.students}
                              </span>
                              <span className="flex items-center gap-1">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {instructor.rating}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                )
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {isManaraInstituteTenant && (
          <ManaraInstructorApplicationForm
            locale={locale === "ar" ? "ar" : "en"}
            dir={dir}
          />
        )}
      </div>

      <Footer />
    </div>
  )
}
