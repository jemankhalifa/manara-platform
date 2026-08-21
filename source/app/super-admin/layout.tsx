"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { m, AnimatePresence } from "framer-motion"
import {
  LayoutDashboard,
  Building2,
  Plus,
  LogOut,
  Menu,
  Globe,
  ChevronDown,
  Settings,
  Bell,
  Search,
  Shield,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { getDashboardPath } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent } from "@/components/ui/sheet"

const navItems = [
  { key: "dashboard", path: "/super-admin", icon: LayoutDashboard, label: "Dashboard" },
  { key: "tenants", path: "/super-admin/tenants", icon: Building2, label: "Platforms" },
  { key: "create", path: "/super-admin/tenants/new", icon: Plus, label: "Create Platform" },
  { key: "settings", path: "/super-admin/settings", icon: Settings, label: "Platform settings" },
]

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const { locale, dir, setLocale } = useI18n()
  const { user, isLoggedIn, hydrated, logout } = useStore()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const isRTL = dir === "rtl"

  useEffect(() => {
    if (!hydrated) return
    if (!isLoggedIn || !user) {
      router.replace("/login?redirect=/super-admin&portal=super-admin")
      return
    }
    if (user.role !== "super_admin" && user.role !== "SUPER_ADMIN") {
      router.replace(getDashboardPath(user.role))
      return
    }
  }, [hydrated, isLoggedIn, user, router])

  if (!hydrated || !isLoggedIn || !user || (user.role !== "super_admin" && user.role !== "SUPER_ADMIN")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-pulse text-[#64748B]">...</div>
      </div>
    )
  }

  const isActive = (path: string) => {
    if (path === "/super-admin") return pathname === "/super-admin"
    return pathname.startsWith(path)
  }

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  const SidebarNav = () => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0c0a1d] to-[#1a1145]">
      <div className="p-5 pb-4 border-b border-white/10">
        <Link href="/super-admin" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 ring-1 ring-white/20">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-base text-white block">Super Admin</span>
            <span className="text-[10px] text-violet-300/60 font-medium">SaaS Management</span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item, i) => {
          const active = isActive(item.path)
          return (
            <m.div
              key={item.key}
              initial={{ opacity: 0, x: isRTL ? 15 : -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 + 0.1 }}
            >
              <Link
                href={item.path}
                onClick={() => setMobileOpen(false)}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? "bg-violet-600 text-white shadow-lg shadow-violet-600/30"
                    : "text-violet-200/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all shrink-0 ${
                    active ? "bg-white/20" : "bg-white/5 group-hover:bg-white/10"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                </div>
                <span className="truncate">{item.label}</span>
                {active && (
                  <m.div
                    layoutId="sa-active"
                    className="ms-auto h-1.5 w-1.5 rounded-full bg-white shrink-0"
                  />
                )}
              </Link>
            </m.div>
          )
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium text-red-400 hover:bg-red-500/10 transition-all"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10">
            <LogOut className="w-4 h-4" />
          </div>
          Logout
        </button>
      </div>
    </div>
  )

  return (
    <div dir={dir} className="min-h-screen bg-[#F8FAFC]">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:start-0 lg:flex lg:w-[260px] lg:flex-col z-40">
        <SidebarNav />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side={isRTL ? "right" : "left"} className="p-0 w-[260px] border-0">
          <SidebarNav />
        </SheetContent>
      </Sheet>

      <div className="lg:ps-[260px]">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-[#E2E8F0]/60">
          <div className="flex items-center justify-between px-4 sm:px-6 h-16">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden flex items-center justify-center w-10 h-10 rounded-xl hover:bg-[#F1F5F9] transition-colors"
              >
                <Menu className="w-5 h-5 text-[#0F172A]" />
              </button>
              <h1 className="text-sm font-semibold text-[#0F172A]">SaaS Control Panel</h1>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
                className="gap-1.5 rounded-xl text-[#64748B] hover:text-violet-600 hover:bg-violet-50 h-9"
              >
                <Globe className="w-4 h-4" />
                <span className="text-xs font-semibold">{locale === "ar" ? "EN" : "عر"}</span>
              </Button>

              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 rounded-xl border border-[#E2E8F0]/60 px-2.5 py-1.5 hover:border-violet-300/40 transition-all"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600">
                    <Shield className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="hidden sm:block text-xs font-semibold text-[#0F172A] max-w-[100px] truncate">
                    {user?.name || "Super Admin"}
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#94A3B8]" />
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <m.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute end-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-[#E2E8F0]/60 py-1 z-50"
                    >
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 w-full"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
