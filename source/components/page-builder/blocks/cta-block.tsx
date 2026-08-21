"use client"

import React from "react"
import Link from "next/link"
import type { PageBuilderBlock } from "@/lib/tenant-theme"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"

function pickLocalized(obj: any, locale: string, fallback?: string) {
  if (!obj || typeof obj !== "object") return fallback || ""
  const v = obj?.[locale] ?? obj?.en ?? obj?.ar
  return typeof v === "string" ? v : fallback || ""
}

export function CtaBlock({ block }: { block: PageBuilderBlock }) {
  const { locale, dir } = useI18n()
  const data: any = block.data || {}
  const title = pickLocalized(data.title, locale, "")
  const subtitle = pickLocalized(data.subtitle, locale, "")
  const note = pickLocalized(data.note, locale, "")
  const btn = data.button || {}

  return (
    <section dir={dir} className="py-14 sm:py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="rounded-3xl border border-red-100 bg-gradient-to-br from-red-50 to-white p-8 sm:p-12 text-center shadow-sm">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-medex-dark">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-3 text-slate-600">{subtitle}</p>
          ) : null}
          {btn?.href ? (
            <div className="mt-6 flex justify-center">
              <Link href={String(btn.href)}>
                <Button className="rounded-xl bg-medex-red hover:bg-medex-red-dark">
                  {pickLocalized(btn.label, locale, "Get started")}
                </Button>
              </Link>
            </div>
          ) : null}
          {note ? (
            <p className="mt-4 text-xs text-slate-500">{note}</p>
          ) : null}
        </div>
      </div>
    </section>
  )
}

