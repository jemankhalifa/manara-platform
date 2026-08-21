"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import { FileText, Calendar, Download } from "lucide-react"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

type PublicTest = {
  id: string
  title: string
  titleAr?: string | null
  coverUrl?: string | null
  pdfUrl?: string | null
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
  return isAr ? `${name} ${year}` : `${name} ${year}`
}

function coverSrc(url?: string | null) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

export function MathapexTestsPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const [filterKey, setFilterKey] = useState<string>("all")

  const { data, loading } = useApi<PublicTest[]>(() => api.getPublicTests())
  const tests = Array.isArray(data) ? data : (data as { data?: PublicTest[] })?.data ?? []

  const periodOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: { key: string; month: number; year: number }[] = []
    for (const t of tests) {
      const key = `${t.examYear}-${t.examMonth}`
      if (seen.has(key)) continue
      seen.add(key)
      options.push({ key, month: t.examMonth, year: t.examYear })
    }
    options.sort((a, b) => b.year - a.year || b.month - a.month)
    return options
  }, [tests])

  const filtered = useMemo(() => {
    if (filterKey === "all") return tests
    const [y, m] = filterKey.split("-").map(Number)
    return tests.filter((t) => t.examYear === y && t.examMonth === m)
  }, [tests, filterKey])

  const stats = useMemo(() => {
    const months = new Set(periodOptions.map((p) => p.key))
    const years = periodOptions.map((p) => p.year)
    const minYear = years.length ? Math.min(...years) : null
    const maxYear = years.length ? Math.max(...years) : null
    return {
      total: tests.length,
      months: months.size,
      range: minYear && maxYear ? (minYear === maxYear ? String(minYear) : `${minYear}-${maxYear}`) : "—",
    }
  }, [tests.length, periodOptions])

  return (
    <div dir={dir} className="min-h-screen bg-[#F8FAFC]">
      <Navbar />

      <section className="relative overflow-hidden pt-28 pb-12">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white via-[#F8FAFC] to-[#F1F5F9]" />
        <div className="container relative mx-auto px-4 text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/35 bg-[color-mix(in_srgb,var(--color-primary)_12%,transparent)] px-4 py-1.5 text-sm font-semibold text-[var(--color-primary)]">
            <FileText className="h-4 w-4" />
            {isAr ? "اختبارات سابقة" : "Past Tests"}
          </span>
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-[#0F172A] md:text-5xl font-display">
            {isAr ? "تدرب على " : "Practice on "}
            <span className="text-[var(--color-primary)]">{isAr ? "اختبارات حقيقية" : "Real Tests"}</span>
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg text-[#64748B]">
            {isAr
              ? "اختبارات سابقة في الرياضيات والفيزياء — حمّل وابدأ التدريب."
              : "Past math and physics tests — download and start practicing."}
          </p>

          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-4 shadow-sm">
              <p className="text-2xl font-bold text-[var(--color-primary)]">{stats.total}</p>
              <p className="text-sm text-[#64748B]">{isAr ? "اختبار متاح" : "Tests Available"}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-4 shadow-sm">
              <p className="text-2xl font-bold text-[var(--color-primary)]">{stats.months}</p>
              <p className="text-sm text-[#64748B]">{isAr ? "شهر مغطى" : "Months Covered"}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-4 shadow-sm">
              <p className="text-2xl font-bold text-[var(--color-primary)]">{stats.range}</p>
              <p className="text-sm text-[#64748B]">{isAr ? "نطاق السنوات" : "Year Range"}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 pb-20">
        <div className="mx-auto max-w-5xl rounded-3xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterKey("all")}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                filterKey === "all"
                  ? "bg-[var(--color-primary)] text-white shadow-md shadow-red-500/20"
                  : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[var(--color-primary)]/30 hover:text-[var(--color-primary)]"
              }`}
            >
              {isAr ? "عرض الكل" : "Show All"}
            </button>
            {periodOptions.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setFilterKey(p.key)}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  filterKey === p.key
                    ? "bg-[var(--color-primary)] text-white shadow-md shadow-red-500/20"
                    : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[var(--color-primary)]/30 hover:text-[var(--color-primary)]"
                }`}
              >
                {monthLabel(p.month, p.year, isAr)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-[#64748B]">
            {isAr ? "لا توجد اختبارات بعد" : "No tests available yet"}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto mt-8 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((test) => {
              const title = isAr ? test.titleAr || test.title : test.title
              const cover = coverSrc(test.coverUrl)
              return (
                <article
                  key={test.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm transition hover:border-[var(--color-primary)]/30 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] bg-[#F1F5F9]">
                    {cover ? (
                      <Image src={cover} alt={title} fill className="object-cover" sizes="320px" unoptimized />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <FileText className="h-12 w-12 text-[#CBD5E1]" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-xs text-[#64748B]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                      {monthLabel(test.examMonth, test.examYear, isAr)}
                    </div>
                    <h3 className="mb-2 flex-1 text-base font-bold leading-snug text-[#0F172A]">{title}</h3>
                    {(test.questionsCount ?? 0) > 0 && (
                      <p className="mb-3 text-xs text-[#64748B]">
                        {test.questionsCount} {isAr ? "سؤال" : "questions"}
                      </p>
                    )}
                    {test.pdfUrl ? (
                      <a
                        href={test.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-hover)]"
                      >
                        <Download className="h-4 w-4" />
                        {isAr ? "تحميل" : "Download"}
                      </a>
                    ) : null}
                    {(test.questionsCount ?? 0) > 0 ? (
                      <Link
                        href={`/tests/${test.id}`}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                          test.pdfUrl
                            ? "mt-2 border border-[var(--color-primary)]/40 text-[var(--color-primary)] hover:bg-red-50"
                            : "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
                        }`}
                      >
                        <FileText className="h-4 w-4" />
                        {isAr ? "اختبار تفاعلي" : "Interactive test"}
                      </Link>
                    ) : !test.pdfUrl ? (
                      <span className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#94A3B8]">
                        <FileText className="h-4 w-4" />
                        {isAr ? "قريباً" : "Coming soon"}
                      </span>
                    ) : null}
                  </div>
                </article>
              )
            })}
          </motion.div>
        )}
      </div>

      <Footer />
    </div>
  )
}
