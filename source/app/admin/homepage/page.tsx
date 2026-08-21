"use client"

import React, { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  LayoutGrid,
  Users,
  Building2,
  Plus,
  Trash2,
  Save,
  Loader2,
  ChevronUp,
  ChevronDown,
  Upload,
  MessageSquareQuote,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useStore } from "@/lib/store"
import { useI18n } from "@/lib/i18n"
import api from "@/lib/api"
import { requestTenantThemeRefresh } from "@/lib/platform-config"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isSpeakoraTenant } from "@/lib/is-speakora-tenant"
import { SpeakoraHomeTab } from "@/app/admin/homepage/speakora-home-tab"
import { LucideIconPicker } from "@/components/admin/lucide-icon-picker"
import { DEFAULT_HERO_FEATURE_CARDS } from "@/lib/hero-feature-cards"

type TabKey = "services" | "hero-features" | "personal" | "corporate" | "testimonials" | "speakora"

type ServiceStepRow = {
  title_ar: string
  title_en: string
  desc_ar: string
  desc_en: string
  icon: string
}

type PersonalPartnerRow = {
  name_ar: string
  name_en: string
  subtitle_ar: string
  subtitle_en: string
  photo_url: string
}

type CorporatePartnerRow = {
  name_ar: string
  name_en: string
  logo_url: string
  website_url: string
}

type HeroFeatureRow = {
  title_ar: string
  title_en: string
  desc_ar: string
  desc_en: string
  icon: string
  href: string
  enabled: boolean
}

const emptyStep = (): ServiceStepRow => ({
  title_ar: "",
  title_en: "",
  desc_ar: "",
  desc_en: "",
  icon: "sparkles",
})

const emptyPersonal = (): PersonalPartnerRow => ({
  name_ar: "",
  name_en: "",
  subtitle_ar: "",
  subtitle_en: "",
  photo_url: "",
})

const emptyCorporate = (): CorporatePartnerRow => ({
  name_ar: "",
  name_en: "",
  logo_url: "",
  website_url: "",
})

const emptyHeroFeature = (): HeroFeatureRow => ({
  title_ar: "",
  title_en: "",
  desc_ar: "",
  desc_en: "",
  icon: "sparkles",
  href: "",
  enabled: true,
})

const INPUT_CLS =
  "w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] caret-[#0F172A] focus:border-[#EB2D3C] focus:outline-none focus:ring-2 focus:ring-[#EB2D3C]/20"

export default function AdminHomepagePage() {
  const { showToast } = useStore()
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const [speakoraTenant, setSpeakoraTenant] = useState(false)
  const [tab, setTab] = useState<TabKey>("hero-features")

  useEffect(() => {
    const onSpeakora = isSpeakoraTenant(
      themeCtx?.config,
      typeof window !== "undefined" ? window.location.hostname : "",
    )
    setSpeakoraTenant(onSpeakora)
    if (onSpeakora) setTab("speakora")
  }, [themeCtx?.config])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null)

  const [svcTitleAr, setSvcTitleAr] = useState("")
  const [svcTitleEn, setSvcTitleEn] = useState("")
  const [svcSubAr, setSvcSubAr] = useState("")
  const [svcSubEn, setSvcSubEn] = useState("")
  const [svcSteps, setSvcSteps] = useState<ServiceStepRow[]>([emptyStep()])

  const [ppTitleAr, setPpTitleAr] = useState("")
  const [ppTitleEn, setPpTitleEn] = useState("")
  const [ppSubAr, setPpSubAr] = useState("")
  const [ppSubEn, setPpSubEn] = useState("")
  const [ppItems, setPpItems] = useState<PersonalPartnerRow[]>([])

  const [cpTitleAr, setCpTitleAr] = useState("")
  const [cpTitleEn, setCpTitleEn] = useState("")
  const [cpSubAr, setCpSubAr] = useState("")
  const [cpSubEn, setCpSubEn] = useState("")
  const [cpItems, setCpItems] = useState<CorporatePartnerRow[]>([])

  const [heroFeatures, setHeroFeatures] = useState<HeroFeatureRow[]>(
    DEFAULT_HERO_FEATURE_CARDS.map((c) => ({
      title_ar: c.title_ar,
      title_en: c.title_en,
      desc_ar: c.desc_ar,
      desc_en: c.desc_en,
      icon: c.icon || "sparkles",
      href: c.href || "",
      enabled: c.enabled !== false,
    })),
  )

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [svc, pp, cp, hf] = await Promise.all([
        api.getAdminHomeServicesSteps(),
        api.getAdminHomePersonalPartners(),
        api.getAdminHomeCorporatePartners(),
        api.getAdminHomeHeroFeatures(),
      ])
      const svcData = (svc as any)?.data ?? svc
      if ((svc as any)?.success !== false && svcData) {
        setSvcTitleAr(String(svcData.title_ar || ""))
        setSvcTitleEn(String(svcData.title_en || ""))
        setSvcSubAr(String(svcData.subtitle_ar || ""))
        setSvcSubEn(String(svcData.subtitle_en || ""))
        const steps = Array.isArray(svcData.steps) ? svcData.steps : []
        setSvcSteps(
          steps.length
            ? steps.map((s: any) => ({
                title_ar: String(s.title_ar ?? ""),
                title_en: String(s.title_en ?? ""),
                desc_ar: String(s.desc_ar ?? ""),
                desc_en: String(s.desc_en ?? ""),
                icon: String(s.icon ?? "sparkles"),
              }))
            : [emptyStep()]
        )
      }
      const ppData = (pp as any)?.data ?? pp
      if ((pp as any)?.success !== false && ppData) {
        setPpTitleAr(String(ppData.title_ar || ""))
        setPpTitleEn(String(ppData.title_en || ""))
        setPpSubAr(String(ppData.subtitle_ar || ""))
        setPpSubEn(String(ppData.subtitle_en || ""))
        setPpItems(
          (Array.isArray(ppData.partners) ? ppData.partners : []).map((p: any) => ({
            name_ar: String(p.name_ar ?? ""),
            name_en: String(p.name_en ?? ""),
            subtitle_ar: String(p.subtitle_ar ?? ""),
            subtitle_en: String(p.subtitle_en ?? ""),
            photo_url: String(p.photo_url ?? p.imageUrl ?? ""),
          }))
        )
      }
      const cpData = (cp as any)?.data ?? cp
      if ((cp as any)?.success !== false && cpData) {
        setCpTitleAr(String(cpData.title_ar || ""))
        setCpTitleEn(String(cpData.title_en || ""))
        setCpSubAr(String(cpData.subtitle_ar || ""))
        setCpSubEn(String(cpData.subtitle_en || ""))
        setCpItems(
          (Array.isArray(cpData.partners) ? cpData.partners : []).map((p: any) => ({
            name_ar: String(p.name_ar ?? ""),
            name_en: String(p.name_en ?? ""),
            logo_url: String(p.logo_url ?? p.logoUrl ?? ""),
            website_url: String(p.website_url ?? p.url ?? ""),
          }))
        )
      }
      const hfData = (hf as any)?.data ?? hf
      if ((hf as any)?.success !== false && hfData) {
        const cards = Array.isArray(hfData.cards) ? hfData.cards : []
        setHeroFeatures(
          cards.length
            ? cards.map((c: any) => ({
                title_ar: String(c.title_ar ?? ""),
                title_en: String(c.title_en ?? ""),
                desc_ar: String(c.desc_ar ?? ""),
                desc_en: String(c.desc_en ?? ""),
                icon: String(c.icon ?? "sparkles"),
                href: String(c.href ?? c.link ?? ""),
                enabled: c.enabled === false || c.enabled === "false" ? false : true,
              }))
            : DEFAULT_HERO_FEATURE_CARDS.map((c) => ({
                title_ar: c.title_ar,
                title_en: c.title_en,
                desc_ar: c.desc_ar,
                desc_en: c.desc_en,
                icon: c.icon || "sparkles",
                href: c.href || "",
                enabled: c.enabled !== false,
              })),
        )
      }
    } catch {
      showToast(isAr ? "فشل تحميل إعدادات الصفحة الرئيسية" : "Failed to load homepage settings", "error")
    } finally {
      setLoading(false)
    }
  }, [isAr, showToast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const uploadImage = async (file: File): Promise<string | null> => {
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى اختيار صورة" : "Please select an image", "error")
      return null
    }
    const fd = new FormData()
    fd.append("file", file)
    const res = await api.uploadAdminFile(fd)
    const url = (res as any)?.data?.url as string | undefined
    if ((res as any)?.success && url) return url
    showToast((res as any)?.message || (isAr ? "فشل الرفع" : "Upload failed"), "error")
    return null
  }

  const saveServices = async () => {
    setSaving(true)
    try {
      const res = await api.updateAdminHomeServicesSteps({
        title_ar: svcTitleAr,
        title_en: svcTitleEn,
        subtitle_ar: svcSubAr,
        subtitle_en: svcSubEn,
        steps: svcSteps.map((s, i) => ({ ...s, sort: i })),
      })
      if ((res as any)?.success !== false) {
        requestTenantThemeRefresh()
        showToast(isAr ? "تم حفظ قسم الخدمات" : "Services section saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  const savePersonal = async () => {
    setSaving(true)
    try {
      const res = await api.updateAdminHomePersonalPartners({
        title_ar: ppTitleAr,
        title_en: ppTitleEn,
        subtitle_ar: ppSubAr,
        subtitle_en: ppSubEn,
        partners: ppItems.map((p, i) => ({ ...p, sort: i })),
      })
      if ((res as any)?.success !== false) {
        requestTenantThemeRefresh()
        showToast(isAr ? "تم حفظ الشركاء الأفراد" : "Personal partners saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  const saveCorporate = async () => {
    setSaving(true)
    try {
      const res = await api.updateAdminHomeCorporatePartners({
        title_ar: cpTitleAr,
        title_en: cpTitleEn,
        subtitle_ar: cpSubAr,
        subtitle_en: cpSubEn,
        partners: cpItems.map((p, i) => ({ ...p, sort: i })),
      })
      if ((res as any)?.success !== false) {
        requestTenantThemeRefresh()
        showToast(isAr ? "تم حفظ الشركاء المؤسسات" : "Corporate partners saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  const saveHeroFeatures = async () => {
    setSaving(true)
    try {
      const res = await api.updateAdminHomeHeroFeatures({
        cards: heroFeatures.map((c, i) => ({ ...c, sort: i })),
      })
      if ((res as any)?.success !== false) {
        requestTenantThemeRefresh()
        showToast(isAr ? "تم حفظ بطاقات الميزات" : "Feature cards saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const next = [...arr]
    const j = idx + dir
    if (j < 0 || j >= next.length) return next
    ;[next[idx], next[j]] = [next[j], next[idx]]
    return next
  }

  const tabs: { key: TabKey; label: string; icon: React.ElementType }[] = speakoraTenant
    ? [{ key: "speakora", label: isAr ? "Speakora الرئيسية" : "Speakora Home", icon: LayoutGrid }]
    : [
        { key: "hero-features", label: isAr ? "بطاقات الميزات" : "Feature Cards", icon: Sparkles },
        { key: "services", label: isAr ? "الخدمات" : "Services", icon: LayoutGrid },
        { key: "personal", label: isAr ? "شركاء أفراد" : "Personal Partners", icon: Users },
        { key: "corporate", label: isAr ? "شركاء مؤسسات" : "Corporate Partners", icon: Building2 },
        { key: "testimonials", label: isAr ? "قالوا عنا" : "Testimonials", icon: MessageSquareQuote },
      ]

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          {isAr ? "الصفحة الرئيسية" : "Homepage Sections"}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {isAr
            ? "إدارة أقسام الخدمات والشركاء. تفعيل/إخفاء الأقسام من لوحة السوبر أدمن."
            : "Manage services and partner sections. Show/hide sections from super-admin."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key ? "bg-[#0F172A] text-white" : "bg-[#F8FAFC] text-[#64748B] hover:bg-[#E2E8F0]"
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === "speakora" && speakoraTenant && <SpeakoraHomeTab />}

      {tab === "hero-features" && (
        <div className="space-y-4 rounded-2xl border border-[#E2E8F0]/60 bg-white p-5">
          <p className="text-sm text-[#64748B]">
            {isAr
              ? "البطاقات الأربع أسفل قسم الهيرو في الصفحة الرئيسية. يمكنك إخفاء بطاقة دون حذفها."
              : "Cards below the home hero section. Toggle visibility without deleting a card."}
          </p>
          {heroFeatures.map((card, idx) => (
            <div key={idx} className="rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#0F172A]">
                  {isAr ? `البطاقة ${idx + 1}` : `Card ${idx + 1}`}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-sm text-[#64748B]">
                    <input
                      type="checkbox"
                      checked={card.enabled}
                      onChange={(e) => {
                        const n = [...heroFeatures]
                        n[idx] = { ...n[idx], enabled: e.target.checked }
                        setHeroFeatures(n)
                      }}
                      className="rounded border-[#E2E8F0]"
                    />
                    {isAr ? "ظاهرة" : "Visible"}
                  </label>
                  <Button type="button" variant="ghost" size="icon" disabled={idx === 0} onClick={() => setHeroFeatures(moveItem(heroFeatures, idx, -1))}>
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" disabled={idx === heroFeatures.length - 1} onClick={() => setHeroFeatures(moveItem(heroFeatures, idx, 1))}>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setHeroFeatures(heroFeatures.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-medium text-[#64748B]">{isAr ? "العنوان (عربي)" : "Title (Arabic)"}</p>
                  <input className={INPUT_CLS} placeholder={isAr ? "مثال: آمن وموثوق" : "e.g. Safe & Trusted"} value={card.title_ar} onChange={(e) => { const n = [...heroFeatures]; n[idx] = { ...n[idx], title_ar: e.target.value }; setHeroFeatures(n) }} />
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-medium text-[#64748B]">{isAr ? "العنوان (إنجليزي)" : "Title (English)"}</p>
                  <input className={INPUT_CLS} placeholder="e.g. Safe & Trusted" value={card.title_en} onChange={(e) => { const n = [...heroFeatures]; n[idx] = { ...n[idx], title_en: e.target.value }; setHeroFeatures(n) }} />
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-medium text-[#64748B]">{isAr ? "الوصف (عربي)" : "Description (Arabic)"}</p>
                  <textarea className={`${INPUT_CLS} min-h-[72px]`} placeholder={isAr ? "وصف قصير يظهر تحت العنوان" : "Short text shown below the title"} value={card.desc_ar} onChange={(e) => { const n = [...heroFeatures]; n[idx] = { ...n[idx], desc_ar: e.target.value }; setHeroFeatures(n) }} />
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-medium text-[#64748B]">{isAr ? "الوصف (إنجليزي)" : "Description (English)"}</p>
                  <textarea className={`${INPUT_CLS} min-h-[72px]`} placeholder="Short text shown below the title" value={card.desc_en} onChange={(e) => { const n = [...heroFeatures]; n[idx] = { ...n[idx], desc_en: e.target.value }; setHeroFeatures(n) }} />
                </div>
                <div className="sm:col-span-2">
                  <p className="mb-1.5 text-xs font-medium text-[#64748B]">{isAr ? "رابط الصفحة (اختياري)" : "Page link (optional)"}</p>
                  <input
                    className={INPUT_CLS}
                    dir="ltr"
                    placeholder={isAr ? "/courses أو https://example.com" : "/courses or https://example.com"}
                    value={card.href}
                    onChange={(e) => {
                      const n = [...heroFeatures]
                      n[idx] = { ...n[idx], href: e.target.value }
                      setHeroFeatures(n)
                    }}
                  />
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    {isAr
                      ? "اتركه فارغاً إذا لم تكن البطاقة قابلة للنقر. استخدم مساراً داخلياً مثل /courses أو رابطاً خارجياً."
                      : "Leave empty for a non-clickable card. Use an internal path like /courses or a full external URL."}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="mb-1.5 text-xs font-medium text-[#64748B]">{isAr ? "الأيقونة" : "Icon"}</p>
                  <LucideIconPicker
                    value={card.icon}
                    onChange={(iconId) => {
                      const n = [...heroFeatures]
                      n[idx] = { ...n[idx], icon: iconId }
                      setHeroFeatures(n)
                    }}
                    isAr={isAr}
                  />
                </div>
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => setHeroFeatures([...heroFeatures, emptyHeroFeature()])}>
            <Plus className="h-4 w-4 me-2" />
            {isAr ? "إضافة بطاقة" : "Add card"}
          </Button>
          <SaveBar saving={saving} isAr={isAr} onSave={saveHeroFeatures} />
        </div>
      )}

      {tab === "services" && (
        <div className="space-y-4 rounded-2xl border border-[#E2E8F0]/60 bg-white p-5">
          <SectionTitles
            isAr={isAr}
            titleAr={svcTitleAr}
            titleEn={svcTitleEn}
            subAr={svcSubAr}
            subEn={svcSubEn}
            onTitleAr={setSvcTitleAr}
            onTitleEn={setSvcTitleEn}
            onSubAr={setSvcSubAr}
            onSubEn={setSvcSubEn}
          />
          <p className="text-xs text-[#94A3B8]">
            {isAr
              ? "خطوات مرقمة (ليست سلايدر) — 1، 2، 3…"
              : "Numbered infographic steps (not a slider)."}
          </p>
          {svcSteps.map((step, idx) => (
            <div key={idx} className="rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#0F172A]">
                  {isAr ? `الخطوة ${idx + 1}` : `Step ${idx + 1}`}
                </span>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" disabled={idx === 0} onClick={() => setSvcSteps(moveItem(svcSteps, idx, -1))}>
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" disabled={idx === svcSteps.length - 1} onClick={() => setSvcSteps(moveItem(svcSteps, idx, 1))}>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={svcSteps.length <= 1}
                    onClick={() => setSvcSteps(svcSteps.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input className={INPUT_CLS} placeholder={isAr ? "العنوان (عربي)" : "Title (AR)"} value={step.title_ar} onChange={(e) => { const n = [...svcSteps]; n[idx] = { ...n[idx], title_ar: e.target.value }; setSvcSteps(n) }} />
                <input className={INPUT_CLS} placeholder="Title (EN)" value={step.title_en} onChange={(e) => { const n = [...svcSteps]; n[idx] = { ...n[idx], title_en: e.target.value }; setSvcSteps(n) }} />
                <textarea className={`${INPUT_CLS} min-h-[72px]`} placeholder={isAr ? "الوصف (عربي)" : "Description (AR)"} value={step.desc_ar} onChange={(e) => { const n = [...svcSteps]; n[idx] = { ...n[idx], desc_ar: e.target.value }; setSvcSteps(n) }} />
                <textarea className={`${INPUT_CLS} min-h-[72px]`} placeholder="Description (EN)" value={step.desc_en} onChange={(e) => { const n = [...svcSteps]; n[idx] = { ...n[idx], desc_en: e.target.value }; setSvcSteps(n) }} />
                <input className={`${INPUT_CLS} sm:col-span-2`} placeholder={isAr ? "أيقونة (award, book, zap…)" : "Icon (award, book, zap…)"} value={step.icon} onChange={(e) => { const n = [...svcSteps]; n[idx] = { ...n[idx], icon: e.target.value }; setSvcSteps(n) }} />
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => setSvcSteps([...svcSteps, emptyStep()])}>
            <Plus className="h-4 w-4 me-2" />
            {isAr ? "إضافة خطوة" : "Add step"}
          </Button>
          <SaveBar saving={saving} isAr={isAr} onSave={saveServices} />
        </div>
      )}

      {tab === "personal" && (
        <div className="space-y-4 rounded-2xl border border-[#E2E8F0]/60 bg-white p-5">
          <SectionTitles
            isAr={isAr}
            titleAr={ppTitleAr}
            titleEn={ppTitleEn}
            subAr={ppSubAr}
            subEn={ppSubEn}
            onTitleAr={setPpTitleAr}
            onTitleEn={setPpTitleEn}
            onSubAr={setPpSubAr}
            onSubEn={setPpSubEn}
          />
          {ppItems.map((item, idx) => (
            <div key={idx} className="rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">{isAr ? `شريك ${idx + 1}` : `Partner ${idx + 1}`}</span>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" disabled={idx === 0} onClick={() => setPpItems(moveItem(ppItems, idx, -1))}>
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" disabled={idx === ppItems.length - 1} onClick={() => setPpItems(moveItem(ppItems, idx, 1))}>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" onClick={() => setPpItems(ppItems.filter((_, i) => i !== idx))}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-4">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  {item.photo_url ? (
                    <Image
                      src={toSameOriginUploadSrc(resolveImageUrl(item.photo_url, "/user-avatar.png")) || "/user-avatar.png"}
                      alt=""
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : null}
                </div>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      setUploadingIdx(idx)
                      const url = await uploadImage(f)
                      if (url) {
                        const n = [...ppItems]
                        n[idx] = { ...n[idx], photo_url: url }
                        setPpItems(n)
                      }
                      setUploadingIdx(null)
                      e.target.value = ""
                    }}
                  />
                  <span className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm hover:bg-white">
                    {uploadingIdx === idx ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {isAr ? "رفع صورة" : "Upload photo"}
                  </span>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input className={INPUT_CLS} placeholder={isAr ? "الاسم (عربي)" : "Name (AR)"} value={item.name_ar} onChange={(e) => { const n = [...ppItems]; n[idx] = { ...n[idx], name_ar: e.target.value }; setPpItems(n) }} />
                <input className={INPUT_CLS} placeholder="Name (EN)" value={item.name_en} onChange={(e) => { const n = [...ppItems]; n[idx] = { ...n[idx], name_en: e.target.value }; setPpItems(n) }} />
                <input className={INPUT_CLS} placeholder={isAr ? "التخصص/الشهادة (عربي)" : "Subtitle (AR)"} value={item.subtitle_ar} onChange={(e) => { const n = [...ppItems]; n[idx] = { ...n[idx], subtitle_ar: e.target.value }; setPpItems(n) }} />
                <input className={INPUT_CLS} placeholder="Subtitle (EN)" value={item.subtitle_en} onChange={(e) => { const n = [...ppItems]; n[idx] = { ...n[idx], subtitle_en: e.target.value }; setPpItems(n) }} />
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => setPpItems([...ppItems, emptyPersonal()])}>
            <Plus className="h-4 w-4 me-2" />
            {isAr ? "إضافة شريك" : "Add partner"}
          </Button>
          <SaveBar saving={saving} isAr={isAr} onSave={savePersonal} />
        </div>
      )}

      {tab === "corporate" && (
        <div className="space-y-4 rounded-2xl border border-[#E2E8F0]/60 bg-white p-5">
          <SectionTitles
            isAr={isAr}
            titleAr={cpTitleAr}
            titleEn={cpTitleEn}
            subAr={cpSubAr}
            subEn={cpSubEn}
            onTitleAr={setCpTitleAr}
            onTitleEn={setCpTitleEn}
            onSubAr={setCpSubAr}
            onSubEn={setCpSubEn}
          />
          {cpItems.map((item, idx) => (
            <div key={idx} className="rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{isAr ? `مؤسسة ${idx + 1}` : `Organization ${idx + 1}`}</span>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" disabled={idx === 0} onClick={() => setCpItems(moveItem(cpItems, idx, -1))}>
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" disabled={idx === cpItems.length - 1} onClick={() => setCpItems(moveItem(cpItems, idx, 1))}>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" onClick={() => setCpItems(cpItems.filter((_, i) => i !== idx))}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative h-16 w-32 shrink-0 rounded-lg bg-white border border-[#E2E8F0]">
                  {item.logo_url ? (
                    <Image
                      src={toSameOriginUploadSrc(resolveImageUrl(item.logo_url, "")) || ""}
                      alt=""
                      fill
                      className="object-contain p-2"
                      unoptimized
                    />
                  ) : null}
                </div>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      setUploadingIdx(idx)
                      const url = await uploadImage(f)
                      if (url) {
                        const n = [...cpItems]
                        n[idx] = { ...n[idx], logo_url: url }
                        setCpItems(n)
                      }
                      setUploadingIdx(null)
                      e.target.value = ""
                    }}
                  />
                  <span className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm hover:bg-white">
                    {uploadingIdx === idx ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {isAr ? "رفع شعار" : "Upload logo"}
                  </span>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input className={INPUT_CLS} placeholder={isAr ? "الاسم (عربي)" : "Name (AR)"} value={item.name_ar} onChange={(e) => { const n = [...cpItems]; n[idx] = { ...n[idx], name_ar: e.target.value }; setCpItems(n) }} />
                <input className={INPUT_CLS} placeholder="Name (EN)" value={item.name_en} onChange={(e) => { const n = [...cpItems]; n[idx] = { ...n[idx], name_en: e.target.value }; setCpItems(n) }} />
                <input className={`${INPUT_CLS} sm:col-span-2`} placeholder={isAr ? "رابط الموقع (اختياري)" : "Website URL (optional)"} value={item.website_url} onChange={(e) => { const n = [...cpItems]; n[idx] = { ...n[idx], website_url: e.target.value }; setCpItems(n) }} />
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => setCpItems([...cpItems, emptyCorporate()])}>
            <Plus className="h-4 w-4 me-2" />
            {isAr ? "إضافة مؤسسة" : "Add organization"}
          </Button>
          <SaveBar saving={saving} isAr={isAr} onSave={saveCorporate} />
        </div>
      )}

      {tab === "testimonials" && (
        <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#0F172A]">
            {isAr ? "قالوا عنا" : "They Said About Us"}
          </h2>
          <p className="text-sm text-[#64748B]">
            {isAr
              ? "محتوى هذا القسم يأتي من التقييمات المعتمدة. فعّل «عرض في الصفحة الرئيسية» لكل تقييم من صفحة التقييمات."
              : "This section uses approved course reviews. Enable «Show on homepage» for each review in the Reviews page."}
          </p>
          <p className="text-xs text-[#94A3B8]">
            {isAr
              ? "عناوين القسم (قالوا عنا) تُعدّل من السوبر أدمن أو إعدادات المحتوى."
              : "Section titles can be edited in super-admin tenant content settings."}
          </p>
          <Button asChild>
            <Link href="/admin/reviews">{isAr ? "فتح التقييمات" : "Open Reviews"}</Link>
          </Button>
        </div>
      )}

    </div>
  )
}

function SectionTitles({
  isAr,
  titleAr,
  titleEn,
  subAr,
  subEn,
  onTitleAr,
  onTitleEn,
  onSubAr,
  onSubEn,
}: {
  isAr: boolean
  titleAr: string
  titleEn: string
  subAr: string
  subEn: string
  onTitleAr: (v: string) => void
  onTitleEn: (v: string) => void
  onSubAr: (v: string) => void
  onSubEn: (v: string) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <input className={INPUT_CLS} placeholder={isAr ? "عنوان القسم (عربي)" : "Section title (AR)"} value={titleAr} onChange={(e) => onTitleAr(e.target.value)} />
      <input className={INPUT_CLS} placeholder="Section title (EN)" value={titleEn} onChange={(e) => onTitleEn(e.target.value)} />
      <input className={INPUT_CLS} placeholder={isAr ? "وصف القسم (عربي)" : "Section subtitle (AR)"} value={subAr} onChange={(e) => onSubAr(e.target.value)} />
      <input className={INPUT_CLS} placeholder="Section subtitle (EN)" value={subEn} onChange={(e) => onSubEn(e.target.value)} />
    </div>
  )
}

function SaveBar({
  saving,
  isAr,
  onSave,
}: {
  saving: boolean
  isAr: boolean
  onSave: () => void
}) {
  return (
    <div className="flex justify-end pt-2">
      <Button onClick={onSave} disabled={saving} className="gap-2">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {isAr ? "حفظ" : "Save"}
      </Button>
    </div>
  )
}
