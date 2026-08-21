"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Bell } from "lucide-react"
import api from "@/lib/api"

type InAppNotification = {
  id: string
  title: string
  message: string
  type: string
  read: boolean
  link?: string | null
  createdAt: string
}

type Props = {
  locale: string
  pathname?: string
  className?: string
  footerHref?: string
  footerLabel?: string
}

export default function DashboardNotificationsBell({
  locale,
  pathname,
  className = "",
  footerHref,
  footerLabel,
}: Props) {
  const isAr = locale === "ar"
  const router = useRouter()
  const notifRef = useRef<HTMLDivElement>(null)
  const [notifOpen, setNotifOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifItems, setNotifItems] = useState<InAppNotification[]>([])
  const [notifLoading, setNotifLoading] = useState(false)
  const [markingAllNotifs, setMarkingAllNotifs] = useState(false)

  const loadUnreadCount = useCallback(async () => {
    const res = await api.getUnreadCount()
    if (res.success && res.data && typeof (res.data as { count?: number }).count === "number") {
      setUnreadCount(Math.max(0, (res.data as { count: number }).count))
    }
  }, [])

  const loadNotifPreview = useCallback(async () => {
    setNotifLoading(true)
    try {
      const res = await api.getNotifications({ page: 1, limit: 20 })
      const raw = res.data as unknown
      const list = Array.isArray(raw) ? raw : (raw as { data?: InAppNotification[] })?.data ?? []
      setNotifItems(Array.isArray(list) ? list : [])
    } finally {
      setNotifLoading(false)
    }
  }, [])

  useEffect(() => {
    loadUnreadCount()
  }, [pathname, loadUnreadCount])

  useEffect(() => {
    if (!notifOpen) return
    loadNotifPreview()
  }, [notifOpen, loadNotifPreview])

  useEffect(() => {
    if (!notifOpen) return
    const onDocMouseDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (notifRef.current && !notifRef.current.contains(t)) setNotifOpen(false)
    }
    document.addEventListener("mousedown", onDocMouseDown)
    return () => document.removeEventListener("mousedown", onDocMouseDown)
  }, [notifOpen])

  return (
    <div className={`relative shrink-0 ${className}`} ref={notifRef}>
      <button
        type="button"
        aria-expanded={notifOpen}
        onClick={() => setNotifOpen((o) => !o)}
        className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#E2E8F0]/60 text-[#64748B] hover:text-primary hover:border-primary/20 transition-all"
      >
        <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -end-1 min-h-4 min-w-4 px-0.5 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center leading-none">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>
      <AnimatePresence>
        {notifOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute end-0 top-full mt-2 w-[min(100vw-2rem,22rem)] max-h-[min(24rem,calc(100vh-6rem))] overflow-hidden flex flex-col rounded-xl shadow-lg border border-[#E2E8F0]/60 bg-white z-50"
          >
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-[#E2E8F0]/60 bg-[#F8FAFC]">
              <span className="text-sm font-semibold text-[#0F172A]">
                {isAr ? "إشعاراتي" : "My notifications"}
              </span>
              <button
                type="button"
                disabled={markingAllNotifs || unreadCount === 0}
                onClick={async () => {
                  setMarkingAllNotifs(true)
                  await api.markAllNotificationsRead()
                  setMarkingAllNotifs(false)
                  await loadUnreadCount()
                  await loadNotifPreview()
                }}
                className="text-xs font-medium text-primary hover:underline disabled:opacity-40 disabled:no-underline"
              >
                {isAr ? "تعليم الكل كمقروء" : "Mark all read"}
              </button>
            </div>
            <div className="overflow-y-auto flex-1 py-1">
              {notifLoading ? (
                <div className="px-3 py-8 text-center text-sm text-[#64748B]">
                  {isAr ? "جاري التحميل…" : "Loading…"}
                </div>
              ) : notifItems.length === 0 ? (
                <div className="px-3 py-8 text-center text-sm text-[#64748B]">
                  {isAr ? "لا توجد إشعارات" : "No notifications yet"}
                </div>
              ) : (
                notifItems.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className={
                      "w-full text-start px-3 py-2.5 hover:bg-[#F1F5F9] border-b border-[#F1F5F9] last:border-0 " +
                      (n.read ? "opacity-75" : "bg-primary/5")
                    }
                    onClick={async () => {
                      if (!n.read) {
                        await api.markNotificationRead(n.id)
                        await loadUnreadCount()
                        setNotifItems((prev) =>
                          prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
                        )
                      }
                      if (n.link) {
                        setNotifOpen(false)
                        const href = n.link
                        if (href.startsWith("http")) window.open(href, "_blank", "noopener,noreferrer")
                        else router.push(href)
                      }
                    }}
                  >
                    <p className="text-xs font-semibold text-[#0F172A] line-clamp-1">{n.title}</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5 line-clamp-2">{n.message}</p>
                  </button>
                ))
              )}
            </div>
            {footerHref && footerLabel ? (
              <div className="border-t border-[#E2E8F0]/60 px-3 py-2 bg-[#F8FAFC]">
                <Link
                  href={footerHref}
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-medium text-primary hover:underline block text-center"
                >
                  {footerLabel}
                </Link>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
