"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Building2, ArrowLeft, Check, Copy, Globe, Palette, Phone, MapPin,
  Share2, Image, Settings, Users, Layout, FileText, Sparkles, Plus, X,
  ChevronDown, ChevronUp, BookOpen,
} from "lucide-react"
import { api, getApiBase } from "@/lib/api"
import { sanitizeApiKey } from "@/lib/sanitize-api-key"
import { Button } from "@/components/ui/button"
import Link from "next/link"

const DEFAULT_FEATURES: Record<string, boolean> = {
  courses: true, store: true, community: true, instructors: true,
  exams: true, certificates: true, assignments: true, live_sessions: true, teams_integration: false, messages: true,
  subscriptions: false, blog: true, recommendations: true,
  scorm: false,
  interactive_lessons: false,
  lesson_attached_quiz: false,
  brochure: false,
  theme_toggle: false,
  course_discussions: false,
  course_instructor_profile: false,
  course_completion_exam_request: false,
  hero_upward_slider: false,
  about_cta_highlight: false,
  cta_whatsapp_link: false,
  course_age: false,
  course_level: false,
  course_details: false,
  course_learning_outcomes: false,
  course_duration: false,
  demo_class_booking: false,
  contact_map: false,
  events_workshops: false,
  contact_inquiry_forms: false,
  gamification: false,
  classes: true,
  attendance: true,
  schedule: true,
  student_evaluations: true,
  performance_reports: true,
  free_preview_lessons: false,
  student_portfolio: false,
  recorded_sessions: true,
  ai_chat: false,
  parent_dashboard: true,
  parent_progress: true,
  parent_attendance: true,
  parent_grades: true,
  parent_certificates: true,
  parent_payments: true,
  parent_upcoming_classes: true,
  parent_notifications: true,
  parent_whatsapp: true,
  parent_reports: true,
  parent_messages: true,
}

const FEATURE_LABELS: Record<string, string> = {
  courses: "الدورات", store: "المتجر", community: "المجتمع",
  instructors: "المدربون", exams: "الامتحانات", certificates: "الشهادات",
  assignments: "الواجبات", live_sessions: "البث المباشر", teams_integration: "تكامل Microsoft Teams", messages: "الرسائل",
  subscriptions: "الاشتراكات", blog: "المدونة", recommendations: "التوصيات",
  scorm: "SCORM",
  interactive_lessons: "Interactive lessons",
  lesson_attached_quiz: "Lesson attached quiz",
  brochure: "Brochure (downloads, leads, course CTAs)",
  theme_toggle: "تبديل الوضع الفاتح / الداكن",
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
  classes: "Classes / الحصص",
  attendance: "Attendance / الحضور",
  schedule: "Schedule / الجدول",
  student_evaluations: "Student Evaluations / تقييم الطلاب",
  performance_reports: "Performance Reports / تقارير الأداء",
  free_preview_lessons: "Free lesson preview before purchase / معاينة مجانية قبل الشراء",
  student_portfolio: "Student Projects Portfolio / معرض مشاريع الطلاب",
  recorded_sessions: "Recorded Sessions Library / مكتبة الجلسات المسجلة",
  ai_chat: "AI Chatbot in Student Dashboard / مساعد AI",
  parent_dashboard: "لوحة ولي الأمر",
  parent_progress: "ولي الأمر — التقدم",
  parent_attendance: "ولي الأمر — الحضور",
  parent_grades: "ولي الأمر — الدرجات",
  parent_certificates: "ولي الأمر — الشهادات",
  parent_payments: "ولي الأمر — المدفوعات",
  parent_upcoming_classes: "ولي الأمر — الحصص القادمة",
  parent_notifications: "ولي الأمر — الإشعارات",
  parent_whatsapp: "ولي الأمر — واتساب",
  parent_reports: "ولي الأمر — التقارير",
  parent_messages: "ولي الأمر — الرسائل",
}

const DEFAULT_SECTION_CONFIG: Record<string, boolean> = {
  hero: true, categories: true, latest_products: true, partners: true,
  services: true, personal_partners: true, corporate_partners: true,
  features: true, courses: true, instructors: true, about: true,
  why_embryobloom: false, embryobloom_support: false, dr_sera_learning_experience: false,
  testimonials: true, cta: true,
}

const SECTION_LABELS: Record<string, string> = {
  hero: "البانر الرئيسي", categories: "التصنيفات", latest_products: "أحدث المنتجات",
  partners: "الشركاء", services: "الخدمات (خطوات)", personal_partners: "شركاء أفراد",
  corporate_partners: "شركاء مؤسسات", features: "المميزات", courses: "الدورات",
  why_embryobloom: "لماذا EmbryoBloom", embryobloom_support: "الدعم والاستشارة",
  dr_sera_learning_experience: "Dr. Sera AI",
  instructors: "المدربون", about: "من نحن", testimonials: "قالوا عنا",
  cta: "دعوة للعمل",
}

const DEFAULT_PAGE_CONFIG: Record<string, boolean> = {
  home: true, courses: true, store: true, about: true,
  contact: true, community: true, instructors: true,
  blog: true, recommendations: true, plans: true,
  events: false,
}

const PAGE_LABELS: Record<string, string> = {
  home: "الرئيسية", courses: "الدورات", store: "المتجر",
  about: "من نحن", contact: "تواصل معنا", community: "المجتمع",
  instructors: "المدربون",   blog: "المدونة", recommendations: "التوصيات", plans: "الاشتراكات",
  events: "الفعاليات والورش",
}

const SOCIAL_PLATFORMS = [
  { id: "facebook", label: "Facebook", icon: "fab fa-facebook-f" },
  { id: "twitter", label: "X (Twitter)", icon: "fab fa-x-twitter" },
  { id: "instagram", label: "Instagram", icon: "fab fa-instagram" },
  { id: "youtube", label: "YouTube", icon: "fab fa-youtube" },
  { id: "linkedin", label: "LinkedIn", icon: "fab fa-linkedin-in" },
  { id: "tiktok", label: "TikTok", icon: "fab fa-tiktok" },
  { id: "telegram", label: "Telegram", icon: "fab fa-telegram" },
  { id: "snapchat", label: "Snapchat", icon: "fab fa-snapchat" },
]

const LANGUAGES = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "tr", label: "Türkçe" },
]

const REGISTRATION_TYPES = [
  { key: "student", label: "طالب" },
  { key: "instructor", label: "مدرب" },
  { key: "teacher", label: "معلم" },
  { key: "parent", label: "ولي أمر" },
]

const FIELD_TYPES = [
  { value: "text", label: "نص" },
  { value: "number", label: "رقم" },
  { value: "email", label: "بريد إلكتروني" },
  { value: "phone", label: "هاتف" },
  { value: "date", label: "تاريخ" },
  { value: "select", label: "قائمة اختيار" },
  { value: "textarea", label: "نص طويل" },
]

const BASE_DOMAIN = process.env.NEXT_PUBLIC_BASE_DOMAIN || "e.anmka.com"

interface SocialItem { platform: string; url: string }

interface CatNode {
  id: string
  name: string
  children: CatNode[]
}

function makeCatId() {
  return `c_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function emptyCatNode(name = ""): CatNode {
  return { id: makeCatId(), name, children: [] }
}

function toCategoryPayload(nodes: CatNode[]): { name: string; children?: unknown[] }[] {
  return nodes
    .filter((n) => n.name.trim())
    .map((n) => {
      const children = toCategoryPayload(n.children)
      return {
        name: n.name.trim(),
        ...(children.length ? { children } : {}),
      }
    })
}

function updateCatTree(nodes: CatNode[], id: string, updater: (n: CatNode) => CatNode): CatNode[] {
  return nodes.map((n) => {
    if (n.id === id) return updater(n)
    if (n.children.length) return { ...n, children: updateCatTree(n.children, id, updater) }
    return n
  })
}

function removeCatById(nodes: CatNode[], id: string): CatNode[] {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => ({ ...n, children: removeCatById(n.children, id) }))
}

function addChildCat(nodes: CatNode[], parentId: string, child: CatNode): CatNode[] {
  return nodes.map((n) => {
    if (n.id === parentId) return { ...n, children: [...n.children, child] }
    if (n.children.length) return { ...n, children: addChildCat(n.children, parentId, child) }
    return n
  })
}
interface CustomFieldItem {
  id: string; name: string;
  type: "text"|"number"|"select"|"date"|"email"|"phone"|"textarea";
  required: boolean; options?: string[];
}

function SectionCard({ title, icon, children, defaultOpen = true }: {
  title: string; icon: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 hover:bg-[#F8FAFC] transition-colors">
        <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
          {icon}{title}
        </h3>
        {open ? <ChevronUp className="w-4 h-4 text-[#94A3B8]" /> : <ChevronDown className="w-4 h-4 text-[#94A3B8]" />}
      </button>
      {open && <div className="px-5 pb-5 space-y-4 border-t border-[#E2E8F0]/40 pt-4">{children}</div>}
    </div>
  )
}

function CategoryRow({
  node,
  depth,
  onNameChange,
  onAddChild,
  onRemove,
}: {
  node: CatNode
  depth: number
  onNameChange: (id: string, name: string) => void
  onAddChild: (parentId: string) => void
  onRemove: (id: string) => void
}) {
  return (
    <div className="space-y-2 border-r-2 border-violet-100 pr-3" style={{ marginRight: depth > 0 ? depth * 12 : 0 }}>
      <div className="flex gap-2 items-center flex-wrap">
        <input
          value={node.name}
          onChange={(e) => onNameChange(node.id, e.target.value)}
          className="flex-1 min-w-[180px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400"
          placeholder={depth === 0 ? "تصنيف رئيسي" : depth === 1 ? "تصنيف فرعي" : "تصنيف فرعي أدق"}
        />
        <Button type="button" size="sm" variant="outline" className="rounded-xl text-xs shrink-0" onClick={() => onAddChild(node.id)}>
          + فرع
        </Button>
        <Button type="button" size="sm" variant="ghost" className="rounded-xl text-red-500 text-xs shrink-0" onClick={() => onRemove(node.id)}>
          حذف
        </Button>
      </div>
      <div className="space-y-2">
        {node.children.map((ch) => (
          <CategoryRow
            key={ch.id}
            node={ch}
            depth={depth + 1}
            onNameChange={onNameChange}
            onAddChild={onAddChild}
            onRemove={onRemove}
          />
        ))}
      </div>
    </div>
  )
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#64748B] mb-1.5">{label}</label>
      <div className="flex items-center gap-2">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)}
          className="w-9 h-9 rounded-lg border border-[#E2E8F0] cursor-pointer p-0.5" />
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)}
          className="flex-1 rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400" />
      </div>
    </div>
  )
}

export default function CreateTenantPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiCourseLoading, setAiCourseLoading] = useState(false)
  const [success, setSuccess] = useState<{
    accessUrl: string; adminCredentials: { email: string; password: string }; tenantId?: string
  } | null>(null)

  const [form, setForm] = useState({
    name: "", subdomain: "", domain: "", contactEmail: "", contactPhone: "",
    plan: "basic", maxUsers: 100,
    adminName: "", adminEmail: "", adminPassword: "",
    description: "", language: "ar",
    logo: "",
    whatsapp: "", address: "",
    primaryColor: "#EB2D3C", secondaryColor: "#1a1a2e",
    headerBg: "#ffffff", headerText: "#0F172A",
    footerBg: "#1a1a2e", footerText: "#ffffff",
    bodyBg: "#ffffff", bodyText: "#0F172A",
    accentColor: "#EB2D3C", buttonBg: "#EB2D3C", buttonText: "#ffffff",
    linkColor: "#EB2D3C", sidebarBg: "#1a1a2e", sidebarText: "#ffffff",
    features: { ...DEFAULT_FEATURES },
    sectionConfig: { ...DEFAULT_SECTION_CONFIG },
    pageConfig: { ...DEFAULT_PAGE_CONFIG },
    registrationConfig: { student: true, instructor: true, teacher: true, parent: true } as Record<string, boolean>,
    loginMethod: "both" as "email"|"phone"|"both",
    multiTrainer: true,
    showCategoriesInHeader: true,
  })

  const [socialMedia, setSocialMedia] = useState<SocialItem[]>([])
  const [newSocial, setNewSocial] = useState({ platform: "facebook", url: "" })
  const [customFields, setCustomFields] = useState<CustomFieldItem[]>([])
  const [newField, setNewField] = useState<CustomFieldItem>({ id: "", name: "", type: "text", required: false, options: [] })
  const [categoryRoots, setCategoryRoots] = useState<CatNode[]>([])
  const [logoUploading, setLogoUploading] = useState(false)
  const [openaiKey, setOpenaiKey] = useState("")

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (name === "name" && !form.subdomain) {
      setForm((prev) => ({
        ...prev,
        subdomain: value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, ""),
      }))
    }
  }

  const toggleFeature = (key: string) => {
    setForm((prev) => ({ ...prev, features: { ...prev.features, [key]: !prev.features[key] } }))
  }

  const toggleSection = (key: string) => {
    setForm((prev) => ({ ...prev, sectionConfig: { ...prev.sectionConfig, [key]: !prev.sectionConfig[key] } }))
  }

  const togglePage = (key: string) => {
    setForm((prev) => ({ ...prev, pageConfig: { ...prev.pageConfig, [key]: !prev.pageConfig[key] } }))
  }

  const toggleRegistration = (key: string) => {
    setForm((prev) => ({ ...prev, registrationConfig: { ...prev.registrationConfig, [key]: !prev.registrationConfig[key] } }))
  }

  const addSocial = () => {
    if (!newSocial.url) return
    setSocialMedia((prev) => [...prev, { ...newSocial }])
    setNewSocial({ platform: "facebook", url: "" })
  }

  const removeSocial = (idx: number) => {
    setSocialMedia((prev) => prev.filter((_, i) => i !== idx))
  }

  const onCategoryNameChange = (id: string, name: string) => {
    setCategoryRoots((prev) => updateCatTree(prev, id, (n) => ({ ...n, name })))
  }

  const onAddCategoryChild = (parentId: string) => {
    setCategoryRoots((prev) => addChildCat(prev, parentId, emptyCatNode()))
  }

  const onRemoveCategory = (id: string) => {
    setCategoryRoots((prev) => removeCatById(prev, id))
  }

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setLogoUploading(true)
    const fd = new FormData()
    fd.append("file", f)
    const res = await api.uploadSuperAdminLogo(fd)
    if (res.success && res.data?.url) {
      const origin = getApiBase().replace(/\/api\/?$/, "")
      setForm((prev) => ({ ...prev, logo: origin + res.data.url }))
    }
    setLogoUploading(false)
    e.target.value = ""
  }

  const addCustomField = () => {
    if (!newField.name.trim()) return
    setCustomFields((prev) => [...prev, { ...newField, id: `field_${Date.now()}` }])
    setNewField({ id: "", name: "", type: "text", required: false, options: [] })
  }

  const removeCustomField = (idx: number) => {
    setCustomFields((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    const res = await api.createTenant({
      name: form.name,
      subdomain: form.subdomain,
      domain: form.domain || undefined,
      logo: form.logo || undefined,
      contactEmail: form.contactEmail || undefined,
      contactPhone: form.contactPhone || undefined,
      plan: form.plan,
      maxUsers: Number(form.maxUsers),
      description: form.description || undefined,
      language: form.language,
      whatsapp: form.whatsapp || undefined,
      address: form.address || undefined,
      socialMedia: socialMedia.length > 0 ? socialMedia : undefined,
      theme: {
        primary_color: form.primaryColor, secondary_color: form.secondaryColor,
        header_bg: form.headerBg, header_text: form.headerText,
        footer_bg: form.footerBg, footer_text: form.footerText,
        body_bg: form.bodyBg, body_text: form.bodyText,
        accent_color: form.accentColor, button_bg: form.buttonBg, button_text: form.buttonText,
        link_color: form.linkColor, sidebar_bg: form.sidebarBg, sidebar_text: form.sidebarText,
      },
      features: form.features,
      sectionConfig: form.sectionConfig,
      pageConfig: form.pageConfig,
      registrationConfig: form.registrationConfig,
      loginConfig: { method: form.loginMethod },
      customFields: customFields.length > 0 ? customFields : undefined,
      generalSettings: {
        multi_trainer: form.multiTrainer,
        show_categories_in_header: form.showCategoriesInHeader,
      },
      categories: (() => {
        const pl = toCategoryPayload(categoryRoots)
        return pl.length > 0 ? pl : undefined
      })(),
      adminName: form.adminName,
      adminEmail: form.adminEmail,
      adminPassword: form.adminPassword,
    })

    if (res.success && res.data) {
      const data = res.data as any
      setSuccess({
        accessUrl: data.accessUrl,
        adminCredentials: data.adminCredentials,
        tenantId: data.tenant?.id,
      })
    } else {
      const errs = (res as { errors?: { field: string; message: string }[] }).errors
      const detail =
        Array.isArray(errs) && errs.length > 0
          ? errs.map((e) => (e.field ? `${e.field}: ${e.message}` : e.message)).join(" · ")
          : ""
      setError(detail || res.message || "Failed to create platform")
    }
    setLoading(false)
  }

  const handleGenerateAI = async () => {
    if (!success?.tenantId) return
    setAiLoading(true)
    try {
      const res = await api.generateTenantAIContent(success.tenantId, openaiKey || undefined)
      if (res.success) {
        setError("")
        alert("تم توليد المحتوى بنجاح! يمكنك تعديله من صفحة إدارة المحتوى.")
      } else {
        alert(res.message || "فشل في توليد المحتوى")
      }
    } catch (err: any) {
      alert(err.message || "خطأ في توليد المحتوى")
    }
    setAiLoading(false)
  }

  const handleGenerateAICourses = async () => {
    if (!success?.tenantId) return
    setAiCourseLoading(true)
    try {
      const res = await api.generateTenantAICourses(success.tenantId, openaiKey || undefined)
      if (res.success) {
        alert("تم إنشاء الدورات التجريبية بنجاح!")
      } else {
        alert(res.message || "فشل في إنشاء الدورات")
      }
    } catch (err: any) {
      alert(err.message || "خطأ في إنشاء الدورات")
    }
    setAiCourseLoading(false)
  }

  if (success) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 mx-auto mb-4">
            <Check className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A] mb-2">تم إنشاء المنصة بنجاح!</h2>
          <p className="text-sm text-[#64748B] mb-6">المنصة جاهزة للاستخدام.</p>

          <div className="bg-[#F8FAFC] rounded-xl p-4 text-start space-y-3 mb-6">
            <div>
              <p className="text-xs text-[#64748B] font-medium">رابط الوصول</p>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-violet-600 break-all">{success.accessUrl}</p>
                <button onClick={() => navigator.clipboard.writeText(success.accessUrl)}
                  className="text-[#94A3B8] hover:text-violet-600 shrink-0">
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs text-[#64748B] font-medium">بريد المسؤول</p>
              <p className="text-sm font-semibold text-[#0F172A]">{success.adminCredentials.email}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B] font-medium">كلمة المرور</p>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-[#0F172A]">{success.adminCredentials.password}</p>
                <button onClick={() => navigator.clipboard.writeText(success.adminCredentials.password)}
                  className="text-[#94A3B8] hover:text-violet-600">
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {success.tenantId && (
            <div className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-xl p-5 text-start space-y-4 mb-6 border border-violet-100">
              <h3 className="text-sm font-bold text-violet-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                توليد المحتوى بالذكاء الاصطناعي
              </h3>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">مفتاح OpenAI (اختياري إذا كان محدد في السيرفر)</label>
                <input type="password" value={openaiKey} onChange={(e) => setOpenaiKey(sanitizeApiKey(e.target.value))}
                  placeholder="sk-..." className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400" />
              </div>
              <div className="flex gap-3">
                <Button onClick={handleGenerateAI} disabled={aiLoading}
                  className="flex-1 bg-violet-600 hover:bg-violet-700 rounded-xl text-sm gap-2">
                  <Sparkles className="w-4 h-4" />
                  {aiLoading ? "جاري التوليد..." : "توليد محتوى الموقع"}
                </Button>
                <Button onClick={handleGenerateAICourses} disabled={aiCourseLoading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-sm gap-2">
                  <BookOpen className="w-4 h-4" />
                  {aiCourseLoading ? "جاري الإنشاء..." : "إنشاء دورات تجريبية"}
                </Button>
              </div>
            </div>
          )}

          <div className="flex gap-3 justify-center flex-wrap">
            <Link href="/super-admin/tenants">
              <Button variant="outline" className="rounded-xl">عرض جميع المنصات</Button>
            </Link>
            {success.tenantId && (
              <Link href={`/super-admin/tenants/${success.tenantId}/manage`}>
                <Button variant="outline" className="rounded-xl gap-2">
                  <Settings className="w-4 h-4" />إدارة المنصة
                </Button>
              </Link>
            )}
            <Button onClick={() => { setSuccess(null); setForm((f) => ({ ...f, name: "", subdomain: "", adminName: "", adminEmail: "", adminPassword: "" })) }}
              className="bg-violet-600 hover:bg-violet-700 rounded-xl">
              إنشاء منصة أخرى
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/super-admin/tenants">
          <Button variant="ghost" size="sm" className="rounded-xl gap-1">
            <ArrowLeft className="w-4 h-4" />رجوع
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">إنشاء منصة جديدة</h1>
          <p className="text-sm text-[#64748B] mt-0.5">إعداد منصة LMS جديدة مع كامل التحكم</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 text-sm rounded-xl px-4 py-3 border border-red-200">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* === Platform Details === */}
        <SectionCard title="تفاصيل المنصة" icon={<Building2 className="w-4 h-4 text-violet-600" />}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">اسم المنصة *</label>
              <input name="name" value={form.name} onChange={handleChange} required
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400"
                placeholder="أكاديمية التعلم" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">الصب دومين *</label>
              <div className="flex rounded-xl border border-[#E2E8F0] focus-within:border-violet-400 focus-within:ring-1 focus-within:ring-violet-400">
                <input name="subdomain" value={form.subdomain} onChange={handleChange} required
                  className="flex-1 px-3 py-2.5 text-sm outline-none rounded-s-xl" placeholder="my-academy" />
                <span className="px-3 py-2.5 text-xs text-[#94A3B8] bg-[#F8FAFC] border-s border-[#E2E8F0] rounded-e-xl whitespace-nowrap">
                  .{BASE_DOMAIN}
                </span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">دومين مخصص</label>
              <input name="domain" value={form.domain} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="academy.example.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">الخطة</label>
              <select name="plan" value={form.plan} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none bg-white focus:border-violet-400">
                <option value="basic">أساسية</option>
                <option value="pro">احترافية</option>
                <option value="enterprise">مؤسسية</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">وصف المنصة (يستخدم في توليد المحتوى بالذكاء الاصطناعي)</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows={3}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400 resize-none"
              placeholder="صف نشاط المنصة ومجالها... مثال: منصة تعليمية متخصصة في البرمجة والتصميم" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">الحد الأقصى للمستخدمين</label>
              <input name="maxUsers" type="number" value={form.maxUsers} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">لغة الموقع الافتراضية</label>
              <select name="language" value={form.language} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none bg-white focus:border-violet-400">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </div>
          </div>
        </SectionCard>

        {/* === Logo === */}
        <SectionCard title="اللوجو" icon={<Image className="w-4 h-4 text-violet-600" />} defaultOpen={true}>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">رفع صورة (PNG / JPG / WebP)</label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center justify-center rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm font-medium text-violet-700 cursor-pointer hover:bg-violet-100">
                  <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={handleLogoFile} disabled={logoUploading} />
                  {logoUploading ? "جاري الرفع..." : "اختر ملفاً من الجهاز"}
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">أو الصق رابط الصورة (اختياري)</label>
              <input name="logo" value={form.logo} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="https://example.com/logo.png" />
            </div>
            {form.logo && (
              <div className="mt-3 p-4 bg-[#F8FAFC] rounded-xl flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={form.logo} alt="Logo preview" className="max-h-24 object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }} />
              </div>
            )}
          </div>
        </SectionCard>

        {/* === Contact Info === */}
        <SectionCard title="معلومات التواصل" icon={<Phone className="w-4 h-4 text-violet-600" />}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">البريد الإلكتروني</label>
              <input name="contactEmail" type="email" value={form.contactEmail} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="contact@example.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">رقم الهاتف</label>
              <input name="contactPhone" value={form.contactPhone} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="+966 xxx xxx xxxx" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">رقم الواتساب</label>
              <input name="whatsapp" value={form.whatsapp} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="+966 xxx xxx xxxx" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">العنوان (اتركه فارغاً لإخفاء قسم العنوان)</label>
              <input name="address" value={form.address} onChange={handleChange}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="الرياض، المملكة العربية السعودية" />
            </div>
          </div>
        </SectionCard>

        {/* === Social Media === */}
        <SectionCard title="السوشيال ميديا" icon={<Share2 className="w-4 h-4 text-violet-600" />} defaultOpen={false}>
          {socialMedia.map((s, i) => (
            <div key={i} className="flex items-center gap-2 bg-[#F8FAFC] rounded-xl px-3 py-2">
              <span className="text-sm font-medium text-violet-700 min-w-[80px]">
                {SOCIAL_PLATFORMS.find((p) => p.id === s.platform)?.label || s.platform}
              </span>
              <span className="text-xs text-[#64748B] truncate flex-1">{s.url}</span>
              <button type="button" onClick={() => removeSocial(i)} className="text-red-400 hover:text-red-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          <div className="flex gap-2 items-end">
            <div className="flex-shrink-0">
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">المنصة</label>
              <select value={newSocial.platform} onChange={(e) => setNewSocial((p) => ({ ...p, platform: e.target.value }))}
                className="rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none bg-white focus:border-violet-400">
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">الرابط</label>
              <input value={newSocial.url} onChange={(e) => setNewSocial((p) => ({ ...p, url: e.target.value }))}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="https://facebook.com/..." />
            </div>
            <Button type="button" onClick={addSocial} size="sm" className="rounded-xl bg-violet-600 hover:bg-violet-700 shrink-0">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </SectionCard>

        {/* === Colors === */}
        <SectionCard title="ألوان الموقع" icon={<Palette className="w-4 h-4 text-violet-600" />} defaultOpen={false}>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <ColorField label="اللون الأساسي" value={form.primaryColor} onChange={(v) => setForm((p) => ({ ...p, primaryColor: v }))} />
            <ColorField label="اللون الثانوي" value={form.secondaryColor} onChange={(v) => setForm((p) => ({ ...p, secondaryColor: v }))} />
            <ColorField label="لون التمييز" value={form.accentColor} onChange={(v) => setForm((p) => ({ ...p, accentColor: v }))} />
            <ColorField label="خلفية الهيدر" value={form.headerBg} onChange={(v) => setForm((p) => ({ ...p, headerBg: v }))} />
            <ColorField label="نص الهيدر" value={form.headerText} onChange={(v) => setForm((p) => ({ ...p, headerText: v }))} />
            <ColorField label="خلفية الفوتر" value={form.footerBg} onChange={(v) => setForm((p) => ({ ...p, footerBg: v }))} />
            <ColorField label="نص الفوتر" value={form.footerText} onChange={(v) => setForm((p) => ({ ...p, footerText: v }))} />
            <ColorField label="خلفية الموقع" value={form.bodyBg} onChange={(v) => setForm((p) => ({ ...p, bodyBg: v }))} />
            <ColorField label="نص الموقع" value={form.bodyText} onChange={(v) => setForm((p) => ({ ...p, bodyText: v }))} />
            <ColorField label="خلفية الأزرار" value={form.buttonBg} onChange={(v) => setForm((p) => ({ ...p, buttonBg: v }))} />
            <ColorField label="نص الأزرار" value={form.buttonText} onChange={(v) => setForm((p) => ({ ...p, buttonText: v }))} />
            <ColorField label="لون الروابط" value={form.linkColor} onChange={(v) => setForm((p) => ({ ...p, linkColor: v }))} />
            <ColorField label="خلفية السايدبار" value={form.sidebarBg} onChange={(v) => setForm((p) => ({ ...p, sidebarBg: v }))} />
            <ColorField label="نص السايدبار" value={form.sidebarText} onChange={(v) => setForm((p) => ({ ...p, sidebarText: v }))} />
          </div>
        </SectionCard>

        {/* === Admin Account === */}
        <SectionCard title="حساب المسؤول" icon={<Users className="w-4 h-4 text-violet-600" />}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">اسم المسؤول *</label>
              <input name="adminName" value={form.adminName} onChange={handleChange} required
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="أحمد محمد" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">بريد المسؤول *</label>
              <input name="adminEmail" type="email" value={form.adminEmail} onChange={handleChange} required
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="admin@example.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">كلمة المرور *</label>
              <input name="adminPassword" type="text" value={form.adminPassword} onChange={handleChange} required minLength={6}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="6 أحرف على الأقل" />
            </div>
          </div>
        </SectionCard>

        {/* === Feature Flags === */}
        <SectionCard title="الميزات المتاحة" icon={<Settings className="w-4 h-4 text-violet-600" />}>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Object.entries(FEATURE_LABELS).map(([key, label]) => (
              <button key={key} type="button" onClick={() => toggleFeature(key)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  form.features[key] ? "border-violet-200 bg-violet-50 text-violet-700" : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                }`}>
                <div className={`w-4 h-4 rounded-md flex items-center justify-center ${
                  form.features[key] ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                  {form.features[key] && <Check className="w-3 h-3 text-white" />}
                </div>
                {label}
              </button>
            ))}
          </div>
        </SectionCard>

        {/* === Homepage Sections === */}
        <SectionCard title="أقسام الصفحة الرئيسية" icon={<Layout className="w-4 h-4 text-violet-600" />} defaultOpen={false}>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Object.entries(SECTION_LABELS).map(([key, label]) => (
              <button key={key} type="button" onClick={() => toggleSection(key)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  form.sectionConfig[key] ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                }`}>
                <div className={`w-4 h-4 rounded-md flex items-center justify-center ${
                  form.sectionConfig[key] ? "bg-emerald-600" : "bg-[#E2E8F0]"}`}>
                  {form.sectionConfig[key] && <Check className="w-3 h-3 text-white" />}
                </div>
                {label}
              </button>
            ))}
          </div>
        </SectionCard>

        {/* === Page Visibility === */}
        <SectionCard title="الصفحات" icon={<FileText className="w-4 h-4 text-violet-600" />} defaultOpen={false}>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Object.entries(PAGE_LABELS).map(([key, label]) => (
              <button key={key} type="button" onClick={() => togglePage(key)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  form.pageConfig[key] ? "border-blue-200 bg-blue-50 text-blue-700" : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                }`}>
                <div className={`w-4 h-4 rounded-md flex items-center justify-center ${
                  form.pageConfig[key] ? "bg-blue-600" : "bg-[#E2E8F0]"}`}>
                  {form.pageConfig[key] && <Check className="w-3 h-3 text-white" />}
                </div>
                {label}
              </button>
            ))}
          </div>
        </SectionCard>

        {/* === General Settings === */}
        <SectionCard title="إعدادات عامة" icon={<Settings className="w-4 h-4 text-violet-600" />} defaultOpen={false}>
          <div className="space-y-3">
            <button type="button" onClick={() => setForm((p) => ({ ...p, multiTrainer: !p.multiTrainer }))}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                form.multiTrainer ? "border-violet-200 bg-violet-50 text-violet-700" : "border-[#E2E8F0] bg-white text-[#94A3B8]"
              }`}>
              <span>منصة متعددة المدربين</span>
              <div className={`w-10 h-5 rounded-full transition-all relative ${form.multiTrainer ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${form.multiTrainer ? "right-0.5" : "right-5"}`} />
              </div>
            </button>

            <button type="button" onClick={() => setForm((p) => ({ ...p, showCategoriesInHeader: !p.showCategoriesInHeader }))}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                form.showCategoriesInHeader ? "border-violet-200 bg-violet-50 text-violet-700" : "border-[#E2E8F0] bg-white text-[#94A3B8]"
              }`}>
              <span>عرض التصنيفات في الهيدر</span>
              <div className={`w-10 h-5 rounded-full transition-all relative ${form.showCategoriesInHeader ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${form.showCategoriesInHeader ? "right-0.5" : "right-5"}`} />
              </div>
            </button>
          </div>
        </SectionCard>

        {/* === Registration Config === */}
        <SectionCard title="إعدادات التسجيل" icon={<Users className="w-4 h-4 text-violet-600" />} defaultOpen={false}>
          <div className="grid grid-cols-2 gap-3">
            {REGISTRATION_TYPES.map(({ key, label }) => (
              <button key={key} type="button" onClick={() => toggleRegistration(key)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                  form.registrationConfig[key] ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                }`}>
                <span>{label}</span>
                <div className={`w-10 h-5 rounded-full transition-all relative ${form.registrationConfig[key] ? "bg-emerald-600" : "bg-[#E2E8F0]"}`}>
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${form.registrationConfig[key] ? "right-0.5" : "right-5"}`} />
                </div>
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-[#E2E8F0]/40">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">طريقة تسجيل الدخول</label>
            <div className="flex gap-3">
              {[
                { value: "email" as const, label: "بريد إلكتروني فقط" },
                { value: "phone" as const, label: "رقم الموبايل فقط" },
                { value: "both" as const, label: "كلاهما" },
              ].map((opt) => (
                <button key={opt.value} type="button"
                  onClick={() => setForm((p) => ({ ...p, loginMethod: opt.value }))}
                  className={`flex-1 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all text-center ${
                    form.loginMethod === opt.value
                      ? "border-violet-200 bg-violet-50 text-violet-700"
                      : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </SectionCard>

        {/* === Custom Registration Fields === */}
        <SectionCard title="حقول تسجيل إضافية" icon={<FileText className="w-4 h-4 text-violet-600" />} defaultOpen={false}>
          <p className="text-xs text-[#94A3B8] mb-2">أضف حقول مخصصة تظهر في صفحة إنشاء الحساب وتعمل مع فلتر التقارير</p>
          {customFields.map((f, i) => (
            <div key={i} className="flex items-center gap-2 bg-[#F8FAFC] rounded-xl px-3 py-2">
              <span className="text-sm font-medium text-[#0F172A] flex-1">{f.name}</span>
              <span className="text-xs text-[#94A3B8]">{FIELD_TYPES.find((t) => t.value === f.type)?.label}</span>
              {f.required && <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-lg">مطلوب</span>}
              <button type="button" onClick={() => removeCustomField(i)} className="text-red-400 hover:text-red-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          <div className="bg-[#F8FAFC] rounded-xl p-3 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">اسم الحقل</label>
                <input value={newField.name} onChange={(e) => setNewField((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400"
                  placeholder="مثال: الجامعة" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">النوع</label>
                <select value={newField.type} onChange={(e) => setNewField((p) => ({ ...p, type: e.target.value as any }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none bg-white focus:border-violet-400">
                  {FIELD_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>
            {newField.type === "select" && (
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">الخيارات (مفصولة بفاصلة)</label>
                <input value={newField.options?.join(", ") || ""}
                  onChange={(e) => setNewField((p) => ({ ...p, options: e.target.value.split(",").map((s) => s.trim()) }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400"
                  placeholder="خيار 1, خيار 2, خيار 3" />
              </div>
            )}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-[#64748B] cursor-pointer">
                <input type="checkbox" checked={newField.required}
                  onChange={(e) => setNewField((p) => ({ ...p, required: e.target.checked }))}
                  className="rounded border-[#E2E8F0]" />
                حقل مطلوب
              </label>
              <Button type="button" onClick={addCustomField} size="sm" className="rounded-xl bg-violet-600 hover:bg-violet-700 gap-1">
                <Plus className="w-3 h-3" />إضافة
              </Button>
            </div>
          </div>
        </SectionCard>

        {/* === Categories === */}
        <SectionCard title="تصنيفات المنصة" icon={<BookOpen className="w-4 h-4 text-violet-600" />} defaultOpen={false}>
          <p className="text-xs text-[#94A3B8] mb-3">
            أضف تصنيفاً رئيسياً، ثم استخدم «+ فرع» لإضافة تصنيف فرعي أو فرع أدق داخل أي مستوى.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mb-4 rounded-xl border-violet-200 text-violet-700"
            onClick={() => setCategoryRoots((p) => [...p, emptyCatNode()])}
          >
            <Plus className="w-4 h-4 ms-1" />
            إضافة تصنيف رئيسي
          </Button>
          <div className="space-y-4">
            {categoryRoots.map((node) => (
              <CategoryRow
                key={node.id}
                node={node}
                depth={0}
                onNameChange={onCategoryNameChange}
                onAddChild={onAddCategoryChild}
                onRemove={onRemoveCategory}
              />
            ))}
          </div>
        </SectionCard>

        <Button type="submit" disabled={loading}
          className="w-full bg-gradient-to-l from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl h-12 text-sm font-semibold shadow-lg shadow-violet-200">
          {loading ? "جاري إنشاء المنصة..." : "إنشاء المنصة"}
        </Button>
      </form>
    </div>
  )
}
