"use client"

import { useState } from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { InteractiveImageContent } from "@/lib/interactive-lesson-types"

function getFullUrl(path: string): string {
  if (!path) return ""
  if (path.startsWith("http")) return path
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") || ""
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`
}

interface Props {
  content: InteractiveImageContent
  locale: "ar" | "en"
  dir: "ltr" | "rtl"
  openedIds?: string[]
  onOpenHotspot?: (id: string) => void
  onComplete?: () => void
}

export default function LessonInteractiveImage({
  content,
  locale,
  dir,
  openedIds = [],
  onOpenHotspot,
  onComplete,
}: Props) {
  const isAr = locale === "ar"
  const [activeId, setActiveId] = useState<string | null>(null)
  const opened = new Set(openedIds)

  const required = content.hotspots.filter((h) => h.required !== false)
  const allRequiredOpened = required.length === 0 || required.every((h) => opened.has(h.id))

  const active = content.hotspots.find((h) => h.id === activeId)

  const handleOpen = (id: string) => {
    setActiveId(id)
    onOpenHotspot?.(id)
    const nextOpened = new Set(opened).add(id)
    const req = content.hotspots.filter((h) => h.required !== false)
    if (req.every((h) => nextOpened.has(h.id))) {
      onComplete?.()
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6" dir={dir}>
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-100 border border-[#E2E8F0]">
        {content.imageUrl ? (
          <Image
            src={getFullUrl(content.imageUrl)}
            alt={isAr ? content.altAr || content.alt || "" : content.alt || ""}
            fill
            className="object-contain"
            unoptimized
          />
        ) : (
          <div className="flex items-center justify-center h-full text-slate-400">
            {isAr ? "لا توجد صورة" : "No image"}
          </div>
        )}
        {content.hotspots.map((h, i) => (
          <button
            key={h.id}
            type="button"
            className={`absolute w-8 h-8 -ml-4 -mt-4 rounded-full border-2 border-white shadow-lg text-xs font-bold transition-transform hover:scale-110 ${
              opened.has(h.id) ? "bg-emerald-500 text-white" : "bg-amber-500 text-white animate-pulse"
            }`}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            onClick={() => handleOpen(h.id)}
            aria-label={isAr ? h.titleAr || h.title : h.title}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <p className="text-center text-sm text-[#64748B] mt-3">
        {isAr
          ? "اضغط على النقاط المضيئة لاستكشاف المحتوى"
          : "Tap highlighted points to explore content"}
      </p>

      {allRequiredOpened && (
        <div className="text-center mt-4">
          <Button onClick={() => onComplete?.()} className="rounded-xl bg-primary">
            {isAr ? "إنهاء الدرس" : "Complete lesson"}
          </Button>
        </div>
      )}

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setActiveId(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-bold text-lg text-[#0F172A]">
                  {isAr ? active.titleAr || active.title : active.title}
                </h3>
                <button type="button" onClick={() => setActiveId(null)} className="p-1 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <p className="text-[#475569] whitespace-pre-wrap">
                {isAr ? active.contentAr || active.content : active.content}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
