"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { MathapexBlogPage } from "@/components/mathapex/mathapex-blog-page"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isMathapexTenant, isMathapexTenantHost } from "@/lib/mathapex"
import { isTenantPageEnabled } from "@/lib/tenant-theme"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import Link from "next/link"
import Image from "next/image"
import { CalendarDays, UserRound, ArrowLeft } from "lucide-react"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

type BlogPost = {
  id: string
  title: string
  titleAr?: string
  content?: string
  contentAr?: string
  slug?: string
  image?: string
  category?: string
  author?: string
  createdAt?: string
}

function postImage(src?: string) {
  return toSameOriginUploadSrc(resolveImageUrl(src || "", "")) || "/course-1.png"
}

export default function BlogPage() {
  const { locale, dir } = useI18n()
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const [mathapexHost, setMathapexHost] = useState(false)
  const isAr = locale === "ar"
  const themeReady = themeCtx?.ready ?? true
  const mathapexTenant =
    mathapexHost ||
    isMathapexTenant(themeCtx?.config?.tenantRequestHost, themeCtx?.config?.business_name, themeCtx?.config?.siteContent?.site_name)
  const blogAllowed = isTenantPageEnabled(themeCtx?.config?.pageConfig, "blog") && (themeCtx?.isFeatureEnabled("blog") ?? true)
  const { data: posts, loading } = useApi<BlogPost[]>(() => api.getPublicBlog({ limit: 30 }), {
    immediate: !mathapexTenant,
  })
  const list = Array.isArray(posts) ? posts : []
  const featured = list[0]
  const rest = list.slice(1)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (themeReady && !mathapexTenant && !blogAllowed) router.replace("/")
  }, [themeReady, mathapexTenant, blogAllowed, router])

  if (mathapexTenant) {
    return <MathapexBlogPage />
  }

  const titleOf = (post: BlogPost) => (isAr ? post.titleAr || post.title : post.title)
  const excerptOf = (post: BlogPost) =>
    (isAr ? post.contentAr || post.content || "" : post.content || post.contentAr || "").slice(0, 180)

  if (themeReady && !blogAllowed) return null

  return (
    <div dir={dir} className="min-h-screen bg-[#F5F8FA] text-[#081827]">
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#081827] via-[#102D44] to-[#6F8293] py-16 text-white">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-sm font-semibold text-cyan-200">{isAr ? "مدونة البورصة" : "Bourse Blog"}</p>
            <h1 className="mt-3 max-w-3xl text-4xl font-black tracking-tight md:text-5xl">
              {isAr ? "مقالات تعليمية تظهر أولاً بأول" : "Educational articles, latest first"}
            </h1>
            <p className="mt-4 max-w-2xl text-white/70">
              {isAr
                ? "اقرأ أحدث المقالات والرؤى التي ينشرها فريق المنصة، متاحة للجميع."
                : "Read the latest platform articles and insights, available to everyone."}
            </p>
          </div>
        </section>

        <section className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
          {loading ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500">
              {isAr ? "جاري تحميل المقالات..." : "Loading articles..."}
            </div>
          ) : list.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
              <h2 className="text-xl font-bold">{isAr ? "لا توجد مقالات منشورة بعد" : "No published posts yet"}</h2>
              <p className="mt-2 text-slate-500">
                {isAr ? "ستظهر المقالات هنا بمجرد نشرها من لوحة التحكم." : "Published admin posts will appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {featured && (
                <Link
                  href={`/blog/${featured.slug || featured.id}`}
                  className="group grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl lg:grid-cols-[1.1fr_0.9fr]"
                >
                  <div className="relative min-h-[260px]">
                    <Image
                      src={postImage(featured.image)}
                      alt={titleOf(featured)}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 55vw, 100vw"
                    />
                  </div>
                  <div className="flex flex-col justify-center p-6 sm:p-8">
                    <span className="mb-3 w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-[#0EA5E9]">
                      {featured.category || (isAr ? "مقال مميز" : "Featured")}
                    </span>
                    <h2 className="text-2xl font-black leading-tight md:text-3xl">{titleOf(featured)}</h2>
                    <p className="mt-4 text-sm leading-7 text-slate-600">{excerptOf(featured)}...</p>
                    <div className="mt-6 flex items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <UserRound className="h-4 w-4" />
                        {featured.author || "Goals Targets"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-4 w-4" />
                        {featured.createdAt ? new Date(featured.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US") : ""}
                      </span>
                    </div>
                  </div>
                </Link>
              )}

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug || post.id}`}
                    className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div className="relative h-48">
                      <Image src={postImage(post.image)} alt={titleOf(post)} fill className="object-cover" sizes="(min-width: 1024px) 33vw, 100vw" />
                    </div>
                    <div className="p-5">
                      <p className="text-xs font-semibold text-[#0EA5E9]">{post.category || (isAr ? "مقال" : "Article")}</p>
                      <h3 className="mt-2 line-clamp-2 text-lg font-black">{titleOf(post)}</h3>
                      <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{excerptOf(post)}</p>
                      <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#102D44] group-hover:text-[#0EA5E9]">
                        {isAr ? "اقرأ المقال" : "Read post"} <ArrowLeft className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  )
}
