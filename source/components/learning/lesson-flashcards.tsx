"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { ChevronLeft, ChevronRight, RotateCcw, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { FlashcardsContent, FlashcardProgressData, FlashcardProgressCardState } from "@/lib/interactive-lesson-types"

function getFullUrl(path: string): string {
  if (!path) return ""
  if (path.startsWith("http")) return path
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") || ""
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const DEFAULT_INTERVALS = [1, 3, 7, 14]

interface Props {
  content: FlashcardsContent
  locale: "ar" | "en"
  dir: "ltr" | "rtl"
  initialProgress?: FlashcardProgressData | null
  onProgressChange?: (data: FlashcardProgressData) => void
  onComplete?: () => void
}

export default function LessonFlashcards({
  content,
  locale,
  dir,
  initialProgress,
  onProgressChange,
  onComplete,
}: Props) {
  const isAr = locale === "ar"
  const [flipped, setFlipped] = useState(false)
  const [index, setIndex] = useState(0)
  const [viewed, setViewed] = useState<Set<string>>(
    () => new Set(initialProgress?.viewedCardIds ?? [])
  )
  const [cardStates, setCardStates] = useState<Record<string, FlashcardProgressCardState>>(
    initialProgress?.cards ?? {}
  )

  const deck = useMemo(() => {
    let cards = [...content.cards]
    if (content.settings?.shuffle) cards = shuffleArray(cards)
    return cards
  }, [content.cards, content.settings?.shuffle])

  const dueQueue = useMemo(() => {
    if (content.mode !== "spaced_repetition") return deck
    const now = Date.now()
    return deck.filter((c) => {
      const st = cardStates[c.id]
      if (!st) return true
      return new Date(st.nextReviewAt).getTime() <= now
    })
  }, [deck, content.mode, cardStates])

  const activeCards = content.mode === "spaced_repetition" ? dueQueue : deck
  const card = activeCards[index]
  const front = card ? (isAr ? card.frontAr || card.front : card.front || card.frontAr) : ""
  const back = card ? (isAr ? card.backAr || card.back : card.back || card.backAr) : ""

  const persist = useCallback(
    (patch: Partial<FlashcardProgressData>) => {
      const data: FlashcardProgressData = {
        type: "flashcards",
        mode: content.mode,
        viewedCardIds: Array.from(viewed),
        cards: cardStates,
        ...patch,
      }
      onProgressChange?.(data)
    },
    [content.mode, viewed, cardStates, onProgressChange]
  )

  useEffect(() => {
    if (card) {
      setViewed((prev) => {
        const next = new Set(prev).add(card.id)
        persist({ viewedCardIds: Array.from(next) })
        return next
      })
    }
  }, [card?.id])

  const rateCard = (quality: "again" | "good") => {
    if (!card) return
    const prev = cardStates[card.id]
    const intervals = content.settings?.reviewIntervals ?? DEFAULT_INTERVALS
    let repetitions = (prev?.repetitions ?? 0) + (quality === "good" ? 1 : 0)
    if (quality === "again") repetitions = 0
    const intervalDays = intervals[Math.min(repetitions, intervals.length - 1)] ?? 1
    const nextReviewAt = new Date(Date.now() + intervalDays * 86400000).toISOString()
    const nextStates = {
      ...cardStates,
      [card.id]: {
        interval: intervalDays,
        ease: prev?.ease ?? 2.5,
        nextReviewAt,
        repetitions,
        lastReviewedAt: new Date().toISOString(),
      },
    }
    setCardStates(nextStates)
    persist({ cards: nextStates })
    setFlipped(false)
    if (index < activeCards.length - 1) setIndex((i) => i + 1)
    else if (dueQueue.length <= 1 && content.mode === "spaced_repetition") onComplete?.()
    else if (viewed.size >= deck.length && content.mode === "flip") onComplete?.()
    else setIndex(0)
  }

  const allViewed = deck.every((c) => viewed.has(c.id))

  if (!card) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 text-center" dir={dir}>
        <p className="text-[#64748B] mb-4">
          {content.mode === "spaced_repetition"
            ? isAr
              ? "لا توجد بطاقات مستحقة اليوم"
              : "No cards due today"
            : isAr
              ? "لا توجد بطاقات"
              : "No cards"}
        </p>
        <Button onClick={() => onComplete?.()} className="rounded-xl">
          {isAr ? "إنهاء الدرس" : "Complete lesson"}
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-8" dir={dir}>
      <p className="text-center text-sm text-[#64748B] mb-4">
        {index + 1} / {activeCards.length}
        {content.mode === "flip" && allViewed && (
          <span className="block text-emerald-600 text-xs mt-1">
            {isAr ? "شاهدت كل البطاقات" : "All cards viewed"}
          </span>
        )}
      </p>

      <div
        className="relative h-64 cursor-pointer perspective-1000"
        onClick={() => setFlipped((f) => !f)}
      >
        <motion.div
          className={cn(
            "absolute inset-0 rounded-2xl border-2 border-[#E2E8F0] bg-white shadow-md flex flex-col items-center justify-center p-6 text-center",
            flipped && "opacity-0 pointer-events-none"
          )}
          animate={{ rotateY: flipped ? 90 : 0 }}
        >
          {card.imageUrl && (
            <div className="relative w-20 h-20 mb-3 rounded-lg overflow-hidden">
              <Image src={getFullUrl(card.imageUrl)} alt="" fill className="object-cover" unoptimized />
            </div>
          )}
          <p className="text-lg font-semibold text-[#0F172A]">{front}</p>
          <p className="text-xs text-[#94A3B8] mt-2">{isAr ? "اضغط للقلب" : "Tap to flip"}</p>
        </motion.div>
        <motion.div
          className={cn(
            "absolute inset-0 rounded-2xl border-2 border-primary/30 bg-primary/5 shadow-md flex flex-col items-center justify-center p-6 text-center",
            !flipped && "opacity-0 pointer-events-none"
          )}
        >
          <p className="text-lg font-medium text-[#0F172A]">{back}</p>
        </motion.div>
      </div>

      {content.mode === "spaced_repetition" && flipped && (
        <div className="flex gap-2 mt-4">
          <Button variant="outline" className="flex-1 rounded-xl" onClick={() => rateCard("again")}>
            <RotateCcw className="w-4 h-4 mr-1" />
            {isAr ? "مراجعة لاحقاً" : "Review later"}
          </Button>
          <Button className="flex-1 rounded-xl bg-primary" onClick={() => rateCard("good")}>
            <Check className="w-4 h-4 mr-1" />
            {isAr ? "أتقنتها" : "Got it"}
          </Button>
        </div>
      )}

      {content.mode === "flip" && (
        <div className="flex items-center justify-between mt-6">
          <Button
            variant="outline"
            size="icon"
            className="rounded-xl"
            disabled={index === 0}
            onClick={() => {
              setFlipped(false)
              setIndex((i) => Math.max(0, i - 1))
            }}
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          {allViewed && (
            <Button onClick={() => onComplete?.()} className="rounded-xl bg-primary">
              {isAr ? "إنهاء" : "Finish"}
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            className="rounded-xl"
            disabled={index >= activeCards.length - 1}
            onClick={() => {
              setFlipped(false)
              setIndex((i) => Math.min(activeCards.length - 1, i + 1))
            }}
          >
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      )}
    </div>
  )
}
