"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { useI18n } from "@/lib/i18n"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { useApi, api } from "@/hooks/use-api"
import Image from "next/image"
import { toSameOriginUploadSrc } from "@/lib/utils"
import { formatCurrency as formatMoney } from "@/lib/currency"

type DbCategory = {
  id: string
  name: string
  nameEn?: string | null
  slug: string
  icon?: string | null
  price?: number | null
  discountPrice?: number | null
  currency?: string | null
  listingBundleUnit?: number
  listingCompareAtPrice?: number | null
  listingCurrency?: string
  children?: Array<{
    id: string
    name: string
    nameEn?: string | null
    slug: string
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

export default function CategoriesIndexPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"

  const { data: categories, loading, error } = useApi<DbCategory[]>(
    () => api.request<DbCategory[]>("/categories/root?service=platform"),
    { immediate: true }
  )

  const list = Array.isArray(categories) ? categories : []

  return (
    <div dir={dir} className="min-h-screen bg-white">
      <Navbar />
      <main className="container mx-auto px-4 pt-28 pb-16">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-medex-dark">
              {isAr ? "التصنيفات" : "Categories"}
            </h1>
            <p className="mt-2 text-gray-500">
              {isAr ? "اختر تصنيفًا لعرض التصنيفات الفرعية والدورات." : "Pick a category to see subcategories and courses."}
            </p>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-14 rounded-2xl bg-gray-100 animate-pulse" />
              <div className="h-14 rounded-2xl bg-gray-100 animate-pulse" />
              <div className="h-14 rounded-2xl bg-gray-100 animate-pulse" />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : list.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
              {isAr ? "لا توجد تصنيفات بعد." : "No categories yet."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {list.map((c, idx) => {
                const purchaseBundleUnit = Math.max(0, Number((c.discountPrice ?? c.price) ?? 0))
                const listingFromApi = c.listingBundleUnit
                const bundleUnit =
                  typeof listingFromApi === "number" && Number.isFinite(listingFromApi)
                    ? Math.max(0, listingFromApi)
                    : purchaseBundleUnit
                const compareAt =
                  c.listingCompareAtPrice != null
                    ? c.listingCompareAtPrice
                    : c.discountPrice != null && Number(c.price ?? 0) > bundleUnit
                      ? Number(c.price ?? 0)
                      : null
                const priceCurrency =
                  (c.listingCurrency && c.listingCurrency.trim()) ||
                  c.currency ||
                  "USD"
                return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.03 }}
                >
                  <Link
                    href={`/categories/${encodeURIComponent(c.slug)}`}
                    className="group block rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-medex-red/25 hover:shadow-md"
                  >
                    {c.icon && !c.icon.startsWith("#") && (
                      <div className="relative mb-3 min-h-[200px] w-full overflow-hidden rounded-xl border border-gray-100 bg-gray-100 sm:min-h-[240px]">
                        <Image
                          src={toSameOriginUploadSrc(c.icon) || c.icon}
                          alt={pickLocalized(isAr, c.name, c.nameEn) || c.slug}
                          fill
                          className="object-cover object-center"
                          sizes="(max-width: 768px) 100vw, 50vw"
                        />
                      </div>
                    )}
                    <div className="text-lg font-bold text-medex-dark group-hover:text-medex-red transition-colors">
                      {pickLocalized(isAr, c.name, c.nameEn) || c.slug}
                    </div>
                    <div className="mt-2 text-sm text-gray-500">
                      {(() => {
                        const count = c.children?.length ?? 0
                        if (count === 0) return isAr ? "بدون تصنيفات فرعية" : "No subcategories"
                        return isAr ? `${count} تصنيف فرعي` : `${count} subcategories`
                      })()}
                    </div>
                    {bundleUnit > 0 && (
                      <div className="mt-2 flex flex-wrap items-baseline gap-2">
                        <span className="text-lg font-bold text-medex-red">
                          {formatMoney(bundleUnit, priceCurrency)}
                        </span>
                        {compareAt != null && compareAt > bundleUnit && (
                          <span className="text-sm text-gray-400 line-through">
                            {formatMoney(compareAt, priceCurrency)}
                          </span>
                        )}
                      </div>
                    )}
                  </Link>
                </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}

