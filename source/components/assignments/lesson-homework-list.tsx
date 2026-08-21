"use client"

import { useMemo } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ExternalLink,
  FileText,
  Loader2,
  User,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { resolveImageUrl, safeStr, toSameOriginUploadSrc } from "@/lib/utils"
import { useApi } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"

export type LessonHomeworkRow = {
  id: string
  student: { id: string; name: string | null; email: string | null }
  lesson: {
    id: string
    title: string
    titleAr: string | null
    type: string
    chapter: { course: { id: string; title: string; titleAr: string | null } }
  }
  homeworkSolution: { url: string; name?: string; uploadedAt?: string }
  submittedAt: string
}

type LessonHomeworkListProps = {
  backHref: string
  fetcher: () => Promise<unknown>
}

function fileHref(url: string | null | undefined): string {
  if (!url) return ""
  if (url.startsWith("http://") || url.startsWith("https://")) return url
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || resolveImageUrl(url, "")
}

export function LessonHomeworkList({ backHref, fetcher }: LessonHomeworkListProps) {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRTL = dir === "rtl"
  const BackIcon = isRTL ? ArrowRight : ArrowLeft

  const { data: res, loading, error } = useApi(() => fetcher() as Promise<{ success: boolean; data?: unknown; message?: string }>)

  const rows: LessonHomeworkRow[] = useMemo(() => {
    const payload = res as { data?: LessonHomeworkRow[]; total?: number } | LessonHomeworkRow[] | null
    if (!payload) return []
    if (Array.isArray(payload)) return payload
    if (Array.isArray(payload.data)) return payload.data
    return []
  }, [res])

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-[#0F172A] mb-4"
        >
          <BackIcon className="w-4 h-4" />
          {isAr ? "العودة للواجبات" : "Back to assignments"}
        </Link>
        <h2 className="text-2xl font-bold text-[#0F172A]">
          {isAr ? "حلول واجبات الدروس" : "Lesson homework submissions"}
        </h2>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr
            ? "الملفات التي رفعها الطلاب من داخل دروس PDF في الكورس"
            : "Files students uploaded from PDF lessons inside courses"}
        </p>
      </motion.div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-sm text-[#64748B]">{isAr ? "جاري التحميل..." : "Loading..."}</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
          <FileText className="w-12 h-12 text-[#CBD5E1] mx-auto mb-3" />
          <p className="text-[#64748B]">
            {isAr ? "لا توجد حلول مرفوعة بعد" : "No lesson homework submissions yet"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row, i) => {
            const courseTitle = isAr
              ? safeStr(row.lesson.chapter.course.titleAr || row.lesson.chapter.course.title, "")
              : safeStr(row.lesson.chapter.course.title || row.lesson.chapter.course.titleAr, "")
            const lessonTitle = isAr
              ? safeStr(row.lesson.titleAr || row.lesson.title, "")
              : safeStr(row.lesson.title || row.lesson.titleAr, "")
            const studentName = safeStr(row.student.name, isAr ? "طالب" : "Student")
            const fileName = row.homeworkSolution.name || (isAr ? "ملف الحل" : "Solution file")
            const href = fileHref(row.homeworkSolution.url)
            const when = row.homeworkSolution.uploadedAt || row.submittedAt

            return (
              <motion.div
                key={row.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center gap-2 text-sm text-[#64748B]">
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span className="truncate">{courseTitle}</span>
                    </div>
                    <h3 className="font-semibold text-[#0F172A]">{lessonTitle}</h3>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-[#64748B]">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="w-4 h-4" />
                        {studentName}
                      </span>
                      {row.student.email ? (
                        <span className="truncate">{row.student.email}</span>
                      ) : null}
                      {when ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" />
                          {new Date(when).toLocaleString(isAr ? "ar-EG" : "en-US")}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {href ? (
                    <Button asChild variant="outline" className="rounded-xl shrink-0">
                      <a href={href} target="_blank" rel="noreferrer">
                        <FileText className="w-4 h-4 mr-2" />
                        <span className="max-w-[200px] truncate">{fileName}</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-2" />
                      </a>
                    </Button>
                  ) : null}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
