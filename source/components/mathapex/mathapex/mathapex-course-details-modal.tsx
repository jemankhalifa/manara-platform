"use client"

import Image from "next/image"
import { GraduationCap, Clapperboard } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useI18n } from "@/lib/i18n"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import type { MathapexCourseItem } from "@/components/mathapex/mathapex-course-types"
import { MathapexPreviewVideo } from "@/components/mathapex/mathapex-preview-video"

function mediaSrc(url?: string) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

export function MathapexCourseDetailsModal({
  course,
  open,
  onOpenChange,
}: {
  course: MathapexCourseItem
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const title = isAr ? course.titleAr || course.titleEn : course.titleEn || course.titleAr
  const body = isAr ? course.courseDetailsAr || course.descriptionAr || course.descriptionEn : course.courseDetailsEn || course.descriptionEn || course.descriptionAr
  const videos = course.freeVideos

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl border-0 bg-[#1a2332] p-0 text-white">
        <DialogHeader className="border-b border-white/10 px-6 py-5 text-start">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold text-white">
            <GraduationCap className="h-5 w-5 text-[#93C5FD]" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 px-6 py-5">
          {body ? (
            <p className="whitespace-pre-line text-sm leading-8 text-white/85">{body}</p>
          ) : (
            <p className="text-sm text-white/60">{isAr ? "لا توجد تفاصيل بعد." : "No details yet."}</p>
          )}

          {course.previewVideo ? (
            <MathapexPreviewVideo url={course.previewVideo} poster={course.thumbnail} />
          ) : null}

          {videos.length > 0 ? (
            <div>
              <h4 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
                <Clapperboard className="h-5 w-5 text-[#C4B5FD]" />
                {isAr ? "الفيديوهات المجانية" : "Free videos"}
              </h4>
              <div className="space-y-3">
                {videos.map((video) => {
                  const label = isAr ? video.titleAr || video.title : video.title || video.titleAr
                  const thumb = mediaSrc(video.thumbnail)
                  return (
                    <a
                      key={video.id}
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 rounded-xl bg-[#243044] p-3 transition hover:bg-[#2a3850]"
                    >
                      <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-[#111827]">
                        {thumb ? (
                          <Image src={thumb} alt={label} fill className="object-cover" sizes="96px" unoptimized />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-white/40">Video</div>
                        )}
                      </div>
                      <span className="flex items-center gap-2 text-sm font-semibold text-white">
                        <GraduationCap className="h-4 w-4 text-[#93C5FD]" />
                        {label}
                      </span>
                    </a>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
