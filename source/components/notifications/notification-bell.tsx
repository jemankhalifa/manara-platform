"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { Bell } from "lucide-react"
import { useUnreadCount } from "@/hooks/use-notifications"

interface NotificationBellProps {
  href: string
  className?: string
  iconClassName?: string
}

export function NotificationBell({ href, className, iconClassName }: NotificationBellProps) {
  const { count } = useUnreadCount()

  return (
    <Link href={href}>
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={
          className ??
          "relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC]/60 text-[#64748B] transition-all hover:border-primary/20 hover:bg-white hover:text-primary"
        }
        aria-label="Notifications"
      >
        <Bell className={iconClassName ?? "h-[18px] w-[18px]"} />
        {count > 0 && (
          <span className="absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </motion.button>
    </Link>
  )
}
