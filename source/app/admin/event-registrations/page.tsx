"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import { ChevronLeft, ChevronRight, Loader2, Search, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

const PAGE_SIZE = 10
const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const STATUS_OPTIONS = ["CONFIRMED", "PENDING_PAYMENT", "CANCELLED", "ATTENDED"] as const

type RegRow = {
  id: string
  name: string
  email: string
  phone: string
  eventTitle: string
  eventTime: string
  status: string
  createdAt: string
}

export default function AdminEventRegistrationsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const eventsEnabled = themeCtx?.isFeatureEnabled("events_workshops") ?? false
  const { showToast } = useStore()

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!eventsEnabled) router.replace("/admin")
  }, [themeCtx, themeCtx?.loading, eventsEnabled, router])

  const [status, setStatus] = useState("CONFIRMED")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [actingId, setActingId] = useState<string | null>(null)

  const { data: res, loading, refetch } = useApi(
    () => api.getAdminEventRegistrations({ status, search, page, limit: 50 }),
    { deps: [status, search, page] }
  )

  const rows = useMemo<RegRow[]>(() => {
    const raw = res as { data?: { data?: unknown[]; total?: number } } | null
    const list = raw?.data?.data ?? (raw as { data?: unknown[] })?.data ?? []
    return (Array.isArray(list) ? list : []).map((r: Record<string, unknown>): RegRow => ({
      id: String(r.id || ""),
      name: String(r.name || ""),
      email: String(r.email || ""),
      phone: String(r.phone || ""),
      eventTitle: String((r.event as { title?: string })?.title || ""),
      eventTime: (r.event as { startsAt?: string })?.startsAt
        ? new Date((r.event as { startsAt: string }).startsAt).toLocaleString(isAr ? "ar-EG" : "en-US")
        : "-",
      status: String(r.status || "CONFIRMED"),
      createdAt: r.createdAt
        ? new Date(String(r.createdAt)).toLocaleDateString(isAr ? "ar-EG" : "en-US")
        : "",
    }))
  }, [res, isAr])

  const total = (res as { data?: { total?: number } })?.data?.total ?? rows.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const updateStatus = async (id: string, next: string) => {
    setActingId(id)
    try {
      const r = await api.updateAdminEventRegistration(id, { status: next })
      if (r?.success !== false) {
        showToast(isAr ? "تم التحديث" : "Updated", "success")
        refetch()
      } else {
        showToast(r?.message || "Error", "error")
      }
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <m.div {...fadeUp} className="flex items-center gap-3">
        <Users className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-bold text-[#0F172A]">
          {isAr ? "تسجيلات الفعاليات" : "Event Registrations"}
        </h1>
      </m.div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder={isAr ? "بحث..." : "Search..."}
            className="w-full h-10 ps-9 pe-3 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-[#94A3B8] text-sm">
            {isAr ? "لا توجد تسجيلات" : "No registrations"}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="text-start p-3 font-semibold">{isAr ? "الاسم" : "Name"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "التواصل" : "Contact"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "الفعالية" : "Event"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "الموعد" : "Date"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "إجراء" : "Action"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-[#E2E8F0]/60">
                    <td className="p-3 font-medium text-[#0F172A]">{row.name}</td>
                    <td className="p-3 text-[#64748B]">
                      <div>{row.email}</div>
                      <div>{row.phone}</div>
                    </td>
                    <td className="p-3">{row.eventTitle}</td>
                    <td className="p-3 text-[#64748B]">{row.eventTime}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-lg bg-[#F1F5F9] text-xs font-semibold">
                        {row.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <select
                        disabled={actingId === row.id}
                        value={row.status}
                        onChange={(e) => updateStatus(row.id, e.target.value)}
                        className="text-xs rounded-lg border border-[#E2E8F0] px-2 py-1"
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
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-[#64748B]">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
