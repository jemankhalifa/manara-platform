"use client"

import Link from "next/link"
import Image from "next/image"
import { m } from "framer-motion"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { parseStudentProjectsGrid, type StudentProjectShowcase } from "@/lib/site-content-grids"
import {
  TMCEDU_DEFAULT_STUDENT_PROJECTS,
  TMCEDU_STUDENT_PROJECT_CARD_GRADIENTS,
  TMCEDU_STUDENT_PROJECTS_SLUG,
} from "@/lib/tmcedu"
import { cn, resolveImageUrl } from "@/lib/utils"

function resolveProjects(raw: string | undefined): StudentProjectShowcase[] {
  const parsed = parseStudentProjectsGrid(raw)
  return parsed.length > 0 ? parsed : [...TMCEDU_DEFAULT_STUDENT_PROJECTS]
}

export function TmceduStudentProjectsSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  const projects = resolveProjects(sc?.student_projects_json)
  const titleLead = isAr
    ? sc?.student_projects_title || "اكتشف"
    : sc?.student_projects_title_en || "Discover"
  const titleRest = isAr
    ? sc?.student_projects_title_suffix || "مشاريع الطلاب"
    : sc?.student_projects_title_suffix_en || "Students Projects"
  const subtitle = isAr
    ? sc?.student_projects_subtitle ||
      "استكشف مشاريع طلاب TMC المبرمجين"
    : sc?.student_projects_subtitle_en ||
      "Explore these projects by TMC coders"

  const trackRef = useRef<HTMLDivElement | null>(null)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const [offsetPx, setOffsetPx] = useState(0)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)

  const loopCards = useMemo(
    () => (projects.length > 3 ? [...projects, ...projects] : projects),
    [projects],
  )
  const shouldAutoLoop = projects.length > 3

  const measure = useCallback(() => {
    const track = trackRef.current
    const viewport = viewportRef.current
    if (!track || !viewport) return { trackWidth: 0, viewportWidth: 0, step: 0 }
    const trackWidth = track.scrollWidth
    const viewportWidth = viewport.clientWidth
    const firstCard = track.querySelector("article")
    const cardW = firstCard instanceof HTMLElement ? firstCard.getBoundingClientRect().width : 0
    const gap = 20
    const step = cardW > 0 ? cardW + gap : 0
    return { trackWidth, viewportWidth, step }
  }, [])

  const updateButtons = useCallback(() => {
    const { trackWidth, viewportWidth } = measure()
    const maxOffset = Math.max(0, trackWidth - viewportWidth)
    const loopWidth = shouldAutoLoop ? Math.max(0, trackWidth / 2) : 0
    if (shouldAutoLoop) {
      setCanPrev(true)
      setCanNext(loopWidth > 0)
      return
    }
    setCanPrev(offsetPx > 0)
    setCanNext(offsetPx < maxOffset)
  }, [measure, offsetPx, shouldAutoLoop])

  useEffect(() => {
    updateButtons()
    const onResize = () => updateButtons()
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [updateButtons, offsetPx])

  const nudge = useCallback(
    (dirSign: 1 | -1) => {
      const { trackWidth, viewportWidth, step } = measure()
      if (!trackWidth || !viewportWidth || !step) return
      const maxOffset = Math.max(0, trackWidth - viewportWidth)
      const loopWidth = shouldAutoLoop ? Math.max(0, trackWidth / 2) : 0
      setOffsetPx((prev) => {
        if (shouldAutoLoop && loopWidth > 0) {
          const next = prev + dirSign * step
          if (next < 0) return Math.max(0, loopWidth - step)
          if (next >= loopWidth) return 0
          return next
        }
        const next = prev + dirSign * step
        if (next < 0) return 0
        if (next > maxOffset) return maxOffset
        return next
      })
    },
    [measure, shouldAutoLoop],
  )

  useEffect(() => {
    if (!shouldAutoLoop) return
    const { trackWidth, viewportWidth, step } = measure()
    if (!trackWidth || !viewportWidth || !step) return
    const loopWidth = Math.max(0, trackWidth / 2)
    if (loopWidth <= 0) return

    const pxPerSecond = step / 4
    let raf = 0
    let lastTs = 0
    const animate = (ts: number) => {
      if (lastTs === 0) {
        lastTs = ts
        raf = window.requestAnimationFrame(animate)
        return
      }
      const dt = Math.max(0, (ts - lastTs) / 1000)
      lastTs = ts
      setOffsetPx((prev) => {
        const next = prev + pxPerSecond * dt
        return next >= loopWidth ? next - loopWidth : next
      })
      raf = window.requestAnimationFrame(animate)
    }
    raf = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(raf)
  }, [shouldAutoLoop, measure, projects.length])

  return (
    <section
      dir={dir}
      className="relative overflow-hidden bg-[#f4f7fb] py-16 sm:py-20 lg:py-24"
      aria-labelledby="tmcedu-student-projects-heading"
    >
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <m.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto mb-10 max-w-4xl text-center sm:mb-12"
        >
          <h2
            id="tmcedu-student-projects-heading"
            className="text-3xl font-black leading-tight text-[#0a1628] sm:text-4xl lg:text-[2.75rem]"
          >
            {titleLead} {titleRest}
          </h2>
          {subtitle ? (
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {subtitle}
            </p>
          ) : null}
        </m.div>

        <div className="relative">
          <div
            className="pointer-events-none absolute inset-y-0 start-0 z-10 w-12 sm:w-20"
            style={{ background: "linear-gradient(to right, #f4f7fb, transparent)" }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-y-0 end-0 z-10 w-12 sm:w-20"
            style={{ background: "linear-gradient(to left, #f4f7fb, transparent)" }}
            aria-hidden
          />

          <div ref={viewportRef} className="overflow-hidden pb-2" dir="ltr">
            <div
              ref={trackRef}
              className="flex w-max gap-5 will-change-transform"
              style={{
                transform: `translate3d(${-offsetPx}px, 0, 0)`,
                transition: shouldAutoLoop ? "none" : "transform 300ms ease-out",
              }}
            >
              {loopCards.map((project, idx) => {
                const title = isAr ? project.title_ar || project.title_en : project.title_en || project.title_ar
                const desc = isAr ? project.desc_ar || project.desc_en : project.desc_en || project.desc_ar
                const gradient =
                  TMCEDU_STUDENT_PROJECT_CARD_GRADIENTS[idx % TMCEDU_STUDENT_PROJECT_CARD_GRADIENTS.length]
                const imageSrc = project.image_url
                  ? resolveImageUrl(project.image_url, "")
                  : ""

                return (
                  <article
                    key={`${title}-${idx}`}
                    className="w-[280px] shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] sm:w-[320px]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                      {imageSrc ? (
                        imageSrc.toLowerCase().endsWith(".gif") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imageSrc}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <Image
                            src={imageSrc}
                            alt=""
                            fill
                            unoptimized
                            className="object-cover"
                            sizes="320px"
                          />
                        )
                      ) : (
                        <div
                          className={cn(
                            "flex h-full w-full items-center justify-center bg-gradient-to-br px-4 text-center",
                            gradient,
                          )}
                        >
                          <span className="text-lg font-bold text-white drop-shadow-sm sm:text-xl">
                            {title}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className={cn("p-5", isRtl ? "text-right" : "text-left")} dir={dir}>
                      <h3 className="text-lg font-bold text-[#0a1628]">{title}</h3>
                      {desc ? (
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{desc}</p>
                      ) : null}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          <div
            className={cn(
              "absolute bottom-4 z-20 flex items-center gap-2",
              isRtl ? "left-4" : "right-4",
            )}
            dir="ltr"
          >
            <button
              type="button"
              onClick={() => nudge(-1)}
              disabled={!canPrev}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-40"
              aria-label={isAr ? "السابق" : "Previous"}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => nudge(1)}
              disabled={!canNext}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-40"
              aria-label={isAr ? "التالي" : "Next"}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <m.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap"
        >
          <Button asChild size="lg" className="min-w-[180px] rounded-full px-8">
            <Link href="/contact">{isAr ? "احجز حصة مجانية" : "Book a Free Session"}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="min-w-[180px] rounded-full px-8">
            <Link href="/contact">{isAr ? "تواصل معنا" : "Contact Us"}</Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="min-w-[180px] rounded-full px-8">
            <Link href={`/${TMCEDU_STUDENT_PROJECTS_SLUG}`}>
              {isAr ? "المزيد من المشاريع" : "See More Projects"}
            </Link>
          </Button>
        </m.div>
      </div>
    </section>
  )
}
