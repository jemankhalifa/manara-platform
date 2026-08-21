"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { FileText, Maximize, Minimize, Loader2, ExternalLink, Download } from "lucide-react"
import { cn } from "@/lib/utils"
import { api } from "@/hooks/use-api"
import {
  isShortOneDriveUrl,
  resolvePdfEmbedUrl,
} from "@/lib/external-video-url"

interface PDFViewerProps {
  src: string
  title?: string
  className?: string
  /** When true, show download / open controls. Default false for protected course PDFs. */
  allowDownload?: boolean
  /** Lesson id for watermarked server download when allowDownload is true. */
  lessonId?: string
}

export default function PDFViewer({
  src,
  title,
  className,
  allowDownload = false,
  lessonId,
}: PDFViewerProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [embedFailed, setEmbedFailed] = useState(false)
  const [resolvedSrc, setResolvedSrc] = useState(src)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    const raw = String(src || "").trim()
    if (!raw) {
      setResolvedSrc("")
      return
    }
    if (!isShortOneDriveUrl(raw)) {
      setResolvedSrc(resolvePdfEmbedUrl(raw))
      return
    }

    let cancelled = false
    api
      .resolveVideoUrl(raw)
      .then((res) => {
        if (cancelled) return
        const expanded = (res?.data as { url?: string } | undefined)?.url
        setResolvedSrc(resolvePdfEmbedUrl(expanded?.trim() || raw))
      })
      .catch(() => {
        if (!cancelled) setResolvedSrc(resolvePdfEmbedUrl(raw))
      })

    return () => {
      cancelled = true
    }
  }, [src])

  const iframeSrc = useMemo(() => {
    if (!resolvedSrc) return ""
    if (resolvedSrc.startsWith("http://") || resolvedSrc.startsWith("https://")) {
      return resolvedSrc.includes("#") ? resolvedSrc : `${resolvedSrc}#toolbar=0&navpanes=0&scrollbar=1`
    }
    return `${resolvedSrc}#toolbar=0&navpanes=0&scrollbar=1`
  }, [resolvedSrc])

  const toggleFullscreen = () => {
    const el = document.getElementById("pdf-viewer-container")
    if (!el) return
    if (!document.fullscreenElement) {
      el.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  const handleDownload = async () => {
    if (!allowDownload) return
    setDownloading(true)
    try {
      if (lessonId) {
        await api.downloadLessonWatermarkedPdf(lessonId, title ? `${title}.pdf` : undefined)
      } else if (resolvedSrc) {
        const a = document.createElement("a")
        a.href = resolvedSrc
        a.download = title ? `${title}.pdf` : "document.pdf"
        a.target = "_blank"
        a.rel = "noopener noreferrer"
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
      }
    } catch {
      if (resolvedSrc) window.open(resolvedSrc, "_blank", "noopener,noreferrer")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <motion.div
      id="pdf-viewer-container"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white",
        isFullscreen && "fixed inset-0 z-[9999] rounded-none border-0",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10">
            <FileText className="h-5 w-5 text-red-500" />
          </div>
          {title && (
            <span className="text-sm font-semibold text-[#0F172A]">{title}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {allowDownload && resolvedSrc && (
            <>
              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={downloading}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                title="Download"
              >
                {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              </button>
              <a
                href={resolvedSrc}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-primary/10 hover:text-primary"
                title="Open in new tab"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </>
          )}
          <button
            onClick={toggleFullscreen}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-primary/10 hover:text-primary"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* PDF embed */}
      <div className="relative flex-1">
        {isLoading && !embedFailed && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-sm text-[#64748B]">Loading document...</span>
            </div>
          </div>
        )}
        {embedFailed ? (
          <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
            <FileText className="h-12 w-12 text-[#94A3B8]" />
            <p className="text-sm text-[#64748B]">
              {allowDownload
                ? "This document cannot be embedded. Open it in a new tab."
                : "This document cannot be embedded. Download is disabled for this lesson."}
            </p>
            {allowDownload && resolvedSrc && (
              <a
                href={resolvedSrc}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary/90"
              >
                <ExternalLink className="h-4 w-4" />
                Open PDF
              </a>
            )}
          </div>
        ) : (
          <iframe
            src={iframeSrc}
            className={cn(
              "w-full border-0",
              isFullscreen ? "h-[calc(100vh-52px)]" : "h-[600px] sm:h-[700px] lg:h-[800px]"
            )}
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false)
              setEmbedFailed(true)
            }}
            title={title ?? "PDF Document"}
          />
        )}
      </div>
    </motion.div>
  )
}
