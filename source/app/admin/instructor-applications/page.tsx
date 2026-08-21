"use client"

import { useMemo, useState } from "react"
import { m } from "framer-motion"
import { ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"

const PAGE_SIZE = 10
const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const STATUS_OPTIONS = ["NEW", "REVIEWING", "APPROVED", "REJECTED"] as const

type InstructorApplicationRow = {
  id: string
  name: string
  email: string
  phone: string
  specialization: string
  experienceYears: string
  portfolioUrl: string
  message: string
  status: string
  createdAt: string
}

export default function AdminInstructorApplicationsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const [status, setStatus] = useState("NEW")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [actingId, setActingId] = useState<string | null>(null)

  const { data: appsRes, loading, error, refetch } = useApi(
    () => api.getAdminInstructorApplications({ status, search, page, limit: 50 }),
    { deps: [status, search, page] }
  )

  const rows = useMemo<InstructorApplicationRow[]>(() => {
    const raw = appsRes as { data?: unknown } | unknown[]
    const list = Array.isArray(raw) ? raw : (raw as { data?: unknown })?.data ?? []
    return (list as Record<string, unknown>[]).map((r) => ({
      id: String(r.id || ""),
      name: String(r.name || ""),
      email: String(r.email || ""),
      phone: String(r.phone || ""),
      specialization: String(r.specialization || ""),
      experienceYears: String(r.experienceYears || "-"),
      portfolioUrl: String(r.portfolioUrl || ""),
      message: String(r.message || ""),
      status: String(r.status || "NEW"),
      createdAt: r.createdAt
        ? new Date(String(r.createdAt)).toLocaleDateString(isAr ? "ar-EG" : "en-US")
        : "",
    }))
  }, [appsRes, isAr])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const updateStatus = async (id: string, nextStatus: string) => {
    setActingId(id)
    try {
      const res = await api.updateAdminInstructorApplicationStatus(id, nextStatus)
      if (res?.success) {
        showToast(isAr ? "تم تحديث الحالة" : "Status updated", "success")
        refetch()
      } else {
        showToast(isAr ? "تعذر تحديث الحالة" : "Failed to update status", "error")
      }
    } catch {
      showToast(isAr ? "تعذر تحديث الحالة" : "Failed to update status", "error")
    } finally {
      setActingId(null)
    }
  }

  if (loading && rows.length === 0) {
    return (
      <div className="flex min-h-[340px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center gap-3">
        <p className="text-sm text-red-600">{error}</p>
        <Button variant="outline" onClick={refetch}>
          {isAr ? "إعادة المحاولة" : "Retry"}
        </Button>
      </div>
    )
  }

  return (
    <m.div variants={fadeUp} initial="initial" animate="animate" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          {isAr ? "طلبات الانضمام كمدرب" : "Instructor Applications"}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {isAr
            ? "طلبات الانضمام لفريق التدريس من صفحة المدربين."
            : "Applications to join the teaching team from the instructors page."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s}
            onClick={() => {
              setStatus(s)
              setPage(1)
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              status === s
                ? "bg-primary text-white"
                : "border border-[#E2E8F0] bg-white text-[#64748B] hover:border-primary/40"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm">
        <div className="border-b border-[#E2E8F0]/60 p-4">
          <div className="flex max-w-md items-center gap-2 rounded-xl bg-[#F1F5F9] px-3 py-2">
            <Search className="h-4 w-4 text-[#94A3B8]" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={isAr ? "بحث..." : "Search..."}
              className="w-full bg-transparent text-sm outline-none placeholder:text-[#94A3B8]"
            />
          </div>
        </div>

        {paginated.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            {isAr ? "لا توجد طلبات حالياً" : "No applications found"}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-[1100px] w-full">
                <thead>
                  <tr className="border-b border-[#E2E8F0]/40 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    <th className="px-4 py-3 text-start">{isAr ? "الاسم" : "Name"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "البريد" : "Email"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الهاتف" : "Phone"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "التخصص" : "Specialization"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الخبرة" : "Experience"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الرسالة" : "Message"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "التاريخ" : "Date"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((r) => (
                    <tr key={r.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 text-sm font-medium text-[#0F172A]">{r.name}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.email}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.phone}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.specialization}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.experienceYears}</td>
                      <td className="max-w-[220px] px-4 py-3 text-sm text-[#475569]">
                        <p className="line-clamp-2" title={r.message}>
                          {r.message}
                        </p>
                        {r.portfolioUrl ? (
                          <a
                            href={r.portfolioUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-block text-xs text-primary hover:underline"
                          >
                            {isAr ? "المعرض" : "Portfolio"}
                          </a>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.createdAt}</td>
                      <td className="px-4 py-3">
                        <select
                          value={r.status}
                          disabled={actingId === r.id}
                          onChange={(e) => updateStatus(r.id, e.target.value)}
                          className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] outline-none"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E2E8F0]/40 px-4 py-3">
                <p className="text-xs text-[#94A3B8]">
                  {isAr
                    ? `عرض ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, rows.length)} من ${rows.length}`
                    : `Showing ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, rows.length)} of ${rows.length}`}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 text-xs font-medium">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </m.div>
  )
}
