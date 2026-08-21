"use client"

import DOMPurify from "isomorphic-dompurify"
import { cn } from "@/lib/utils"

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "h1",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "video",
  "source",
  "blockquote",
  "hr",
  "span",
  "div",
  "iframe",
]

const ALLOWED_ATTR = [
  "href",
  "target",
  "rel",
  "src",
  "alt",
  "title",
  "class",
  "width",
  "height",
  "controls",
  "type",
  "frameborder",
  "allow",
  "allowfullscreen",
  "referrerpolicy",
]

function sanitizeLandingHtml(html: string): string {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ADD_ATTR: ["target"],
  })
  return String(clean)
    .replace(/<iframe([^>]*)\ssrc=["'](?!https?:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/)/gi, "<iframe data-blocked ")
}

type SafeHtmlContentProps = {
  html: string
  className?: string
}

export function SafeHtmlContent({ html, className }: SafeHtmlContentProps) {
  if (!html?.trim()) return null
  const safe = sanitizeLandingHtml(html)
  return (
    <div
      className={cn(
        "landing-page-content max-w-none text-base text-slate-700",
        "[&_p]:my-3 [&_p]:leading-relaxed",
        "[&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-[#081827] [&_h1]:leading-tight [&_h1]:mt-6 [&_h1]:mb-3",
        "[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-[#081827] [&_h2]:leading-snug [&_h2]:mt-6 [&_h2]:mb-3",
        "[&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-[#102D44] [&_h3]:leading-snug [&_h3]:mt-5 [&_h3]:mb-2",
        "[&_h4]:text-lg [&_h4]:font-semibold [&_h4]:text-[#102D44] [&_h4]:mt-4 [&_h4]:mb-2",
        "[&_ul]:list-disc [&_ul]:ps-6 [&_ol]:list-decimal [&_ol]:ps-6 [&_li]:my-1",
        "[&_strong]:font-bold [&_em]:italic",
        "[&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl",
        "[&_video]:max-w-full [&_video]:rounded-xl",
        "[&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:max-w-full [&_iframe]:rounded-xl",
        "[&_a]:text-[#0EA5E9] [&_a]:underline",
        className
      )}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  )
}
