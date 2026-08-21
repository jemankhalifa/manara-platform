"use client"

import { Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  buildCourseCompletionExamMailtoHref,
  courseCompletionExamRequestButtonLabel,
} from "@/lib/course-completion-exam-request"
import { cn } from "@/lib/utils"

export interface CourseCompletionExamRequestButtonProps {
  locale: string
  contactEmail: string | undefined
  studentName: string
  studentEmail: string
  courseTitle: string
  courseId: string
  platformName: string
  className?: string
  size?: "default" | "sm" | "lg"
  fullWidth?: boolean
}

export function CourseCompletionExamRequestButton({
  locale,
  contactEmail,
  studentName,
  studentEmail,
  courseTitle,
  courseId,
  platformName,
  className,
  size = "default",
  fullWidth = true,
}: CourseCompletionExamRequestButtonProps) {
  const to = (contactEmail || "").trim()
  if (!to) return null

  const href = buildCourseCompletionExamMailtoHref({
    locale,
    toEmail: to,
    studentName: studentName || (locale === "ar" ? "طالب" : "Student"),
    studentEmail: studentEmail || "",
    courseTitle,
    courseId,
    platformName,
  })

  const hint =
    locale === "ar"
      ? "سيفتح بريدك الإلكتروني برسالة جاهزة — اضغط إرسال فقط."
      : "Your email app will open with a ready message — just press Send."

  return (
    <div className={cn("space-y-2", className)}>
      <Button
        asChild
        size={size}
        className={cn(
          "gap-2 rounded-xl bg-emerald-600 font-semibold text-white shadow-md hover:bg-emerald-700",
          fullWidth && "w-full h-auto min-h-11 py-3 whitespace-normal text-center leading-snug",
        )}
      >
        <a href={href}>
          <Mail className="h-4 w-4 shrink-0" />
          {courseCompletionExamRequestButtonLabel(locale)}
        </a>
      </Button>
      <p className="text-[10px] leading-relaxed text-[#64748B]">{hint}</p>
    </div>
  )
}
