"use client"

import Image from "next/image"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { TMCEDU_COLORS } from "@/lib/tmcedu"
import { TMCEDU_DEFAULT_TRUST_ITEMS, type TmceduTrustItem } from "@/lib/tmcedu-trust-data"
import { cn } from "@/lib/utils"

/** Row 1 reading order: بيئة آمنة → … → مدربون معتمدون */
const ROW1_ORDER = [4, 3, 2, 1, 0]
/** Row 2 reading order: ضمان استرجاع → … → متابعة شهرية */
const ROW2_ORDER = [8, 7, 6, 5]

/** Zigzag: baseline → down → up → down → up */
const ROW1_OFFSETS = [0, 36, -22, 36, -22]
/** Row 2: opposite rhythm — starts high → low → high → low */
const ROW2_OFFSETS = [-28, 32, -28, 32]

const SNAKE_PATHS = {
  row1: "M 100,48 C 185,48 215,82 300,82 C 385,82 415,28 500,28 C 585,28 615,82 700,82 C 785,82 815,28 900,28",
  row2: "M 125,28 C 210,28 240,78 375,78 C 460,78 490,28 625,28 C 710,28 740,78 875,78",
} as const

function TrustCard({
  icon,
  title,
  description,
  isRtl,
}: {
  icon: string
  title: string
  description: string
  isRtl: boolean
}) {
  const lines = description.split("\n").filter(Boolean)

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-2xl border border-[#21aee6]/25 bg-white px-4 py-6 text-center shadow-[0_8px_30px_rgba(15,23,42,0.06)] sm:px-5 sm:py-7",
        "transition-shadow hover:shadow-[0_12px_36px_rgba(33,174,230,0.12)]",
      )}
    >
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center sm:h-[72px] sm:w-[72px]">
        <Image
          src={icon}
          alt=""
          width={72}
          height={72}
          className="h-full w-full object-contain"
          unoptimized
          aria-hidden
        />
      </div>
      <h3 className="text-base font-bold leading-snug text-[#0a2540] sm:text-[17px]">{title}</h3>
      {lines.length > 0 ? (
        <p
          className={cn(
            "mt-3 text-sm leading-relaxed text-slate-600",
            isRtl ? "text-right sm:text-center" : "text-center",
          )}
        >
          {lines.map((line, idx) => (
            <span key={idx} className="block">
              {line}
            </span>
          ))}
        </p>
      ) : null}
    </article>
  )
}

function SnakeConnectorPath({
  pathD,
  viewBox,
  className,
  flipHorizontal = false,
}: {
  pathD: string
  viewBox: string
  className?: string
  flipHorizontal?: boolean
}) {
  const markerId = `tmcedu-trust-arrow-${pathD.length}-${flipHorizontal ? "rtl" : "ltr"}`
  const vbW = Number(viewBox.split(" ")[2]) || 1000

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute inset-x-0 top-6 z-0 h-[110px] w-full", className)}
      aria-hidden
    >
      <defs>
        <marker
          id={markerId}
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill={TMCEDU_COLORS.cyan} fillOpacity={0.55} />
        </marker>
      </defs>
      <g transform={flipHorizontal ? `scale(-1,1) translate(-${vbW},0)` : undefined}>
        <path
          d={pathD}
          fill="none"
          stroke={TMCEDU_COLORS.cyan}
          strokeWidth="2"
          strokeOpacity={0.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          markerEnd={`url(#${markerId})`}
        />
      </g>
    </svg>
  )
}

function SnakeTrustRowDesktop({
  items,
  yOffsets,
  pathD,
  pathViewBox,
  isRtl,
  rowClassName,
}: {
  items: TmceduTrustItem[]
  yOffsets: number[]
  pathD: string
  pathViewBox: string
  isRtl: boolean
  rowClassName?: string
}) {
  return (
    <div className={cn("relative min-h-[280px] pb-6 pt-10", rowClassName)}>
      <SnakeConnectorPath pathD={pathD} viewBox={pathViewBox} flipHorizontal={isRtl} />
      <div className="relative z-10 flex items-start gap-4 xl:gap-5">
        {items.map((item, idx) => (
          <div
            key={item.icon}
            className="min-w-0 flex-1"
            style={{ transform: `translateY(${yOffsets[idx] ?? 0}px)` }}
          >
            <TrustCard
              icon={item.icon}
              title={isRtl ? item.title_ar : item.title_en}
              description={isRtl ? item.desc_ar : item.desc_en}
              isRtl={isRtl}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

function SnakeTrustRowMobile({
  items,
  isRtl,
  className,
}: {
  items: TmceduTrustItem[]
  isRtl: boolean
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {items.map((item) => (
        <div key={item.icon}>
          <TrustCard
            icon={item.icon}
            title={isRtl ? item.title_ar : item.title_en}
            description={isRtl ? item.desc_ar : item.desc_en}
            isRtl={isRtl}
          />
        </div>
      ))}
    </div>
  )
}

export function TmceduTrustSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  const title = isAr
    ? sc?.tmcedu_trust_title || "لماذا يثق الأهل في TMC؟"
    : sc?.tmcedu_trust_title_en || "Why do parents trust TMC?"
  const subtitle = isAr
    ? sc?.tmcedu_trust_subtitle ||
      "نمنح طفلك تجربة تعليمية آمنة وفعّالة تصنع المستقبل"
    : sc?.tmcedu_trust_subtitle_en ||
      "We give your child a safe, effective learning experience that builds the future"

  const items = TMCEDU_DEFAULT_TRUST_ITEMS
  const topRow = ROW1_ORDER.map((i) => items[i])
  const bottomRow = ROW2_ORDER.map((i) => items[i])

  return (
    <section
      dir={dir}
      id="why-trust"
      className="relative bg-white py-16 sm:py-20 lg:py-24"
      aria-labelledby="tmcedu-trust-heading"
    >
      <div
        className="pointer-events-none absolute start-0 top-8 h-32 w-32 opacity-20 sm:h-40 sm:w-40"
        aria-hidden
      >
        <div className="h-full w-full rounded-full bg-[radial-gradient(circle,rgba(33,174,230,0.35),transparent_70%)]" />
      </div>

      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center sm:mb-12">
          <h2
            id="tmcedu-trust-heading"
            className="text-2xl font-black leading-tight sm:text-3xl lg:text-4xl"
            style={{ color: TMCEDU_COLORS.navy }}
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {subtitle}
            </p>
          ) : null}
        </div>

        {/*
          Do not use "hidden lg:block" — in this app's CSS cascade it stays display:none
          at every breakpoint. Scoped media queries below are reliable.
        */}
        <style>{`
          .tmcedu-trust-desktop { display: none; }
          .tmcedu-trust-mobile { display: block; }
          @media (min-width: 1024px) {
            .tmcedu-trust-desktop { display: block; }
            .tmcedu-trust-mobile { display: none; }
          }
        `}</style>

        <div className="tmcedu-trust-desktop relative space-y-4">
          <SnakeTrustRowDesktop
            items={topRow}
            yOffsets={ROW1_OFFSETS}
            pathD={SNAKE_PATHS.row1}
            pathViewBox="0 0 1000 100"
            isRtl={isRtl}
          />

          <SnakeTrustRowDesktop
            items={bottomRow}
            yOffsets={ROW2_OFFSETS}
            pathD={SNAKE_PATHS.row2}
            pathViewBox="0 0 1000 100"
            isRtl={isRtl}
            rowClassName="mx-auto max-w-5xl"
          />
        </div>

        <div className="tmcedu-trust-mobile">
          <SnakeTrustRowMobile items={topRow} isRtl={isRtl} />
          <SnakeTrustRowMobile items={bottomRow} isRtl={isRtl} className="mt-8" />
        </div>
      </div>
    </section>
  )
}
