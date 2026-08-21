"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import { ArrowRight, Loader2, ShoppingCart } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { useEffect, useState, useMemo } from "react"
import Image from "next/image"
import { HOME_CATEGORY_CARD_IMAGE_SIZES } from "@/lib/hero-lcp"
import { toSameOriginUploadSrc } from "@/lib/utils"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { formatCurrency as formatMoney } from "@/lib/currency"
import { confirmCartHasLine } from "@/lib/confirm-cart-line"
import {
  isEmbryobloomAcademyConfig,
  isEmbryobloomAcademyHostname,
} from "@/lib/is-embryobloom-academy-tenant"
import { categoryBrowseHref } from "@/lib/is-physics-code-tenant"

type DbCategory = {
  id: string
  name: string
  nameEn?: string | null
  slug: string
  icon?: string | null
  position?: number
  parentId?: string | null
  price?: number | null
  discountPrice?: number | null
  currency?: string | null
  listingBundleUnit?: number
  listingCompareAtPrice?: number | null
  listingCurrency?: string
  listingFromPrice?: number
  hasSubcategories?: boolean
  /** Set by GET /categories/root for bundle eligibility */
  publishedCoursesCount?: number
  children?: Array<{
    id: string
    name: string
    nameEn?: string | null
    slug: string
    icon?: string | null
    position?: number
    parentId?: string | null
    price?: number | null
    discountPrice?: number | null
    currency?: string | null
    listingBundleUnit?: number
    listingCompareAtPrice?: number | null
    listingCurrency?: string
  }>
}

function pickLocalized(isAr: boolean, ar?: string | null, en?: string | null) {
  const arVal = (ar || "").trim()
  const enVal = (en || "").trim()
  return isAr ? (arVal || enVal) : (enVal || arVal)
}

function isDrMohamedWaleedTenant(
  cfg: Pick<{ business_name?: string; siteContent?: Record<string, string> }> | undefined,
  host?: string
): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  if (host) {
    const h = host.toLowerCase()
    if (h.includes("drmohamed-waleed")) return true
  }
  return (
    bn.includes("drmohamed-waleed") ||
    bn.includes("drmohamed waleed") ||
    blob.includes("drmohamedwaleed")
  )
}

export function HomeDbCategoriesGrid() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const { isLoggedIn, showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const categoriesCenterCardsFromConfig = sc?.categories_center_cards === "true"
  const categoryBundlePurchaseEnabled =
    themeCtx?.config?.generalSettings?.category_purchase_enabled === true
  const [isPhysicsCodeTenant, setIsPhysicsCodeTenant] = useState(false)
  const [categoriesCenterCards, setCategoriesCenterCards] = useState(categoriesCenterCardsFromConfig)
  const [embryobloomHost, setEmbryobloomHost] = useState(() =>
    typeof window !== "undefined" ? isEmbryobloomAcademyHostname(window.location.hostname) : false
  )
  const [bundleLoadingId, setBundleLoadingId] = useState<string | null>(null)

  const isEmbryobloomGrid =
    embryobloomHost || isEmbryobloomAcademyConfig(themeCtx?.config)

  const { data: categories, loading } = useApi<DbCategory[]>(
    () => api.request<DbCategory[]>("/categories/root?service=platform"),
    { immediate: true }
  )

  const list = Array.isArray(categories) ? categories : []

  const sortedList = useMemo(() => {
    if (!isEmbryobloomGrid || list.length === 0) return list
    const collator = new Intl.Collator(isAr ? "ar" : "en", { sensitivity: "base", numeric: true })
    const label = (c: DbCategory) => pickLocalized(isAr, c.name, c.nameEn) || c.slug
    return [...list]
      .map((c) => ({
        ...c,
        children: c.children?.length
          ? [...c.children].sort((a, b) =>
              collator.compare(
                pickLocalized(isAr, a.name, a.nameEn) || a.slug,
                pickLocalized(isAr, b.name, b.nameEn) || b.slug
              )
            )
          : c.children,
      }))
      .sort((a, b) => collator.compare(label(a), label(b)))
  }, [list, isEmbryobloomGrid, isAr])

  const categoriesGridClass = (() => {
    if (categoriesCenterCards) {
      if (sortedList.length <= 1) {
        return "mx-auto grid w-full max-w-md grid-cols-1 gap-6"
      }
      if (sortedList.length === 2) {
        return "mx-auto flex w-full max-w-3xl flex-wrap items-stretch justify-center gap-6"
      }
      return "mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    }

    if (!isPhysicsCodeTenant) {
      return "mx-auto grid max-w-6xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    }

    if (sortedList.length <= 1) {
      return "grid w-full grid-cols-1 gap-6"
    }

    if (sortedList.length === 2) {
      return "grid w-full grid-cols-1 gap-6 md:grid-cols-2"
    }

    return "grid w-full grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
  })()

  useEffect(() => {
    if (typeof window === "undefined") return
    setEmbryobloomHost(isEmbryobloomAcademyHostname(window.location.hostname))
  }, [])

  useEffect(() => {
    setCategoriesCenterCards(categoriesCenterCardsFromConfig)
  }, [categoriesCenterCardsFromConfig])

  useEffect(() => {
    if (typeof window === "undefined") return
    const host = window.location.hostname.toLowerCase()
    const businessName = String(themeCtx?.config?.business_name || "").toLowerCase()
    setIsPhysicsCodeTenant(host.includes("physics-code") || businessName.includes("physics code") || businessName.includes("physics-code"))
    if (categoriesCenterCardsFromConfig) return
    if (isDrMohamedWaleedTenant(themeCtx?.config, host)) {
      setCategoriesCenterCards(true)
    }
  }, [themeCtx?.config?.business_name, categoriesCenterCardsFromConfig, themeCtx?.config])

  const handleBuyCategoryBundle = async (e: React.MouseEvent, c: DbCategory) => {
    e.preventDefault()
    e.stopPropagation()
    if (!c.id) return
    if (!isLoggedIn) {
      const ret = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/"
      router.push(`/login?returnUrl=${encodeURIComponent(ret)}`)
      return
    }
    setBundleLoadingId(c.id)
    try {
      const res = await api.addToCart({ categoryId: c.id, quantity: 1 })
      if (!res.success) {
        showToast(res.message || (isAr ? "تعذرت الإضافة للسلة" : "Could not add to cart"), "error")
        return
      }
      const ok = await confirmCartHasLine({ categoryId: c.id })
      if (!ok) {
        showToast(
          isAr ? "تعذر التأكد من السلة. حدّث الصفحة أو حاول مجدداً." : "Could not confirm the cart. Refresh or try again.",
          "error"
        )
        return
      }
      try {
        window.dispatchEvent(new Event("cart-update"))
      } catch {
        /* ignore */
      }
      showToast(isAr ? "تمت إضافة حزمة التصنيف للسلة" : "Category bundle added to cart", "success")
      router.push("/cart")
    } catch (err) {
      showToast(err instanceof Error ? err.message : isAr ? "تعذرت الإضافة" : "Could not add to cart", "error")
    } finally {
      setBundleLoadingId(null)
    }
  }

  return (
    <section
      className="relative bg-[var(--color-body-bg)] py-16 sm:py-20 lg:py-24"
      style={sectionSurfaceStyle(sc, "categories")}
      aria-labelledby="db-categories-heading"
    >
      <div className="container relative mx-auto px-4">
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5 }}
          className="mx-auto mb-10 max-w-2xl text-center lg:mb-14"
        >
          <span className="inline-block mb-4 text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)]">
            {pickLocalized(isAr, sc?.categories_section_label, sc?.categories_section_label_en) ||
              (isAr ? "التصنيفات" : "Categories")}
          </span>
          <h2
            id="db-categories-heading"
            className="font-medex text-3xl font-bold tracking-tight text-body-theme sm:text-4xl lg:text-5xl"
          >
            {pickLocalized(isAr, sc?.categories_title, sc?.categories_title_en) ||
              (isAr ? "التصنيفات" : "Categories")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-body-theme-muted sm:text-lg">
            {pickLocalized(isAr, sc?.categories_subtitle, sc?.categories_subtitle_en) ||
              (isAr ? "تصفح حسب التصنيف" : "Browse by category")}
          </p>
        </m.div>

        {loading ? (
          <div className="mx-auto max-w-md py-10">
            <div className="h-12 w-full rounded-2xl bg-gray-100 animate-pulse" />
            <div className="mt-3 h-12 w-5/6 rounded-2xl bg-gray-100 animate-pulse" />
            <div className="mt-3 h-12 w-4/6 rounded-2xl bg-gray-100 animate-pulse" />
          </div>
        ) : sortedList.length === 0 ? (
          <div className="mx-auto max-w-lg text-center text-body-theme-muted text-sm py-10">
            {isAr ? "لا توجد تصنيفات بعد." : "No categories yet."}
          </div>
        ) : (
          <div className={categoriesGridClass}>
            {sortedList.map((c, index) => {
              const purchaseBundleUnit = Math.max(0, Number((c.discountPrice ?? c.price) ?? 0))
              const listingFromApi = c.listingBundleUnit
              const bundleUnit =
                typeof listingFromApi === "number" && Number.isFinite(listingFromApi)
                  ? Math.max(0, listingFromApi)
                  : purchaseBundleUnit
              const listingCompareAt =
                c.listingCompareAtPrice != null
                  ? c.listingCompareAtPrice
                  : c.discountPrice != null &&
                      Number(c.price ?? 0) > bundleUnit
                    ? Number(c.price ?? 0)
                    : null
              const listingCurr =
                (c.listingCurrency && c.listingCurrency.trim()) ||
                c.currency ||
                "USD"
              const courseCount = c.publishedCoursesCount ?? 0
              const showBundleCta =
                categoryBundlePurchaseEnabled && bundleUnit > 0 && courseCount > 0
              const isCategoryHub =
                c.hasSubcategories === true || (c.children?.length ?? 0) > 0
              const fromCoursePrice = Math.max(0, Number(c.listingFromPrice ?? 0))
              /** Hub cards: no bundle price in the link (use bundle strip). Leaf cards: show lowest course price. */
              const showCardPriceRow =
                !showBundleCta && !isCategoryHub && fromCoursePrice > 0
              const categoryHref = categoryBrowseHref(
                c.slug,
                isPhysicsCodeTenant,
                themeCtx?.config?.pageConfig,
              )
              const cardShellClass =
                "flex h-full w-full flex-col rounded-2xl border border-gray-200/60 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-medex-red/20 hover:shadow-lg"
              const wrapperClass =
                categoriesCenterCards && sortedList.length === 2
                  ? "flex h-full w-full sm:w-[calc(50%-0.75rem)] sm:max-w-sm"
                  : "flex h-full"
              return (
                <m.div
                  key={c.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-24px" }}
                  transition={{ duration: 0.45, delay: index * 0.06 }}
                  className={wrapperClass}
                >
                  {isPhysicsCodeTenant ? (
                    <div className={cardShellClass}>
                      <Link
                        href={categoryHref}
                        className="group flex flex-1 flex-col cursor-pointer p-6 pb-6"
                      >
                      {c.icon && !c.icon.startsWith("#") && (
                        <div className="relative mb-4 min-h-[200px] w-full overflow-hidden rounded-xl border border-gray-100 bg-gray-100 sm:min-h-[240px]">
                          <Image
                            src={toSameOriginUploadSrc(c.icon) || c.icon}
                            alt={pickLocalized(isAr, c.name, c.nameEn) || c.slug}
                            fill
                            sizes={HOME_CATEGORY_CARD_IMAGE_SIZES}
                            className="object-cover object-center"
                          />
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-gray-400">
                            {isAr ? "تصنيف" : "Category"}
                          </div>
                          <div className="mt-1 text-lg font-bold text-medex-dark truncate group-hover:text-medex-red transition-colors">
                            {pickLocalized(isAr, c.name, c.nameEn) || c.slug}
                          </div>
                          <div className="mt-2 text-sm text-gray-500">
                            {(() => {
                              const count = c.children?.length ?? 0
                              if (count === 0) return isAr ? "بدون تصنيفات فرعية" : "No subcategories"
                              return isAr ? `${count} تصنيف فرعي` : `${count} subcategories`
                            })()}
                          </div>
                          {showCardPriceRow && (
                            <div className="mt-2 flex flex-wrap items-baseline gap-2">
                              <span className="text-sm text-gray-500">
                                {isAr ? "الدورات من" : "Courses from"}
                              </span>
                              <span className="text-lg font-bold text-medex-red">
                                {formatMoney(fromCoursePrice, listingCurr)}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-medex-red">
                          <ArrowRight className="h-5 w-5" />
                        </div>
                      </div>
                        <div className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold text-medex-red group-hover:text-medex-red/80">
                          {isAr ? "استعرض التصنيفات" : "View subcategories"}
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      </Link>
                      {showBundleCta && (
                        <div className="border-t border-gray-100 px-6 py-4">
                        <p className="mb-3 text-xs font-semibold text-gray-600">
                          {isAr
                            ? `شراء حزمة كل الدورات — ${formatMoney(bundleUnit, (c.currency || "").trim() || listingCurr)}`
                            : `Bundle all courses — ${formatMoney(bundleUnit, (c.currency || "").trim() || listingCurr)}`}
                        </p>
                        <Button
                          type="button"
                          onClick={(e) => handleBuyCategoryBundle(e, c)}
                          disabled={bundleLoadingId === c.id}
                          className="w-full rounded-xl bg-medex-red text-white hover:bg-medex-red/90 gap-2"
                        >
                          {bundleLoadingId === c.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <ShoppingCart className="h-4 w-4" />
                          )}
                          {isAr ? "أضف الحزمة للسلة" : "Add bundle to cart"}
                        </Button>
                      </div>
                      )}
                    </div>
                  ) : (
                    <div className={cardShellClass}>
                      <Link
                        href={categoryHref}
                        className="group flex flex-1 flex-col p-6 pb-4"
                      >
                        {c.icon && !c.icon.startsWith("#") && (
                          <div className="relative mb-4 min-h-[200px] w-full overflow-hidden rounded-xl border border-gray-100 bg-gray-100 sm:min-h-[240px]">
                            <Image
                              src={toSameOriginUploadSrc(c.icon) || c.icon}
                              alt={pickLocalized(isAr, c.name, c.nameEn) || c.slug}
                              fill
                              sizes={HOME_CATEGORY_CARD_IMAGE_SIZES}
                              className="object-cover object-center"
                            />
                          </div>
                        )}
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-gray-400">
                              {isAr ? "تصنيف" : "Category"}
                            </div>
                            <div className="mt-1 text-lg font-bold text-medex-dark truncate group-hover:text-medex-red transition-colors">
                              {pickLocalized(isAr, c.name, c.nameEn) || c.slug}
                            </div>
                            <div className="mt-2 text-sm text-gray-500">
                              {(() => {
                                const count = c.children?.length ?? 0
                                if (count === 0) return isAr ? "بدون تصنيفات فرعية" : "No subcategories"
                                return isAr ? `${count} تصنيف فرعي` : `${count} subcategories`
                              })()}
                            </div>
                            {showCardPriceRow && (
                              <div className="mt-2 flex flex-wrap items-baseline gap-2">
                                <span className="text-lg font-bold text-medex-red">
                                  {formatMoney(bundleUnit, listingCurr)}
                                </span>
                                {listingCompareAt != null && listingCompareAt > bundleUnit && (
                                  <span className="text-sm text-gray-400 line-through">
                                    {formatMoney(listingCompareAt, listingCurr)}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-medex-red">
                            <ArrowRight className="h-5 w-5" />
                          </div>
                        </div>
                      </Link>
                      {showBundleCta && (
                        <div className="border-t border-gray-100 px-6 py-4">
                          <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <span className="text-xs font-semibold text-gray-600">
                              {isAr ? "شراء كل الدورات في التصنيف" : "Bundle — all courses in category"}
                            </span>
                            <span className="text-lg font-bold text-medex-red">
                              {formatMoney(bundleUnit, (c.currency || "").trim() || listingCurr)}
                            </span>
                          </div>
                          <Button
                            type="button"
                            onClick={(e) => handleBuyCategoryBundle(e, c)}
                            disabled={bundleLoadingId === c.id}
                            className="w-full rounded-xl bg-medex-red text-white hover:bg-medex-red/90 gap-2"
                          >
                            {bundleLoadingId === c.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ShoppingCart className="h-4 w-4" />
                            )}
                            {isAr ? "أضف الحزمة للسلة" : "Add bundle to cart"}
                          </Button>
                        </div>
                      )}
                      <div className="mt-auto px-6 pb-6">
                        <Link
                          href={categoryHref}
                          className="flex items-center gap-2 text-sm font-semibold text-medex-red transition-colors hover:text-medex-red/80"
                        >
                          {isAr ? "استعرض التصنيفات" : "View subcategories"}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  )}
                </m.div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

