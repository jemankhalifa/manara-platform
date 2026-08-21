"use client"

import { useEffect, useState } from "react"
import { api } from "@/hooks/use-api"
import { normalizeApiList } from "@/lib/api"

export type CourseLessonAssignment = {
  courseId?: string | null
  lessonId?: string | null
}

export type CourseLessonAssignVariant = "admin" | "instructor"

type AssignableRow = CourseLessonAssignment & {
  course?: { id?: string; title?: string; titleAr?: string } | null
  lesson?: { id?: string; title?: string; titleAr?: string } | null
}

export function formatAssignmentLabel(row?: AssignableRow | null, isAr = false): string {
  if (!row) return ""
  const courseTitle = isAr ? row.course?.titleAr || row.course?.title : row.course?.title || row.course?.titleAr
  const lessonTitle = isAr ? row.lesson?.titleAr || row.lesson?.title : row.lesson?.title || row.lesson?.titleAr
  if (courseTitle && lessonTitle) return `${courseTitle} → ${lessonTitle}`
  if (courseTitle) return courseTitle
  if (lessonTitle) return lessonTitle
  if (row.courseId || row.lessonId) return [row.courseId, row.lessonId].filter(Boolean).join(" / ")
  return isAr ? "غير مربوط" : "Unassigned"
}

type Props = {
  isAr: boolean
  value: CourseLessonAssignment
  onChange: (value: CourseLessonAssignment) => void
  className?: string
  allowCourseOnly?: boolean
  variant?: CourseLessonAssignVariant
}

export default function CourseLessonAssignFields({
  isAr,
  value,
  onChange,
  className = "",
  allowCourseOnly = true,
  variant = "admin",
}: Props) {
  const [courses, setCourses] = useState<Array<{ id: string; title?: string; titleAr?: string }>>([])
  const [lessons, setLessons] = useState<Array<{ id: string; title?: string; titleAr?: string }>>([])
  const [loadingLessons, setLoadingLessons] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const res =
        variant === "admin"
          ? await api.getAdminCourses({ limit: 200 })
          : await api.getInstructorCourses({ limit: 200 })
      if (cancelled) return
      setCourses(normalizeApiList(res?.data ?? res))
    })()
    return () => {
      cancelled = true
    }
  }, [variant])

  useEffect(() => {
    if (!value.courseId) {
      setLessons([])
      return
    }
    let cancelled = false
    setLoadingLessons(true)
    ;(async () => {
      const res =
        variant === "admin"
          ? await api.getAdminCourseChapters(value.courseId!)
          : await api.getInstructorCourseChapters(value.courseId!)
      if (cancelled) return
      const chapters = normalizeApiList<{ lessons?: Array<{ id: string; title?: string; titleAr?: string }> }>(
        res?.data ?? res,
      )
      const flat = chapters.flatMap((ch) => ch.lessons ?? [])
      setLessons(flat)
      setLoadingLessons(false)
    })().catch(() => {
      if (!cancelled) setLoadingLessons(false)
    })
    return () => {
      cancelled = true
    }
  }, [value.courseId, variant])

  return (
    <div className={`grid gap-3 sm:grid-cols-2 ${className}`}>
      <div>
        <label className="mb-1 block text-sm font-medium">{isAr ? "الدورة (اختياري)" : "Course (optional)"}</label>
        <select
          value={value.courseId ?? ""}
          onChange={(e) => onChange({ courseId: e.target.value || null, lessonId: null })}
          className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
        >
          <option value="">{isAr ? "بدون دورة" : "No course"}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.titleAr || c.title : c.title || c.titleAr}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">{isAr ? "الدرس (اختياري)" : "Lesson (optional)"}</label>
        <select
          value={value.lessonId ?? ""}
          disabled={!value.courseId || loadingLessons || (!allowCourseOnly && !value.courseId)}
          onChange={(e) => onChange({ ...value, lessonId: e.target.value || null })}
          className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm disabled:opacity-50"
        >
          <option value="">{loadingLessons ? "…" : isAr ? "بدون درس" : "No lesson"}</option>
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {isAr ? l.titleAr || l.title : l.title || l.titleAr}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
