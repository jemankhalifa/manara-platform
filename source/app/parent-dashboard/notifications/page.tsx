"use client"

import { useCallback, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Bell, CheckCheck, Loader2, Inbox } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useParentFeatureGuard } from "@/hooks/use-parent-features"
import { Button } from "@/components/ui/button"

interface Notification {
  id: string
  title: string
  message: string
  type: string
  read: boolean
  createdAt: string
}

export default function ParentNotificationsPage() {
  useParentFeatureGuard("parent_notifications")
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const [markingAll, setMarkingAll] = useState(false)

  const { data: rawData, loading, refetch } = useApi<Notification[]>(
    () => api.getNotifications(),
    { immediate: true },
  )

  const notifications = useMemo(() => {
    const raw = rawData as unknown
    const list = Array.isArray(raw) ? raw : (raw as { data?: Notification[] })?.data ?? []
    return Array.isArray(list) ? list : []
  }, [rawData])

  const unreadCount = notifications.filter((n) => !n.read).length

  const handleMarkAsRead = useCallback(async (id: string) => {
    await api.markNotificationRead(id)
    refetch()
  }, [refetch])

  const handleMarkAllRead = useCallback(async () => {
    setMarkingAll(true)
    await api.markAllNotificationsRead()
    refetch()
    setMarkingAll(false)
  }, [refetch])

  const formatDate = (date: string) => {
    const d = new Date(date)
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60000)
    if (diffMin < 60) return isAr ? `منذ ${diffMin} دقيقة` : `${diffMin}m ago`
    const diffHr = Math.floor(diffMin / 60)
    if (diffHr < 24) return isAr ? `منذ ${diffHr} ساعة` : `${diffHr}h ago`
    return d.toLocaleDateString(isAr ? "ar-EG" : "en-US")
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "الإشعارات" : "Notifications"}</h2>
          <p className="text-sm text-[#64748B] mt-1">
            {unreadCount > 0
              ? isAr ? `${unreadCount} إشعار غير مقروء` : `${unreadCount} unread`
              : isAr ? "لا توجد إشعارات جديدة" : "You're all caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" className="rounded-xl gap-2" disabled={markingAll} onClick={handleMarkAllRead}>
            {markingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4" />}
            {isAr ? "تعليم الكل كمقروء" : "Mark all read"}
          </Button>
        )}
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-[#EC4899]" /></div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <Inbox className="w-12 h-12 text-[#CBD5E1] mx-auto mb-3" />
          <p className="text-[#64748B]">{isAr ? "لا توجد إشعارات" : "No notifications yet"}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n, i) => (
            <motion.button
              key={n.id}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => !n.read && handleMarkAsRead(n.id)}
              className={`w-full text-start bg-white rounded-2xl border p-4 transition-colors ${
                n.read ? "border-[#E2E8F0]/60 opacity-80" : "border-[#EC4899]/30 shadow-sm"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-1 h-2 w-2 rounded-full shrink-0 ${n.read ? "bg-transparent" : "bg-[#EC4899]"}`} />
                <Bell className="w-4 h-4 text-[#EC4899] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[#0F172A]">{n.title}</p>
                  <p className="text-sm text-[#64748B] mt-0.5">{n.message}</p>
                  <p className="text-xs text-[#94A3B8] mt-1">{formatDate(n.createdAt)}</p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  )
}
