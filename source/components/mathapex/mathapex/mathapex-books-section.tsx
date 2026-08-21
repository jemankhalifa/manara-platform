"use client"

import { useEffect } from "react"
import Image from "next/image"
import { BookOpen } from "lucide-react"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { MATHAPEX_FURTHER_RESOURCES_ANCHOR } from "@/lib/mathapex"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

type PublicBook = {
  id: string
  title: string
  titleAr?: string | null
  coverUrl?: string | null
  pdfUrl: string
}

function bookCoverSrc(url?: string | null) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

export function MathapexBooksSection() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { data, loading } = useApi<PublicBook[]>(() => api.getPublicBooks())

  const books = Array.isArray(data) ? data : (data as { data?: PublicBook[] })?.data ?? []

  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== `#${MATHAPEX_FURTHER_RESOURCES_ANCHOR}`) return
    const timer = window.setTimeout(() => {
      document.getElementById(MATHAPEX_FURTHER_RESOURCES_ANCHOR)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    }, 150)
    return () => window.clearTimeout(timer)
  }, [loading, books.length])

  if (loading) {
    return (
      <section
        id={MATHAPEX_FURTHER_RESOURCES_ANCHOR}
        className="relative scroll-mt-24 overflow-hidden bg-white py-16 sm:py-24"
      >
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          {isAr ? "جاري تحميل الكتب..." : "Loading books..."}
        </div>
      </section>
    )
  }

  if (books.length === 0) return null

  return (
    <section
      id={MATHAPEX_FURTHER_RESOURCES_ANCHOR}
      className="relative scroll-mt-24 overflow-hidden bg-neutral-50 py-16 sm:py-24 lg:py-32"
    >
      <div className="container mx-auto px-4">
        <div className="mb-12 text-center lg:mb-16">
          <span className="mb-4 inline-block text-sm font-semibold uppercase tracking-wider text-medex-red">
            {isAr ? "مصادر إضافية" : "Further Resources"}
          </span>
          <h2 className="mb-4 font-medex text-3xl font-bold tracking-tight text-black sm:text-4xl lg:text-5xl">
            {isAr ? "الكتب والمصادر" : "Books & Resources"}
          </h2>
          <p className="mx-auto max-w-lg text-base leading-relaxed text-neutral-600 sm:text-lg">
            {isAr
              ? "حمّل الكتب والملفات التعليمية المتاحة."
              : "Download available educational books and files."}
          </p>
        </div>

        <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-8">
          {books.map((book) => {
            const title = isAr ? book.titleAr || book.title : book.title
            const cover = bookCoverSrc(book.coverUrl)
            return (
              <article
                key={book.id}
                className="flex w-[260px] flex-col items-center rounded-2xl bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.08)] transition hover:shadow-[0_12px_40px_rgba(0,0,0,0.12)] sm:w-[280px] sm:p-6"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#F8FAFC]">
                  {cover ? (
                    <Image
                      src={cover}
                      alt={title}
                      fill
                      className="object-cover"
                      sizes="280px"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <BookOpen className="h-10 w-10 text-[#CBD5E1]" />
                    </div>
                  )}
                </div>
                <h3 className="mt-5 w-full text-center text-base font-bold leading-snug text-[#1E293B] sm:text-lg">
                  {title}
                </h3>
                <a
                  href={book.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="mt-4 text-sm font-medium text-medex-red transition hover:text-medex-red-dark hover:underline"
                >
                  {isAr ? "تحميل ←" : "Download →"}
                </a>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
