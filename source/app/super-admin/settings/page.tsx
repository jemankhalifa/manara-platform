"use client"

import React, { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ShoppingCart, Save, Loader2, ExternalLink, Building2, Shield } from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { requestTenantThemeRefresh } from "@/lib/platform-config"
import { getTenantPublicUrl } from "@/lib/tenant-public-url"

type PurchasePolicy = {
  course_purchase_enabled: boolean
  category_bundle_purchase_enabled: boolean
  subscriptions_purchase_enabled: boolean
  chapter_purchase_enabled: boolean
  lesson_purchase_enabled: boolean
}

type SessionSecurity = {
  single_device_session_enabled: boolean
}

type TenantOption = { id: string; name: string; subdomain: string; slug?: string | null; customDomain?: string | null; domainStatus?: string | null }

const SWITCHES: Array<{
  key: keyof PurchasePolicy
  titleAr: string
  titleEn: string
  descAr: string
  descEn: string
}> = [
  {
    key: "course_purchase_enabled",
    titleAr: "شراء الدورة كاملة",
    titleEn: "Full course purchase",
    descAr: "السماح للطلاب بشراء دورة واحدة بالكامل (سلة / دفع)",
    descEn: "Allow students to buy a single full course via cart or checkout",
  },
  {
    key: "category_bundle_purchase_enabled",
    titleAr: "شراء حزمة التصنيف",
    titleEn: "Category bundle purchase",
    descAr: "شراء تصنيف بسعر محدد يشمل كل الدورات المنشورة في التصنيف وفروعه",
    descEn: "Buy a priced category bundle including all published courses in the subtree",
  },
  {
    key: "subscriptions_purchase_enabled",
    titleAr: "الاشتراكات",
    titleEn: "Subscriptions",
    descAr: "خطط المنصة وخطط الاشتراك لكل دورة",
    descEn: "Global plans and per-course subscription plans",
  },
  {
    key: "chapter_purchase_enabled",
    titleAr: "شراء الفصل (القسم)",
    titleEn: "Chapter / section purchase",
    descAr: "شراء فصل واحد من محتوى الدورة",
    descEn: "Buy an individual chapter (section) from a course",
  },
  {
    key: "lesson_purchase_enabled",
    titleAr: "شراء الدرس",
    titleEn: "Lesson purchase",
    descAr: "شراء درس واحد بشكل منفصل",
    descEn: "Buy a single lesson separately",
  },
]

export default function SuperAdminPurchaseSettingsPage() {
  const searchParams = useSearchParams()
  const tenantIdFromUrl = searchParams.get("tenantId") || ""

  const [tenants, setTenants] = useState<TenantOption[]>([])
  const [selectedTenantId, setSelectedTenantId] = useState(tenantIdFromUrl)
  const [policy, setPolicy] = useState<PurchasePolicy | null>(null)
  const [sessionSecurity, setSessionSecurity] = useState<SessionSecurity | null>(null)
  const [loadingTenants, setLoadingTenants] = useState(true)
  const [loadingPolicy, setLoadingPolicy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    api.getSuperAdminTenants({ limit: 500 }).then((res) => {
      if (res.success && res.data) {
        const payload = res.data as { tenants?: TenantOption[] }
        const rows = Array.isArray(payload.tenants) ? payload.tenants : []
        setTenants(rows.map((t) => ({
          id: t.id,
          name: t.name,
          subdomain: t.subdomain,
          slug: (t as TenantOption).slug ?? null,
          customDomain: (t as TenantOption).customDomain ?? null,
          domainStatus: (t as TenantOption).domainStatus ?? null,
        })))
        if (rows.length > 0) {
          const preferred =
            tenantIdFromUrl && rows.some((t) => t.id === tenantIdFromUrl)
              ? tenantIdFromUrl
              : rows[0].id
          setSelectedTenantId((prev) => prev || preferred)
        }
      }
      setLoadingTenants(false)
    })
  }, [tenantIdFromUrl])

  const loadPolicy = useCallback(async (tenantId: string) => {
    if (!tenantId) {
      setPolicy(null)
      setSessionSecurity(null)
      return
    }
    setLoadingPolicy(true)
    setMessage(null)
    const [purchaseRes, securityRes] = await Promise.all([
      api.getSuperAdminTenantPurchasePolicy(tenantId),
      api.getSuperAdminTenantSessionSecurity(tenantId),
    ])
    if (purchaseRes.success && purchaseRes.data) {
      setPolicy(purchaseRes.data as PurchasePolicy)
    } else {
      setPolicy(null)
      setMessage({ type: "error", text: purchaseRes.message || "Failed to load purchase policy" })
    }
    if (securityRes.success && securityRes.data) {
      setSessionSecurity(securityRes.data as SessionSecurity)
    } else {
      setSessionSecurity({ single_device_session_enabled: false })
      if (!purchaseRes.success) {
        setMessage({ type: "error", text: securityRes.message || "Failed to load session security" })
      }
    }
    setLoadingPolicy(false)
  }, [])

  useEffect(() => {
    if (selectedTenantId) loadPolicy(selectedTenantId)
  }, [selectedTenantId, loadPolicy])

  const selectedTenant = tenants.find((t) => t.id === selectedTenantId)

  const toggle = (key: keyof PurchasePolicy) => {
    if (!policy) return
    setPolicy((p) => (p ? { ...p, [key]: !p[key] } : p))
    setMessage(null)
  }

  const save = async () => {
    if (!policy || !sessionSecurity || !selectedTenantId) return
    setSaving(true)
    setMessage(null)
    // Sequential writes: both update Tenant.generalSettings; parallel saves race and drop fields.
    const purchaseRes = await api.updateSuperAdminTenantPurchasePolicy(selectedTenantId, policy)
    const securityRes = await api.updateSuperAdminTenantSessionSecurity(selectedTenantId, sessionSecurity)
    if (purchaseRes.success && purchaseRes.data) {
      setPolicy(purchaseRes.data as PurchasePolicy)
    }
    if (securityRes.success && securityRes.data) {
      setSessionSecurity(securityRes.data as SessionSecurity)
    }
    if (purchaseRes.success && securityRes.success) {
      setMessage({
        type: "success",
        text: `Saved for ${selectedTenant?.name || "platform"} — changes apply on that tenant only.`,
      })
      requestTenantThemeRefresh()
    } else {
      setMessage({
        type: "error",
        text: purchaseRes.message || securityRes.message || "Save failed",
      })
    }
    setSaving(false)
  }

  if (loadingTenants) {
    return (
      <div className="flex items-center justify-center min-h-[240px] text-[#64748B]">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/25">
          <ShoppingCart className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Platform settings</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Purchase modes and account security per platform (tenant).
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-sm space-y-3">
        <label className="block text-sm font-semibold text-[#0F172A]">Platform (tenant)</label>
        <select
          value={selectedTenantId}
          onChange={(e) => setSelectedTenantId(e.target.value)}
          className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm text-[#0F172A] bg-white outline-none focus:border-violet-400"
        >
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.subdomain})
            </option>
          ))}
        </select>
        {selectedTenant && (
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              href={`/super-admin/tenants/${selectedTenantId}/manage`}
              className="inline-flex items-center gap-1 text-violet-600 hover:text-violet-700 font-medium"
            >
              <Building2 className="w-3.5 h-3.5" />
              Manage platform
            </Link>
            <a
              href={getTenantPublicUrl(selectedTenant)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#64748B] hover:text-violet-600"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open site
            </a>
          </div>
        )}
      </div>

      {message && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium border ${
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {loadingPolicy ? (
        <div className="flex items-center justify-center py-12 text-[#64748B]">
          <Loader2 className="w-5 h-5 animate-spin me-2" />
          Loading settings…
        </div>
      ) : !policy || !sessionSecurity ? (
        <p className="text-sm text-[#64748B] text-center py-8">Select a platform to edit settings.</p>
      ) : (
        <>
        <div className="flex items-start gap-3 mb-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-md shadow-amber-500/20">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Security & anti-account sharing</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              When enabled, a student account can only stay signed in on one device at a time. A new login ends other sessions.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm mb-6">
          <button
            type="button"
            onClick={() => {
              setSessionSecurity((s) =>
                s ? { ...s, single_device_session_enabled: !s.single_device_session_enabled } : s
              )
              setMessage(null)
            }}
            className="w-full flex items-center justify-between px-5 py-4 text-start transition-colors hover:bg-[#F8FAFC]"
          >
            <div className="pe-4">
              <span className="block text-sm font-semibold text-[#0F172A]">
                Single-device sessions / جلسة جهاز واحد
              </span>
              <span className="block text-xs text-[#64748B] mt-0.5">
                Off by default. Enable for platforms where students share one login across devices.
              </span>
            </div>
            <div
              className={`w-11 h-6 rounded-full shrink-0 relative transition-colors ${
                sessionSecurity.single_device_session_enabled ? "bg-amber-600" : "bg-[#E2E8F0]"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white absolute top-0.5 shadow transition-all ${
                  sessionSecurity.single_device_session_enabled ? "end-0.5" : "start-0.5"
                }`}
              />
            </div>
          </button>
        </div>

        <h2 className="text-base font-bold text-[#0F172A] mb-2">Purchase modes</h2>
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm divide-y divide-[#E2E8F0]">
          {SWITCHES.map((sw) => {
            const on = policy[sw.key] === true
            return (
              <button
                key={sw.key}
                type="button"
                onClick={() => toggle(sw.key)}
                className={`w-full flex items-center justify-between px-5 py-4 text-start transition-colors hover:bg-[#F8FAFC] ${
                  on ? "" : "opacity-90"
                }`}
              >
                <div className="pe-4">
                  <span className="block text-sm font-semibold text-[#0F172A]">
                    {sw.titleEn} / {sw.titleAr}
                  </span>
                  <span className="block text-xs text-[#64748B] mt-0.5">{sw.descEn}</span>
                </div>
                <div
                  className={`w-11 h-6 rounded-full shrink-0 relative transition-colors ${
                    on ? "bg-violet-600" : "bg-[#E2E8F0]"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white absolute top-0.5 shadow transition-all ${
                      on ? "end-0.5" : "start-0.5"
                    }`}
                  />
                </div>
              </button>
            )
          })}
        </div>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={save}
          disabled={saving || !policy || !sessionSecurity || !selectedTenantId}
          className="gap-2 rounded-xl bg-violet-600 hover:bg-violet-700"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save for this platform
        </Button>
        <Link
          href="/super-admin/tenants"
          className="inline-flex items-center gap-1.5 text-sm text-violet-600 hover:text-violet-700 font-medium"
        >
          <ExternalLink className="w-4 h-4" />
          All platforms
        </Link>
      </div>
    </div>
  )
}
