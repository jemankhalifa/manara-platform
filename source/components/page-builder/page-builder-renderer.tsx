"use client"

import React from "react"
import type { PageBuilderBlock } from "@/lib/tenant-theme"
import { HeroBlock } from "@/components/page-builder/blocks/hero-block"
import { RichTextBlock } from "@/components/page-builder/blocks/richtext-block"
import { CtaBlock } from "@/components/page-builder/blocks/cta-block"
import { SuccessStoriesBlock } from "@/components/page-builder/blocks/success-stories-block"

export function PageBuilderRenderer({ blocks }: { blocks: PageBuilderBlock[] }) {
  return (
    <>
      {blocks.map((b) => {
        if (!b?.id || !b.type) return null
        const key = `${b.type}:${b.id}`
        switch (b.type) {
          case "hero":
            return <HeroBlock key={key} block={b} />
          case "richText":
            return <RichTextBlock key={key} block={b} />
          case "cta":
            return <CtaBlock key={key} block={b} />
          case "successStories":
            return <SuccessStoriesBlock key={key} block={b} />
          default:
            return null
        }
      })}
    </>
  )
}

