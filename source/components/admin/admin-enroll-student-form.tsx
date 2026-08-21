"use client"

import { useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { BookOpen, KeyRound, Loader2, Search, UserPlus, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { normalizeApiList } from "@/lib/api"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  EnrollmentRequestsButton,
  PendingEnrollmentRequests,
} from "@/components/students/student-enrollment-panel"

type StudentOption = { id: string; name?: string; email?: string }
type CourseOption = { id: string; title?: string; titleAr?: string }

function mapCodeLookupError(message: string | undefined, isAr: boolean): string {
  const msg = (message || "").toLowerCase()
  if (msg.includes("not used yet")) {
    return isAr
      ? "الكود لم يُستخدم بعد — يجب أن يسجّل الطالب دخوله بالكود أولاً"
      : "Code not used yet — student must register/login with it first"
  }
  if (msg.includes("not found")) {
    return isAr ? "كود التسجيل غير موجود" : "Registration code not found"
  }
  if (msg.includes("inactive")) {
    return isAr ? "كود التسجيل غير نشط" : "Registration code is inactive"
  }
  if (msg.includes("not enabled")) {
    return isAr ? "ميزة أكواد التسجيل غير مفعّلة" : "Access codes feature is not enabled"
  }
  return message || (isAr ? "فشل البحث" : "Lookup failed")
}

export default function AdminEnrollStudentForm({ isAr }: { isAr: boolean }) {
  const { showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const accessCodesOnly = themeCtx?.isFeatureEnabled("access_codes") === true

  const [enrollEmail, setEnrollEmail] = useState("")
  const [registrationCode, setRegistrationCode] = useState("")
  const [selectedStudentId, setSelectedStudentId] = useState("")
  const [enrollCourseId, setEnrollCourseId] = useState("")
  const [enrolling, setEnrolling] = useState(false)
  const [lookupLoading, setLookupLoading] = useState(false)
  const [foundStudent, setFoundStudent] = useState<{ id: string; name: string; email: string } | null>(null)
  const [pendingRefresh, setPendingRefresh] = useState(0)
  const [studentSearch, setStudentSearch] = useState("")

  const { data: studentsData, loading: studentsLoading, error: studentsError, refetch: refetchStudents } = useApi(
    () => api.getAdminStudents({ limit: 500 }),
    { immediate: !accessCodesOnly },
  )
  const { data: coursesData } = useApi(() => api.getAdminCourses(), { immediate: true })

  const students = normalizeApiList<StudentOption>(studentsData)
  const courses = normalizeApiList<CourseOption>(coursesData)

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase()
    if (!q) return true
    return (
      (s.name || "").toLowerCase().includes(q) ||
      (s.email || "").toLowerCase().includes(q)
    )
  })

  const resetForm = () => {
    setEnrollEmail("")
    setRegistrationCode("")
    setSelectedStudentId("")
    setEnrollCourseId("")
    setFoundStudent(null)
  }

  const lookupStudentByEmail = async () => {
    const q = enrollEmail.trim()
    if (!q) return
    setLookupLoading(true)
    setFoundStudent(null)
    setSelectedStudentId("")
    try {
      const res = await api.lookupStudent(q)
      const raw = (res as { data?: unknown })?.data
      const student =
        raw && typeof raw === "object" && "id" in raw && typeof (raw as { id?: unknown }).id === "string"
          ? (raw as { id: string; name: string; email: string })
          : null
      if (student?.id) {
        setFoundStudent(student)
        setSelectedStudentId(student.id)
      } else {
        showToast(isAr ? "لم يتم العثور على الطالب" : "Student not found", "error")
      }
    } catch {
      showToast(isAr ? "فشل البحث" : "Lookup failed", "error")
    } finally {
      setLookupLoading(false)
    }
  }

  const lookupStudentByCode = async () => {
    const code = registrationCode.trim()
    if (!code) return
    setLookupLoading(true)
    setFoundStudent(null)
    setSelectedStudentId("")
    try {
      const res = await api.lookupStudentByAccessCode(code)
      if (!res.success) {
        showToast(mapCodeLookupError(res.message, isAr), "error")
        return
      }
      const payload = res.data as
        | { student?: { id?: string; name?: string; email?: string } }
        | undefined
      const student = payload?.student
      if (student?.id) {
        setFoundStudent({
          id: student.id,
          name: student.name || "",
          email: student.email || "",
        })
        setSelectedStudentId(student.id)
      } else {
        showToast(mapCodeLookupError("not used yet", isAr), "error")
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : undefined
      showToast(mapCodeLookupError(message, isAr), "error")
    } finally {
      setLookupLoading(false)
    }
  }

  const handleEnroll = async () => {
    const studentId = foundStudent?.id || selectedStudentId
    if (!studentId) {
      showToast(
        accessCodesOnly
          ? isAr
            ? "ابحث بكود التسجيل أولاً"
            : "Find the student by registration code first"
          : isAr
            ? "اختر طالباً أو ابحث بالبريد"
            : "Select a student or search by email",
        "error",
      )
      return
    }
    if (!enrollCourseId) {
      showToast(isAr ? "اختر الدورة" : "Select a course", "error")
      return
    }

    setEnrolling(true)
    try {
      const res = await api.manualEnroll(studentId, enrollCourseId)
      if (res.success) {
        showToast(isAr ? "تم تسجيل الطالب في الدورة" : "Student enrolled in course", "success")
        resetForm()
        setPendingRefresh((k) => k + 1)
      } else {
        showToast(res.message || (isAr ? "فشل التسجيل" : "Enrollment failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل التسجيل" : "Enrollment failed", "error")
    } finally {
      setEnrolling(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {isAr ? "إضافة طالب للدورة" : "Enroll Student in Course"}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            {accessCodesOnly
              ? isAr
                ? "ابحث عن الطالب بكود التسجيل ثم سجّله في الدورة"
                : "Find the student by registration code, then enroll them in a course"
              : isAr
                ? "سجّل طالباً يدوياً في أي دورة على المنصة"
                : "Manually enroll a student in any course on the platform"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <EnrollmentRequestsButton
            isAr={isAr}
            refreshKey={pendingRefresh}
            onChanged={() => setPendingRefresh((k) => k + 1)}
          />
          <Button asChild variant="outline" className="rounded-xl gap-2">
            <Link href="/admin/enrollments">
              <Users className="w-4 h-4" />
              {isAr ? "كل التسجيلات" : "All enrollments"}
            </Link>
          </Button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5 max-w-2xl"
      >
        <div className="flex items-center gap-2 text-primary">
          <UserPlus className="w-5 h-5" />
          <h2 className="text-lg font-bold text-[#0F172A]">
            {isAr ? "تسجيل جديد" : "New enrollment"}
          </h2>
        </div>

        {accessCodesOnly ? (
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {isAr ? "كود التسجيل" : "Registration code"}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                <input
                  type="text"
                  value={registrationCode}
                  onChange={(e) => {
                    setRegistrationCode(e.target.value.toUpperCase())
                    setFoundStudent(null)
                    setSelectedStudentId("")
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      void lookupStudentByCode()
                    }
                  }}
                  placeholder={isAr ? "أدخل كود التسجيل" : "Enter registration code"}
                  className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm outline-none focus:ring-2 focus:ring-primary/20 font-mono tracking-wider uppercase"
                  autoComplete="off"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={lookupStudentByCode}
                disabled={lookupLoading || !registrationCode.trim()}
                className="rounded-xl shrink-0 gap-2"
              >
                {lookupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                {isAr ? "بحث" : "Find"}
              </Button>
            </div>
            {foundStudent && (
              <p className="text-xs text-emerald-600 mt-2 font-medium">
                {foundStudent.name}
                {foundStudent.email ? ` (${foundStudent.email})` : ""}
              </p>
            )}
          </div>
        ) : (
          <>
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
                {isAr ? "بحث بالبريد الإلكتروني" : "Search by email"}
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={enrollEmail}
                  onChange={(e) => {
                    setEnrollEmail(e.target.value)
                    setFoundStudent(null)
                    setSelectedStudentId("")
                  }}
                  placeholder={isAr ? "student@example.com" : "student@example.com"}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm outline-none focus:ring-2 focus:ring-primary/20"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={lookupStudentByEmail}
                  disabled={lookupLoading || !enrollEmail.trim()}
                  className="rounded-xl shrink-0 gap-2"
                >
                  {lookupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  {isAr ? "بحث" : "Find"}
                </Button>
              </div>
              {foundStudent && (
                <p className="text-xs text-emerald-600 mt-2 font-medium">
                  {foundStudent.name} ({foundStudent.email})
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
                {isAr ? "أو اختر من قائمة الطلاب" : "Or select from students list"}
              </label>
              <input
                type="search"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder={isAr ? "ابحث بالاسم أو البريد..." : "Filter by name or email..."}
                className="w-full mb-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm outline-none focus:ring-2 focus:ring-primary/20"
              />
              <select
                value={selectedStudentId}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value)
                  setFoundStudent(null)
                  setEnrollEmail("")
                }}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm outline-none bg-white focus:ring-2 focus:ring-primary/20"
              >
                <option value="">
                  {studentsLoading
                    ? isAr
                      ? "جاري التحميل..."
                      : "Loading students..."
                    : isAr
                      ? "اختر طالباً"
                      : "Select student"}
                </option>
                {filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name || s.email} {s.email ? `(${s.email})` : ""}
                  </option>
                ))}
              </select>
              {!studentsLoading && filteredStudents.length === 0 && (
                <p className="text-xs text-amber-600 mt-2">
                  {studentsError
                    ? isAr
                      ? `تعذر تحميل الطلاب: ${studentsError}`
                      : `Could not load students: ${studentsError}`
                    : isAr
                      ? "لا يوجد طلاب مطابقون. جرّب البحث بالبريد أو تأكد من تسجيل طلاب على المنصة."
                      : "No matching students. Try email search, or confirm students are registered on this platform."}
                  {studentsError ? (
                    <button
                      type="button"
                      className="ms-2 underline"
                      onClick={() => void refetchStudents()}
                    >
                      {isAr ? "إعادة المحاولة" : "Retry"}
                    </button>
                  ) : null}
                </p>
              )}
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
            {isAr ? "الدورة" : "Course"}
          </label>
          <div className="relative">
            <BookOpen className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
            <select
              value={enrollCourseId}
              onChange={(e) => setEnrollCourseId(e.target.value)}
              className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm outline-none bg-white focus:ring-2 focus:ring-primary/20"
            >
              <option value="">{isAr ? "اختر الدورة" : "Select course"}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr && c.titleAr ? c.titleAr : c.title}
                </option>
              ))}
            </select>
          </div>
          {courses.length === 0 && (
            <p className="text-xs text-amber-600 mt-2">
              {isAr ? "لا توجد دورات متاحة" : "No courses available"}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            onClick={handleEnroll}
            disabled={enrolling || !enrollCourseId || (!foundStudent && !selectedStudentId)}
            className="rounded-xl bg-primary hover:bg-primary-hover gap-2"
          >
            {enrolling ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                {isAr ? "تسجيل في الدورة" : "Enroll in course"}
              </>
            )}
          </Button>
          <Button type="button" variant="outline" onClick={resetForm} className="rounded-xl">
            {isAr ? "مسح" : "Clear"}
          </Button>
        </div>
      </motion.div>

      <PendingEnrollmentRequests
        isAr={isAr}
        refreshKey={pendingRefresh}
        onEnrolled={() => setPendingRefresh((k) => k + 1)}
      />
    </div>
  )
}
