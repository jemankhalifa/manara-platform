"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowRight, CalendarDays, UserRound } from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { MathapexBlogPostPage } from "@/components/mathapex/mathapex-blog-post-page"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isMathapexTenant, isMathapexTenantHost } from "@/lib/mathapex"
import { isTenantPageEnabled } from "@/lib/tenant-theme"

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

export default function BlogDetailPage() {
  const params = useParams()
  const router = useRouter()
  const slug = String(params?.slug || "")
  const { locale, dir } = useI18n()
  const themeCtx = useThemeConfigOptional()
  const [mathapexHost, setMathapexHost] = useState(false)
  const isAr = locale === "ar"
  const themeReady = themeCtx?.ready ?? true
  const mathapexTenant =
    mathapexHost ||
    isMathapexTenant(themeCtx?.config?.tenantRequestHost, themeCtx?.config?.business_name, themeCtx?.config?.siteContent?.site_name)
  const blogAllowed = isTenantPageEnabled(themeCtx?.config?.pageConfig, "blog") && (themeCtx?.isFeatureEnabled("blog") ?? true)
  const { data: post, loading } = useApi<BlogPost>(() => api.getPublicBlogBySlug(slug), {
    deps: [slug],
    immediate: !mathapexTenant,
  })

  useEffect(() => {
    if (typeof window !== "undefined") {
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (themeReady && !mathapexTenant && !blogAllowed) router.replace("/")
  }, [themeReady, mathapexTenant, blogAllowed, router])

  if (mathapexTenant) {
    return <MathapexBlogPostPage slug={slug} />
  }

  const title = post ? (isAr ? post.titleAr || post.title : post.title) : ""
  const body = post ? (isAr ? post.contentAr || post.content || "" : post.content || post.contentAr || "") : ""

  if (themeReady && !blogAllowed) return null

  return (
    <div dir={dir} className="min-h-screen bg-[#F5F8FA] text-[#081827]">
      <Navbar />
      <main className="container mx-auto px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/blog" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#102D44] hover:text-[#0EA5E9]">
          <ArrowRight className="h-4 w-4" />
          {isAr ? "العودة للمدونة" : "Back to blog"}
        </Link>

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            {isAr ? "جاري تحميل المقال..." : "Loading post..."}
          </div>
        ) : !post ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
            <h1 className="text-xl font-bold">{isAr ? "المقال غير موجود" : "Post not found"}</h1>
          </div>
        ) : (
          <article className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
            <div className="relative h-[260px] md:h-[420px]">
              <Image src={postImage(post.image)} alt={title} fill className="object-cover" sizes="100vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#081827]/80 via-transparent to-transparent" />
              <div className="absolute bottom-0 p-6 text-white sm:p-8">
                <p className="mb-3 w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
                  {post.category || (isAr ? "مقال" : "Article")}
                </p>
                <h1 className="max-w-4xl text-3xl font-black leading-tight md:text-5xl">{title}</h1>
              </div>
            </div>
            <div className="border-b border-slate-100 px-6 py-4 text-sm text-slate-500 sm:px-8">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1">
                  <UserRound className="h-4 w-4" />
                  {post.author || "Goals Targets"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" />
                  {post.createdAt ? new Date(post.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US") : ""}
                </span>
              </div>
            </div>
            <div className="prose prose-slate max-w-none whitespace-pre-line px-6 py-8 leading-8 sm:px-8">{body}</div>
          </article>
        )}
      </main>
      <Footer />
    </div>
  )
}
