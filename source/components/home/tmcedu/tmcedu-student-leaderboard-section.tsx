"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import { m } from "framer-motion"
import { Loader2, Trophy } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { useApi, api } from "@/hooks/use-api"
import { TMCEDU_COLORS } from "@/lib/tmcedu"
import {
  TMCEDU_DEFAULT_GRADE_BAND,
  TMCEDU_GRADE_BANDS,
  type TmceduGradeBand,
} from "@/lib/tmcedu-leaderboard"
import { cn, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

type LeaderboardRow = {
  rank: number
  name: string
  avatar: string | null
  totalXp: number
  level: number
  grade: number | null
}

function avatarSrc(raw?: string | null): string {
  if (!raw) return ""
  return toSameOriginUploadSrc(resolveImageUrl(raw, "")) || ""
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-black text-amber-700">
        1
      </span>
    )
  }
  if (rank === 2) {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-black text-slate-600">
        2
      </span>
    )
  }
  if (rank === 3) {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-black text-orange-700">
        3
      </span>
    )
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#21aee6]/10 text-sm font-bold text-[#0a2540]">
      {rank}
    </span>
  )
}

function StudentAvatar({ name, avatar }: { name: string; avatar: string | null }) {
  const src = avatarSrc(avatar)
  if (src) {
    return (
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-white shadow-sm">
        <Image
          src={src}
          alt={name}
          fill
          className="object-cover"
          sizes="44px"
          unoptimized={src.startsWith("/uploads")}
        />
      </div>
    )
  }
  return (
    <div
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white text-sm font-bold text-white shadow-sm"
      style={{ backgroundColor: TMCEDU_COLORS.cyan }}
    >
      {initials(name)}
    </div>
  )
}

export function TmceduStudentLeaderboardSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const primary = themeCtx?.config?.theme?.primary_color || TMCEDU_COLORS.cyan

  const [selectedBand, setSelectedBand] = useState<TmceduGradeBand>(TMCEDU_DEFAULT_GRADE_BAND)

  const { data: leaderboardRes, loading } = useApi<LeaderboardRow[]>(
    () =>
      api.getPublicStudentLeaderboard({
        gradeFrom: selectedBand.from,
        gradeTo: selectedBand.to,
        limit: 10,
      }),
    { deps: [selectedBand.from, selectedBand.to] },
  )

  const rows = useMemo(() => {
    const raw = leaderboardRes as LeaderboardRow[] | { data?: LeaderboardRow[] } | null
    if (Array.isArray(raw)) return raw
    return raw?.data ?? []
  }, [leaderboardRes])

  const title = isAr
    ? sc?.tmcedu_leaderboard_title || "لوحة المتصدرين"
    : sc?.tmcedu_leaderboard_title_en || "Student Leaderboard"
  const subtitle = isAr
    ? sc?.tmcedu_leaderboard_subtitle || "أبرز الطلاب حسب نقاط الخبرة في كل مرحلة دراسية"
    : sc?.tmcedu_leaderboard_subtitle_en || "Top students by experience points in each grade band"

  return (
    <section
      dir={dir}
      id="student-leaderboard"
      className="relative overflow-hidden bg-[#eef7fc] py-16 sm:py-20 lg:py-24"
      aria-labelledby="tmcedu-leaderboard-heading"
    >
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <m.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto mb-8 max-w-3xl text-center sm:mb-10"
        >
          <div
            className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: `${primary}20`, color: primary }}
          >
            <Trophy className="h-6 w-6" />
          </div>
          <h2
            id="tmcedu-leaderboard-heading"
            className="text-2xl font-black leading-tight sm:text-3xl lg:text-4xl"
            style={{ color: TMCEDU_COLORS.navy }}
          >
            {title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{subtitle}</p>
        </m.div>

        <div className="mb-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {TMCEDU_GRADE_BANDS.map((band) => {
            const active = selectedBand.id === band.id
            return (
              <button
                key={band.id}
                type="button"
                onClick={() => setSelectedBand(band)}
                className={cn(
                  "min-w-[88px] rounded-full px-4 py-2.5 text-center text-sm font-bold leading-tight transition-all sm:min-w-[96px] sm:px-5 sm:py-3",
                  active
                    ? "text-white shadow-md"
                    : "bg-white text-[#21aee6] shadow-sm hover:shadow-md",
                )}
                style={active ? { backgroundColor: primary } : undefined}
                aria-pressed={active}
              >
                {(isAr ? band.labelAr : band.labelEn).split("\n").map((line, idx) => (
                  <span key={idx} className={idx === 0 ? "block" : "block text-[13px] sm:text-sm"}>
                    {line}
                  </span>
                ))}
              </button>
            )
          })}
        </div>

        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-3xl overflow-hidden rounded-[1.75rem] border border-[#21aee6]/20 bg-white shadow-[0_12px_40px_rgba(33,174,230,0.12)]"
        >
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin" style={{ color: primary }} />
            </div>
          ) : rows.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-base font-semibold text-[#0a2540]">
                {isAr ? "لا يوجد طلاب في هذا الصف بعد" : "No students in this grade yet"}
              </p>
              <p className="mt-2 text-sm text-slate-500">
                {isAr
                  ? "سيظهر المتصدرون هنا عند تسجيل الصف واكتساب نقاط الخبرة."
                  : "Leaders will appear here once students have a grade and earn XP."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {rows.map((row) => (
                <li
                  key={`${row.rank}-${row.name}`}
                  className="flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5"
                >
                  <RankBadge rank={row.rank} />
                  <StudentAvatar name={row.name} avatar={row.avatar} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-[#0a2540]">{row.name}</p>
                    <p className="text-xs text-slate-500">
                      {isAr ? `مستوى ${row.level}` : `Level ${row.level}`}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-lg font-black" style={{ color: primary }}>
                      {row.totalXp.toLocaleString(isAr ? "ar-EG" : "en-US")}
                    </p>
                    <p className="text-xs font-semibold text-slate-500">{isAr ? "نقطة XP" : "XP"}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </m.div>
      </div>
    </section>
  )
}
