"use client"

import Link from "next/link"
import Image from "next/image"
import React, { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { useI18n } from "@/lib/i18n"
import { api } from "@/hooks/use-api"
import { toSameOriginUploadSrc } from "@/lib/utils"

type TrainerProfile = {
  title: string
  titleAr?: string
  content?: string
  contentAr?: string
  image?: string
  category?: string
  author?: string
}

export default function TrainerProfilePage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const params = useParams<{ slug: string }>()
  const slug = typeof params?.slug === "string" ? params.slug : ""
  const [trainer, setTrainer] = useState<TrainerProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    setLoading(true)
    api
      .getPublicTrainerBySlug(slug)
      .then((res: any) => {
        if (cancelled) return
        setTrainer((res?.data || res || null) as TrainerProfile | null)
      })
      .catch(() => {
        if (!cancelled) setTrainer(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  return (
    <main className="bg-[#F8FAFC] min-h-screen">
      <Navbar />
      <section className="py-14 sm:py-20">
        <div className="container mx-auto px-4 max-w-5xl">
          <Link href="/about" className="inline-flex text-sm font-semibold text-primary hover:text-primary/80 mb-6">
            {isAr ? "العودة إلى صفحة من نحن" : "Back to About"}
          </Link>

          {loading ? (
            <div className="rounded-3xl bg-white border border-[#E2E8F0]/70 p-10 text-center text-[#64748B]">
              {isAr ? "جاري تحميل الملف الشخصي..." : "Loading profile..."}
            </div>
          ) : !trainer ? (
            <div className="rounded-3xl bg-white border border-[#E2E8F0]/70 p-10 text-center text-[#64748B]">
              {isAr ? "لم يتم العثور على المدرب." : "Trainer not found."}
            </div>
          ) : (
            <article className="rounded-3xl bg-white border border-[#E2E8F0]/70 shadow-sm overflow-hidden">
              <div className="relative aspect-[4/5] w-full bg-[#F1F5F9] sm:max-w-2xl sm:mx-auto">
                <Image
                  src={toSameOriginUploadSrc(trainer.image || "") || trainer.image || "/placeholder.png"}
                  alt={isAr ? (trainer.titleAr || trainer.title) : trainer.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 672px"
                  className="object-contain object-center"
                />
              </div>
              <div className="p-7 sm:p-10">
                <h1 className="text-3xl sm:text-4xl font-bold text-medex-dark font-display mb-3">
                  {isAr ? (trainer.titleAr || trainer.title) : trainer.title}
                </h1>
                {/* <p className="text-[11px] font-semibold uppercase tracking-wider text-medex-red/75 mb-2">
                  {isAr ? "الدور المختصر" : "Short role"}
                </p> */}
                <p className="text-sm text-[#475569] leading-relaxed mb-8 whitespace-pre-line">
                  {isAr
                    ? trainer.category || trainer.author || "—"
                    : trainer.category || trainer.author || "—"}
                </p>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#64748B] mb-3">
                  {isAr ? "الملف التفصيلي" : "Detailed profile"}
                </p>
                <div className="text-[15px] sm:text-base leading-8 text-[#475569] whitespace-pre-line border-t border-[#E2E8F0]/80 pt-8">
                  {isAr ? (trainer.contentAr || trainer.content || "") : (trainer.content || trainer.contentAr || "")}
                </div>
              </div>
            </article>
          )}
        </div>
      </section>
      <Footer />
    </main>
  )
}
