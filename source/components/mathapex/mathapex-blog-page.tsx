"use client"

import Link from "next/link"
import Image from "next/image"
import { CalendarDays, UserRound, ArrowLeft } from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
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
  return toSameOriginUploadSrc(resolveImageUrl(src || "", "")) || ""
}

function excerpt(post: BlogPost, isAr: boolean) {
  const text = isAr ? post.contentAr || post.content || "" : post.content || post.contentAr || ""
  return text.replace(/\s+/g, " ").trim().slice(0, 140)
}

export function MathapexBlogPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { data: posts, loading } = useApi<BlogPost[]>(() => api.getPublicBlog({ limit: 30 }))
  const list = Array.isArray(posts) ? posts : (posts as { data?: BlogPost[] })?.data ?? []

  const titleOf = (post: BlogPost) => (isAr ? post.titleAr || post.title : post.title)

  return (
    <div dir={dir} className="min-h-screen bg-[var(--color-body-bg)] text-body-theme">
      <Navbar />
      <main>
        <section className="border-b border-gray-200/60 bg-white py-14 sm:py-16">
          <div className="container mx-auto px-4 text-center">
            <span className="mb-3 inline-block text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)]">
              {isAr ? "المدونة" : "Blog"}
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl font-display">
              {isAr ? "مقالات ونصائح تعليمية" : "Articles & Learning Tips"}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-body-theme-muted sm:text-lg">
              {isAr
                ? "اقرأ أحدث المقالات والمحتوى التعليمي من فريق MathApex Academy."
                : "Read the latest articles and educational content from MathApex Academy."}
            </p>
          </div>
        </section>

        <section className="container mx-auto px-4 py-12 sm:py-16">
          {loading ? (
            <div className="rounded-2xl border border-gray-200/60 bg-white p-10 text-center text-sm text-muted-foreground">
              {isAr ? "جاري تحميل المقالات..." : "Loading articles..."}
            </div>
          ) : list.length === 0 ? (
            <div className="rounded-2xl border border-gray-200/60 bg-white p-12 text-center">
              <h2 className="text-xl font-bold">{isAr ? "لا توجد مقالات منشورة بعد" : "No published posts yet"}</h2>
              <p className="mt-2 text-body-theme-muted">
                {isAr ? "ستظهر المقالات هنا بمجرد نشرها من لوحة التحكم." : "Posts will appear here once published from the admin panel."}
              </p>
            </div>
          ) : (
            <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((post) => {
                const cover = postImage(post.image)
                const href = `/blog/${post.slug || post.id}`
                return (
                  <Link
                    key={post.id}
                    href={href}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition hover:shadow-[0_12px_40px_rgba(0,0,0,0.1)]"
                  >
                    <div className="relative aspect-[16/10] bg-[#F8FAFC]">
                      {cover ? (
                        <Image
                          src={cover}
                          alt={titleOf(post)}
                          fill
                          className="object-cover transition group-hover:scale-[1.02]"
                          sizes="(max-width:768px) 100vw, 33vw"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#FFF5F5] to-[#F8FAFC] text-sm font-medium text-[#94A3B8]">
                          MathApex
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      {post.category ? (
                        <span className="mb-2 w-fit rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-primary)]">
                          {post.category}
                        </span>
                      ) : null}
                      <h2 className="line-clamp-2 text-lg font-bold leading-snug">{titleOf(post)}</h2>
                      {excerpt(post, isAr) ? (
                        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-body-theme-muted">
                          {excerpt(post, isAr)}...
                        </p>
                      ) : null}
                      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                        {post.author ? (
                          <span className="inline-flex items-center gap-1">
                            <UserRound className="h-3.5 w-3.5" />
                            {post.author}
                          </span>
                        ) : null}
                        {post.createdAt ? (
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3.5 w-3.5" />
                            {new Date(post.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                          </span>
                        ) : null}
                      </div>
                      <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)] group-hover:underline">
                        {isAr ? "اقرأ المقال" : "Read article"}
                        <ArrowLeft className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  )
}
