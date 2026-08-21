"use client"

import { GraduationCap } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import type { MathapexCourseItem } from "@/components/mathapex/mathapex-course-types"

export function MathapexCourseTermsModal({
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
  const terms = isAr ? course.termsContentAr || course.termsContentEn : course.termsContentEn || course.termsContentAr

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl border-0 bg-[#1a2332] p-0 text-white">
        <DialogHeader className="border-b border-white/10 px-6 py-5 text-start">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold text-white">
            <GraduationCap className="h-5 w-5 text-[#93C5FD]" />
            {isAr ? `شروط ونظام كورس: ${title}` : `Course terms: ${title}`}
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 py-5">
          {terms ? (
            <div className="whitespace-pre-line text-sm leading-8 text-white/85">{terms}</div>
          ) : (
            <p className="text-sm text-white/60">{isAr ? "لم تُضف الشروط بعد." : "Terms not added yet."}</p>
          )}
        </div>

        <div className="border-t border-white/10 px-6 py-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border-white/20 bg-[#2a3444] text-white hover:bg-[#334155]"
          >
            {isAr ? "إغلاق" : "Close"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
