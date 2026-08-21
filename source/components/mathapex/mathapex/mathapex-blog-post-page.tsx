"use client"

import Link from "next/link"
import Image from "next/image"
import { ArrowRight, CalendarDays, UserRound } from "lucide-react"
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

export function MathapexBlogPostPage({ slug }: { slug: string }) {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { data: post, loading } = useApi<BlogPost>(() => api.getPublicBlogBySlug(slug), { deps: [slug] })

  const title = post ? (isAr ? post.titleAr || post.title : post.title) : ""
  const body = post ? (isAr ? post.contentAr || post.content || "" : post.content || post.contentAr || "") : ""
  const cover = post ? postImage(post.image) : ""

  return (
    <div dir={dir} className="min-h-screen bg-[var(--color-body-bg)] text-body-theme">
      <Navbar />
      <main className="container mx-auto px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/blog"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)] hover:underline"
        >
          <ArrowRight className="h-4 w-4" />
          {isAr ? "العودة للمدونة" : "Back to blog"}
        </Link>

        {loading ? (
          <div className="rounded-2xl border border-gray-200/60 bg-white p-10 text-center text-sm text-muted-foreground">
            {isAr ? "جاري تحميل المقال..." : "Loading post..."}
          </div>
        ) : !post ? (
          <div className="rounded-2xl border border-gray-200/60 bg-white p-12 text-center">
            <h1 className="text-xl font-bold">{isAr ? "المقال غير موجود" : "Post not found"}</h1>
          </div>
        ) : (
          <article className="mx-auto max-w-4xl overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
            {cover ? (
              <div className="relative h-[240px] sm:h-[360px]">
                <Image src={cover} alt={title} fill className="object-cover" sizes="100vw" unoptimized />
              </div>
            ) : null}
            <div className="p-6 sm:p-10">
              {post.category ? (
                <span className="mb-3 inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
                  {post.category}
                </span>
              ) : null}
              <h1 className="text-2xl font-bold leading-tight sm:text-4xl font-display">{title}</h1>
              <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-gray-100 pb-5 text-sm text-[#64748B]">
                {post.author ? (
                  <span className="inline-flex items-center gap-1.5">
                    <UserRound className="h-4 w-4" />
                    {post.author}
                  </span>
                ) : null}
                {post.createdAt ? (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4" />
                    {new Date(post.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                ) : null}
              </div>
              <div className="prose prose-slate max-w-none whitespace-pre-line pt-6 text-base leading-8 text-body-theme">
                {body}
              </div>
            </div>
          </article>
        )}
      </main>
      <Footer />
    </div>
  )
}
