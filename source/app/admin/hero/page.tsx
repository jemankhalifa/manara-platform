"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import { ImageIcon, Loader2, Save, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isMathapexTenant, isMathapexTenantHost } from "@/lib/mathapex"
import { requestTenantThemeRefresh } from "@/lib/platform-config"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

type HeroForm = {
  hero_badge: string
  hero_badge_en: string
  hero_title: string
  hero_title_en: string
  hero_subtitle: string
  hero_subtitle_en: string
  hero_image: string
}

const emptyForm = (): HeroForm => ({
  hero_badge: "",
  hero_badge_en: "",
  hero_title: "",
  hero_title_en: "",
  hero_subtitle: "",
  hero_subtitle_en: "",
  hero_image: "",
})

function imageSrc(url?: string) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

async function uploadAdminAsset(file: File): Promise<string | null> {
  const fd = new FormData()
  fd.append("file", file)
  const res = await api.uploadAdminFile(fd)
  return (res as { data?: { url?: string } })?.data?.url ?? null
}

export default function AdminMathapexHeroPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const { showToast } = useStore()
  const [mathapexHost, setMathapexHost] = useState(false)
  const [form, setForm] = useState<HeroForm>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const mathapexTenant =
    mathapexHost ||
    isMathapexTenant(themeCtx?.config?.tenantRequestHost, themeCtx?.config?.business_name, themeCtx?.config?.siteContent?.site_name)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!mathapexTenant) router.replace("/admin")
  }, [themeCtx, themeCtx?.loading, mathapexTenant, router])

  const { data: res, loading } = useApi(() => api.getAdminMathapexHero(), {
    immediate: mathapexTenant,
  })

  useEffect(() => {
    const raw = (res as { data?: HeroForm })?.data ?? res
    if (!raw || typeof raw !== "object") return
    setForm({
      hero_badge: String((raw as HeroForm).hero_badge || ""),
      hero_badge_en: String((raw as HeroForm).hero_badge_en || ""),
      hero_title: String((raw as HeroForm).hero_title || ""),
      hero_title_en: String((raw as HeroForm).hero_title_en || ""),
      hero_subtitle: String((raw as HeroForm).hero_subtitle || ""),
      hero_subtitle_en: String((raw as HeroForm).hero_subtitle_en || ""),
      hero_image: String((raw as HeroForm).hero_image || ""),
    })
  }, [res])

  const handleImageUpload = async (file?: File | null) => {
    if (!file) return
    setUploadingImage(true)
    try {
      const url = await uploadAdminAsset(file)
      if (!url) {
        showToast(isAr ? "تعذر رفع الصورة" : "Failed to upload image", "error")
        return
      }
      setForm((prev) => ({ ...prev, hero_image: url }))
      showToast(isAr ? "تم رفع الصورة" : "Image uploaded", "success")
    } finally {
      setUploadingImage(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await api.updateAdminMathapexHero(form)
      if (!response?.success) {
        showToast(isAr ? "تعذر حفظ بيانات الهيرو" : "Failed to save hero", "error")
        return
      }
      showToast(isAr ? "تم حفظ بيانات الهيرو" : "Hero saved", "success")
      requestTenantThemeRefresh()
    } finally {
      setSaving(false)
    }
  }

  if (!themeCtx || themeCtx.loading || !mathapexTenant) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
      </div>
    )
  }

  const preview = imageSrc(form.hero_image)

  return (
    <m.div {...fadeUp} className="mx-auto max-w-3xl space-y-6" dir={dir}>
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "بانر الصفحة الرئيسية" : "Homepage Hero"}</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {isAr
            ? "عدّل العنوان والوصف وصورة الهيرو في أعلى الصفحة الرئيسية."
            : "Edit the title, description, and hero image shown at the top of the homepage."}
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
        </div>
      ) : (
        <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "العنوان الفرعي (عربي)" : "Subtitle (Arabic)"}</label>
              <Input value={form.hero_badge} onChange={(e) => setForm((p) => ({ ...p, hero_badge: e.target.value }))} dir="rtl" placeholder={isAr ? "مثال: احصل على تقدم أكاديمي ملحوظ" : ""} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "العنوان الفرعي (English)" : "Subtitle (English)"}</label>
              <Input value={form.hero_badge_en} onChange={(e) => setForm((p) => ({ ...p, hero_badge_en: e.target.value }))} placeholder="e.g. Get noticeable academic progress" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "العنوان الرئيسي (عربي)" : "Title (Arabic)"}</label>
              <Input value={form.hero_title} onChange={(e) => setForm((p) => ({ ...p, hero_title: e.target.value }))} dir="rtl" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "العنوان الرئيسي (English)" : "Title (English)"}</label>
              <Input value={form.hero_title_en} onChange={(e) => setForm((p) => ({ ...p, hero_title_en: e.target.value }))} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "الوصف (عربي)" : "Description (Arabic)"}</label>
              <textarea
                value={form.hero_subtitle}
                onChange={(e) => setForm((p) => ({ ...p, hero_subtitle: e.target.value }))}
                rows={4}
                dir="rtl"
                className="w-full resize-none rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "الوصف (English)" : "Description (English)"}</label>
              <textarea
                value={form.hero_subtitle_en}
                onChange={(e) => setForm((p) => ({ ...p, hero_subtitle_en: e.target.value }))}
                rows={4}
                className="w-full resize-none rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">{isAr ? "صورة الهيرو" : "Hero image"}</label>
            <div className="flex flex-wrap items-start gap-4">
              <div className="relative flex h-48 w-36 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                {preview ? (
                  <Image src={preview} alt="" fill className="object-cover" sizes="144px" unoptimized />
                ) : (
                  <ImageIcon className="h-8 w-8 text-[#CBD5E1]" />
                )}
                {preview ? (
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, hero_image: "" }))}
                    className="absolute right-1 top-1 rounded-full bg-black/50 p-0.5 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : null}
              </div>
              <div className="space-y-2">
                <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0])} />
                <Button type="button" variant="outline" disabled={uploadingImage} onClick={() => imageInputRef.current?.click()}>
                  {uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {isAr ? "رفع صورة" : "Upload image"}
                </Button>
                <Input
                  value={form.hero_image}
                  onChange={(e) => setForm((p) => ({ ...p, hero_image: e.target.value }))}
                  placeholder={isAr ? "أو الصق رابط الصورة" : "Or paste image URL"}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={handleSave} disabled={saving} className="gap-2 rounded-xl">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isAr ? "حفظ التغييرات" : "Save changes"}
            </Button>
          </div>
        </div>
      )}
    </m.div>
  )
}
