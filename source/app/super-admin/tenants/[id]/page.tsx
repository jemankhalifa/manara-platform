"use client"

import React, { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Building2, Check, Save, Users, BookOpen, GraduationCap, Settings, Pencil } from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { TenantHandoffDownloadButton } from "@/components/super-admin/tenant-handoff-download-button"
import { formatTenantPublicLabel } from "@/lib/tenant-public-url"

const BASE_DOMAIN = process.env.NEXT_PUBLIC_BASE_DOMAIN || "e.anmka.com"

const FEATURE_LABELS: Record<string, string> = {
  courses: "Courses",
  store: "Marketplace / Store",
  community: "Community",
  instructors: "Instructors",
  exams: "Exams",
  certificates: "Certificates",
  assignments: "Assignments",
  live_sessions: "Live Sessions",
  teams_integration: "Microsoft Teams live sessions",
  messages: "Messaging",
  subscriptions: "Subscriptions",
  blog: "Blog",
  recommendations: "Recommendations",
  scorm: "SCORM packages",
  interactive_lessons: "Interactive lessons (flow, flashcards, image)",
  lesson_attached_quiz: "Lesson attached quiz (اختبار inside video/PDF/text/live/SCORM)",
  brochure: "Brochure (downloads, leads, course CTAs)",
  theme_toggle: "Light / dark mode toggle (visitors)",
  course_discussions: "Course discussions (Q&A)",
  course_instructor_profile: "Course instructor profile (bio, courses, email/WhatsApp)",
  course_completion_exam_request: "Course completion exam request (mailto at 100%)",
  hero_upward_slider: "Hero upward slider images (hero section)",
  about_cta_highlight: "About section CTA highlight text (beside Learn more button)",
  cta_whatsapp_link: "Homepage CTA button opens WhatsApp (Book now / cta_button)",
  contact_map: "Contact page map (tenant sets location)",
  events_workshops: "Events & Workshops (listings, registration, countdown)",
  contact_inquiry_forms: "Contact inquiry forms (custom form builder)",
  gamification: "Gamification (badges, leaderboards, challenges, rewards)",
  parent_dashboard: "Parent dashboard (portal master toggle)",
  parent_progress: "Parent — progress tracking",
  parent_attendance: "Parent — attendance reports",
  parent_grades: "Parent — grades & feedback",
  parent_certificates: "Parent — certificates",
  parent_payments: "Parent — payment history",
  parent_upcoming_classes: "Parent — upcoming classes",
  parent_notifications: "Parent — notifications",
  parent_whatsapp: "Parent — WhatsApp support",
  parent_reports: "Parent — downloadable reports",
  parent_messages: "Parent — messages",
}

interface TenantDetail {
  id: string
  name: string
  slug: string
  subdomain: string
  domain: string | null
  logo: string | null
  status: string
  plan: string
  maxUsers: number
  contactEmail: string | null
  contactPhone: string | null
  theme: { primary_color?: string; secondary_color?: string }
  features: Record<string, boolean>
  createdAt: string
  _count: { users: number; courses: number; enrollments: number }
  adminUser: { id: string; email: string; name: string } | null
}

export default function EditTenantPage() {
  const router = useRouter()
  const params = useParams()
  const id = String(params.id)

  const [tenant, setTenant] = useState<TenantDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")

  const [form, setForm] = useState({
    name: "",
    subdomain: "",
    domain: "",
    contactEmail: "",
    contactPhone: "",
    plan: "basic",
    maxUsers: 100,
    status: "ACTIVE",
    primaryColor: "#EB2D3C",
    secondaryColor: "#1a1a2e",
    features: {} as Record<string, boolean>,
  })

  useEffect(() => {
    api.getSuperAdminTenant(id).then((res) => {
      if (res.success && res.data) {
        const t = res.data as TenantDetail
        setTenant(t)
        setForm({
          name: t.name,
          subdomain: t.subdomain,
          domain: t.domain || "",
          contactEmail: t.contactEmail || "",
          contactPhone: t.contactPhone || "",
          plan: t.plan,
          maxUsers: t.maxUsers,
          status: t.status,
          primaryColor: t.theme?.primary_color || "#EB2D3C",
          secondaryColor: t.theme?.secondary_color || "#1a1a2e",
          features: t.features || {},
        })
      }
      setLoading(false)
    })
  }, [id])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const toggleFeature = (key: string) => {
    setForm((prev) => ({
      ...prev,
      features: { ...prev.features, [key]: !prev.features[key] },
    }))
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage("")

    const res = await api.updateTenant(id, {
      name: form.name,
      subdomain: form.subdomain,
      domain: form.domain || null,
      contactEmail: form.contactEmail || null,
      contactPhone: form.contactPhone || null,
      plan: form.plan,
      maxUsers: Number(form.maxUsers),
      status: form.status,
      theme: {
        primary_color: form.primaryColor,
        secondary_color: form.secondaryColor,
      },
      features: form.features,
    })

    if (res.success) {
      setMessage("Platform updated successfully")
      setTimeout(() => setMessage(""), 3000)
    } else {
      setMessage(res.message || "Failed to update")
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl p-8 animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-48 mb-4" />
          <div className="h-4 bg-gray-200 rounded w-32" />
        </div>
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <p className="text-[#64748B]">Platform not found</p>
        <Link href="/super-admin/tenants">
          <Button variant="outline" className="mt-4 rounded-xl">
            Back to Platforms
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/super-admin/tenants">
          <Button variant="ghost" size="sm" className="rounded-xl gap-1">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[#0F172A]">{tenant.name}</h1>
          <p className="text-sm text-[#64748B]">{formatTenantPublicLabel(tenant)}</p>
        </div>
      </div>

      {message && (
        <div
          className={`text-sm rounded-xl px-4 py-3 border ${
            message.includes("success")
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-red-50 text-red-700 border-red-200"
          }`}
        >
          {message}
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 text-center">
          <Users className="w-5 h-5 text-violet-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-[#0F172A]">{tenant._count.users}</p>
          <p className="text-xs text-[#64748B]">Users</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 text-center">
          <BookOpen className="w-5 h-5 text-blue-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-[#0F172A]">{tenant._count.courses}</p>
          <p className="text-xs text-[#64748B]">Courses</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 text-center">
          <GraduationCap className="w-5 h-5 text-emerald-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-[#0F172A]">{tenant._count.enrollments}</p>
          <p className="text-xs text-[#64748B]">Enrollments</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Link href={`/super-admin/tenants/${id}/manage`}>
          <Button className="w-full bg-gradient-to-l from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl h-11 text-sm font-semibold gap-2">
            <Settings className="w-4 h-4" />إدارة شاملة للمنصة
          </Button>
        </Link>
        <Link href={`/super-admin/tenants/${id}/editor`}>
          <Button className="w-full bg-gradient-to-l from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white rounded-xl h-11 text-sm font-semibold gap-2">
            <Pencil className="w-4 h-4" />المحرر المرئي (تعديل لايف)
          </Button>
        </Link>
      </div>

      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4">
        <p className="text-xs font-medium text-slate-600 mb-2">Client handoff</p>
        <p className="text-xs text-slate-500 mb-3">
          Download sanitized source code, tenant database export, uploads, and setup guide for safe delivery to your client.
        </p>
        <TenantHandoffDownloadButton
          tenantId={id}
          className="rounded-xl gap-2 border-slate-300 text-slate-700 hover:bg-white"
          label="Download handoff package"
        />
      </div>

      {tenant.adminUser && (
        <div className="bg-violet-50 rounded-xl px-4 py-3 border border-violet-100">
          <p className="text-xs font-medium text-violet-600">Platform Admin</p>
          <p className="text-sm font-semibold text-[#0F172A]">
            {tenant.adminUser.name} — {tenant.adminUser.email}
          </p>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
          <Building2 className="w-4 h-4 text-violet-600" />
          Platform Details
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Platform Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Subdomain</label>
            <input
              name="subdomain"
              value={form.subdomain}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Custom Domain</label>
            <input
              name="domain"
              value={form.domain}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
              placeholder="academy.example.com"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Status</label>
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none bg-white focus:border-violet-400"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Plan</label>
            <select
              name="plan"
              value={form.plan}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none bg-white focus:border-violet-400"
            >
              <option value="basic">Basic</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Max Users</label>
            <input
              name="maxUsers"
              type="number"
              value={form.maxUsers}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Contact Email</label>
            <input
              name="contactEmail"
              type="email"
              value={form.contactEmail}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Contact Phone</label>
            <input
              name="contactPhone"
              value={form.contactPhone}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">Branding</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Primary Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.primaryColor}
                onChange={(e) => setForm((p) => ({ ...p, primaryColor: e.target.value }))}
                className="w-10 h-10 rounded-lg border border-[#E2E8F0] cursor-pointer"
              />
              <input
                type="text"
                value={form.primaryColor}
                onChange={(e) => setForm((p) => ({ ...p, primaryColor: e.target.value }))}
                className="flex-1 rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Secondary Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.secondaryColor}
                onChange={(e) => setForm((p) => ({ ...p, secondaryColor: e.target.value }))}
                className="w-10 h-10 rounded-lg border border-[#E2E8F0] cursor-pointer"
              />
              <input
                type="text"
                value={form.secondaryColor}
                onChange={(e) => setForm((p) => ({ ...p, secondaryColor: e.target.value }))}
                className="flex-1 rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">Feature Flags</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {Object.entries(FEATURE_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => toggleFeature(key)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                form.features[key]
                  ? "border-violet-200 bg-violet-50 text-violet-700"
                  : "border-[#E2E8F0] bg-white text-[#94A3B8]"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-md flex items-center justify-center ${
                  form.features[key] ? "bg-violet-600" : "bg-[#E2E8F0]"
                }`}
              >
                {form.features[key] && <Check className="w-3 h-3 text-white" />}
              </div>
              {label}
            </button>
          ))}
        </div>
      </div>

      <Button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-violet-600 hover:bg-violet-700 text-white rounded-xl h-12 text-sm font-semibold gap-2"
      >
        <Save className="w-4 h-4" />
        {saving ? "Saving..." : "Save Changes"}
      </Button>
    </div>
  )
}
