"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { api } from "@/lib/api"
import { useApi } from "@/hooks/use-api"

export interface NotificationItem {
  id: string
  title: string
  message: string
  type: string
  read: boolean
  link?: string | null
  createdAt: string
}

export function useUnreadCount(pollMs = 30000) {
  const [count, setCount] = useState(0)

  const fetchCount = useCallback(async () => {
    try {
      const res = await api.getUnreadCount()
      if (res.success && res.data) {
        const data = res.data as { count?: number }
        setCount(data.count ?? 0)
      }
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    fetchCount()
    const interval = setInterval(fetchCount, pollMs)
    return () => clearInterval(interval)
  }, [fetchCount, pollMs])

  return { count, refetch: fetchCount }
}

export function useNotificationsList() {
  const { data: rawData, loading, refetch } = useApi<NotificationItem[]>(
    () => api.getNotifications(),
    { immediate: true }
  )

  const notifications = useMemo(() => {
    const raw = rawData as unknown
    const list = Array.isArray(raw) ? raw : (raw as { data?: NotificationItem[] })?.data ?? []
    return Array.isArray(list) ? list : []
  }, [rawData])

  const unreadCount = notifications.filter((n) => !n.read).length

  return { notifications, unreadCount, loading, refetch }
}
