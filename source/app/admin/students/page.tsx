"use client"

import React, { useState, useRef, useEffect, useMemo } from "react"
import Image from "next/image"
import Link from "next/link"
import { useApi, api } from "@/hooks/use-api"
import { motion } from "framer-motion"
import {
  GraduationCap,
  Search,
  BookOpen,
  Award,
  TrendingUp,
  Users,
  Eye,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  UserMinus,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { resolveImageUrl } from "@/lib/utils"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const stagger = { animate: { transition: { staggerChildren: 0.05 } } }

const PAGE_SIZE = 10

type Student = {
  id: string
  name: string
  email: string
  avatar: string
  enrolledCourses: number
  completedCourses: number
  progress: number
  certificates: number
  status: "active" | "inactive"
  joinDate: string
  lastActive: string
  lastActiveAr: string
  accessCode?: string | null
}

type StudentCourseEnrollment = {
  enrollmentId: string
  courseId: string
  title: string
  status: string
  progress: number
}

export default function StudentsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const showAccessCodes = themeCtx?.isFeatureEnabled("access_codes") === true
  const [search, setSearch] = useState("")
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState("all")
  const [page, setPage] = useState(1)
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null)
  const [removingEnrollmentId, setRemovingEnrollmentId] = useState<string | null>(null)
  const [studentCourses, setStudentCourses] = useState<Record<string, StudentCourseEnrollment[]>>({})

  const paramsRef = useRef({ search, statusFilter })
  paramsRef.current = { search, statusFilter }
  const { data: studentsRes, loading, refetch } = useApi(() =>
    api.getAdminStudents({
      search: paramsRef.current.search || undefined,
      status: paramsRef.current.statusFilter !== "all" ? paramsRef.current.statusFilter : undefined,
    })
  )

  useEffect(() => {
    setPage(1)
    refetch()
  }, [search, statusFilter])

  const students: Student[] = useMemo(() => {
    const arr = studentsRes as Student[] | undefined
    const paginated = studentsRes as { data?: Student[] } | undefined
    const list = Array.isArray(arr) ? arr : Array.isArray(paginated?.data) ? paginated.data : null
    if (!list || list.length === 0) return []
    return list.map((s: any) => ({
      id: s.id,
      name: s.name ?? "",
      email: s.email ?? "",
      avatar: s.avatar ?? "/user-avatar.png",
      enrolledCourses: s.enrolledCourses ?? s.enrollmentCount ?? 0,
      completedCourses: s.completedCourses ?? 0,
      progress: s.progress ?? 0,
      certificates: s.certificates ?? 0,
      status: (s.status ?? "active") as "active" | "inactive",
      joinDate: s.joinDate ?? "",
      lastActive: s.lastActive ?? "",
      lastActiveAr: s.lastActiveAr ?? s.lastActive ?? "",
      accessCode: typeof s.accessCode === "string" ? s.accessCode : null,
    }))
  }, [studentsRes])

  const filtered = students.filter((s) => {
    const q = search.toLowerCase()
    const matchSearch =
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.accessCode ? s.accessCode.toLowerCase().includes(q) : false)
    const matchStatus = statusFilter === "all" || s.status === statusFilter
    return matchSearch && matchStatus
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const totalEnrolled = students.reduce((a, s) => a + s.enrolledCourses, 0)
  const totalCompleted = students.reduce((a, s) => a + s.completedCourses, 0)
  const totalCertificates = students.reduce((a, s) => a + s.certificates, 0)
  const avgProgress = students.length > 0 ? Math.round(students.reduce((a, s) => a + s.progress, 0) / students.length) : 0

  const loadStudentCourses = async (studentId: string) => {
    if (studentCourses[studentId]) return studentCourses[studentId]
    setLoadingDetailId(studentId)
    try {
      const res = await api.getAdminStudentProgressDetail(studentId)
      const payload = (res as { data?: { courses?: StudentCourseEnrollment[] } })?.data ?? res
      const courses = Array.isArray((payload as { courses?: StudentCourseEnrollment[] }).courses)
        ? (payload as { courses: StudentCourseEnrollment[] }).courses
        : []
      setStudentCourses((prev) => ({ ...prev, [studentId]: courses }))
      return courses
    } catch {
      showToast(isAr ? "فشل تحميل دورات الطالب" : "Failed to load student courses", "error")
      return []
    } finally {
      setLoadingDetailId(null)
    }
  }

  const toggleExpanded = async (studentId: string) => {
    if (expandedId === studentId) {
      setExpandedId(null)
      return
    }
    setExpandedId(studentId)
    await loadStudentCourses(studentId)
  }

  const handleRemoveEnrollment = async (
    enrollmentId: string,
    studentName: string,
    courseTitle: string,
  ) => {
    if (!enrollmentId) return
    if (
      !confirm(
        isAr
          ? `إزالة "${studentName}" من دورة "${courseTitle}"؟`
          : `Remove "${studentName}" from "${courseTitle}"?`,
      )
    ) {
      return
    }
    setRemovingEnrollmentId(enrollmentId)
    try {
      const res = await api.cancelEnrollment(enrollmentId)
      if (res.success) {
        showToast(isAr ? "تمت إزالة الطالب من الدورة" : "Student removed from course", "success")
        setStudentCourses((prev) => {
          const next = { ...prev }
          for (const studentId of Object.keys(next)) {
            next[studentId] = next[studentId].map((c) =>
              c.enrollmentId === enrollmentId ? { ...c, status: "CANCELLED" } : c,
            )
          }
          return next
        })
        refetch()
      } else {
        showToast(res.message || (isAr ? "فشل الإزالة" : "Remove failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الإزالة" : "Remove failed", "error")
    } finally {
      setRemovingEnrollmentId(null)
    }
  }

  const handleQuickRemove = async (student: Student) => {
    const courses = studentCourses[student.id] ?? (await loadStudentCourses(student.id))
    const active = courses.filter((c) => c.status === "ACTIVE")
    if (active.length === 0) {
      showToast(isAr ? "لا توجد دورات نشطة لإزالة الطالب منها" : "No active enrollments to remove", "error")
      setExpandedId(student.id)
      return
    }
    if (active.length === 1) {
      await handleRemoveEnrollment(active[0].enrollmentId, student.name, active[0].title)
      return
    }
    setExpandedId(student.id)
    showToast(
      isAr ? "اختر الدورة من التفاصيل أدناه" : "Choose the course to remove below",
      "success",
    )
  }

  const stats = [
    { label: isAr ? "إجمالي الطلاب" : "Total Students", value: students.length, icon: GraduationCap, color: "bg-primary/10 text-primary" },
    { label: isAr ? "الدورات المسجلة" : "Enrolled Courses", value: totalEnrolled, icon: BookOpen, color: "bg-primary/10 text-primary" },
    { label: isAr ? "الشهادات الممنوحة" : "Certificates", value: totalCertificates, icon: Award, color: "bg-[#8B5CF6]/10 text-[#8B5CF6]" },
    { label: isAr ? "متوسط التقدم" : "Avg Progress", value: `${avgProgress}%`, icon: TrendingUp, color: "bg-[#059669]/10 text-[#059669]" },
  ]

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "إدارة الطلاب" : "Students Management"}</h1>
        <p className="text-sm text-[#64748B] mt-1">{isAr ? "عرض وإدارة جميع الطلاب المسجلين" : "View and manage all enrolled students"}</p>
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div key={i} variants={fadeUp} className="bg-white rounded-2xl p-5 border border-[#E2E8F0]/60 shadow-sm">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.color} mb-3`}>
              <s.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-[#0F172A]">{s.value}</p>
            <p className="text-xs text-[#94A3B8] mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm">
        <div className="p-4 border-b border-[#E2E8F0]/60 flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2 bg-[#F1F5F9] rounded-xl px-3 py-2 flex-1">
            <Search className="w-4 h-4 text-[#94A3B8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={showAccessCodes ? (isAr ? "بحث بالاسم أو البريد أو الكود..." : "Search by name, email, or code...") : (isAr ? "بحث عن طالب..." : "Search students...")}
              className="bg-transparent text-sm outline-none w-full text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-sm border border-[#E2E8F0]/60 rounded-xl px-3 py-2 bg-white text-[#0F172A] outline-none"
          >
            <option value="all">{isAr ? "كل الحالات" : "All Status"}</option>
            <option value="active">{isAr ? "نشط" : "Active"}</option>
            <option value="inactive">{isAr ? "غير نشط" : "Inactive"}</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-7 h-7 text-primary animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Users className="w-12 h-12 text-[#CBD5E1] mb-3" />
            <p className="text-sm font-semibold text-[#0F172A]">{isAr ? "لا يوجد طلاب" : "No students found"}</p>
            <p className="text-xs text-[#94A3B8] mt-1">{isAr ? "حاول تعديل معايير البحث أو الفلتر" : "Try adjusting your search or filter criteria"}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/40">
                    <th className="text-start px-5 py-3 font-semibold">{isAr ? "الطالب" : "Student"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "البريد" : "Email"}</th>
                    {showAccessCodes && (
                      <th className="text-start px-3 py-3 font-semibold">{isAr ? "كود التسجيل" : "Code"}</th>
                    )}
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الدورات" : "Courses"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "التقدم" : "Progress"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الشهادات" : "Certificates"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                    <th className="text-start px-3 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((student) => (
                    <React.Fragment key={student.id}>
                      <tr className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC] transition-colors">
                        <td className="px-5 py-3">
                          <Link
                            href={`/admin/users/${student.id}`}
                            className="flex items-center gap-3 group"
                            title={isAr ? "عرض تفاصيل الطالب" : "View student details"}
                          >
                            <div className="relative h-9 w-9 overflow-hidden rounded-lg shrink-0">
                              <Image src={resolveImageUrl(student.avatar, "/user-avatar.png")} alt={student.name} fill className="object-cover" />
                            </div>
                            <span className="text-sm font-medium text-[#0F172A] group-hover:text-primary transition-colors">{student.name}</span>
                          </Link>
                        </td>
                        <td className="px-3 py-3 text-sm text-[#64748B]">{student.email}</td>
                        {showAccessCodes && (
                          <td className="px-3 py-3 text-sm font-mono tracking-wider text-[#0F172A]">
                            {student.accessCode || "—"}
                          </td>
                        )}
                        <td className="px-3 py-3 text-sm text-[#0F172A] font-medium">{student.enrolledCourses}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                              <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary/90" style={{ width: `${student.progress}%` }} />
                            </div>
                            <span className="text-xs font-semibold text-[#0F172A]">{student.progress}%</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-sm text-[#0F172A] font-medium">{student.certificates}</td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold ${student.status === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                            {student.status === "active" ? (isAr ? "نشط" : "Active") : (isAr ? "غير نشط" : "Inactive")}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title={isAr ? "إزالة الطالب" : "Remove student"}
                              disabled={loadingDetailId === student.id}
                              onClick={() => handleQuickRemove(student)}
                              className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-red-50 text-red-500 transition-colors disabled:opacity-50"
                            >
                              {loadingDetailId === student.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <UserMinus className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              onClick={() => toggleExpanded(student.id)}
                              className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#F1F5F9] transition-colors"
                            >
                              {expandedId === student.id ? (
                                <ChevronUp className="w-4 h-4 text-[#64748B]" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-[#64748B]" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expandedId === student.id && (
                        <tr>
                          <td colSpan={showAccessCodes ? 8 : 7} className="px-5 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0]/40">
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-4">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div>
                                  <p className="text-[10px] text-[#94A3B8] uppercase tracking-wider">{isAr ? "تاريخ الانضمام" : "Join Date"}</p>
                                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{student.joinDate}</p>
                                </div>
                                <div>
                                  <p className="text-[10px] text-[#94A3B8] uppercase tracking-wider">{isAr ? "آخر نشاط" : "Last Active"}</p>
                                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{isAr ? student.lastActiveAr : student.lastActive}</p>
                                </div>
                                <div>
                                  <p className="text-[10px] text-[#94A3B8] uppercase tracking-wider">{isAr ? "الدورات المكتملة" : "Completed"}</p>
                                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{student.completedCourses} / {student.enrolledCourses}</p>
                                </div>
                                <div>
                                  <p className="text-[10px] text-[#94A3B8] uppercase tracking-wider">{isAr ? "معدل الإكمال" : "Completion Rate"}</p>
                                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{student.enrolledCourses > 0 ? Math.round((student.completedCourses / student.enrolledCourses) * 100) : 0}%</p>
                                </div>
                              </div>

                              <div>
                                <p className="text-xs font-bold text-[#0F172A] mb-2">
                                  {isAr ? "الدورات المسجّل بها" : "Enrolled courses"}
                                </p>
                                {loadingDetailId === student.id ? (
                                  <div className="flex items-center gap-2 text-sm text-[#64748B]">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {isAr ? "جاري التحميل..." : "Loading..."}
                                  </div>
                                ) : (studentCourses[student.id] ?? []).length === 0 ? (
                                  <p className="text-sm text-[#94A3B8]">
                                    {isAr ? "لا توجد دورات مسجّل بها" : "No enrolled courses"}
                                  </p>
                                ) : (
                                  <div className="space-y-2">
                                    {(studentCourses[student.id] ?? []).map((course) => (
                                      <div
                                        key={course.enrollmentId}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2"
                                      >
                                        <div className="min-w-0">
                                          <p className="text-sm font-medium text-[#0F172A]">{course.title}</p>
                                          <p className="text-xs text-[#94A3B8]">
                                            {course.status === "ACTIVE"
                                              ? isAr
                                                ? `نشط — ${course.progress}%`
                                                : `Active — ${course.progress}%`
                                              : course.status === "COMPLETED"
                                                ? isAr
                                                  ? "مكتمل"
                                                  : "Completed"
                                                : isAr
                                                  ? "ملغى"
                                                  : "Cancelled"}
                                          </p>
                                        </div>
                                        {course.status === "ACTIVE" ? (
                                          <button
                                            type="button"
                                            disabled={removingEnrollmentId === course.enrollmentId}
                                            onClick={() =>
                                              handleRemoveEnrollment(
                                                course.enrollmentId,
                                                student.name,
                                                course.title,
                                              )
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                                          >
                                            {removingEnrollmentId === course.enrollmentId ? (
                                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                              <UserMinus className="w-3.5 h-3.5" />
                                            )}
                                            {isAr ? "إزالة من الدورة" : "Remove"}
                                          </button>
                                        ) : null}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-[#E2E8F0]/40">
                <p className="text-xs text-[#94A3B8]">
                  {isAr
                    ? `عرض ${(page - 1) * PAGE_SIZE + 1}-${Math.min(page * PAGE_SIZE, filtered.length)} من ${filtered.length}`
                    : `Showing ${(page - 1) * PAGE_SIZE + 1}-${Math.min(page * PAGE_SIZE, filtered.length)} of ${filtered.length}`}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#F1F5F9] transition-colors disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#64748B]" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`flex items-center justify-center w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${
                        p === page ? "bg-primary text-white" : "text-[#64748B] hover:bg-[#F1F5F9]"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#F1F5F9] transition-colors disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <ChevronRight className="w-4 h-4 text-[#64748B]" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
