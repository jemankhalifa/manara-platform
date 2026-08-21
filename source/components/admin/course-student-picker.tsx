"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Check, Loader2, Search, X } from "lucide-react"
import { api } from "@/hooks/use-api"
import { normalizeApiList } from "@/lib/api"

export type CourseStudentOption = {
  studentId: string
  fullName: string
  email: string
}

type Props = {
  courseId: string
  selectedStudentIds: string[]
  onChange: (ids: string[]) => void
  isAr?: boolean
  disabled?: boolean
}

function parseCourseStudents(data: unknown): CourseStudentOption[] {
  return normalizeApiList<Record<string, unknown>>(data)
    .map((row) => ({
      studentId: String(row.studentId ?? row.userId ?? row.id ?? ""),
      fullName: String(row.fullName ?? row.name ?? row.user ?? ""),
      email: String(row.email ?? row.studentEmail ?? ""),
    }))
    .filter((s) => s.studentId)
}

export function CourseStudentPicker({
  courseId,
  selectedStudentIds,
  onChange,
  isAr = false,
  disabled = false,
}: Props) {
  const [students, setStudents] = useState<CourseStudentOption[]>([])
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!courseId) {
      setStudents([])
      return
    }
    let cancelled = false
    setLoading(true)
    api
      .getAdminCourseEnrolledStudents(courseId)
      .then((res) => {
        if (cancelled) return
        const payload = res.success ? res.data : res
        setStudents(parseCourseStudents(payload))
      })
      .catch(() => {
        if (!cancelled) setStudents([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [courseId])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [])

  const selectedStudents = useMemo(
    () => students.filter((s) => selectedStudentIds.includes(s.studentId)),
    [students, selectedStudentIds]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? students.filter(
          (s) =>
            s.fullName.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q)
        )
      : students
    return list.slice(0, 50)
  }, [students, query])

  const toggle = (studentId: string) => {
    onChange(
      selectedStudentIds.includes(studentId)
        ? selectedStudentIds.filter((id) => id !== studentId)
        : [...selectedStudentIds, studentId]
    )
  }

  const removeSelected = (studentId: string) => {
    onChange(selectedStudentIds.filter((id) => id !== studentId))
  }

  return (
    <div ref={rootRef} className="space-y-2">
      {selectedStudents.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedStudents.map((s) => (
            <span
              key={s.studentId}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium"
            >
              {s.fullName || s.email}
              <button
                type="button"
                onClick={() => removeSelected(s.studentId)}
                className="hover:bg-primary/20 rounded p-0.5"
                disabled={disabled}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-[#94A3B8] pointer-events-none" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          disabled={disabled || !courseId}
          className="w-full border rounded-xl ps-9 pe-3 py-2.5 text-sm"
          placeholder={
            isAr
              ? "ابحث عن طالب مسجل في الدورة..."
              : "Search enrolled students..."
          }
        />

        {open && !disabled && (
          <div className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white shadow-lg">
            {loading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-sm text-[#64748B] p-4 text-center">
                {students.length === 0
                  ? isAr
                    ? "لا يوجد طلاب مسجلون في هذه الدورة"
                    : "No students enrolled in this course"
                  : isAr
                    ? "لا توجد نتائج للبحث"
                    : "No search results"}
              </p>
            ) : (
              filtered.map((student) => {
                const selected = selectedStudentIds.includes(student.studentId)
                return (
                  <button
                    key={student.studentId}
                    type="button"
                    onClick={() => toggle(student.studentId)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-start hover:bg-[#F8FAFC] ${
                      selected ? "bg-primary/5" : ""
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? "border-primary bg-primary text-white"
                          : "border-[#CBD5E1]"
                      }`}
                    >
                      {selected ? <Check className="w-3 h-3" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-[#0F172A] truncate">
                        {student.fullName || "—"}
                      </span>
                      <span className="block text-xs text-[#64748B] truncate">
                        {student.email}
                      </span>
                    </span>
                  </button>
                )
              })
            )}
          </div>
        )}
      </div>

      {selectedStudentIds.length > 0 && (
        <p className="text-xs text-[#64748B]">
          {isAr
            ? `تم اختيار ${selectedStudentIds.length} طالب`
            : `${selectedStudentIds.length} student(s) selected`}
        </p>
      )}
    </div>
  )
}
