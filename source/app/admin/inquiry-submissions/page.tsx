"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import { ChevronLeft, ChevronRight, Eye, Loader2, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

const PAGE_SIZE = 10
const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const STATUS_OPTIONS = ["NEW", "CONTACTED", "CLOSED"] as const

type InquirySubmissionRow = {
  id: string
  formTitle: string
  summary: string
  status: string
  createdAt: string
  payload: Record<string, string>
  notes?: string | null
}

function payloadSummary(payload: Record<string, string>): string {
  const values = Object.values(payload).filter(Boolean)
  return values.slice(0, 2).join(" · ") || "-"
}

export default function AdminInquirySubmissionsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const enabled = themeCtx?.isFeatureEnabled("contact_inquiry_forms") === true
  const { showToast } = useStore()

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!enabled) router.replace("/admin")
  }, [themeCtx, themeCtx?.loading, enabled, router])

  const [status, setStatus] = useState("NEW")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [actingId, setActingId] = useState<string | null>(null)
  const [detail, setDetail] = useState<InquirySubmissionRow | null>(null)

  const { data: leadsRes, loading, error, refetch } = useApi(
    () => api.getAdminInquirySubmissions({ status, search, page, limit: 50 }),
    { deps: [status, search, page] }
  )

  const rows = useMemo<InquirySubmissionRow[]>(() => {
    const raw = leadsRes as any
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return list.map((r: any): InquirySubmissionRow => ({
      id: String(r.id || ""),
      formTitle: String(r.formTitle || "-"),
      summary: payloadSummary((r.payload && typeof r.payload === "object" ? r.payload : {}) as Record<string, string>),
      status: String(r.status || "NEW"),
      createdAt: r.createdAt ? new Date(r.createdAt).toLocaleString(isAr ? "ar-EG" : "en-US") : "",
      payload: (r.payload && typeof r.payload === "object" ? r.payload : {}) as Record<string, string>,
      notes: r.notes ?? null,
    }))
  }, [leadsRes, isAr])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const updateStatus = async (id: string, nextStatus: string) => {
    setActingId(id)
    try {
      const res = await api.updateAdminInquirySubmissionStatus(id, nextStatus)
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

  if (!themeCtx || themeCtx.loading || !enabled) {
    return (
      <div className="flex min-h-[340px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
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
        <Button variant="outline" onClick={refetch}>{isAr ? "إعادة المحاولة" : "Retry"}</Button>
      </div>
    )
  }

  return (
    <m.div variants={fadeUp} initial="initial" animate="animate" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {isAr ? "استفسارات صفحة التواصل" : "Contact inquiry submissions"}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {isAr ? "عرض وإدارة الاستفسارات المرسلة من نماذج صفحة التواصل." : "View and manage inquiries from contact page forms."}
          </p>
        </div>
        <Button variant="outline" asChild className="rounded-xl">
          <Link href="/admin/inquiry-forms">{isAr ? "إدارة النماذج" : "Manage forms"}</Link>
        </Button>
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
              status === s ? "bg-primary text-white" : "border border-[#E2E8F0] bg-white text-[#64748B] hover:border-primary/40"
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
            {isAr ? "لا توجد استفسارات" : "No submissions found"}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-[800px] w-full">
                <thead>
                  <tr className="border-b border-[#E2E8F0]/40 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    <th className="px-4 py-3 text-start">{isAr ? "النموذج" : "Form"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "ملخص" : "Summary"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "التاريخ" : "Date"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "تفاصيل" : "Details"}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((r) => (
                    <tr key={r.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 text-sm font-medium text-[#0F172A]">{r.formTitle}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.summary}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.createdAt}</td>
                      <td className="px-4 py-3">
                        <select
                          value={r.status}
                          disabled={actingId === r.id}
                          onChange={(e) => updateStatus(r.id, e.target.value)}
                          className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-sm"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <Button type="button" size="sm" variant="outline" className="gap-1" onClick={() => setDetail(r)}>
                          <Eye className="h-3.5 w-3.5" />
                          {isAr ? "عرض" : "View"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-[#E2E8F0]/60 px-4 py-3">
              <p className="text-xs text-[#94A3B8]">
                {isAr ? `صفحة ${currentPage} من ${totalPages}` : `Page ${currentPage} of ${totalPages}`}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{detail?.formTitle}</DialogTitle>
          </DialogHeader>
          {detail ? (
            <dl className="space-y-3 text-sm">
              {Object.entries(detail.payload).map(([key, value]) => (
                <div key={key}>
                  <dt className="font-medium text-[#64748B]">{key}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap text-[#0F172A]">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
    </m.div>
  )
}
