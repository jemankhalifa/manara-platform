"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import { Crown } from "lucide-react"
import type { LeaderboardEntry } from "./leaderboard-view"

interface TopStudentsPodiumProps {
  entries: LeaderboardEntry[]
  locale: "ar" | "en"
  compact?: boolean
}

/** Visual order: 2nd, 1st, 3rd (matches reference layout) */
const podiumOrder = [1, 0, 2]

const sizeMap = {
  1: { circle: "h-[88px] w-[88px] sm:h-[100px] sm:w-[100px]", ring: "ring-[#FAAC0A] shadow-[0_0_32px_rgba(250,172,10,0.45)]", rank: "h-8 w-8 text-base" },
  2: { circle: "h-[72px] w-[72px] sm:h-[80px] sm:w-[80px]", ring: "ring-white/30", rank: "h-7 w-7 text-sm" },
  3: { circle: "h-[64px] w-[64px] sm:h-[72px] sm:w-[72px]", ring: "ring-[#CD7F32]/60", rank: "h-7 w-7 text-sm" },
}

export function TopStudentsPodium({ entries, locale, compact }: TopStudentsPodiumProps) {
  const isAr = locale === "ar"
  const top3 = entries.slice(0, 3)
  if (top3.length === 0) return null

  const ordered = podiumOrder.map((i) => top3[i]).filter(Boolean) as LeaderboardEntry[]

  return (
    <div className={`relative ${compact ? "py-2" : "py-4"}`}>
      <div className="flex items-end justify-center gap-4 sm:gap-8">
        {ordered.map((entry, vi) => {
          const rank = entry.rank as 1 | 2 | 3
          const cfg = sizeMap[rank] || sizeMap[3]
          const isFirst = rank === 1

          return (
            <motion.div
              key={entry.userId}
              initial={{ opacity: 0, y: 40, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 14, delay: vi * 0.12 }}
              className={`flex flex-col items-center ${isFirst ? "order-2 -mt-4" : vi === 0 ? "order-1" : "order-3"}`}
              style={{ flex: isFirst ? "0 0 auto" : undefined }}
            >
              {isFirst && (
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                  className="mb-1"
                >
                  <Crown className="w-7 h-7 text-[#FAAC0A]" fill="#FAAC0A" />
                </motion.div>
              )}

              <div className="relative mb-2">
                <div className={`relative rounded-full overflow-hidden ring-4 ${cfg.ring} ${cfg.circle}`}>
                  {entry.avatar ? (
                    <Image src={entry.avatar} alt={entry.name} fill className="object-cover" />
                  ) : (
                    <div
                      className={`flex h-full w-full items-center justify-center font-black ${
                        isFirst
                          ? "bg-gradient-to-br from-[#FAAC0A] to-[#e09a09] text-[#072A52] text-2xl"
                          : "bg-white/10 text-white text-xl"
                      }`}
                    >
                      {entry.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div
                  className={`absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center justify-center rounded-full font-black ${
                    isFirst
                      ? "bg-[#FAAC0A] text-[#072A52]"
                      : rank === 2
                        ? "bg-[#CBD5E1] text-[#475569]"
                        : "bg-[#CD7F32] text-white"
                  } ${cfg.rank}`}
                >
                  {rank}
                </div>
              </div>

              <p className="text-white font-bold text-xs text-center truncate max-w-[90px] sm:max-w-[110px]">
                {entry.name.split(" ")[0]}
              </p>
              <p className="text-[#FAAC0A] font-black text-sm mt-0.5">{entry.balance.toLocaleString()}</p>
              <p className="text-[9px] text-white/40 uppercase">{isAr ? "نقطة" : "pts"}</p>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
