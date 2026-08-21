"use client"

import { useMemo } from "react"
import * as Accordion from "@radix-ui/react-accordion"
import { Plus } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { TMCEDU_COLORS } from "@/lib/tmcedu"
import { TMCEDU_DEFAULT_FAQS, type TmceduFaqItem } from "@/lib/tmcedu-faq-data"
import { cn } from "@/lib/utils"

const ISCHOOL_BLUE = "#0066ff"
const ISCHOOL_BG = "#eef3f9"
const ISCHOOL_TITLE = "#0a2540"

function parseFaqJson(raw: string | undefined): TmceduFaqItem[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw) as { items?: unknown[] } | unknown[]
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : []
    return list
      .map((x) => x as Record<string, unknown>)
      .map((x) => ({
        q_ar: String(x.q_ar ?? ""),
        q_en: String(x.q_en ?? ""),
        a_ar: String(x.a_ar ?? ""),
        a_en: String(x.a_en ?? ""),
      }))
      .filter((x) => x.q_ar || x.q_en)
  } catch {
    return []
  }
}

export function TmceduFaqSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const accent = themeCtx?.config?.theme?.primary_color || TMCEDU_COLORS.cyan

  const faqs = useMemo(() => {
    const parsed = parseFaqJson(sc?.faq_home_json)
    return parsed.length > 0 ? parsed : TMCEDU_DEFAULT_FAQS
  }, [sc?.faq_home_json])

  const title = isAr
    ? sc?.faq_home_title || "أسئلة شائعة"
    : sc?.faq_home_title_en || "Frequently Asked Questions"

  return (
    <section
      dir={dir}
      id="faq"
      className="relative overflow-hidden py-16 sm:py-20 lg:py-24"
      style={{ backgroundColor: ISCHOOL_BG }}
      aria-labelledby="tmcedu-faq-heading"
    >
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <h2
          id="tmcedu-faq-heading"
          className="mb-10 text-center text-2xl font-bold sm:mb-12 sm:text-3xl lg:text-4xl"
          style={{ color: ISCHOOL_TITLE }}
        >
          {title}
        </h2>

        <Accordion.Root
          type="multiple"
          className="grid items-start gap-4 md:grid-cols-2 md:gap-5 lg:gap-6"
        >
          {faqs.map((item, idx) => (
            <Accordion.Item
              key={`tmcedu-faq-${idx}`}
              value={`item-${idx}`}
              className="h-auto self-start overflow-hidden rounded-2xl bg-white shadow-[0_4px_24px_rgba(10,37,64,0.08)] transition-shadow hover:shadow-[0_6px_28px_rgba(10,37,64,0.12)]"
            >
              <Accordion.Header>
                <Accordion.Trigger className="group flex w-full items-start gap-4 px-5 py-5 text-start sm:px-6 sm:py-6">
                  <span
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition-transform duration-200",
                      "group-data-[state=open]:rotate-45",
                    )}
                    style={{ backgroundColor: accent || ISCHOOL_BLUE }}
                    aria-hidden
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                  </span>
                  <span
                    className="flex-1 text-sm font-semibold leading-relaxed sm:text-base"
                    style={{ color: ISCHOOL_TITLE }}
                  >
                    {isAr ? item.q_ar : item.q_en}
                  </span>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                <div className="px-5 pb-5 ps-[4.5rem] pe-5 text-sm leading-relaxed text-slate-600 sm:px-6 sm:pb-6 sm:text-[15px]">
                  {isAr ? item.a_ar : item.a_en}
                </div>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  )
}
