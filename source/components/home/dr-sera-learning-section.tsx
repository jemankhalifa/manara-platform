"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Brain } from "lucide-react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

const BRAND_STORY_IMAGES = [
  {
    src: "/embryobloom/brand-story-1.jpeg",
    alt: "EmbryoBloom clinical laboratory team",
  },
  {
    src: "/embryobloom/brand-story-2.jpeg",
    alt: "IVF laboratory with advanced embryology equipment",
  },
  {
    src: "/embryobloom/dr-sera-unique-side.jpeg",
    alt: "Embryologist at the microscope in an IVF laboratory",
  },
] as const

const BRAND_CAROUSEL_MS = 5500

function toBulletItems(raw: string | undefined, fallback: string[]): string[] {
  const source = String(raw || "")
    .split(/\r?\n|•|●|▪|-/g)
    .map((item) => item.replace(/^["'`\s]+|["'`\s]+$/g, "").trim())
    .filter(Boolean)
  return source.length > 0 ? source : fallback
}

const defaultLearningBullets = [
  "Real instructor-led training",
  "AI-supported case analysis",
  "Exposure to rare and complex scenarios",
  "A complete learning journey from basics to clinical decisions",
]

export default function DrSeraLearningSection() {
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent || {}
  const bullets = toBulletItems(sc.dr_sera_learning_unique_points_en, defaultLearningBullets)
  const [brandSlide, setBrandSlide] = useState(0)

  useEffect(() => {
    if (typeof window === "undefined") return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setInterval(() => {
      setBrandSlide((s) => (s + 1) % BRAND_STORY_IMAGES.length)
    }, BRAND_CAROUSEL_MS)
    return () => window.clearInterval(id)
  }, [])

  const n = BRAND_STORY_IMAGES.length
  const currentBrandImage = BRAND_STORY_IMAGES[brandSlide % n]

  return (
    <div className="rounded-3xl border border-[var(--color-body-text)]/10 bg-white px-6 py-8 shadow-sm sm:px-8 sm:py-10">
      <div className="grid gap-8 lg:grid-cols-[1.03fr_0.97fr]">
        <article className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-body-text)]/55">
            {sc.dr_sera_learning_badge_en || "AI-Powered Learning Experience"}
          </p>
          <h3 className="max-w-2xl text-2xl font-semibold leading-tight text-[var(--color-body-text)] sm:text-3xl">
            {sc.dr_sera_learning_title_en || "AI-Powered Learning Experience"}
          </h3>
          <p className="max-w-2xl text-[15px] leading-7 text-[var(--color-body-text)]/75">
            {sc.dr_sera_learning_intro_en || "At EmbryoBloom Academy, we integrate AI-inspired learning methods to enhance your clinical thinking. Through guided scenarios, interactive cases, and structured feedback, you will experience a modern and engaging approach to IVF education."}
          </p>
          <p className="text-sm font-semibold tracking-wide text-[var(--color-body-text)]/85">
            {sc.dr_sera_learning_meet_line_en || "Meet Dr. Sera - bloom lab"}
          </p>
          <div className="space-y-2">
            {/* <p className="text-sm font-semibold text-[var(--color-body-text)]/85">
              {sc.dr_sera_learning_content_badge_en || "Content"}
            </p> */}
            <p className="text-[15px] leading-7 text-[var(--color-body-text)]/75">
              {sc.dr_sera_learning_content_en || "At EmbryoBloom Academy, we combine real-time expert teaching with AI-powered case exploration. While our live sessions focus on hands-on skills and direct interaction, Dr. Sera AI brings you deeper insights from real laboratory scenarios that are often difficult to capture in real life."}
            </p>
          </div>
          <div className="relative min-h-[300px] overflow-hidden rounded-2xl border border-white/10 shadow-md sm:min-h-[360px] md:min-h-[400px]">
            <img
              src="/embryobloom/dr-sera-unique-side.jpeg"
              alt="Embryologist at the microscope in an IVF laboratory"
              className="absolute inset-0 h-full w-full object-cover"
              loading="lazy"
            />
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden
              style={{
                background:
                  "linear-gradient(to top, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.75) 22%, rgba(15, 23, 42, 0.35) 48%, rgba(15, 23, 42, 0.08) 72%, transparent 100%)",
              }}
            />
            <div className="relative z-10 flex min-h-[300px] flex-col justify-end p-5 sm:min-h-[360px] sm:p-6 md:min-h-[400px] md:p-8">
              <h4 className="text-lg font-semibold tracking-tight text-[#d4a574] sm:text-xl">
                {sc.dr_sera_learning_unique_title_en || "What makes it unique?"}
              </h4>
              <ul className="mt-3 max-w-xl space-y-2.5 text-sm leading-relaxed text-white/95 sm:text-[15px] sm:leading-7">
                {bullets.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Brain className="mt-0.5 h-4 w-4 shrink-0 text-[#d4a574]/90" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>

        <article className="flex h-full flex-col rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:p-7">
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            {sc.dr_sera_brand_story_badge_en || "Brand Story"}
          </h4>

          <div
            className="mx-auto mt-6 flex w-full max-w-[240px] justify-center sm:max-w-[260px]"
            aria-roledescription="carousel"
            aria-label="Brand story images"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-full border border-neutral-200/90 bg-neutral-100 shadow-inner ring-4 ring-white">
              <motion.div
                key={brandSlide}
                initial={{ opacity: 0.35 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.55, ease: "easeOut" }}
                className="absolute inset-0"
              >
                <img
                  src={currentBrandImage.src}
                  alt={currentBrandImage.alt}
                  className="h-full w-full object-cover object-center"
                  loading="lazy"
                />
              </motion.div>
            </div>
          </div>

          <p className="mt-6 flex-1 whitespace-pre-line text-start text-[15px] leading-7 text-neutral-600">
            {sc.dr_sera_brand_story_teaser_en || "In IVF, every detail matters... and every decision can change a life. Dr. Sera AI was designed as a virtual mentor to sharpen your clinical thinking through real laboratory scenarios and deeper case analysis."}
          </p>

          <Link
            href="/about/brand-story"
            className="mt-6 inline-flex w-fit items-center justify-center rounded-full bg-[#b59a6d] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a88a5c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b59a6d]"
          >
            {sc.dr_sera_brand_story_button_en || "Read Brand Story"}
          </Link>
        </article>
      </div>
    </div>
  )
}
