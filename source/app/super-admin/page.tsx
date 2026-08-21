"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { Building2, Users, BookOpen, Activity, Plus, ArrowRight } from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { formatTenantPublicLabel } from "@/lib/tenant-public-url"

const BASE_DOMAIN = process.env.NEXT_PUBLIC_BASE_DOMAIN || "e.anmka.com"

interface DashboardStats {
  totalTenants: number
  activeTenants: number
  inactiveTenants: number
  totalUsers: number
  totalCourses: number
  recentTenants: Array<{
    id: string
    name: string
    subdomain: string
    slug?: string | null
    customDomain?: string | null
    domainStatus?: string | null
    status: string
    createdAt: string
  }>
}

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getSuperAdminDashboard().then((res) => {
      if (res.success && res.data) setStats(res.data as DashboardStats)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
              <div className="h-8 bg-gray-200 rounded w-16" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  const statCards = [
    {
      label: "Total Platforms",
      value: stats?.totalTenants || 0,
      icon: Building2,
      color: "from-violet-500 to-indigo-600",
      bgLight: "bg-violet-50",
      textColor: "text-violet-600",
    },
    {
      label: "Active Platforms",
      value: stats?.activeTenants || 0,
      icon: Activity,
      color: "from-emerald-500 to-green-600",
      bgLight: "bg-emerald-50",
      textColor: "text-emerald-600",
    },
    {
      label: "Total Users",
      value: stats?.totalUsers || 0,
      icon: Users,
      color: "from-blue-500 to-cyan-600",
      bgLight: "bg-blue-50",
      textColor: "text-blue-600",
    },
    {
      label: "Total Courses",
      value: stats?.totalCourses || 0,
      icon: BookOpen,
      color: "from-amber-500 to-orange-600",
      bgLight: "bg-amber-50",
      textColor: "text-amber-600",
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Super Admin Dashboard</h1>
          <p className="text-sm text-[#64748B] mt-1">Manage all platforms from one place</p>
        </div>
        <Link href="/super-admin/tenants/new">
          <Button className="bg-violet-600 hover:bg-violet-700 text-white gap-2 rounded-xl">
            <Plus className="w-4 h-4" />
            New Platform
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl p-6 border border-[#E2E8F0]/60 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`${card.bgLight} p-2.5 rounded-xl`}>
                <card.icon className={`w-5 h-5 ${card.textColor}`} />
              </div>
            </div>
            <p className="text-sm text-[#64748B] font-medium">{card.label}</p>
            <p className="text-3xl font-bold text-[#0F172A] mt-1">{card.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60">
        <div className="flex items-center justify-between p-6 border-b border-[#E2E8F0]/60">
          <h2 className="text-lg font-semibold text-[#0F172A]">Recent Platforms</h2>
          <Link
            href="/super-admin/tenants"
            className="text-sm text-violet-600 hover:text-violet-700 font-medium flex items-center gap-1"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="divide-y divide-[#E2E8F0]/60">
          {stats?.recentTenants?.map((tenant) => (
            <Link
              key={tenant.id}
              href={`/super-admin/tenants/${tenant.id}`}
              className="flex items-center justify-between px-6 py-4 hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50">
                  <Building2 className="w-5 h-5 text-violet-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{tenant.name}</p>
                  <p className="text-xs text-[#64748B]">{formatTenantPublicLabel(tenant)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    tenant.status === "ACTIVE"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {tenant.status}
                </span>
                <span className="text-xs text-[#94A3B8]">
                  {new Date(tenant.createdAt).toLocaleDateString()}
                </span>
              </div>
            </Link>
          ))}
          {(!stats?.recentTenants || stats.recentTenants.length === 0) && (
            <div className="px-6 py-12 text-center">
              <Building2 className="w-12 h-12 text-[#CBD5E1] mx-auto mb-3" />
              <p className="text-sm text-[#64748B]">No platforms created yet</p>
              <Link href="/super-admin/tenants/new">
                <Button variant="outline" className="mt-4 gap-2 rounded-xl">
                  <Plus className="w-4 h-4" />
                  Create First Platform
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
