"use client"

import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

function toEmbeddableUrl(raw: string): string {
  const url = String(raw || "").trim()
  if (!url) return ""
  const yt = url.match(
    /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  )
  if (yt?.[1]) return `https://www.youtube.com/embed/${yt[1]}`
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo?.[1]) return `https://player.vimeo.com/video/${vimeo[1]}`
  return url
}

function isIframeUrl(url: string): boolean {
  return url.includes("youtube.com/embed/") || url.includes("player.vimeo.com/video/")
}

export default function BrandStoryPage() {
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent || {}

  const uploadUrl = String(sc.brand_story_video_upload_url || "").trim()
  const fallbackUrl = String(sc.brand_story_video_url || "").trim()
  const resolvedUrl = uploadUrl || fallbackUrl
  const videoPoster = String(sc.brand_story_video_poster_url || "").trim()
  const embedUrl = toEmbeddableUrl(resolvedUrl)

  return (
    <main className="min-h-screen bg-[var(--color-body-bg)]">
      <Navbar />
      <section className="py-14 sm:py-20">
        <div className="container mx-auto max-w-5xl space-y-8 px-4">
          <header className="space-y-3 rounded-3xl border border-[var(--color-body-text)]/10 bg-white p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-body-text)]/55">
              {sc.dr_sera_brand_story_badge_en || "Brand Story"}
            </p>
            <h1 className="text-3xl font-semibold leading-tight text-[var(--color-body-text)] sm:text-4xl">
              {sc.brand_story_page_title_en || "Dr. Sera AI - Brand Story"}
            </h1>
            <p className="text-[15px] leading-7 text-[var(--color-body-text)]/75">
              {sc.brand_story_page_subtitle_en || "Discover the philosophy behind Dr. Sera AI and how this virtual mentor strengthens embryology decision-making through real-case learning."}
            </p>
          </header>

          <div className="overflow-hidden rounded-3xl border border-[var(--color-body-text)]/10 bg-black">
            {resolvedUrl ? (
              isIframeUrl(embedUrl) ? (
                <iframe
                  src={embedUrl}
                  title={sc.brand_story_video_title_en || "Brand story video"}
                  className="aspect-video w-full"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={embedUrl}
                  controls
                  preload="metadata"
                  poster={videoPoster || undefined}
                  className="aspect-video w-full"
                />
              )
            ) : (
              <div className="flex aspect-video items-center justify-center px-6 text-center text-sm text-white/70">
                {sc.brand_story_video_empty_en || "Brand story video will appear here once configured by tenant admin."}
              </div>
            )}
          </div>

          <article className="rounded-3xl border border-[var(--color-body-text)]/10 bg-white p-6 sm:p-8">
            <div className="whitespace-pre-line text-[15px] leading-8 text-[var(--color-body-text)]/80">
              {sc.brand_story_page_body_en || sc.dr_sera_brand_story_body_en || "In IVF, every detail matters...\nand every decision can change a life.\nAt EmbryoBloom Academy, we believe that learning IVF is not just about knowledge - it is about developing the mindset of an embryologist.\n\nThat's why we created Dr. Sera AI.\nNot just an artificial intelligence... but a virtual mentor designed to think, guide, and challenge you."}
            </div>
          </article>
        </div>
      </section>
      <Footer />
    </main>
  )
}
