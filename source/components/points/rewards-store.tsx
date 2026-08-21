"use client"

import React, { useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Gift, ShoppingCart, Star, Loader2 } from "lucide-react"
import { GAMIFY, SectionHeader } from "./gamified-ui"

export interface StudentRewardItem {
  id: string
  title: string
  titleAr: string | null
  description: string | null
  descriptionAr: string | null
  imageUrl: string | null
  costPoints: number
  category: string
  stock: number | null
  redeemedCount: number
  tenant?: { id: string; name: string } | null
}

export function RewardCard({
  reward,
  balance,
  isAr,
  compact,
  redeeming,
  onRedeem,
}: {
  reward: StudentRewardItem
  balance: number
  isAr: boolean
  compact?: boolean
  redeeming?: string | null
  onRedeem?: (id: string) => void
}) {
  const title = isAr && reward.titleAr ? reward.titleAr : reward.title
  const desc = isAr && reward.descriptionAr ? reward.descriptionAr : reward.description
  const canAfford = balance >= reward.costPoints
  const outOfStock = reward.stock != null && reward.redeemedCount >= reward.stock
  const isRedeeming = redeeming === reward.id

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${GAMIFY.card} ${GAMIFY.cardHover} rounded-2xl overflow-hidden`}
    >
      <div className="h-20 bg-gradient-to-br from-[#072A52] to-[#0a3d6e] flex items-center justify-center relative overflow-hidden">
        {reward.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={reward.imageUrl} alt={title} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <Gift className="w-10 h-10 text-[#FAAC0A]/70" />
        )}
        {reward.category === "OFFER" && (
          <span className="absolute top-2 start-2 text-[9px] font-black px-2 py-0.5 rounded-full bg-orange-500 text-white">
            {isAr ? "عرض" : "OFFER"}
          </span>
        )}
      </div>
      <div className={compact ? "p-3" : "p-4"}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="font-black text-white text-sm">{title}</h4>
            {desc && <p className="text-[10px] text-white/40 mt-0.5 line-clamp-2">{desc}</p>}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Star className="w-3.5 h-3.5 text-[#FAAC0A]" fill="#FAAC0A" />
            <span className="font-black text-[#FAAC0A] text-sm">{reward.costPoints.toLocaleString()}</span>
          </div>
        </div>
        {onRedeem && (
          <button
            type="button"
            disabled={!canAfford || outOfStock || isRedeeming}
            onClick={() => onRedeem(reward.id)}
            className={`mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-black transition-all ${
              canAfford && !outOfStock
                ? "bg-gradient-to-r from-[#FAAC0A] to-[#ffc94d] text-[#072A52] shadow-lg shadow-[#FAAC0A]/20 hover:brightness-110"
                : "bg-white/5 text-white/30 cursor-not-allowed"
            }`}
          >
            {isRedeeming ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShoppingCart className="w-4 h-4" />
            )}
            {outOfStock
              ? isAr ? "نفذت الكمية" : "Out of stock"
              : canAfford
                ? isAr ? "استبدل الآن" : "Redeem Now"
                : isAr ? "نقاط غير كافية" : "Not enough points"}
          </button>
        )}
      </div>
    </motion.div>
  )
}

export function RewardsStorePreview({
  rewards,
  balance,
  isAr,
  isRTL,
  redeeming,
  onRedeem,
}: {
  rewards: StudentRewardItem[]
  balance: number
  isAr: boolean
  isRTL?: boolean
  redeeming?: string | null
  onRedeem?: (id: string) => void
}) {
  const preview = rewards.slice(0, 2)

  return (
    <div>
      <SectionHeader
        title={isAr ? "متجر المكافآت" : "Rewards Store"}
        action={isAr ? "عرض الكل" : "View All"}
        actionHref="/dashboard/rewards"
        isRTL={isRTL}
      />
      {preview.length === 0 ? (
        <p className="text-center text-xs text-white/40 py-6 mt-3">
          {isAr ? "لا توجد مكافآت متاحة حالياً" : "No rewards available yet"}
        </p>
      ) : (
        <div className="grid gap-3 mt-3">
          {preview.map((r) => (
            <RewardCard
              key={r.id}
              reward={r}
              balance={balance}
              isAr={isAr}
              compact
              redeeming={redeeming}
              onRedeem={onRedeem}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function RewardsStoreFull({
  rewards,
  balance,
  isAr,
  redeeming,
  onRedeem,
}: {
  rewards: StudentRewardItem[]
  balance: number
  isAr: boolean
  redeeming?: string | null
  onRedeem: (id: string) => void
}) {
  const offers = rewards.filter((r) => r.category === "OFFER")
  const regular = rewards.filter((r) => r.category !== "OFFER")

  return (
    <div className="space-y-6">
      {offers.length > 0 && (
        <div>
          <h2 className="font-black text-white text-base mb-3">{isAr ? "🔥 العروض" : "🔥 Offers"}</h2>
          <div className="grid gap-3">
            {offers.map((r) => (
              <RewardCard key={r.id} reward={r} balance={balance} isAr={isAr} redeeming={redeeming} onRedeem={onRedeem} />
            ))}
          </div>
        </div>
      )}
      <div>
        <h2 className="font-black text-white text-base mb-3">{isAr ? "🎁 المكافآت" : "🎁 Rewards"}</h2>
        {regular.length === 0 ? (
          <p className="text-center text-xs text-white/40 py-8">{isAr ? "لا توجد مكافآت" : "No rewards"}</p>
        ) : (
          <div className="grid gap-3">
            {regular.map((r) => (
              <RewardCard key={r.id} reward={r} balance={balance} isAr={isAr} redeeming={redeeming} onRedeem={onRedeem} />
            ))}
          </div>
        )}
      </div>
      <Link href="/dashboard/points" className="block text-center text-sm font-bold text-[#FAAC0A]">
        {isAr ? "← رجوع لنقاطي" : "Back to my points →"}
      </Link>
    </div>
  )
}
