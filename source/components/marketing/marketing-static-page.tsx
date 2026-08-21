"use client"

import { motion } from "framer-motion"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { useI18n } from "@/lib/i18n"
import { type MarketingPageKey, getMarketingContent } from "@/lib/marketing-static-content"

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
}

export function MarketingStaticPage({ pageKey }: { pageKey: MarketingPageKey }) {
  const { locale, dir } = useI18n()
  const loc = locale === "ar" ? "ar" : "en"
  const { title, paragraphs } = getMarketingContent(pageKey, loc)

  return (
    <main className="min-h-screen bg-[#FAFBFC]">
      <Navbar />
      <div className="container mx-auto px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pt-32" dir={dir}>
        <motion.div initial="hidden" animate="visible" variants={fadeUp} className="mx-auto max-w-3xl">
          <h1 className="mb-8 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">{title}</h1>
          <div className="space-y-5 text-base leading-relaxed text-[#475569]">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </motion.div>
      </div>
      <Footer />
    </main>
  )
}
