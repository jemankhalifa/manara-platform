"use client"

import { useState, useMemo } from "react"
import { motion } from "framer-motion"
import { CreditCard, ChevronDown, Loader2, CheckCircle2, Clock } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import { useApi, api } from "@/hooks/use-api"
import { useParentFeatureGuard } from "@/hooks/use-parent-features"

type Order = {
  id: string
  status: string
  total: number
  currency: string
  createdAt: string
  items?: Array<{ title: string; price: number; quantity: number }>
}

export default function ParentPaymentsPage() {
  useParentFeatureGuard("parent_payments")
  const { locale } = useI18n()
  const { formatCurrency } = usePlatformCurrency()
  const isAr = locale === "ar"
  const [selectedChild, setSelectedChild] = useState(0)
  const [page] = useState(1)

  const { data: childrenData } = useApi(() => api.getParentChildren())
  const children = useMemo(() => {
    if (!Array.isArray(childrenData)) return []
    return childrenData.map((c: { id: string; name?: unknown }) => ({
      id: c.id,
      name: typeof c.name === "string" ? c.name : "Child",
    }))
  }, [childrenData])

  const childId = children[Math.min(selectedChild, Math.max(children.length - 1, 0))]?.id
  const { data: paymentsRes, loading } = useApi(
    async () => {
      if (!childId) return { success: false }
      return api.getChildPayments(childId, { page, limit: 10 })
    },
    { deps: [childId, page], immediate: !!childId },
  )

  const orders = useMemo(() => {
    const raw = paymentsRes as { data?: Order[] } | Order[] | null
    if (Array.isArray(raw)) return raw
    return raw?.data ?? []
  }, [paymentsRes])

  const statusIcon = (status: string) => {
    if (status === "COMPLETED" || status === "PAID") return <CheckCircle2 className="w-4 h-4 text-[#059669]" />
    return <Clock className="w-4 h-4 text-[#F59E0B]" />
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "سجل المدفوعات" : "Payment History"}</h2>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr ? "مدفوعات وطلبات أبنائك" : "Your children's orders and payments"}
        </p>
      </motion.div>

      {children.length > 0 && (
        <div className="relative max-w-xs">
          <select
            value={selectedChild}
            onChange={(e) => setSelectedChild(Number(e.target.value))}
            className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#EC4899]/20"
          >
            {children.map((c, i) => (
              <option key={c.id} value={i}>{c.name}</option>
            ))}
          </select>
          <ChevronDown className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] pointer-events-none" />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-[#EC4899]" /></div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center text-[#64748B]">
          {isAr ? "لا توجد مدفوعات" : "No payments found"}
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order, i) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-[#EC4899]/10 flex items-center justify-center">
                    <CreditCard className="w-5 h-5 text-[#EC4899]" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#0F172A]">
                      {formatCurrency(order.total, order.currency)}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {new Date(order.createdAt).toLocaleDateString(isAr ? "ar-SA" : "en-US")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                  {statusIcon(order.status)}
                  {order.status}
                </div>
              </div>
              {order.items && order.items.length > 0 && (
                <ul className="mt-3 pt-3 border-t border-[#E2E8F0]/60 space-y-1">
                  {order.items.map((item, j) => (
                    <li key={j} className="text-sm text-[#64748B] flex justify-between">
                      <span>{item.title}</span>
                      <span>{formatCurrency(item.price * (item.quantity || 1), order.currency)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
