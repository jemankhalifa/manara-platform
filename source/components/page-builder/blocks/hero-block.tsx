"use client"

import React from "react"
import Image from "next/image"
import Link from "next/link"
import type { PageBuilderBlock } from "@/lib/tenant-theme"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"

function pickLocalized(obj: any, locale: string, fallback?: string) {
  if (!obj || typeof obj !== "object") return fallback || ""
  const v = obj?.[locale] ?? obj?.en ?? obj?.ar
  return typeof v === "string" ? v : fallback || ""
}

export function HeroBlock({ block }: { block: PageBuilderBlock }) {
  const { locale, dir } = useI18n()
  const data: any = block.data || {}
  const badge = pickLocalized(data.badge, locale, "")
  const title = pickLocalized(data.title, locale, "")
  const subtitle = pickLocalized(data.subtitle, locale, "")
  const primary = data.primaryCta
  const secondary = data.secondaryCta
  const imageUrl = typeof data.imageUrl === "string" ? data.imageUrl : ""

  return (
    <section dir={dir} className="py-14 sm:py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            {badge ? (
              <div className="inline-flex rounded-full bg-red-50 px-4 py-1.5 text-xs font-semibold text-medex-red">
                {badge}
              </div>
            ) : null}
            <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-medex-dark">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
                {subtitle}
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {primary?.href ? (
                <Link href={String(primary.href)}>
                  <Button className="rounded-xl bg-medex-red hover:bg-medex-red-dark">
                    {pickLocalized(primary.label, locale, "Get started")}
                  </Button>
                </Link>
              ) : null}
              {secondary?.href ? (
                <Link href={String(secondary.href)}>
                  <Button variant="outline" className="rounded-xl">
                    {pickLocalized(secondary.label, locale, "Learn more")}
                  </Button>
                </Link>
              ) : null}
            </div>
          </div>

          {imageUrl ? (
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-sm">
              <Image src={imageUrl} alt={title || "Hero image"} fill className="object-cover" />
            </div>
          ) : (
            <div className="hidden lg:block" />
          )}
        </div>
      </div>
    </section>
  )
}

