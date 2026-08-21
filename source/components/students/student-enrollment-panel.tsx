"use client"

import { useCallback, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Check, ClipboardList, Loader2, UserPlus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"

type CourseOption = { id: string; title?: string; titleAr?: string }

type PendingRequest = {
  id: string
  user?: { name?: string; email?: string }
  course?: { title?: string; titleAr?: string }
}

export function AddStudentButton({ isAr, onClick }: { isAr: boolean; onClick: () => void }) {
  return (
    <Button onClick={onClick} className="gap-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white">
      <UserPlus className="w-4 h-4" />
      {isAr ? "إضافة طالب" : "Add Student"}
    </Button>
  )
}

export function StudentEnrollModal({
  open,
  onOpenChange,
  courses,
  isAr,
  onEnrolled,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  courses: CourseOption[]
  isAr: boolean
  onEnrolled?: () => void
}) {
  const { showToast } = useStore()
  const [enrollEmail, setEnrollEmail] = useState("")
  const [enrollCourseId, setEnrollCourseId] = useState("")
  const [enrolling, setEnrolling] = useState(false)
  const [lookupLoading, setLookupLoading] = useState(false)
  const [foundStudent, setFoundStudent] = useState<{ id: string; name: string; email: string } | null>(null)

  const closeModal = () => {
    onOpenChange(false)
    setEnrollEmail("")
    setEnrollCourseId("")
    setFoundStudent(null)
  }

  const lookupStudentByEmail = async () => {
    const q = enrollEmail.trim()
    if (!q) return
    setLookupLoading(true)
    setFoundStudent(null)
    try {
      const res = await api.lookupStudent(q)
      const raw = (res as { data?: unknown })?.data
      const student =
        raw && typeof raw === "object" && "id" in raw && typeof (raw as { id?: unknown }).id === "string"
          ? (raw as { id: string; name: string; email: string })
          : null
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
        closeModal()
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

  if (!open) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={closeModal}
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
          <button type="button" onClick={closeModal} className="text-sm text-[#64748B] hover:text-[#0F172A]">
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
              {isAr ? "لا توجد دورات متاحة" : "No courses available"}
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
  )
}

export function PendingEnrollmentRequests({
  isAr,
  onEnrolled,
  refreshKey,
}: {
  isAr: boolean
  onEnrolled?: () => void
  refreshKey?: number
}) {
  const panel = useEnrollmentRequestsPanel({ isAr, onChanged: onEnrolled, refreshKey })

  if (panel.loading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="w-5 h-5 animate-spin text-[#94A3B8]" />
      </div>
    )
  }

  if (panel.requests.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-6 shadow-sm space-y-4"
    >
      <h2 className="text-lg font-bold text-[#0F172A]">
        {isAr ? "طلبات اشتراك بانتظار الموافقة" : "Pending subscription requests"}
      </h2>
      <EnrollmentRequestsList isAr={isAr} panel={panel} />
    </motion.div>
  )
}

function useEnrollmentRequestsPanel({
  isAr,
  onChanged,
  refreshKey,
}: {
  isAr: boolean
  onChanged?: () => void
  refreshKey?: number
}) {
  const { showToast } = useStore()
  const [requests, setRequests] = useState<PendingRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [approvingId, setApprovingId] = useState<string | null>(null)
  const [rejectingId, setRejectingId] = useState<string | null>(null)

  const loadPending = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getPendingCourseEnrollmentRequests()
      if (res.success) {
        setRequests(Array.isArray(res.data) ? res.data : [])
      } else {
        showToast(res.message || (isAr ? "فشل تحميل الطلبات" : "Failed to load requests"), "error")
        setRequests([])
      }
    } catch {
      showToast(isAr ? "فشل تحميل الطلبات" : "Failed to load requests", "error")
      setRequests([])
    } finally {
      setLoading(false)
    }
  }, [isAr, showToast])

  useEffect(() => {
    loadPending()
  }, [loadPending, refreshKey])

  const handleApprove = async (requestId: string) => {
    setApprovingId(requestId)
    try {
      const res = await api.approveCourseEnrollmentRequest(requestId)
      if (res.success) {
        showToast(isAr ? "تم قبول الطالب في الدورة" : "Student approved for course", "success")
        setRequests((prev) => prev.filter((r) => r.id !== requestId))
        onChanged?.()
      } else {
        showToast(res.message || (isAr ? "فشل القبول" : "Approval failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل القبول" : "Approval failed", "error")
    } finally {
      setApprovingId(null)
    }
  }

  const handleReject = async (requestId: string) => {
    const confirmed = window.confirm(
      isAr ? "هل تريد رفض طلب الاشتراك؟" : "Reject this enrollment request?"
    )
    if (!confirmed) return

    setRejectingId(requestId)
    try {
      const res = await api.rejectCourseEnrollmentRequest(requestId)
      if (res.success) {
        showToast(isAr ? "تم رفض الطلب" : "Request rejected", "success")
        setRequests((prev) => prev.filter((r) => r.id !== requestId))
        onChanged?.()
      } else {
        showToast(res.message || (isAr ? "فشل الرفض" : "Rejection failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الرفض" : "Rejection failed", "error")
    } finally {
      setRejectingId(null)
    }
  }

  return {
    requests,
    loading,
    approvingId,
    rejectingId,
    loadPending,
    handleApprove,
    handleReject,
  }
}

function EnrollmentRequestsList({
  isAr,
  panel,
}: {
  isAr: boolean
  panel: ReturnType<typeof useEnrollmentRequestsPanel>
}) {
  const { requests, approvingId, rejectingId, handleApprove, handleReject } = panel

  if (requests.length === 0) {
    return (
      <p className="text-sm text-[#64748B] text-center py-6">
        {isAr ? "لا توجد طلبات معلقة" : "No pending requests"}
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {requests.map((req) => (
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
          <div className="flex gap-2 shrink-0">
            <Button
              onClick={() => handleApprove(req.id)}
              disabled={approvingId === req.id || rejectingId === req.id}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 gap-1.5"
            >
              {approvingId === req.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  {isAr ? "قبول" : "Approve"}
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => handleReject(req.id)}
              disabled={approvingId === req.id || rejectingId === req.id}
              className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 gap-1.5"
            >
              {rejectingId === req.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <X className="w-4 h-4" />
                  {isAr ? "رفض" : "Reject"}
                </>
              )}
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

export function EnrollmentRequestsButton({
  isAr,
  onChanged,
  refreshKey,
}: {
  isAr: boolean
  onChanged?: () => void
  refreshKey?: number
}) {
  const [open, setOpen] = useState(false)
  const panel = useEnrollmentRequestsPanel({
    isAr,
    onChanged,
    refreshKey: refreshKey,
  })

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="relative gap-2 rounded-xl border-[#E2E8F0]/60 bg-white text-[#0F172A] shadow-sm hover:shadow-md"
      >
        <ClipboardList className="w-4 h-4" />
        {isAr ? "التسجيلات" : "Enrollment"}
        {!panel.loading && panel.requests.length > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
            {panel.requests.length}
          </span>
        )}
      </Button>

      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-5 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  {isAr ? "طلبات التسجيل" : "Enrollment requests"}
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {isAr
                    ? "قبول أو رفض طلبات الاشتراك في دوراتك"
                    : "Approve or reject subscription requests for your courses"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-sm text-[#64748B] hover:text-[#0F172A]"
              >
                {isAr ? "إغلاق" : "Close"}
              </button>
            </div>

            {panel.loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-[#94A3B8]" />
              </div>
            ) : (
              <EnrollmentRequestsList isAr={isAr} panel={panel} />
            )}
          </motion.div>
        </motion.div>
      )}
    </>
  )
}
