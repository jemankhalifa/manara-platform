"use client"

import React from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { Trophy, Medal, Award } from "lucide-react"

export interface LeaderboardEntry {
  rank: number
  userId: string
  name: string
  avatar: string | null
  balance: number
  totalEarned?: number
  tenant?: { id: string; name: string; logo: string | null; subdomain?: string } | null
}

interface LeaderboardViewProps {
  entries: LeaderboardEntry[]
  locale: "ar" | "en"
  title?: string
  compact?: boolean
  animated?: boolean
}

function rankIcon(rank: number) {
  if (rank === 1) return <Trophy className="w-5 h-5 text-[#FAAC0A]" />
  if (rank === 2) return <Medal className="w-5 h-5 text-[#94A3B8]" />
  if (rank === 3) return <Award className="w-5 h-5 text-[#CD7F32]" />
  return null
}

function EntryRow({
  entry,
  compact,
  isAr,
  animated,
  index,
}: {
  entry: LeaderboardEntry
  compact?: boolean
  isAr: boolean
  animated?: boolean
  index: number
}) {
  const content = (
    <>
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-black text-sm ${
          entry.rank === 1
            ? "bg-[#FAAC0A] text-[#072A52]"
            : entry.rank === 2
              ? "bg-[#E2E8F0] text-[#475569]"
              : entry.rank === 3
                ? "bg-[#FED7AA] text-[#9A3412]"
                : "bg-[#F1F5F9] text-[#64748B]"
        }`}
      >
        {entry.rank <= 3 ? rankIcon(entry.rank) : entry.rank}
      </div>

      <div className="relative h-10 w-10 shrink-0 rounded-full overflow-hidden bg-[#F1F5F9] ring-2 ring-white shadow-sm">
        {entry.avatar ? (
          <Image src={entry.avatar} alt={entry.name} fill className="object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-bold text-[#072A52]">
            {entry.name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-[#0F172A] truncate">{entry.name}</p>
        {entry.tenant && !compact && (
          <p className="text-[11px] text-[#94A3B8] truncate">{entry.tenant.name}</p>
        )}
      </div>

      <div className="text-end shrink-0">
        <p className="text-lg font-black text-[#072A52]">{entry.balance.toLocaleString()}</p>
        <p className="text-[10px] font-semibold text-[#FAAC0A] uppercase">
          {isAr ? "نقطة" : "pts"}
        </p>
      </div>
    </>
  )

  const className = `flex items-center gap-3 px-5 ${compact ? "py-3" : "py-4"} ${
    entry.rank <= 3 ? "bg-[#FAAC0A]/[0.03]" : ""
  } hover:bg-[#FAAC0A]/[0.06] transition-colors`

  if (animated) {
    return (
      <motion.div
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.06, duration: 0.35 }}
        className={className}
      >
        {content}
      </motion.div>
    )
  }

  return <div className={className}>{content}</div>
}

export function LeaderboardView({ entries, locale, title, compact, animated }: LeaderboardViewProps) {
  const isAr = locale === "ar"

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-8 text-center text-sm text-[#64748B]">
        {isAr ? "لا يوجد طلاب في الترتيب بعد" : "No students ranked yet"}
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white overflow-hidden shadow-sm">
      {title && (
        <div className="px-5 py-4 border-b border-[#E2E8F0]/60 bg-gradient-to-r from-[#072A52]/5 to-[#FAAC0A]/5">
          <h3 className="font-bold text-[#0F172A]">{title}</h3>
        </div>
      )}
      <div className="divide-y divide-[#E2E8F0]/60">
        {entries.map((entry, index) => (
          <EntryRow
            key={entry.userId}
            entry={entry}
            compact={compact}
            isAr={isAr}
            animated={animated}
            index={index}
          />
        ))}
      </div>
    </div>
  )
}

interface CentersLeaderboardProps {
  centers: Array<{ tenant: { id: string; name: string; logo: string | null; subdomain?: string }; topStudents: LeaderboardEntry[] }>
  locale: "ar" | "en"
}

export function CentersLeaderboardView({ centers, locale }: CentersLeaderboardProps) {
  const isAr = locale === "ar"

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {centers.map(({ tenant, topStudents }, ci) => (
        <motion.div
          key={tenant.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: ci * 0.1 }}
          className="rounded-2xl border border-[#E2E8F0]/60 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E2E8F0]/60 bg-gradient-to-r from-[#072A52] to-[#0a3568]">
            {tenant.logo ? (
              <Image src={tenant.logo} alt={tenant.name} width={36} height={36} className="rounded-lg object-contain bg-white/10" />
            ) : (
              <div className="h-9 w-9 rounded-lg bg-[#FAAC0A]/20 flex items-center justify-center text-[#FAAC0A] font-black">
                {tenant.name.charAt(0)}
              </div>
            )}
            <div>
              <h3 className="font-bold text-white">{tenant.name}</h3>
              <p className="text-[11px] text-white/60">{isAr ? "أفضل 10 طلاب" : "Top 10 students"}</p>
            </div>
          </div>
          <LeaderboardView entries={topStudents} locale={locale} compact animated />
        </motion.div>
      ))}
    </div>
  )
}
