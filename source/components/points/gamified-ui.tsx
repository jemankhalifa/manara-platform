"use client"

import React from "react"
import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Star,
  Flame,
  Hexagon,
  Lock,
  ChevronLeft,
  ChevronRight,
  Zap,
  BookOpen,
  Rocket,
  Award,
  Target,
  Clock,
} from "lucide-react"
import { AnimatedCounter } from "./animated-counter"
import { CENTARY_THEME } from "@/lib/centary-theme"

export const GAMIFY = {
  bg: "linear-gradient(180deg, #051d38 0%, #072A52 45%, #051d38 100%)",
  card: "bg-[#0a2847]/80 border border-white/10 backdrop-blur-md",
  cardHover: "hover:border-[#FAAC0A]/30 transition-all",
  gold: CENTARY_THEME.gold,
  navy: CENTARY_THEME.navy,
}

export function GamifiedShell({
  children,
  fullWidth = false,
}: {
  children: React.ReactNode
  fullWidth?: boolean
}) {
  return (
    <div
      className="relative -mx-4 sm:-mx-6 lg:-mx-8 -mt-2 mb-[-2rem] min-h-[calc(100dvh-5rem)] px-4 sm:px-6 py-6 pb-24 overflow-hidden"
      style={{ background: GAMIFY.bg }}
    >
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#FAAC0A]/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-0 w-[300px] h-[300px] bg-[#FAAC0A]/8 rounded-full blur-3xl" />
      </div>
      <div className={`relative space-y-5 ${fullWidth ? "w-full max-w-none" : "max-w-lg mx-auto"}`}>{children}</div>
    </div>
  )
}

export function PointsTopBar({
  balance,
  title,
  isAr,
}: {
  balance: number
  title?: string
  isAr: boolean
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
        <Star className="w-4 h-4 text-[#FAAC0A]" fill="#FAAC0A" />
        <span className="text-sm font-black text-white">
          <AnimatedCounter value={balance} />
        </span>
      </div>
      <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">
        {title || (isAr ? "نظام النقاط" : "Points Hub")}
      </p>
    </div>
  )
}

export function ProfileRingHero({
  name,
  avatar,
  balance,
  level,
  roleLabel,
  streak,
  isAr,
}: {
  name: string
  avatar?: string | null
  balance: number
  level: number
  roleLabel: string
  streak: number
  isAr: boolean
}) {
  const progress = Math.min(100, (balance % 500) / 5 || (balance > 0 ? 20 : 0))
  const circumference = 2 * Math.PI * 42
  const offset = circumference - (progress / 100) * circumference

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center text-center"
    >
      <div className="relative mb-4">
        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <motion.circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="#FAAC0A"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />
          <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(250,172,10,0.2)" strokeWidth="2" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative h-[72px] w-[72px] rounded-full overflow-hidden ring-2 ring-[#FAAC0A]/50 shadow-[0_0_24px_rgba(250,172,10,0.35)]">
            {avatar ? (
              <Image src={avatar} alt={name} fill className="object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#FAAC0A] to-[#e09a09] text-2xl font-black text-[#072A52]">
                {name.charAt(0)}
              </div>
            )}
          </div>
        </div>
      </div>

      <h1 className="text-xl font-black text-white">{name}</h1>
      <p className="text-xs text-[#FAAC0A]/80 font-semibold mt-0.5">
        {isAr ? `المستوى ${level}` : `Level ${level}`} • {roleLabel}
      </p>

      <div className="flex gap-3 mt-4 w-full max-w-xs lg:max-w-none">
        <div className={`flex-1 ${GAMIFY.card} rounded-2xl px-3 py-2.5 flex items-center gap-2`}>
          <div className="h-8 w-8 rounded-xl bg-orange-500/20 flex items-center justify-center">
            <Flame className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-start">
            <p className="text-[10px] text-white/50">{isAr ? "سلسلة الإنجاز" : "Streak"}</p>
            <p className="text-sm font-black text-white">{streak} {isAr ? "يوم" : "days"}</p>
          </div>
        </div>
        <div className={`flex-1 ${GAMIFY.card} rounded-2xl px-3 py-2.5 flex items-center gap-2`}>
          <div className="h-8 w-8 rounded-xl bg-[#FAAC0A]/20 flex items-center justify-center">
            <Hexagon className="w-4 h-4 text-[#FAAC0A]" />
          </div>
          <div className="text-start">
            <p className="text-[10px] text-white/50">{isAr ? "رصيد النقاط" : "XP Balance"}</p>
            <p className="text-sm font-black text-[#FAAC0A]">{balance.toLocaleString()}</p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export function ChallengeCard({
  title,
  description,
  current,
  target,
  isAr,
}: {
  title: string
  description: string
  current: number
  target: number
  isAr: boolean
}) 
{
  const pct = Math.min(100, (current / target) * 100)
  return (
    
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.15 }}
      className={`${GAMIFY.card} ${GAMIFY.cardHover} rounded-2xl p-4`}
    >
      <div className="flex items-start gap-3">
        <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#FAAC0A] to-[#e09a09] flex items-center justify-center shrink-0 shadow-lg shadow-[#FAAC0A]/20">
          <Target className="w-5 h-5 text-[#072A52]" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-black text-white text-sm">{title}</h3>
          <p className="text-[11px] text-white/50 mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex justify-between text-[10px] font-bold mb-1.5">
          <span className="text-white/40">{isAr ? "التقدم" : "Progress"}</span>
          <span className="text-[#FAAC0A]">{current.toLocaleString()} / {target.toLocaleString()}</span>
        </div>
        <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
            className="h-full rounded-full bg-gradient-to-r from-[#072A52] via-[#FAAC0A] to-[#ffc94d]"
          />
        </div>
      </div>
    </motion.div>
  )
}

export function ReportsCard({
  attendance,
  activityBars,
  isAr,
}: {
  attendance: number
  activityBars: number[]
  isAr: boolean
}) {
  const maxBar = Math.max(...activityBars, 1)
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className={`${GAMIFY.card} rounded-2xl p-4`}
    >
      <h3 className="font-black text-white text-sm mb-4">{isAr ? "تقارير المتابعة" : "Progress Reports"}</h3>
      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-[11px] mb-1.5">
            <span className="text-white/50">{isAr ? "الالتزام والحضور" : "Attendance"}</span>
            <span className="font-black text-[#FAAC0A]">{attendance}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${attendance}%` }}
              transition={{ duration: 1, delay: 0.4 }}
              className="h-full rounded-full bg-gradient-to-r from-[#FAAC0A] to-[#ffc94d]"
            />
          </div>
        </div>
        <div>
          <p className="text-[11px] text-white/50 mb-2">{isAr ? "نشاط النقاط" : "Points Activity"}</p>
          <div className="flex items-end gap-1.5 h-12">
            {activityBars.map((v, i) => (
              <motion.div
                key={i}
                initial={{ height: 0 }}
                animate={{ height: `${(v / maxBar) * 100}%` }}
                transition={{ delay: 0.5 + i * 0.08, duration: 0.4 }}
                className="flex-1 rounded-t-md bg-gradient-to-t from-[#FAAC0A]/80 to-[#FAAC0A]/30 min-h-[4px]"
              />
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export function ScopeToggle({
  scope,
  onChange,
  isAr,
}: {
  scope: "tenant" | "global"
  onChange: (s: "tenant" | "global") => void
  isAr: boolean
}) {
  return (
    <div className="flex p-1 rounded-full bg-white/5 border border-white/10">
      {([
        { key: "tenant" as const, label: isAr ? "السنتر" : "Center" },
        { key: "global" as const, label: isAr ? "المنصة" : "Platform" },
      ]).map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`relative flex-1 py-2 px-4 rounded-full text-xs font-bold transition-colors ${
            scope === tab.key ? "text-[#072A52]" : "text-white/50"
          }`}
        >
          {scope === tab.key && (
            <motion.div
              layoutId="gamify-scope"
              className="absolute inset-0 bg-[#FAAC0A] rounded-full shadow-lg shadow-[#FAAC0A]/30"
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          )}
          <span className="relative">{tab.label}</span>
        </button>
      ))}
    </div>
  )
}

export function SectionHeader({
  title,
  action,
  actionHref,
  isRTL,
}: {
  title: string
  action?: string
  actionHref?: string
  isRTL?: boolean
}) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="font-black text-white text-base">{title}</h2>
      {action && actionHref && (
        <Link href={actionHref} className="flex items-center gap-0.5 text-[11px] font-bold text-[#FAAC0A]">
          {action}
          {isRTL ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </Link>
      )}
    </div>
  )
}

export function BadgesGrid({ balance, isAr }: { balance: number; isAr: boolean }) {
  const badges = [
    { icon: Clock, label: isAr ? "منضبط" : "Disciplined", min: 500, color: "from-cyan-500/30 to-cyan-600/20" },
    { icon: BookOpen, label: isAr ? "التميز" : "Excellence", min: 1000, color: "from-violet-500/30 to-violet-600/20" },
    { icon: Rocket, label: isAr ? "الصاروخ" : "Rocket", min: 2000, color: "from-orange-500/30 to-orange-600/20" },
    { icon: Award, label: isAr ? "الأسطورة" : "Legend", min: 5000, color: "from-[#FAAC0A]/30 to-[#FAAC0A]/10" },
  ]

  return (
    <div>
      <SectionHeader title={isAr ? "الأوسمة الرقمية" : "Digital Badges"} />
      <div className="grid grid-cols-4 gap-3 mt-3">
        {badges.map((b, i) => {
          const unlocked = balance >= b.min
          return (
            <motion.div
              key={b.label}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + i * 0.07 }}
              className={`flex flex-col items-center gap-1.5 ${!unlocked ? "opacity-40" : ""}`}
            >
              <div
                className={`relative h-14 w-14 rounded-2xl bg-gradient-to-br ${b.color} border border-white/10 flex items-center justify-center`}
              >
                <b.icon className={`w-6 h-6 ${unlocked ? "text-[#FAAC0A]" : "text-white/30"}`} />
                {!unlocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-2xl">
                    <Lock className="w-4 h-4 text-white/50" />
                  </div>
                )}
              </div>
              <span className="text-[9px] font-bold text-white/60 text-center leading-tight">{b.label}</span>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export function ActivityFeed({
  transactions,
  isAr,
  isRTL,
}: {
  transactions: Array<{ id: string; note?: string; type?: string; amount: number; createdAt: string; fromUserId?: string }>
  isAr: boolean
  isRTL?: boolean
}) {
  return (
    <div className={`${GAMIFY.card} rounded-2xl overflow-hidden`}>
      <div className="px-4 py-3 border-b border-white/5 flex items-center gap-2">
        <Zap className="w-4 h-4 text-[#FAAC0A]" />
        <span className="font-bold text-white text-sm">{isAr ? "آخر الإنجازات" : "Recent Wins"}</span>
      </div>
      {transactions.length === 0 ? (
        <p className="p-6 text-center text-xs text-white/40">{isAr ? "ابدأ واجمع أول نقطة!" : "Earn your first point!"}</p>
      ) : (
        <div className="divide-y divide-white/5">
          {transactions.slice(0, 5).map((tx, i) => (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, x: isRTL ? 12 : -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="px-4 py-3 flex justify-between items-center"
            >
              <div>
                <p className="text-xs font-semibold text-white">{tx.note || tx.type}</p>
                <p className="text-[10px] text-white/30">
                  {new Date(tx.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en", { day: "numeric", month: "short" })}
                </p>
              </div>
              <span className={`text-sm font-black ${tx.type === 'REWARD_REDEEM' ? 'text-red-400' : 'text-[#FAAC0A]'}`}>
                {tx.type === 'REWARD_REDEEM' ? `-${tx.amount}` : `+${tx.amount}`}
              </span>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

export function calcLevel(balance: number) {
  return Math.max(1, Math.floor(balance / 500) + 1)
}
