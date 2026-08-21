"use client"

import Image from "next/image"
import Link from "next/link"
import { FileText, Video } from "lucide-react"
import { parseAnswerExplanation } from "@/lib/answer-explanation"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

type Props = {
  raw?: string | null
  locale?: "ar" | "en"
  className?: string
}

function mediaUrl(url?: string) {
  const raw = String(url || "").trim()
  if (!raw) return ""
  return toSameOriginUploadSrc(resolveImageUrl(raw, "")) || resolveImageUrl(raw, "") || raw
}

export function AnswerExplanationView({ raw, locale = "ar", className = "" }: Props) {
  const isAr = locale === "ar"
  const explanation = parseAnswerExplanation(raw)
  if (!explanation) return null

  if (explanation.mode === "text") {
    const text = (isAr ? explanation.textAr : explanation.text) || explanation.textAr || explanation.text
    if (!text?.trim()) return null
    return (
      <div className={`rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-2.5 text-sm text-[#334155] ${className}`}>
        <p className="mb-1 text-xs font-semibold text-sky-800">{isAr ? "التفسير" : "Explanation"}</p>
        <p className="whitespace-pre-wrap leading-relaxed">{text}</p>
      </div>
    )
  }

  const url = mediaUrl(explanation.url)
  if (!url) return null

  if (explanation.mode === "image") {
    return (
      <div className={`space-y-2 ${className}`}>
        <p className="text-xs font-semibold text-sky-800">{isAr ? "التفسير" : "Explanation"}</p>
        <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
          <div className="relative h-40 w-full">
            <Image src={url} alt="" fill className="object-contain" unoptimized />
          </div>
        </a>
      </div>
    )
  }

  if (explanation.mode === "pdf") {
    return (
      <div className={className}>
        <p className="mb-1 text-xs font-semibold text-sky-800">{isAr ? "التفسير" : "Explanation"}</p>
        <Link href={url} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <FileText className="h-4 w-4" />
          {isAr ? "عرض ملف PDF" : "View PDF"}
        </Link>
      </div>
    )
  }

  return (
    <div className={className}>
      <p className="mb-1 text-xs font-semibold text-sky-800">{isAr ? "التفسير" : "Explanation"}</p>
      <Link href={url} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <Video className="h-4 w-4" />
        {isAr ? "عرض الفيديو" : "Watch video"}
      </Link>
    </div>
  )
}
