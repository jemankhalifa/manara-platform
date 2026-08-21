"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { useI18n } from "@/lib/i18n"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { useApi, api } from "@/hooks/use-api"
import CourseCard, { type CourseData } from "@/components/courses/course-card"
import Image from "next/image"
import { toSameOriginUploadSrc } from "@/lib/utils"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/hooks/use-theme-config"
import { formatCurrency as formatMoney } from "@/lib/currency"
import { Button } from "@/components/ui/button"
import { ShoppingCart, Loader2 } from "lucide-react"
import { useState, type MouseEvent } from "react"
import { categoryBrowseHref, isPhysicsCodeTenant } from "@/lib/is-physics-code-tenant"
import type {
  CategoryDetailsResponse,
  CategoryCoursePublic,
  CategoryDetailsSSR,
  DbCategoryPublic,
} from "@/lib/category-details-types"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

function pickLocalized(isAr: boolean, ar?: string | null, en?: string | null) {
  const arVal = (ar || "").trim()
  const enVal = (en || "").trim()
  return isAr ? (arVal || enVal) : (enVal || arVal)
}

function mapCourse(c: CategoryCoursePublic): CourseData {
  const durationMinutes = Number(c.duration ?? 0)
  const hoursFromDuration = durationMinutes > 0 ? Math.round(durationMinutes / 60) : 0
  const thumbRaw = c.thumbnail || ""
  const thumbResolved =
    toSameOriginUploadSrc(thumbRaw) ||
    (thumbRaw.startsWith("/api/") ? thumbRaw : "") ||
    "/course-1.png"
  return {
    id: String(c.id),
    thumbnail: thumbResolved,
    titleAr: c.titleAr || c.title || "",
    titleEn: c.title || c.titleAr || "",
    instructorAr: c.instructor?.name || "",
    instructorEn: c.instructor?.name || "",
    instructorAvatar: c.instructor?.avatar || "/user-avatar.png",
    rating: Number(c.averageRating ?? 4.5),
    students: Number(c.totalStudents ?? 0),
    price: Number((c.discountPrice ?? c.price) ?? 0),
    originalPrice: Number(c.price ?? 0),
    currency: c.currency,
    category: "",
    level: (c.level || "beginner") as string,
    hours: hoursFromDuration,
    lessons: 0,
    sections: 0,
  }
}

export function CategoryDetailsClient({
  slug: decodedSlug,
  requestHost,
  initialSsr,
}: {
  slug: string
  requestHost: string
  initialSsr: CategoryDetailsSSR
}) {
  const router = useRouter()
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { isLoggedIn, showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const [bundleLoadingId, setBundleLoadingId] = useState<string | null>(null)

  const ssrCoursesMissing =
    initialSsr.kind === "data" &&
    (initialSsr.payload.subcategories?.length ?? 0) === 0 &&
    (initialSsr.payload.courses?.length ?? 0) === 0 &&
    (initialSsr.payload.category?.publishedCoursesCount ?? 0) > 0

  const clientFetchNeeded = initialSsr.kind === "client-fetch" || ssrCoursesMissing
  const { data: fetched, loading: apiLoading, error: apiError } = useApi<CategoryDetailsResponse>(
    () =>
      api.request<CategoryDetailsResponse>(
        `/categories/${encodeURIComponent(decodedSlug)}?service=platform`
      ),
    { immediate: clientFetchNeeded, deps: [decodedSlug] }
  )

  const physicsCategoryHubNav = isPhysicsCodeTenant(requestHost, themeCtx?.config)
  const categoryBundlePurchaseEnabled =
    themeCtx?.config?.generalSettings?.category_purchase_enabled === true

  let data: CategoryDetailsResponse | null = null
  let loading = false
  let error: string | null = null

  if (initialSsr.kind === "data" && !ssrCoursesMissing) {
    data = initialSsr.payload
  } else if (initialSsr.kind === "not-found") {
    data = null
  } else {
    loading = apiLoading
    error = apiError
    data = fetched
  }

  const category = data?.category
  const subcategories = Array.isArray(data?.subcategories) ? data!.subcategories : []
  const courses = Array.isArray(data?.courses) ? data!.courses : []
  const isLeafCategory = subcategories.length === 0
  const mappedCourses = (isLeafCategory ? courses : [])
    .map(mapCourse)
    .map((c) => ({ ...c, category: decodedSlug }))

  const ownBundleUnit =
    category != null
      ? Math.max(0, Number((category.discountPrice ?? category.price) ?? 0))
      : 0
  const listingFromApi = category?.listingBundleUnit
  const effectiveBundleUnit =
    category != null &&
    typeof listingFromApi === "number" &&
    Number.isFinite(listingFromApi)
      ? Math.max(0, listingFromApi)
      : ownBundleUnit
  const subtreeCourseCount = category?.publishedCoursesCount ?? 0
  const showCategoryBundleCta =
    categoryBundlePurchaseEnabled &&
    category != null &&
    effectiveBundleUnit > 0 &&
    (isLeafCategory ? courses.length > 0 : subtreeCourseCount > 0)

  const addCategoryBundleToCart = async (cat: DbCategoryPublic) => {
    if (!cat?.id) return
    if (!isLoggedIn) {
      const ret = `/categories/${encodeURIComponent(decodedSlug)}`
      router.push(`/login?returnUrl=${encodeURIComponent(ret)}`)
      return
    }
    setBundleLoadingId(cat.id)
    try {
      const res = await api.addToCart({ categoryId: cat.id, quantity: 1 })
      if ((res as { success?: boolean })?.success !== false) {
        showToast(
          isAr ? "تمت إضافة حزمة التصنيف للسلة" : "Category bundle added to cart",
          "success"
        )
        window.dispatchEvent(new Event("cart-update"))
        router.push("/cart")
      } else {
        showToast(
          (res as { message?: string })?.message ||
            (isAr ? "تعذرت الإضافة" : "Could not add to cart"),
          "error"
        )
      }
    } catch (e) {
      showToast(
        e instanceof Error ? e.message : isAr ? "تعذرت الإضافة" : "Could not add to cart",
        "error"
      )
    } finally {
      setBundleLoadingId(null)
    }
  }

  const handleBuyCategoryBundle = () => {
    if (category) void addCategoryBundleToCart(category)
  }

  const handleBuySubcategoryBundle = (e: MouseEvent, sub: DbCategoryPublic) => {
    e.preventDefault()
    e.stopPropagation()
    void addCategoryBundleToCart(sub)
  }

  return (
    <div dir={dir} className="min-h-screen bg-white">
      <Navbar />
      <main className="container mx-auto px-4 pt-28 pb-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/">{isAr ? "الرئيسية" : "Home"}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/categories">{isAr ? "التصنيفات" : "Categories"}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{decodedSlug}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div className="h-10 w-2/3 rounded-xl bg-gray-100 animate-pulse" />
                <div className="h-24 rounded-2xl bg-gray-100 animate-pulse" />
                <div className="h-64 rounded-2xl bg-gray-100 animate-pulse" />
              </motion.div>
            ) : error ? (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </motion.div>
            ) : !category ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500"
              >
                {isAr ? "التصنيف غير موجود." : "Category not found."}
              </motion.div>
            ) : (
              <motion.div
                key="content"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <div className="mb-10">
                  {category.icon && !category.icon.startsWith("#") && (
                    <div className="relative mb-4 min-h-[280px] w-full overflow-hidden rounded-2xl border border-gray-100 bg-gray-100 sm:min-h-[340px] md:min-h-[380px]">
                      <Image
                        src={toSameOriginUploadSrc(category.icon) || category.icon}
                        alt={
                          pickLocalized(isAr, category.name, category.nameEn) || category.slug
                        }
                        fill
                        className="object-cover object-center"
                        sizes="(max-width: 768px) 100vw, 1000px"
                      />
                    </div>
                  )}
                  <h1 className="text-3xl sm:text-4xl font-bold text-medex-dark">
                    {pickLocalized(isAr, category.name, category.nameEn) || category.slug}
                  </h1>
                  <p className="mt-2 text-gray-500">
                    {isLeafCategory
                      ? isAr
                        ? "تصفح الدورات المتاحة في هذا التصنيف."
                        : "Browse courses available in this category."
                      : isAr
                        ? "اختر تصنيفًا فرعيًا للوصول إلى الدورات؛ تظهر الدورات فقط في صفحات التصنيفات الأخيرة."
                        : "Open a subcategory to find courses; course listings appear only on the final category pages."}
                  </p>
                  {showCategoryBundleCta && category && (
                    <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-medex-red/20 bg-gradient-to-r from-red-50 to-white px-5 py-4">
                      <div>
                        <p className="text-sm font-semibold text-medex-dark">
                          {isAr
                            ? "شراء جميع الدورات في هذا التصنيف"
                            : "Buy all courses in this category"}
                        </p>
                        <div className="mt-1 flex flex-wrap items-baseline gap-2">
                          <p className="text-lg font-bold text-medex-red">
                            {formatMoney(
                              effectiveBundleUnit,
                              (category.listingCurrency &&
                                category.listingCurrency.trim()) ||
                                category.currency ||
                                "USD"
                            )}
                          </p>
                          {(() => {
                            const compareAt =
                              category.listingCompareAtPrice != null
                                ? category.listingCompareAtPrice
                                : category.discountPrice != null &&
                                    Number(category.price ?? 0) > effectiveBundleUnit
                                  ? Number(category.price ?? 0)
                                  : null
                            if (compareAt == null || !(compareAt > effectiveBundleUnit))
                              return null
                            return (
                              <span className="text-sm text-gray-400 line-through">
                                {formatMoney(
                                  compareAt,
                                  (category.listingCurrency &&
                                    category.listingCurrency.trim()) ||
                                    category.currency ||
                                    "USD"
                                )}
                              </span>
                            )
                          })()}
                        </div>
                      </div>
                      <Button
                        type="button"
                        onClick={handleBuyCategoryBundle}
                        disabled={bundleLoadingId === category.id}
                        className="rounded-xl bg-medex-red hover:bg-medex-red/90 text-white gap-2 shrink-0"
                      >
                        {bundleLoadingId === category.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ShoppingCart className="h-4 w-4" />
                        )}
                        {isAr ? "أضف الحزمة للسلة" : "Add bundle to cart"}
                      </Button>
                    </div>
                  )}
                </div>

                <section className="mb-12">
                  <h2 className="text-xl font-bold text-medex-dark mb-4">
                    {isAr ? "التصنيفات الفرعية" : "Subcategories"}
                  </h2>
                  {subcategories.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
                      {isAr ? "لا توجد تصنيفات فرعية." : "No subcategories."}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {subcategories.map((s, idx) => {
                        const purchaseBundleUnit = Math.max(
                          0,
                          Number((s.discountPrice ?? s.price) ?? 0)
                        )
                        const subListing = s.listingBundleUnit
                        const bundleUnit =
                          typeof subListing === "number" && Number.isFinite(subListing)
                            ? Math.max(0, subListing)
                            : purchaseBundleUnit
                        const fromCoursePrice = Math.max(0, Number(s.listingFromPrice ?? 0))
                        const isSubHub = s.hasSubcategories === true
                        const showSubNavPrice =
                          !isSubHub && fromCoursePrice > 0
                        const priceCurrency =
                          (s.listingCurrency && s.listingCurrency.trim()) ||
                          s.currency ||
                          "USD"
                        const subCourseCount = s.publishedCoursesCount ?? 0
                        const showSubBundleCta =
                          categoryBundlePurchaseEnabled &&
                          bundleUnit > 0 &&
                          subCourseCount > 0
                        return (
                          <motion.div
                            key={s.id}
                            initial={{ opacity: 0, y: 10 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-30px" }}
                            transition={{ duration: 0.35, delay: idx * 0.03 }}
                            className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-medex-red/25 hover:shadow-md"
                          >
                            <Link
                              href={categoryBrowseHref(
                                s.slug,
                                physicsCategoryHubNav,
                                themeCtx?.config?.pageConfig
                              )}
                              className="block flex-1 p-5 pb-3"
                            >
                              {s.icon && !s.icon.startsWith("#") && (
                                <div className="relative mb-3 min-h-[200px] w-full overflow-hidden rounded-xl border border-gray-100 bg-gray-100 sm:min-h-[220px]">
                                  <Image
                                    src={toSameOriginUploadSrc(s.icon) || s.icon}
                                    alt={
                                      pickLocalized(isAr, s.name, s.nameEn) || s.slug
                                    }
                                    fill
                                    className="object-cover object-center"
                                    sizes="(max-width: 1024px) 100vw, 33vw"
                                  />
                                </div>
                              )}
                              <div className="text-lg font-bold text-medex-dark">
                                {pickLocalized(isAr, s.name, s.nameEn) || s.slug}
                              </div>
                              {showSubNavPrice ? (
                                <div className="mt-2 flex flex-wrap items-baseline gap-2">
                                  <span className="text-sm text-gray-500">
                                    {isAr ? "الدورات من" : "Courses from"}
                                  </span>
                                  <span className="text-lg font-bold text-medex-red">
                                    {formatMoney(fromCoursePrice, priceCurrency)}
                                  </span>
                                </div>
                              ) : null}
                              <div className="mt-2 text-sm text-gray-500">
                                {physicsCategoryHubNav
                                  ? isAr
                                    ? "فتح التصنيف والدورات"
                                    : "Open category & courses"
                                  : isAr
                                    ? "عرض الدورات"
                                    : "View courses"}
                              </div>
                            </Link>
                            {showSubBundleCta && (
                              <div className="border-t border-gray-100 px-5 py-4 mt-auto">
                                <div className="mb-3 text-xs font-semibold text-gray-600">
                                  {isAr
                                    ? `شراء حزمة كل الدورات — ${formatMoney(bundleUnit, priceCurrency)}`
                                    : `Bundle all courses — ${formatMoney(bundleUnit, priceCurrency)}`}
                                </div>
                                <Button
                                  type="button"
                                  onClick={(e) => handleBuySubcategoryBundle(e, s)}
                                  disabled={bundleLoadingId === s.id}
                                  className="w-full rounded-xl bg-medex-red text-white hover:bg-medex-red/90 gap-2"
                                >
                                  {bundleLoadingId === s.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <ShoppingCart className="h-4 w-4" />
                                  )}
                                  {isAr ? "أضف الحزمة للسلة" : "Add bundle to cart"}
                                </Button>
                              </div>
                            )}
                          </motion.div>
                        )
                      })}
                    </div>
                  )}
                </section>

                {isLeafCategory && (
                  <section>
                    <h2 className="text-xl font-bold text-medex-dark mb-4">
                      {isAr ? "الدورات" : "Courses"}
                    </h2>
                    {mappedCourses.length === 0 ? (
                      <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
                        {isAr
                          ? "لا توجد دورات داخل هذا التصنيف بعد."
                          : "No courses in this category yet."}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                        {mappedCourses.map((c, idx) => (
                          <motion.div
                            key={c.id}
                            initial={{ opacity: 0, y: 18 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-30px" }}
                            transition={{ duration: 0.4, delay: idx * 0.04 }}
                          >
                            <CourseCard course={c} />
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
      <Footer />
    </div>
  )
}
