"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { ShoppingBag, Star, Truck, ShieldCheck, Package } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { useVisitorPricing } from "@/hooks/use-visitor-pricing"

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"

interface Product {
  id: string
  title: string
  titleAr?: string
  description?: string
  thumbnail?: string
  price: number
  currency?: string
}

export default function ProductsSection() {
  const { t, locale, dir } = useI18n()
  const { isLoggedIn, user } = useStore()
  const { formatCatalogPrice } = useVisitorPricing()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await api.request("/marketplace/products?limit=6")
        if (res.success) {
          const data = res.data as unknown
          const items = Array.isArray(data) ? data : ((data as { data?: Product[] } | null)?.data || [])
          if (items.length > 0) {
            setProducts(items)
          } else if (isLoggedIn && user?.role === "admin") {
            const adminRes = await api.request("/admin/products?limit=6")
            if (adminRes.success) {
              const adminData = adminRes.data as unknown
              const adminItems = Array.isArray(adminData)
                ? adminData
                : ((adminData as { data?: Product[] } | null)?.data || [])
              setProducts(adminItems)
            } else {
              setProducts([])
            }
          } else {
            setProducts([])
          }
        } else {
          setProducts([])
        }
      } catch {
        setProducts([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isLoggedIn, user?.role])

  const topProducts = useMemo(() => products.slice(0, 3), [products])

  return (
    <section dir={dir} className="relative overflow-hidden bg-white py-24 lg:py-28">
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 45% at 20% 30%, rgba(29, 40, 86, 0.06) 0%, transparent 55%), radial-gradient(ellipse 55% 40% at 80% 70%, rgba(246, 84, 4, 0.05) 0%, transparent 55%)",
          }}
        />
      </div>

      <div className="container relative mx-auto px-4">
        <motion.div initial={false} animate={{ opacity: 1, y: 0 }} className="mb-14 text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#f65404]/25 bg-white px-4 py-2 text-sm font-semibold text-[#f65404]">
            <ShoppingBag className="h-4 w-4" />
            {t("products.badge")}
          </div>
          <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-[#1d2856] sm:text-4xl lg:text-5xl">
            {t("products.title")}
          </h2>
          <p className="mx-auto max-w-2xl text-base text-[#64748B] sm:text-lg">
            {t("products.subtitle")}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {loading ? (
            <div className="col-span-full flex justify-center py-6">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#1d2856] border-t-transparent" />
            </div>
          ) : topProducts.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] py-10 text-center">
              <Package className="mx-auto mb-2 h-8 w-8 text-[#94A3B8]" />
              <p className="text-sm font-medium text-[#64748B]">
                {locale === "ar" ? "لا توجد منتجات متاحة حالياً" : "No products available right now"}
              </p>
            </div>
          ) : (
            topProducts.map((product, i) => {
              const title = locale === "ar" ? (product.titleAr || product.title) : (product.title || product.titleAr)
              const imageSrc = product.thumbnail
                ? product.thumbnail.startsWith("http")
                  ? product.thumbnail
                  : product.thumbnail.startsWith("/")
                    ? `${API_BASE.replace(/\/api$/, "")}${product.thumbnail}`
                    : product.thumbnail
                : "/course-1.png"
              return (
                <motion.article
                  key={product.id || i}
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.5 }}
                  className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <Link href={`/store/${product.id}`} className="block">
                    <div className="relative h-48 bg-[#F8FAFC]">
                      <img
                        src={imageSrc}
                        alt={title}
                        loading="lazy"
                        decoding="async"
                        width={640}
                        height={384}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </Link>

                  <div className="space-y-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="line-clamp-1 text-lg font-bold text-[#0F172A]">{title}</h3>
                      <span className="rounded-full bg-[#1d2856]/10 px-2.5 py-1 text-xs font-semibold text-[#1d2856]">
                        {t("products.inStock")}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-sm leading-relaxed text-[#64748B]">
                      {product.description || (locale === "ar" ? "منتج تعليمي عالي الجودة." : "High-quality learning product.")}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="h-4 w-4 fill-current" />
                        <span className="text-xs font-semibold text-[#334155]">4.9</span>
                      </div>
                      <p className="text-xl font-extrabold text-[#1d2856]">{formatCatalogPrice(Number(product.price || 0), product.currency)}</p>
                    </div>

                    <Button asChild className="mt-2 w-full bg-[#1d2856] hover:bg-[#151c3d]">
                      <Link href={`/store/${product.id}`}>{locale === "ar" ? "عرض المنتج" : "View Product"}</Link>
                    </Button>
                  </div>
                </motion.article>
              )
            })
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <Truck className="h-5 w-5 text-[#2563EB]" />
            <span className="text-sm font-medium text-[#334155]">{t("products.perks.shipping")}</span>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
            <span className="text-sm font-medium text-[#334155]">{t("products.perks.secure")}</span>
          </div>
          <div className="flex items-center gap-3">
            <Star className="h-5 w-5 text-[#2563EB]" />
            <span className="text-sm font-medium text-[#334155]">{t("products.perks.quality")}</span>
          </div>
        </div>
        <div className="mt-8 flex justify-center">
          <Button asChild className="rounded-xl bg-[#1d2856] px-7 hover:bg-[#151c3d]">
            <Link href="/store">{locale === "ar" ? "عرض كل المنتجات" : "View All Products"}</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
