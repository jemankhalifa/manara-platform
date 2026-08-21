"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Loader2, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"

type CourseOption = { id: string; title?: string; titleAr?: string }

type Props = {
  courses: CourseOption[]
  isAr: boolean
  onEnrolled?: () => void
  /** Show the header action button (teacher page uses its own header) */
  showHeaderButton?: boolean
}

export function StudentEnrollmentTools({ courses, isAr, onEnrolled, showHeaderButton = false }: Props) {
  const { showToast } = useStore()
  const [showEnroll, setShowEnroll] = useState(false)
  const [enrollEmail, setEnrollEmail] = useState("")
  const [enrollCourseId, setEnrollCourseId] = useState("")
  const [enrolling, setEnrolling] = useState(false)
  const [lookupLoading, setLookupLoading] = useState(false)
  const [foundStudent, setFoundStudent] = useState<{ id: string; name: string; email: string } | null>(null)
  const [approvingId, setApprovingId] = useState<string | null>(null)
  const [pendingRequests, setPendingRequests] = useState<any[]>([])
  const [pendingLoaded, setPendingLoaded] = useState(false)
  const [pendingLoading, setPendingLoading] = useState(false)

  const loadPending = async () => {
    setPendingLoading(true)
    try {
      const res = await api.getPendingCourseEnrollmentRequests()
      const list = Array.isArray(res.data) ? res.data : []
      setPendingRequests(list)
      setPendingLoaded(true)
    } catch {
      showToast(isAr ? "فشل تحميل الطلبات" : "Failed to load requests", "error")
    } finally {
      setPendingLoading(false)
    }
  }

  const openEnrollModal = () => {
    setShowEnroll(true)
    if (!pendingLoaded) loadPending()
  }

  const lookupStudentByEmail = async () => {
    const q = enrollEmail.trim()
    if (!q) return
    setLookupLoading(true)
    setFoundStudent(null)
    try {
      const res = await api.lookupStudent(q)
      const student = (res as { data?: { id: string; name: string; email: string } | null })?.data ?? null
      if (student?.id) {
        setFoundStudent(student)
      } else {
        showToast(isAr ? "لم يتم العثور على الطالب" : "Student not found", "error")
      }
    } catch {
      showToast(isAr ? "فشل البحث" : "Lookup failed", "error")
    } finally {
      setLookupLoading(false)
    }
  }

  const handleAssignStudent = async () => {
    if (!enrollCourseId) {
      showToast(isAr ? "اختر الدورة" : "Select course", "error")
      return
    }
    const email = enrollEmail.trim()
    if (!foundStudent?.id && !email) {
      showToast(isAr ? "أدخل بريد الطالب" : "Enter student email", "error")
      return
    }
    setEnrolling(true)
    try {
      const res = foundStudent?.id
        ? await api.assignEnrollment(foundStudent.id, enrollCourseId)
        : await api.assignEnrollmentByEmail(email, enrollCourseId)
      if (res.success) {
        showToast(isAr ? "تم تسجيل الطالب في الدورة" : "Student enrolled in course", "success")
        setShowEnroll(false)
        setEnrollEmail("")
        setEnrollCourseId("")
        setFoundStudent(null)
        onEnrolled?.()
      } else {
        showToast(res.message || (isAr ? "فشل التسجيل" : "Enrollment failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل التسجيل" : "Enrollment failed", "error")
    } finally {
      setEnrolling(false)
    }
  }

  const handleApproveRequest = async (requestId: string) => {
    setApprovingId(requestId)
    try {
      const res = await api.approveCourseEnrollmentRequest(requestId)
      if (res.success) {
        showToast(isAr ? "تم قبول الطالب في الدورة" : "Student approved for course", "success")
        setPendingRequests((prev) => prev.filter((r) => r.id !== requestId))
        onEnrolled?.()
      } else {
        showToast(res.message || (isAr ? "فشل القبول" : "Approval failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل القبول" : "Approval failed", "error")
    } finally {
      setApprovingId(null)
    }
  }

  return (
    <>
      {showHeaderButton && (
        <Button onClick={openEnrollModal} className="gap-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white">
          <UserPlus className="w-4 h-4" />
          {isAr ? "إضافة طالب" : "Add Student"}
        </Button>
      )}

      {showEnroll && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => setShowEnroll(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0F172A]">
                {isAr ? "إضافة طالب لدورة" : "Add student to course"}
              </h3>
              <button
                type="button"
                onClick={() => setShowEnroll(false)}
                className="text-sm text-[#64748B] hover:text-[#0F172A]"
              >
                {isAr ? "إغلاق" : "Close"}
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                {isAr ? "بريد الطالب" : "Student email"}
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={enrollEmail}
                  onChange={(e) => {
                    setEnrollEmail(e.target.value)
                    setFoundStudent(null)
                  }}
                  placeholder="k@anmka.com"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm outline-none focus:ring-2 focus:ring-[#059669]/20"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={lookupStudentByEmail}
                  disabled={lookupLoading}
                  className="rounded-xl shrink-0"
                >
                  {lookupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "بحث" : "Find"}
                </Button>
              </div>
              {foundStudent && (
                <p className="text-xs text-emerald-600 mt-2">
                  {foundStudent.name} ({foundStudent.email})
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                {isAr ? "الدورة" : "Course"}
              </label>
              <select
                value={enrollCourseId}
                onChange={(e) => setEnrollCourseId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm outline-none focus:ring-2 focus:ring-[#059669]/20"
              >
                <option value="">{isAr ? "اختر الدورة" : "Select course"}</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr && c.titleAr ? c.titleAr : c.title}
                  </option>
                ))}
              </select>
              {courses.length === 0 && (
                <p className="text-xs text-amber-600 mt-2">
                  {isAr ? "لا توجد دورات متاحة للتسجيل" : "No courses available for enrollment"}
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <Button
                onClick={handleAssignStudent}
                disabled={enrolling || !enrollCourseId || (!foundStudent && !enrollEmail.trim())}
                className="rounded-xl bg-[#059669] hover:bg-[#047857]"
              >
                {enrolling ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isAr ? (
                  "تسجيل في الدورة"
                ) : (
                  "Enroll in course"
                )}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}

      <PendingRequestsSection
        isAr={isAr}
        requests={pendingRequests}
        loading={pendingLoading}
        loaded={pendingLoaded}
        onLoad={loadPending}
        approvingId={approvingId}
        onApprove={handleApproveRequest}
      />
    </>
  )
}

/** Inline pending requests — loads on mount */
export function PendingEnrollmentRequests({
  isAr,
  onEnrolled,
}: {
  isAr: boolean
  onEnrolled?: () => void
}) {
  const { showToast } = useStore()
  const [pendingRequests, setPendingRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [approvingId, setApprovingId] = useState<string | null>(null)

  const loadPending = async () => {
    setLoading(true)
    try {
      const res = await api.getPendingCourseEnrollmentRequests()
      setPendingRequests(Array.isArray(res.data) ? res.data : [])
    } catch {
      showToast(isAr ? "فشل تحميل الطلبات" : "Failed to load requests", "error")
    } finally {
      setLoading(false)
    }
  }

  useState(() => {
    loadPending()
  })

  const handleApprove = async (requestId: string) => {
    setApprovingId(requestId)
    try {
      const res = await api.approveCourseEnrollmentRequest(requestId)
      if (res.success) {
        showToast(isAr ? "تم قبول الطالب في الدورة" : "Student approved for course", "success")
        setPendingRequests((prev) => prev.filter((r) => r.id !== requestId))
        onEnrolled?.()
      } else {
        showToast(res.message || (isAr ? "فشل القبول" : "Approval failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل القبول" : "Approval failed", "error")
    } finally {
      setApprovingId(null)
    }
  }

  return (
    <PendingRequestsSection
      isAr={isAr}
      requests={pendingRequests}
      loading={loading}
      loaded
      onLoad={loadPending}
      approvingId={approvingId}
      onApprove={handleApprove}
    />
  )
}

function PendingRequestsSection({
  isAr,
  requests,
  loading,
  loaded,
  onLoad,
  approvingId,
  onApprove,
}: {
  isAr: boolean
  requests: any[]
  loading: boolean
  loaded: boolean
  onLoad: () => void
  approvingId: string | null
  onApprove: (id: string) => void
}) {
  if (!loaded && !loading) {
    onLoad()
    return null
  }

  if (loading && !loaded) {
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="w-6 h-6 animate-spin text-[#94A3B8]" />
      </div>
    )
  }

  if (requests.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-6 shadow-sm space-y-4"
    >
      <h2 className="text-lg font-bold text-[#0F172A]">
        {isAr ? "طلبات اشتراك بانتظار الموافقة" : "Pending subscription requests"}
      </h2>
      <div className="space-y-3">
        {requests.map((req: any) => (
          <div
            key={req.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-white border border-[#E2E8F0]/60 p-4"
          >
            <div>
              <p className="font-semibold text-[#0F172A]">{req.user?.name ?? "—"}</p>
              <p className="text-sm text-[#64748B]">{req.user?.email}</p>
              <p className="text-xs text-[#94A3B8] mt-1">
                {isAr ? req.course?.titleAr || req.course?.title : req.course?.title}
              </p>
            </div>
            <Button
              onClick={() => onApprove(req.id)}
              disabled={approvingId === req.id}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 shrink-0"
            >
              {approvingId === req.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isAr ? (
                "قبول في الدورة"
              ) : (
                "Approve enrollment"
              )}
            </Button>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

/** Expose modal trigger for pages with custom headers */
export function useStudentEnrollModal() {
  return { openEnrollModal: () => {} }
}

export function StudentEnrollModalTrigger({
  isAr,
  courses,
  onEnrolled,
  children,
}: {
  isAr: boolean
  courses: CourseOption[]
  onEnrolled?: () => void
  children: (open: () => void) => React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {children(() => setOpen(true))}
      {open && (
        <StudentEnrollmentTools
          courses={courses}
          isAr={isAr}
          onEnrolled={() => {
            onEnrolled?.()
            setOpen(false)
          }}
        />
      )}
    </>
  )
}
