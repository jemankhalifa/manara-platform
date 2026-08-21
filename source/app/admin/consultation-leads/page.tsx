"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import { ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react"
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
import { isAresTenant, isAresTenantHost } from "@/lib/is-ares-tenant"
import { programById } from "@/lib/ares-consultation-programs"

const PAGE_SIZE = 10
const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const STATUS_OPTIONS = ["NEW", "CONTACTED", "QUALIFIED", "CLOSED"] as const

type ConsultationLeadRow = {
  id: string
  name: string
  email: string
  phone: string
  company: string
  jobTitle: string
  interest: string
  contactPref: string
  message: string
  source: string
  status: string
  createdAt: string
  createdAtFull: string
}

function formatInterestLabel(interest: string, isAr: boolean) {
  if (!interest || interest === "-") return "-"
  const program = programById(interest)
  if (program) {
    return isAr
      ? `${program.number} — ${program.titleAr}`
      : `${program.number} — ${program.titleEn}`
  }
  return interest
}

function formatContactPref(value: string, isAr: boolean) {
  if (!value || value === "-") return "-"
  const labels: Record<string, { ar: string; en: string }> = {
    email: { ar: "البريد الإلكتروني", en: "Email" },
    phone: { ar: "الهاتف", en: "Phone" },
    whatsapp: { ar: "واتساب", en: "WhatsApp" },
  }
  return labels[value]?.[isAr ? "ar" : "en"] ?? value
}

function DetailField({
  label,
  value,
  className,
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">{label}</dt>
      <dd className="mt-1 text-sm text-[#0F172A] whitespace-pre-wrap break-words">{value || "-"}</dd>
    </div>
  )
}

export default function AdminConsultationLeadsPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const { showToast } = useStore()
  const [aresHost, setAresHost] = useState(false)
  const [selectedLead, setSelectedLead] = useState<ConsultationLeadRow | null>(null)

  const aresTenant =
    aresHost || isAresTenant(themeCtx?.config, themeCtx?.config?.tenantRequestHost)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setAresHost(isAresTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!aresTenant) {
      router.replace("/admin")
    }
  }, [themeCtx, themeCtx?.loading, aresTenant, router])

  const [status, setStatus] = useState("NEW")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [actingId, setActingId] = useState<string | null>(null)

  const { data: leadsRes, loading, error, refetch } = useApi(
    () => api.getAdminConsultationLeads({ status, search, page, limit: 50 }),
    { deps: [status, search, page] }
  )

  const rows = useMemo<ConsultationLeadRow[]>(() => {
    const raw = leadsRes as any
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return list.map((r: any): ConsultationLeadRow => ({
      id: String(r.id || ""),
      name: String(r.name || ""),
      email: String(r.email || ""),
      phone: String(r.phone || ""),
      company: String(r.company || "-"),
      jobTitle: String(r.jobTitle || "-"),
      interest: String(r.interest || "-"),
      contactPref: String(r.contactPref || "-"),
      message: String(r.message || ""),
      source: String(r.source || "-"),
      status: String(r.status || "NEW"),
      createdAt: r.createdAt ? new Date(r.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US") : "",
      createdAtFull: r.createdAt
        ? new Date(r.createdAt).toLocaleString(isAr ? "ar-EG" : "en-US")
        : "",
    }))
  }, [leadsRes, isAr])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const updateStatus = async (id: string, nextStatus: string) => {
    setActingId(id)
    try {
      const res = await api.updateAdminConsultationLeadStatus(id, nextStatus)
      if (res?.success) {
        showToast(isAr ? "تم تحديث الحالة" : "Status updated", "success")
        setSelectedLead((prev) => (prev?.id === id ? { ...prev, status: nextStatus } : prev))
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

  if (!themeCtx || themeCtx.loading || !aresTenant) {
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
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          {isAr ? "طلبات الاستشارة المجانية" : "Free Consultation Leads"}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {isAr
            ? "إدارة طلبات الاستشارة من صفحة الهبوط وتتبع حالتها."
            : "Manage consultation requests from the landing page and update their status."}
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
            {isAr ? "لا توجد بيانات حالياً" : "No leads found"}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-[1000px] w-full">
                <thead>
                  <tr className="border-b border-[#E2E8F0]/40 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    <th className="px-4 py-3 text-start">{isAr ? "الاسم" : "Name"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "البريد" : "Email"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الهاتف" : "Phone"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الشركة" : "Company"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الاهتمام" : "Interest"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "التاريخ" : "Date"}</th>
                    <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((r) => (
                    <tr
                      key={r.id}
                      className="cursor-pointer border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC]"
                      onClick={() => setSelectedLead(r)}
                    >
                      <td className="px-4 py-3 text-sm font-medium text-[#0F172A]">{r.name}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.email}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.phone}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.company}</td>
                      <td className="px-4 py-3 text-sm text-[#475569]">
                        {formatInterestLabel(r.interest, isAr)}
                      </td>
                      <td className="px-4 py-3 text-sm text-[#475569]">{r.createdAt}</td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={r.status}
                          disabled={actingId === r.id}
                          onChange={(e) => updateStatus(r.id, e.target.value)}
                          className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] outline-none"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>{s}</option>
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
                  <span className="px-2 text-xs font-medium">{currentPage} / {totalPages}</span>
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

      <Dialog open={Boolean(selectedLead)} onOpenChange={(open) => !open && setSelectedLead(null)}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto sm:max-w-xl" dir={dir}>
          {selectedLead ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-[#0F172A]">
                  {isAr ? "تفاصيل طلب الاستشارة" : "Consultation Lead Details"}
                </DialogTitle>
              </DialogHeader>

              <dl className="grid gap-4 sm:grid-cols-2">
                <DetailField label={isAr ? "الاسم" : "Name"} value={selectedLead.name} />
                <DetailField label={isAr ? "الحالة" : "Status"} value={selectedLead.status} />
                <DetailField
                  label={isAr ? "البريد الإلكتروني" : "Email"}
                  value={selectedLead.email}
                  className="sm:col-span-2"
                />
                <DetailField label={isAr ? "الهاتف" : "Phone"} value={selectedLead.phone} />
                <DetailField
                  label={isAr ? "طريقة التواصل المفضلة" : "Preferred contact"}
                  value={formatContactPref(selectedLead.contactPref, isAr)}
                />
                <DetailField label={isAr ? "الشركة" : "Company"} value={selectedLead.company} />
                <DetailField
                  label={isAr ? "المسمى الوظيفي" : "Job title"}
                  value={selectedLead.jobTitle}
                />
                <DetailField
                  label={isAr ? "برنامج الاستشارة" : "Consultation program"}
                  value={formatInterestLabel(selectedLead.interest, isAr)}
                  className="sm:col-span-2"
                />
                <DetailField
                  label={isAr ? "تاريخ الطلب" : "Submitted at"}
                  value={selectedLead.createdAtFull}
                  className="sm:col-span-2"
                />
                <DetailField
                  label={isAr ? "المصدر" : "Source"}
                  value={selectedLead.source}
                  className="sm:col-span-2"
                />
                <DetailField
                  label={isAr ? "تفاصيل الطلب" : "Request details"}
                  value={selectedLead.message}
                  className="sm:col-span-2"
                />
              </dl>

              <div className="mt-2 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
                <span className="text-xs font-semibold text-[#94A3B8]">
                  {isAr ? "تحديث الحالة:" : "Update status:"}
                </span>
                {STATUS_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={actingId === selectedLead.id}
                    onClick={() => updateStatus(selectedLead.id, s)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      selectedLead.status === s
                        ? "bg-primary text-white"
                        : "border border-[#E2E8F0] bg-white text-[#64748B] hover:border-primary/40"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </m.div>
  )
}
