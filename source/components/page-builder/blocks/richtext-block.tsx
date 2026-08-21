"use client"

import React from "react"
import type { PageBuilderBlock } from "@/lib/tenant-theme"
import { useI18n } from "@/lib/i18n"

function pickLocalized(obj: any, locale: string, fallback?: string) {
  if (!obj || typeof obj !== "object") return fallback || ""
  const v = obj?.[locale] ?? obj?.en ?? obj?.ar
  return typeof v === "string" ? v : fallback || ""
}

function renderPlainParagraphs(text: string) {
  const parts = String(text || "")
    .split(/\n{2,}/g)
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.map((p, idx) => (
    <p key={idx} className="mt-4 leading-relaxed text-slate-600">
      {p}
    </p>
  ))
}

export function RichTextBlock({ block }: { block: PageBuilderBlock }) {
  const { locale, dir } = useI18n()
  const data: any = block.data || {}
  const title = pickLocalized(data.title, locale, "")
  const body = pickLocalized(data.body, locale, "")

  return (
    <section dir={dir} className="py-12 sm:py-16 bg-[var(--color-body-bg)]">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-5xl rounded-3xl border border-slate-200 bg-white p-7 sm:p-10 shadow-sm">
          {title ? (
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-medex-dark">
              {title}
            </h2>
          ) : null}
          <div className="mt-2">{renderPlainParagraphs(body)}</div>
        </div>
      </div>
    </section>
  )
}

