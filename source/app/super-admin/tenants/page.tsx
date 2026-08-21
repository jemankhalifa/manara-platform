"use client"

import React, { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import {
  Building2,
  Plus,
  Search,
  Users,
  BookOpen,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Edit,
  ExternalLink,
  Pencil,
} from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"

interface TenantRow {
  id: string
  name: string
  subdomain: string
  domain: string | null
  status: string
  plan: string
  features?: Record<string, boolean>
  createdAt: string
  _count: { users: number; courses: number }
}

export default function TenantsListPage() {
  const [tenants, setTenants] = useState<TenantRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [interactiveUpdating, setInteractiveUpdating] = useState<Record<string, boolean>>({})
  const [brochureUpdating, setBrochureUpdating] = useState<Record<string, boolean>>({})

  const fetchTenants = useCallback(async () => {
    setLoading(true)
    const res = await api.getSuperAdminTenants({
      search: search || undefined,
      status: statusFilter || undefined,
      limit: 50,
    })
    if (res.success && res.data) {
      const data = res.data as { tenants: TenantRow[] }
      setTenants(data.tenants || [])
    }
    setLoading(false)
  }, [search, statusFilter])

  useEffect(() => {
    fetchTenants()
  }, [fetchTenants])

  const handleToggleStatus = async (id: string) => {
    await api.toggleTenantStatus(id)
    fetchTenants()
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This will remove all data for this platform.`)) return
    await api.deleteTenant(id)
    fetchTenants()
  }

  const handleToggleFeature = async (
    tenant: TenantRow,
    key: "interactive_lessons" | "brochure",
    setUpdating: React.Dispatch<React.SetStateAction<Record<string, boolean>>>
  ) => {
    const current = tenant.features?.[key] === true
    setUpdating((prev) => ({ ...prev, [tenant.id]: true }))
    try {
      const nextFeatures = {
        ...(tenant.features || {}),
        [key]: !current,
      }
      const res = await api.updateTenant(tenant.id, { features: nextFeatures })
      if (res.success) {
        setTenants((prev) =>
          prev.map((t) => (t.id === tenant.id ? { ...t, features: nextFeatures } : t))
        )
      }
    } finally {
      setUpdating((prev) => ({ ...prev, [tenant.id]: false }))
    }
  }

  const handleToggleInteractiveLessons = async (tenant: TenantRow) => {
    await handleToggleFeature(tenant, "interactive_lessons", setInteractiveUpdating)
  }

  const handleToggleBrochure = async (tenant: TenantRow) => {
    await handleToggleFeature(tenant, "brochure", setBrochureUpdating)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">All Platforms</h1>
          <p className="text-sm text-[#64748B] mt-1">Manage your SaaS tenants</p>
        </div>
        <Link href="/super-admin/tenants/new">
          <Button className="bg-violet-600 hover:bg-violet-700 text-white gap-2 rounded-xl">
            <Plus className="w-4 h-4" />
            New Platform
          </Button>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60">
        <div className="p-4 border-b border-[#E2E8F0]/60 flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-[#F1F5F9] rounded-xl px-3 py-2 flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Search platforms..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none w-full"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] outline-none bg-white"
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-pulse text-[#64748B]">Loading platforms...</div>
          </div>
        ) : tenants.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 className="w-12 h-12 text-[#CBD5E1] mx-auto mb-3" />
            <p className="text-sm text-[#64748B]">No platforms found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E2E8F0]/60">
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Platform
                  </th>
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Subdomain
                  </th>
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Plan
                  </th>
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Users
                  </th>
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Courses
                  </th>
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Status
                  </th>
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Interactive
                  </th>
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Brochure
                  </th>
                  <th className="text-start text-xs font-semibold text-[#64748B] uppercase tracking-wider px-6 py-3">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]/60">
                {tenants.map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50">
                          <Building2 className="w-4 h-4 text-violet-600" />
                        </div>
                        <span className="text-sm font-semibold text-[#0F172A]">{tenant.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-[#64748B]">{tenant.subdomain}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#475569] capitalize">
                        {tenant.plan}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-sm text-[#64748B]">
                        <Users className="w-3.5 h-3.5" />
                        {tenant._count?.users || 0}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-sm text-[#64748B]">
                        <BookOpen className="w-3.5 h-3.5" />
                        {tenant._count?.courses || 0}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          tenant.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {tenant.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-auto px-2 rounded-lg gap-1.5"
                        onClick={() => handleToggleInteractiveLessons(tenant)}
                        disabled={interactiveUpdating[tenant.id] === true}
                        title={
                          tenant.features?.interactive_lessons === true
                            ? "Disable interactive lessons"
                            : "Enable interactive lessons (flow, flashcards, image)"
                        }
                      >
                        {tenant.features?.interactive_lessons === true ? (
                          <ToggleRight className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-[#94A3B8]" />
                        )}
                        <span
                          className={`text-xs font-medium ${
                            tenant.features?.interactive_lessons === true ? "text-emerald-700" : "text-[#64748B]"
                          }`}
                        >
                          {tenant.features?.interactive_lessons === true ? "On" : "Off"}
                        </span>
                      </Button>
                    </td>
                    <td className="px-6 py-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-auto px-2 rounded-lg gap-1.5"
                        onClick={() => handleToggleBrochure(tenant)}
                        disabled={brochureUpdating[tenant.id] === true}
                        title={
                          tenant.features?.brochure === true
                            ? "Disable brochure module"
                            : "Enable brochure (downloads, leads, course CTAs)"
                        }
                      >
                        {tenant.features?.brochure === true ? (
                          <ToggleRight className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-[#94A3B8]" />
                        )}
                        <span
                          className={`text-xs font-medium ${
                            tenant.features?.brochure === true ? "text-emerald-700" : "text-[#64748B]"
                          }`}
                        >
                          {tenant.features?.brochure === true ? "On" : "Off"}
                        </span>
                      </Button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <Link href={`/super-admin/tenants/${tenant.id}`}>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg" title="Edit">
                            <Edit className="w-3.5 h-3.5 text-[#64748B]" />
                          </Button>
                        </Link>
                        <Link href={`/super-admin/tenants/${tenant.id}/editor`}>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg" title="Visual Editor">
                            <Pencil className="w-3.5 h-3.5 text-violet-600" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 rounded-lg"
                          onClick={() => handleToggleStatus(tenant.id)}
                          title={tenant.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        >
                          {tenant.status === "ACTIVE" ? (
                            <ToggleRight className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-[#94A3B8]" />
                          )}
                        </Button>
                        {tenant.subdomain !== "default" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 rounded-lg hover:bg-red-50"
                            onClick={() => handleDelete(tenant.id, tenant.name)}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
