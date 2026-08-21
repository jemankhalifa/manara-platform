"use client"

/**
 * Instructor / SME cards. `standalone` matches the course card media band (16:10, rounded-2xl)
 * with tagline, name, and bio in a bottom overlay. Other variants stay compact for grids.
 */

import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"
import { BookOpen, Star, Users, ArrowUpRight } from "lucide-react"
import { cn, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

export type InstructorExpertCardVariant = "standalone" | "horizontal" | "compact"

export interface InstructorExpertCardStats {
  rating?: number
  students?: number
  courses?: number
}

export interface InstructorExpertCardProps {
  variant?: InstructorExpertCardVariant
  instructorName: string
  /** Expertise line (sentence case over portrait; not forced uppercase). */
  tagline: string
  photoUrl: string
  bio?: string
  href?: string
  dir?: "ltr" | "rtl"
  stats?: InstructorExpertCardStats
  className?: string
  /** Extra classes on non-poster variants / outer wrapper. */
  cardClassName?: string
  /** Merged onto the standalone poster `<article>` (e.g. override `aspect-[16/10]`). */
  posterClassName?: string
}

const FALLBACK_AVATAR = "/user-avatar.png"

function normalizePhoto(url: string): string {
  const u = toSameOriginUploadSrc(resolveImageUrl(url.trim(), "")) || url.trim()
  return u || FALLBACK_AVATAR
}

function StatsRow({
  stats,
  compact,
  className,
  overlay,
}: {
  stats: InstructorExpertCardStats
  compact?: boolean
  className?: string
  /** Light text on dark gradient (instructor poster overlay). */
  overlay?: boolean
}) {
  const hasAny =
    (stats.rating != null && stats.rating > 0) ||
    stats.students != null ||
    stats.courses != null
  if (!hasAny) return null
  const text = compact ? "text-xs" : "text-sm"
  if (overlay) {
    return (
      <div className={cn("mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white sm:text-sm", className)}>
        {stats.rating != null && stats.rating > 0 && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
            {stats.rating.toFixed(1)}
          </span>
        )}
        {stats.students != null && (
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <Users className="h-3.5 w-3.5 shrink-0 text-white/55" />
            {stats.students.toLocaleString()}
          </span>
        )}
        {stats.courses != null && (
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-white/55" />
            {stats.courses}
          </span>
        )}
      </div>
    )
  }
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-400",
        text,
        className
      )}
    >
      {stats.rating != null && stats.rating > 0 && (
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
          <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
          {stats.rating.toFixed(1)}
        </span>
      )}
      {stats.students != null && (
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          {stats.students.toLocaleString()}
        </span>
      )}
      {stats.courses != null && (
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          {stats.courses}
        </span>
      )}
    </div>
  )
}

/** Same media band as course card (`aspect-[16/10]`, `rounded-2xl`); name + bio in bottom overlay. */
function InstructorPosterArticle({
  instructorName,
  tagline,
  bio,
  imgSrc,
  setImgSrc,
  instructorNameForAlt,
  dir,
  href,
  stats,
  posterClassName,
}: {
  instructorName: string
  tagline: string
  bio?: string
  imgSrc: string
  setImgSrc: (s: string) => void
  instructorNameForAlt: string
  dir: "ltr" | "rtl"
  href?: string
  stats?: InstructorExpertCardStats
  posterClassName?: string
}) {
  const bioText = (bio || "").trim()

  return (
    <article
      dir={dir}
      className={cn(
        "group relative w-full overflow-hidden rounded-2xl border border-slate-700/80 bg-[#1a1d23] shadow-md ring-1 ring-black/30",
        "aspect-[16/10]",
        posterClassName
      )}
    >
      <Image
        src={imgSrc}
        alt={instructorNameForAlt}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover object-[center_20%] transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        loading="lazy"
        onError={() => setImgSrc(FALLBACK_AVATAR)}
      />

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-950/25 via-transparent to-stone-950/50 mix-blend-multiply"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_95%_90%_at_50%_35%,transparent_0%,rgba(0,0,0,0.2)_50%,rgba(0,0,0,0.55)_100%)]"
        aria-hidden
      />

      {href ? (
        <div className="pointer-events-none absolute end-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white opacity-0 ring-1 ring-white/20 transition-opacity duration-300 group-hover:opacity-100 sm:end-4 sm:top-4">
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </div>
      ) : null}

      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black via-black/85 to-transparent px-4 pb-4 pt-10 text-start sm:px-5 sm:pb-5 sm:pt-12">
        {tagline.trim() ? (
          <p className="line-clamp-2 text-pretty text-xs font-medium leading-snug text-white/75 sm:text-sm">
            {tagline}
          </p>
        ) : null}
        {tagline.trim() ? <div className="mt-2 h-0.5 w-8 rounded-full bg-white/90" aria-hidden /> : null}
        <h3 className={cn("font-bold tracking-tight text-white", tagline.trim() ? "mt-2" : "", "text-lg leading-tight sm:text-xl")}>
          {instructorName}
        </h3>
        {bioText ? (
          <p className="mt-1.5 line-clamp-3 text-pretty text-xs leading-relaxed text-white/85 sm:mt-2 sm:line-clamp-4 sm:text-[13px]">
            {bioText}
          </p>
        ) : null}
        {stats ? <StatsRow stats={stats} overlay /> : null}
      </div>
    </article>
  )
}

export function InstructorExpertCard({
  variant = "standalone",
  instructorName,
  tagline,
  photoUrl,
  bio,
  href,
  dir = "ltr",
  stats,
  className,
  cardClassName,
  posterClassName,
}: InstructorExpertCardProps) {
  const initial = normalizePhoto(photoUrl)
  const [imgSrc, setImgSrc] = useState(initial)
  useEffect(() => {
    setImgSrc(normalizePhoto(photoUrl))
  }, [photoUrl])

  const rtl = dir === "rtl"
  const showStats = Boolean(stats) && variant !== "standalone"

  const surface = cn(
    "relative overflow-hidden rounded-2xl border border-slate-600/35 bg-gradient-to-br from-[#0b1220] via-[#111827] to-[#070d16]",
    "shadow-[0_20px_50px_-12px_rgba(0,0,0,0.55)] transition-all duration-300",
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-2xl before:bg-gradient-to-t before:from-teal-950/15 before:via-transparent before:to-slate-500/10",
    "hover:border-teal-500/30 hover:shadow-[0_28px_60px_-14px_rgba(15,118,110,0.12)]",
    variant === "compact" && "hover:-translate-y-0.5",
    variant !== "compact" && variant !== "standalone" && "hover:-translate-y-1",
    cardClassName
  )

  const imageBlock = (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden bg-slate-900/80 ring-1 ring-white/10",
        variant === "horizontal" && "h-[7.5rem] w-[7.5rem] sm:h-36 sm:w-36 rounded-2xl",
        variant === "compact" && "h-[4.5rem] w-[4.5rem] rounded-xl sm:h-[5.25rem] sm:w-[5.25rem]"
      )}
    >
      <Image
        src={imgSrc}
        alt={instructorName}
        fill
        sizes={variant === "horizontal" ? "144px" : "96px"}
        className="object-cover"
        loading="lazy"
        onError={() => setImgSrc(FALLBACK_AVATAR)}
      />
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]" />
    </div>
  )

  const textBlock = (
    <div
      className={cn(
        "relative flex min-w-0 flex-1 flex-col justify-center gap-1",
        variant === "horizontal" && "gap-1.5",
        variant === "compact" && "gap-0.5"
      )}
    >
      <p
        className={cn(
          "font-semibold uppercase tracking-[0.14em] text-slate-400",
          variant === "horizontal" && "text-[10px] sm:text-[11px]",
          variant === "compact" && "text-[10px] leading-snug line-clamp-2"
        )}
      >
        {tagline}
      </p>
      <h3
        className={cn(
          "font-bold tracking-tight text-white",
          variant === "horizontal" && "text-lg sm:text-xl",
          variant === "compact" && "text-base font-bold leading-snug line-clamp-2 sm:text-[17px]"
        )}
      >
        {instructorName}
      </h3>
      {showStats && stats ? (
        <StatsRow
          stats={stats}
          compact={variant === "horizontal" || variant === "compact"}
          className={undefined}
        />
      ) : null}
    </div>
  )

  const arrowHint =
    href && variant !== "compact" && variant !== "standalone" ? (
      <div className="pointer-events-none absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-teal-500/15 text-teal-300 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <ArrowUpRight className="h-4 w-4" aria-hidden />
      </div>
    ) : null

  if (variant === "standalone") {
    const poster = (
      <InstructorPosterArticle
        instructorName={instructorName}
        tagline={tagline}
        bio={bio}
        stats={stats}
        imgSrc={imgSrc}
        setImgSrc={setImgSrc}
        instructorNameForAlt={instructorName}
        dir={dir}
        href={href}
        posterClassName={posterClassName}
      />
    )

    if (href) {
      return (
        <Link
          href={href}
          className={cn(
            "block w-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black",
            className
          )}
        >
          {poster}
        </Link>
      )
    }
    return <div className={cn("w-full", className)}>{poster}</div>
  }

  const body = (
    <article
      dir={dir}
      className={cn(
        "group relative p-4 sm:p-5",
        surface,
        variant === "horizontal" &&
          cn(
            "flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6",
            rtl && "sm:flex-row-reverse"
          ),
        variant === "compact" &&
          cn("flex flex-row items-center gap-3 sm:gap-4", rtl && "flex-row-reverse")
      )}
    >
      {variant === "horizontal" && arrowHint}
      {imageBlock}
      <div className="relative min-w-0 flex-1">{textBlock}</div>
      {href && variant === "compact" && (
        <ArrowUpRight
          className="h-4 w-4 shrink-0 text-slate-500 opacity-60 transition group-hover:text-teal-300 group-hover:opacity-100"
          aria-hidden
        />
      )}
    </article>
  )

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          "block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1220]",
          className
        )}
      >
        {body}
      </Link>
    )
  }

  return <div className={className}>{body}</div>
}
