"use client"

import { useMemo } from "react"
import Image from "next/image"
import Link from "next/link"
import { FileText, Calendar, ArrowLeft } from "lucide-react"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { MATHAPEX_TESTS_ANCHOR, MATHAPEX_TESTS_PATH } from "@/lib/mathapex"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

type PublicTest = {
  id: string
  title: string
  titleAr?: string | null
  coverUrl?: string | null
  examMonth: number
  examYear: number
  questionsCount?: number
}

const MONTHS_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]
const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
]

function monthLabel(month: number, year: number, isAr: boolean) {
  const name = isAr ? MONTHS_AR[month - 1] : MONTHS_EN[month - 1]
  return `${name} ${year}`
}

function coverSrc(url?: string | null) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

export function MathapexTestsSection() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { data, loading } = useApi<PublicTest[]>(() => api.getPublicTests())
  const tests = Array.isArray(data) ? data : (data as { data?: PublicTest[] })?.data ?? []

  const featured = useMemo(() => {
    return [...tests]
      .sort((a, b) => b.examYear - a.examYear || b.examMonth - a.examMonth)
      .slice(0, 3)
  }, [tests])

  if (loading) {
    return (
      <section id={MATHAPEX_TESTS_ANCHOR} className="relative scroll-mt-24 bg-white py-16 sm:py-24">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          {isAr ? "جاري تحميل الاختبارات..." : "Loading tests..."}
        </div>
      </section>
    )
  }

  if (featured.length === 0) return null

  return (
    <section id={MATHAPEX_TESTS_ANCHOR} className="relative scroll-mt-24 overflow-hidden bg-white py-16 sm:py-24 lg:py-32">
      <div className="container mx-auto px-4">
        <div className="mb-12 text-center lg:mb-16">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-medex-red/35 bg-red-50 px-4 py-1.5 text-sm font-semibold text-medex-red">
            <FileText className="h-4 w-4" />
            {isAr ? "اختبارات سابقة" : "Past Tests"}
          </span>
          <h2 className="mb-4 font-medex text-3xl font-bold tracking-tight text-black sm:text-4xl lg:text-5xl">
            {isAr ? "تدرب على " : "Practice on "}
            <span className="text-medex-red">{isAr ? "اختبارات حقيقية" : "Real Tests"}</span>
          </h2>
          <p className="mx-auto max-w-lg text-base leading-relaxed text-neutral-600 sm:text-lg">
            {isAr
              ? "اختبارات تفاعلية مع مؤقت وآلة حاسبة بسيطة — مثل بنك الأسئلة والواجبات."
              : "Interactive tests with timer and a simple calculator — same experience as question bank and assignments."}
          </p>
        </div>

        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
          {featured.map((test) => {
            const title = isAr ? test.titleAr || test.title : test.title
            const cover = coverSrc(test.coverUrl)
            const interactive = (test.questionsCount ?? 0) > 0
            return (
              <article
                key={test.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#E2E8F0]">
                  {cover ? (
                    <Image src={cover} alt={title} fill className="object-cover transition group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <FileText className="h-12 w-12 text-[#94A3B8]" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#64748B]">
                    <Calendar className="h-3.5 w-3.5" />
                    {monthLabel(test.examMonth, test.examYear, isAr)}
                  </div>
                  <h3 className="mb-3 line-clamp-2 text-lg font-bold text-[#0F172A]">{title}</h3>
                  {(test.questionsCount ?? 0) > 0 && (
                    <p className="mb-4 text-sm text-[#64748B]">
                      {test.questionsCount} {isAr ? "سؤال" : "questions"}
                    </p>
                  )}
                  <div className="mt-auto">
                    {interactive ? (
                      <Link
                        href={`/tests/${test.id}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-medex-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-medex-red-dark"
                      >
                        {isAr ? "اختبار تفاعلي" : "Interactive test"}
                      </Link>
                    ) : (
                      <Link
                        href={MATHAPEX_TESTS_PATH}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
                      >
                        {isAr ? "عرض الاختبارات" : "View tests"}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <div className="mt-10 text-center">
          <Link
            href={MATHAPEX_TESTS_PATH}
            className="inline-flex items-center gap-2 rounded-xl border border-medex-red/30 bg-red-50 px-6 py-3 text-sm font-semibold text-medex-red transition hover:bg-red-100"
          >
            {isAr ? "عرض كل الاختبارات" : "View all tests"}
            <ArrowLeft className={`h-4 w-4 ${isAr ? "" : "rotate-180"}`} />
          </Link>
        </div>
      </div>
    </section>
  )
}
