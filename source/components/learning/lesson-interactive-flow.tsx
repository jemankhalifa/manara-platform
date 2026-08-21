"use client"

import { useState, useMemo } from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { InteractiveFlowContent, FlowStep } from "@/lib/interactive-lesson-types"

function getFullUrl(path: string): string {
  if (!path) return ""
  if (path.startsWith("http")) return path
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") || ""
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`
}

interface Props {
  content: InteractiveFlowContent
  locale: "ar" | "en"
  dir: "ltr" | "rtl"
  onComplete?: () => void
}

export default function LessonInteractiveFlow({ content, locale, dir, onComplete }: Props) {
  const isAr = locale === "ar"
  const [linearIndex, setLinearIndex] = useState(0)
  const [currentNodeId, setCurrentNodeId] = useState(
    content.startNodeId || content.steps[0]?.id || ""
  )

  const currentStep: FlowStep | undefined = useMemo(() => {
    if (content.mode === "linear") return content.steps[linearIndex]
    return content.steps.find((s) => s.id === currentNodeId) ?? content.steps[0]
  }, [content, linearIndex, currentNodeId])

  const isEndNode =
    content.mode === "branching" &&
    currentStep &&
    (!currentStep.choices || currentStep.choices.length === 0)

  const isLastLinear =
    content.mode === "linear" && linearIndex >= content.steps.length - 1

  const title = isAr ? currentStep?.titleAr || currentStep?.title : currentStep?.title || currentStep?.titleAr
  const body = isAr ? currentStep?.bodyAr || currentStep?.body : currentStep?.body || currentStep?.bodyAr

  const goNextLinear = () => {
    if (linearIndex < content.steps.length - 1) {
      setLinearIndex((i) => i + 1)
    } else {
      onComplete?.()
    }
  }

  const goPrevLinear = () => setLinearIndex((i) => Math.max(0, i - 1))

  if (!currentStep) return null

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8" dir={dir}>
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm"
        >
          {title && <h2 className="text-xl font-bold text-[#0F172A] mb-4">{title}</h2>}
          {currentStep.mediaUrl && (
            <div className="relative w-full aspect-video mb-4 rounded-xl overflow-hidden bg-slate-100">
              <Image src={getFullUrl(currentStep.mediaUrl)} alt="" fill className="object-contain" unoptimized />
            </div>
          )}
          {body && (
            <div className="prose prose-sm max-w-none text-[#334155] whitespace-pre-wrap mb-6">{body}</div>
          )}

          {content.mode === "branching" && currentStep.choices && currentStep.choices.length > 0 && (
            <div className="space-y-2">
              {(currentStep.choices ?? []).map((ch) => (
                <Button
                  key={ch.id}
                  variant="outline"
                  className="w-full justify-start rounded-xl h-auto py-3 text-start"
                  onClick={() => setCurrentNodeId(ch.nextNodeId)}
                >
                  {isAr ? ch.labelAr || ch.label : ch.label}
                </Button>
              ))}
            </div>
          )}

          {content.mode === "linear" && (
            <div className="flex items-center justify-between gap-3 mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" onClick={goPrevLinear} disabled={linearIndex === 0} className="rounded-xl gap-1">
                <ChevronLeft className="w-4 h-4" />
                {isAr ? "السابق" : "Previous"}
              </Button>
              <span className="text-xs text-slate-500">
                {linearIndex + 1} / {content.steps.length}
              </span>
              <Button onClick={goNextLinear} className="rounded-xl gap-1 bg-primary">
                {isLastLinear ? (isAr ? "إنهاء" : "Finish") : isAr ? "التالي" : "Next"}
                {!isLastLinear && <ChevronRight className="w-4 h-4" />}
              </Button>
            </div>
          )}

          {isEndNode && (
            <Button onClick={() => onComplete?.()} className="w-full mt-4 rounded-xl bg-primary">
              {isAr ? "إنهاء الدرس" : "Complete lesson"}
            </Button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
