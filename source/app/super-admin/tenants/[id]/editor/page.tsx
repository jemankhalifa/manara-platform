"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft, Save, Eye, EyeOff, Plus, Monitor, Smartphone, Tablet,
  X, GraduationCap, BookOpen, Users, Star, Upload,
  Phone, Layers, RefreshCw, Pencil,
  ChevronUp, ChevronDown, Layout, Heart,
  Zap, Target, Quote, Grid3X3, ShoppingBag, Handshake, LayoutGrid, Building2,
  Info, Megaphone, Image as ImageIcon, Palette, Type,
  Maximize2, Minimize2, MousePointer, Trash2,
  PlusCircle, SquarePlus, Paintbrush, Link2,
} from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { DEFAULT_SITE_CONTENT } from "@/lib/tenant-theme"
import { isSpeakoraTenantRecord } from "@/lib/is-speakora-tenant"

// ─── TYPES ───────────────────────────────────────────────────────

interface FieldDef {
  key: string
  label: string
  type: "text" | "textarea" | "image" | "images" | "color" | "select" | "range" | "toggle"
  group: "content" | "media" | "design"
  options?: { value: string; label: string }[]
  min?: number
  max?: number
  placeholder?: string
}

interface SectionDef {
  id: string
  label: string
  icon: any
  fields: FieldDef[]
  toggleKey?: string
}

interface CustomElement {
  id: string
  type: "button" | "image"
  section: string
  text_ar?: string
  text_en?: string
  link?: string
  style?: "primary" | "secondary" | "outline"
  src?: string
  alt?: string
}

// ─── HELPERS ─────────────────────────────────────────────────────

function designFields(sectionId: string): FieldDef[] {
  return [
    { key: `${sectionId}_bg_color`, label: "لون الخلفية", type: "color", group: "design" },
    { key: `${sectionId}_bg_image`, label: "صورة الخلفية", type: "image", group: "design" },
    { key: `${sectionId}_padding_top`, label: "مساحة علوية (px)", type: "range", group: "design", min: -200, max: 200 },
    { key: `${sectionId}_padding_bottom`, label: "مساحة سفلية (px)", type: "range", group: "design", min: -200, max: 200 },
    { key: `${sectionId}_border_radius`, label: "زوايا مستديرة (px)", type: "range", group: "design", min: 0, max: 60 },
    {
      key: `${sectionId}_text_align`, label: "محاذاة النص", type: "select", group: "design",
      options: [{ value: "right", label: "يمين" }, { value: "center", label: "وسط" }, { value: "left", label: "يسار" }],
    },
  ]
}

function cf(key: string, label: string, type: "text" | "textarea" = "text"): FieldDef {
  return { key, label, type, group: "content" }
}

function mf(key: string, label: string, type: FieldDef["type"] = "image", options?: FieldDef["options"], extra?: Partial<FieldDef>): FieldDef {
  return { key, label, type, group: "media", options, ...extra }
}

// ─── IMAGE UPLOADER ──────────────────────────────────────────────

function ImageUploader({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [showUrl, setShowUrl] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadSuperAdminLogo(formData)
      if (res.success && res.data?.url) {
        onChange(res.data.url)
      }
    } catch {}
    setUploading(false)
  }

  return (
    <div className="space-y-1.5">
      {value ? (
        <div className="relative rounded-lg border border-gray-200 p-1.5 bg-gray-50 group">
          <img
            src={value}
            alt=""
            className="max-h-32 w-full object-contain mx-auto rounded"
            onError={(e) => {
              const img = e.target as HTMLImageElement
              img.removeAttribute("src")
              img.alt = "فشل التحميل"
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
            <button
              onClick={() => inputRef.current?.click()}
              className="p-2 bg-white rounded-lg text-gray-700 hover:bg-gray-100 transition-colors shadow-sm"
              title="تغيير الصورة"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onChange("")}
              className="p-2 bg-white rounded-lg text-red-500 hover:bg-red-50 transition-colors shadow-sm"
              title="حذف الصورة"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
          onClick={() => !uploading && inputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-all ${
            uploading ? "border-violet-300 bg-violet-50/50" :
            dragOver ? "border-violet-400 bg-violet-50" : "border-gray-200 hover:border-violet-300 hover:bg-gray-50"
          }`}
        >
          {uploading ? (
            <RefreshCw className="w-6 h-6 text-violet-500 animate-spin mx-auto mb-1.5" />
          ) : (
            <Upload className="w-6 h-6 text-gray-300 mx-auto mb-1.5" />
          )}
          <p className="text-[11px] font-medium text-gray-500">{uploading ? "جاري رفع الصورة..." : "اسحب صورة هنا أو اضغط للاختيار"}</p>
          <p className="text-[9px] text-gray-300 mt-0.5">PNG, JPG, WebP</p>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = "" }}
      />
      <button
        onClick={() => setShowUrl(!showUrl)}
        className="flex items-center gap-1 text-[9px] text-gray-400 hover:text-violet-500 transition-colors"
      >
        <Link2 className="w-2.5 h-2.5" />{showUrl ? "إخفاء" : "أو أدخل رابط"}
      </button>
      {showUrl && (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-[10px] outline-none focus:border-violet-400"
          placeholder="https://..."
          dir="ltr"
        />
      )}
    </div>
  )
}

// ─── SECTION DEFINITIONS ─────────────────────────────────────────

const HOME_SECTIONS: SectionDef[] = [
  {
    id: "navbar", label: "شريط التنقل", icon: Layout,
    fields: [
      mf("site_logo", "شعار النافبار"),
      mf("favicon_url", "أيقونة المتصفح (Favicon)"),
      {
        key: "navbar_logo_size",
        label: "حجم الشعار في الشريط (بكسل)",
        type: "range",
        group: "media",
        min: 24,
        max: 120,
      },
      cf("navbar_tagline", "شعار (عربي)"),
      cf("navbar_tagline_en", "Tagline (EN)"),
      cf("navbar_logo_subtitle", "وصف اللوجو (عربي)"),
      cf("navbar_logo_subtitle_en", "Logo Subtitle (EN)"),
      cf("navbar_cta_text", "نص الزر الرئيسي (عربي)"),
      cf("navbar_cta_text_en", "CTA Button (EN)"),
      cf("navbar_cta_link", "رابط الزر الرئيسي"),
      { key: "navbar_style", label: "نمط الشريط", type: "select", group: "design",
        options: [{ value: "default", label: "افتراضي" }, { value: "transparent", label: "شفاف" }, { value: "colored", label: "ملوّن" }] },
      { key: "navbar_fixed", label: "تثبيت أعلى الصفحة", type: "toggle", group: "design" },
      ...designFields("navbar"),
    ],
  },
  {
    id: "hero", label: "البانر الرئيسي", icon: Megaphone, toggleKey: "hero",
    fields: [
      cf("hero_badge", "البادج (عربي)"),
      cf("hero_badge_en", "Badge (EN)"),
      cf("hero_title", "العنوان (عربي)"),
      cf("hero_title_en", "Title (EN)"),
      cf("hero_subtitle", "الوصف (عربي)", "textarea"),
      cf("hero_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("hero_cta_primary", "الزر الأول (عربي)"),
      cf("hero_cta_primary_en", "Primary CTA (EN)"),
      cf("hero_cta_primary_link", "رابط الزر الأول"),
      cf("hero_cta_secondary", "الزر الثاني (عربي)"),
      cf("hero_cta_secondary_en", "Secondary CTA (EN)"),
      cf("hero_cta_secondary_link", "رابط الزر الثاني"),
      mf("hero_image", "صورة البانر الرئيسية"),
      {
        key: "hero_show_default_card",
        label: "بطاقة المميزات عند غياب صورة البانر",
        type: "toggle",
        group: "media",
      },
      mf("hero_images_json", "صور الهيرو (Carousel)", "images"),
      mf("hero_image_position", "موضع الصورة", "select", [
        { value: "right", label: "يمين (افتراضي)" },
        { value: "left", label: "يسار" },
        { value: "background", label: "خلفية كاملة" },
      ]),
      mf("hero_image_size", "حجم الصورة", "select", [
        { value: "small", label: "صغير" },
        { value: "medium", label: "متوسط" },
        { value: "large", label: "كبير (افتراضي)" },
        { value: "full", label: "عرض كامل" },
      ]),
      mf("hero_image_radius", "زوايا الصورة (px)", "range", undefined, { min: 0, max: 60 }),
      mf("hero_bg_color", "لون خلفية البانر", "color"),
      { key: "hero_overlay_opacity", label: "شفافية الطبقة الداكنة", type: "range", group: "design", min: 0, max: 100 },
      { key: "hero_text_color", label: "لون النصوص", type: "color", group: "design" },
      { key: "hero_min_height", label: "الارتفاع الأدنى (vh)", type: "range", group: "design", min: 10, max: 100 },
      { key: "hero_layout", label: "تخطيط القسم", type: "select", group: "design",
        options: [{ value: "default", label: "نص + صورة" }, { value: "centered", label: "نص في المنتصف" }, { value: "fullwidth", label: "عرض كامل" }] },
      { key: "hero_wave_enabled", label: "موجة أسفل البانر", type: "toggle", group: "design" },
      { key: "hero_wave_style", label: "شكل الموجة", type: "select", group: "design",
        options: [
          { value: "soft", label: "ناعمة" },
          { value: "gentle", label: "هادئة" },
          { value: "deep", label: "عميقة" },
          { value: "simple", label: "بسيطة" },
        ] },
      { key: "hero_wave_color", label: "لون الموجة", type: "color", group: "design" },
      { key: "hero_wave_height", label: "ارتفاع الموجة (px)", type: "range", group: "design", min: 24, max: 120 },
      ...designFields("hero"),
    ],
  },
  {
    id: "categories", label: "التصنيفات", icon: Grid3X3, toggleKey: "categories",
    fields: [
      cf("categories_title", "العنوان (عربي)"),
      cf("categories_title_en", "Title (EN)"),
      cf("categories_subtitle", "الوصف (عربي)", "textarea"),
      cf("categories_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("categories_section_label", "تسمية القسم (عربي)"),
      cf("categories_section_label_en", "Section Label (EN)"),
      cf("categories_view_all", "زر عرض الكل (عربي)"),
      cf("categories_view_all_en", "View All (EN)"),
      cf("categories_card_cta", "زر البطاقة (عربي)"),
      cf("categories_card_cta_en", "Card CTA (EN)"),
      { key: "categories_columns", label: "عدد الأعمدة", type: "select", group: "design",
        options: [{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4 (افتراضي)" }, { value: "5", label: "5" }, { value: "6", label: "6" }] },
      { key: "categories_card_style", label: "نمط البطاقة", type: "select", group: "design",
        options: [{ value: "default", label: "افتراضي" }, { value: "minimal", label: "بسيط" }, { value: "bordered", label: "بإطار" }, { value: "shadow", label: "بظل" }] },
      ...designFields("categories"),
    ],
  },
  {
    id: "latest_products", label: "أحدث المنتجات", icon: ShoppingBag, toggleKey: "latest_products",
    fields: [
      cf("latest_products_title", "العنوان (عربي)"),
      cf("latest_products_title_en", "Title (EN)"),
      cf("latest_products_subtitle", "الوصف (عربي)", "textarea"),
      cf("latest_products_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("latest_products_view_all", "زر عرض الكل (عربي)"),
      cf("latest_products_view_all_en", "View All (EN)"),
      { key: "latest_products_count", label: "عدد المنتجات المعروضة", type: "range", group: "design", min: 2, max: 12 },
      { key: "latest_products_columns", label: "عدد الأعمدة", type: "select", group: "design",
        options: [{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4 (افتراضي)" }] },
      ...designFields("latest_products"),
    ],
  },
  {
    id: "partners", label: "الشركاء", icon: Handshake, toggleKey: "partners",
    fields: [
      cf("partners_title", "العنوان (عربي)"),
      cf("partners_title_en", "Title (EN)"),
      cf("partners_section_headline", "عنوان القسم (عربي)"),
      cf("partners_section_headline_en", "Headline (EN)"),
      cf("partners_section_body", "وصف القسم (عربي)", "textarea"),
      cf("partners_section_body_en", "Body (EN)", "textarea"),
      ...([1, 2, 3, 4, 5, 6].flatMap((i) => [
        mf(`partner_${i}_logo`, `شعار الشريك ${i}`),
        cf(`partner_${i}_name`, `اسم الشريك ${i}`),
        cf(`partner_${i}_link`, `رابط الشريك ${i}`),
      ])),
      ...designFields("partners"),
    ],
  },
  {
    id: "services", label: "الخدمات (خطوات)", icon: LayoutGrid, toggleKey: "services",
    fields: [
      cf("services_title", "العنوان (عربي)"),
      cf("services_title_en", "Title (EN)"),
      cf("services_subtitle", "الوصف (عربي)", "textarea"),
      cf("services_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("services_steps_json", "JSON خطوات الخدمات", "textarea"),
      ...designFields("services"),
    ],
  },
  {
    id: "personal_partners", label: "شركاء أفراد", icon: Users, toggleKey: "personal_partners",
    fields: [
      cf("personal_partners_title", "العنوان (عربي)"),
      cf("personal_partners_title_en", "Title (EN)"),
      cf("personal_partners_subtitle", "الوصف (عربي)", "textarea"),
      cf("personal_partners_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("personal_partners_grid_json", "JSON شركاء أفراد", "textarea"),
      ...designFields("personal_partners"),
    ],
  },
  {
    id: "corporate_partners", label: "شركاء مؤسسات", icon: Building2, toggleKey: "corporate_partners",
    fields: [
      cf("corporate_partners_title", "العنوان (عربي)"),
      cf("corporate_partners_title_en", "Title (EN)"),
      cf("corporate_partners_subtitle", "الوصف (عربي)", "textarea"),
      cf("corporate_partners_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("corporate_partners_grid_json", "JSON شركاء مؤسسات", "textarea"),
      ...designFields("corporate_partners"),
    ],
  },
  {
    id: "features", label: "المميزات", icon: Zap, toggleKey: "features",
    fields: [
      cf("features_title", "العنوان (عربي)"),
      cf("features_title_en", "Title (EN)"),
      cf("features_subtitle", "الوصف (عربي)", "textarea"),
      cf("features_subtitle_en", "Subtitle (EN)", "textarea"),
      mf("features_bg_image", "صورة خلفية القسم"),
      ...([1, 2, 3, 4, 5, 6].flatMap((i) => [
        cf(`feature_${i}_title`, `ميزة ${i} - العنوان (عربي)`),
        cf(`feature_${i}_title_en`, `Feature ${i} Title (EN)`),
        cf(`feature_${i}_desc`, `ميزة ${i} - الوصف (عربي)`, "textarea"),
        cf(`feature_${i}_desc_en`, `Feature ${i} Desc (EN)`, "textarea"),
        mf(`feature_${i}_icon`, `ميزة ${i} - أيقونة/صورة`),
        { key: `feature_${i}_color`, label: `ميزة ${i} - اللون`, type: "color" as const, group: "design" as const },
      ])),
      { key: "features_columns", label: "عدد الأعمدة", type: "select", group: "design",
        options: [{ value: "2", label: "2" }, { value: "3", label: "3 (افتراضي)" }, { value: "4", label: "4" }] },
      { key: "features_card_style", label: "نمط البطاقة", type: "select", group: "design",
        options: [{ value: "default", label: "افتراضي" }, { value: "icon-top", label: "أيقونة في الأعلى" }, { value: "icon-left", label: "أيقونة يسار" }, { value: "bordered", label: "بإطار" }] },
      ...designFields("features"),
    ],
  },
  {
    id: "courses", label: "الدورات", icon: GraduationCap, toggleKey: "courses",
    fields: [
      cf("courses_title", "العنوان (عربي)"),
      cf("courses_title_en", "Title (EN)"),
      cf("courses_subtitle", "الوصف (عربي)", "textarea"),
      cf("courses_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("courses_view_all", "زر عرض الكل (عربي)"),
      cf("courses_view_all_en", "View All (EN)"),
      cf("courses_empty_text", "نص عندما لا توجد دورات (عربي)"),
      cf("courses_empty_text_en", "Empty Text (EN)"),
      mf("courses_placeholder_image", "صورة افتراضية للدورة"),
      { key: "courses_count", label: "عدد الدورات المعروضة", type: "range", group: "design", min: 2, max: 12 },
      { key: "courses_columns", label: "عدد الأعمدة", type: "select", group: "design",
        options: [{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4 (افتراضي)" }] },
      { key: "courses_card_style", label: "نمط بطاقة الدورة", type: "select", group: "design",
        options: [{ value: "default", label: "افتراضي" }, { value: "compact", label: "مضغوط" }, { value: "featured", label: "مميز" }] },
      ...designFields("courses"),
    ],
  },
  {
    id: "instructors", label: "المدربون", icon: Users, toggleKey: "instructors",
    fields: [
      cf("instructors_title", "العنوان (عربي)"),
      cf("instructors_title_en", "Title (EN)"),
      cf("instructors_subtitle", "الوصف (عربي)", "textarea"),
      cf("instructors_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("instructors_view_all", "زر عرض الكل (عربي)"),
      cf("instructors_view_all_en", "View All (EN)"),
      mf("instructors_placeholder_image", "صورة افتراضية للمدرب"),
      { key: "instructors_count", label: "عدد المدربين المعروضين", type: "range", group: "design", min: 2, max: 12 },
      { key: "instructors_columns", label: "عدد الأعمدة", type: "select", group: "design",
        options: [{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4 (افتراضي)" }] },
      { key: "instructors_card_style", label: "نمط بطاقة المدرب", type: "select", group: "design",
        options: [{ value: "default", label: "افتراضي" }, { value: "circular", label: "دائري" }, { value: "bordered", label: "بإطار" }] },
      ...designFields("instructors"),
    ],
  },
  {
    id: "about", label: "من نحن", icon: Info, toggleKey: "about",
    fields: [
      cf("about_title", "العنوان (عربي)"),
      cf("about_title_en", "Title (EN)"),
      cf("about_page_hero_title", "عنوان القسم الرئيسي (عربي)"),
      cf("about_page_hero_title_en", "Main Section Title (EN)"),
      cf("about_description", "الوصف (عربي)", "textarea"),
      cf("about_description_en", "Description (EN)", "textarea"),
      cf("about_button_text", "نص الزر (عربي)"),
      cf("about_button_text_en", "Button Text (EN)"),
      cf("about_button_link", "رابط الزر"),
      cf("about_cta_highlight_ar", "نص بجانب الزر (عربي) — يظهر عند تفعيل الميزة"),
      cf("about_cta_highlight_en", "Text beside CTA (EN) — shown when feature enabled"),
      mf("about_image", "صورة القسم"),
      { key: "about_image_position", label: "موضع الصورة", type: "select", group: "design",
        options: [{ value: "right", label: "يمين" }, { value: "left", label: "يسار" }] },
      { key: "about_image_radius", label: "زوايا الصورة (px)", type: "range", group: "design", min: 0, max: 60 },
      { key: "about_layout", label: "تخطيط القسم", type: "select", group: "design",
        options: [{ value: "default", label: "نص + صورة" }, { value: "centered", label: "نص في المنتصف" }, { value: "fullwidth", label: "عرض كامل" }] },
      ...designFields("about"),
    ],
  },
  {
    id: "testimonials", label: "آراء العملاء", icon: Quote, toggleKey: "testimonials",
    fields: [
      cf("testimonials_title", "العنوان (عربي)"),
      cf("testimonials_title_en", "Title (EN)"),
      cf("testimonials_subtitle", "الوصف (عربي)", "textarea"),
      cf("testimonials_subtitle_en", "Subtitle (EN)", "textarea"),
      ...([1, 2, 3, 4].flatMap((i) => [
        cf(`testimonial_${i}_name`, `شهادة ${i} - الاسم`),
        cf(`testimonial_${i}_role`, `شهادة ${i} - المنصب`),
        cf(`testimonial_${i}_text`, `شهادة ${i} - النص`, "textarea"),
        mf(`testimonial_${i}_avatar`, `شهادة ${i} - صورة`),
        { key: `testimonial_${i}_rating`, label: `شهادة ${i} - التقييم`, type: "range" as const, group: "content" as const, min: 1, max: 5 },
      ])),
      { key: "testimonials_style", label: "نمط العرض", type: "select", group: "design",
        options: [{ value: "carousel", label: "شريط متحرك" }, { value: "grid", label: "شبكة" }, { value: "cards", label: "بطاقات" }] },
      ...designFields("testimonials"),
    ],
  },
  {
    id: "cta", label: "دعوة للعمل", icon: Megaphone, toggleKey: "cta",
    fields: [
      cf("cta_badge", "البادج (عربي)"),
      cf("cta_badge_en", "Badge (EN)"),
      cf("cta_title", "العنوان (عربي)"),
      cf("cta_title_en", "Title (EN)"),
      cf("cta_subtitle", "الوصف (عربي)", "textarea"),
      cf("cta_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("cta_button", "الزر الأول (عربي)"),
      cf("cta_button_en", "Button (EN)"),
      cf("cta_button_link", "رابط الزر الأول"),
      cf("cta_button_2", "الزر الثاني (عربي)"),
      cf("cta_button_2_en", "Second Button (EN)"),
      cf("cta_button_2_link", "رابط الزر الثاني"),
      cf("cta_whatsapp_number", "★ رقم واتساب للزر — يتطلب تفعيل ميزة CTA WhatsApp"),
      mf("cta_bg_image", "صورة خلفية القسم"),
      { key: "cta_overlay_color", label: "لون الطبقة فوق الخلفية", type: "color", group: "design" },
      { key: "cta_overlay_opacity", label: "شفافية الطبقة", type: "range", group: "design", min: 0, max: 100 },
      { key: "cta_text_color", label: "لون النص", type: "color", group: "design" },
      { key: "cta_layout", label: "تخطيط القسم", type: "select", group: "design",
        options: [{ value: "default", label: "افتراضي" }, { value: "centered", label: "في المنتصف" }, { value: "side-by-side", label: "جنباً لجنب" }] },
      ...designFields("cta"),
    ],
  },
  {
    id: "footer", label: "الفوتر", icon: Layout,
    fields: [
      mf("footer_logo", "شعار الفوتر"),
      cf("footer_description", "الوصف (عربي)", "textarea"),
      cf("footer_description_en", "Description (EN)", "textarea"),
      cf("footer_col2_title", "عنوان العمود الثاني (عربي)"),
      cf("footer_col2_title_en", "Column 2 Title (EN)"),
      cf("footer_col3_title", "عنوان العمود الثالث (عربي)"),
      cf("footer_col3_title_en", "Column 3 Title (EN)"),
      cf("newsletter_title", "عنوان النشرة (عربي)"),
      cf("newsletter_title_en", "Newsletter Title (EN)"),
      cf("newsletter_subtitle", "وصف النشرة (عربي)", "textarea"),
      cf("newsletter_subtitle_en", "Newsletter Subtitle (EN)", "textarea"),
      cf("copyright_text", "نص الحقوق (عربي)"),
      cf("copyright_text_en", "Copyright (EN)"),
      cf("footer_social_facebook", "رابط فيسبوك"),
      cf("footer_social_twitter", "رابط تويتر (X)"),
      cf("footer_social_instagram", "رابط إنستاجرام"),
      cf("footer_social_youtube", "رابط يوتيوب"),
      cf("footer_social_linkedin", "رابط لينكدإن"),
      cf("footer_social_tiktok", "رابط تيكتوك"),
      { key: "footer_columns", label: "عدد الأعمدة", type: "select", group: "design",
        options: [{ value: "3", label: "3" }, { value: "4", label: "4 (افتراضي)" }, { value: "5", label: "5" }] },
      ...designFields("footer"),
    ],
  },
]

/** Speakora uses a dedicated hardcoded homepage — these map to SpeakoraHomePage sections. */
const SPEAKORA_HOME_SECTIONS: SectionDef[] = [
  {
    id: "navbar", label: "شريط التنقل", icon: Layout,
    fields: [
      mf("site_logo", "شعار النافبار"),
      cf("navbar_tagline", "شعار (عربي)"),
      cf("navbar_tagline_en", "Tagline (EN)"),
    ],
  },
  {
    id: "speakora_hero", label: "بانر Speakora", icon: Megaphone,
    fields: [
      cf("hero_title", "العنوان (عربي)"),
      cf("hero_title_en", "Title (EN)"),
      cf("hero_subtitle", "الوصف (عربي)", "textarea"),
      cf("hero_subtitle_en", "Subtitle (EN)", "textarea"),
      mf("hero_image", "صورة الهيرو"),
      mf("speakora_cambridge_logo_url", "شعار كامبريدج"),
    ],
  },
  {
    id: "speakora_value_props", label: "شريط المميزات", icon: Zap,
    fields: [
      cf("speakora_value_props_json", "بيانات المميزات (JSON)", "textarea"),
    ],
  },
  {
    id: "speakora_courses", label: "الكورسات", icon: BookOpen,
    fields: [
      cf("courses_title", "عنوان القسم (عربي)"),
      cf("courses_title_en", "Section title (EN)"),
    ],
  },
  {
    id: "speakora_why", label: "لماذا Speakora", icon: Star,
    fields: [
      cf("speakora_why_title", "العنوان (عربي)"),
      cf("speakora_why_title_en", "Title (EN)"),
    ],
  },
  {
    id: "speakora_about", label: "عن المدرسة — تعرف على المزيد", icon: Info,
    fields: [
      cf("about_title", "العنوان (عربي)"),
      cf("about_title_en", "Title (EN)"),
      cf("speakora_about_subtitle_ar", "العنوان الفرعي (عربي)"),
      cf("speakora_about_subtitle_en", "Subtitle (EN)"),
      cf("about_description", "الوصف (عربي)", "textarea"),
      cf("about_description_en", "Description (EN)", "textarea"),
      cf("speakora_about_cta_ar", "نص زر «تعرف على المزيد» (عربي)"),
      cf("speakora_about_cta_en", "Learn more button (EN)"),
      cf("about_cta_highlight_ar", "★ نص بجانب الزر (عربي) — يتطلب تفعيل الميزة"),
      cf("about_cta_highlight_en", "★ Text beside button (EN) — requires feature"),
      mf("speakora_about_image_url", "صورة القسم"),
    ],
  },
  {
    id: "speakora_testimonials", label: "آراء الطلاب", icon: Quote,
    fields: [
      cf("testimonials_title", "العنوان (عربي)"),
      cf("testimonials_title_en", "Title (EN)"),
    ],
  },
  {
    id: "speakora_cta", label: "احجز الآن (CTA)", icon: Target,
    fields: [
      cf("cta_title", "العنوان (عربي)"),
      cf("cta_title_en", "Title (EN)"),
      cf("cta_subtitle", "الوصف (عربي)", "textarea"),
      cf("cta_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("cta_button", "نص الزر (عربي) — احجز الآن"),
      cf("cta_button_en", "Button (EN)"),
      cf("speakora_cta_trial_ar", "ملاحظة الحصة التجريبية (عربي)"),
      cf("speakora_cta_trial_en", "Trial note (EN)"),
      cf("cta_whatsapp_number", "★ رقم واتساب لزر «احجز الآن» — يتطلب تفعيل الميزة"),
      mf("speakora_cta_image_url", "صورة CTA"),
    ],
  },
  {
    id: "footer", label: "الفوتر", icon: Layout,
    fields: [
      cf("footer_description", "الوصف (عربي)", "textarea"),
      cf("copyright_text", "حقوق النشر (عربي)"),
      cf("copyright_text_en", "Copyright (EN)"),
    ],
  },
]

const SPEAKORA_DEFAULT_SECTION_ORDER = [
  "navbar",
  "speakora_hero",
  "speakora_value_props",
  "speakora_courses",
  "speakora_why",
  "speakora_about",
  "speakora_testimonials",
  "speakora_cta",
  "footer",
]

const ABOUT_SECTIONS: SectionDef[] = [
  {
    id: "about_hero", label: "بانر صفحة من نحن", icon: Layout,
    fields: [
      cf("about_page_badge", "البادج (عربي)"), cf("about_page_badge_en", "Badge (EN)"),
      cf("about_page_hero_title", "العنوان (عربي)"), cf("about_page_hero_title_en", "Title (EN)"),
      cf("about_page_hero_subtitle", "الوصف (عربي)", "textarea"), cf("about_page_hero_subtitle_en", "Subtitle (EN)", "textarea"),
      mf("about_page_hero_image", "صورة البانر"),
      ...designFields("about_hero"),
    ],
  },
  {
    id: "about_story", label: "قصتنا", icon: BookOpen,
    fields: [
      cf("about_story_title", "العنوان (عربي)"), cf("about_story_title_en", "Title (EN)"),
      cf("about_story_text", "النص (عربي)", "textarea"), cf("about_story_text_en", "Text (EN)", "textarea"),
      mf("about_story_image", "صورة القسم"),
      ...designFields("about_story"),
    ],
  },
  {
    id: "about_mission", label: "الرسالة والرؤية", icon: Target,
    fields: [
      cf("about_mission_title", "عنوان الرسالة (عربي)"), cf("about_mission_title_en", "Mission Title (EN)"),
      cf("about_mission_desc", "وصف الرسالة (عربي)", "textarea"), cf("about_mission_desc_en", "Mission Desc (EN)", "textarea"),
      mf("about_mission_image", "صورة الرسالة"),
      cf("about_vision_title", "عنوان الرؤية (عربي)"), cf("about_vision_title_en", "Vision Title (EN)"),
      cf("about_vision_desc", "وصف الرؤية (عربي)", "textarea"), cf("about_vision_desc_en", "Vision Desc (EN)", "textarea"),
      mf("about_vision_image", "صورة الرؤية"),
      ...designFields("about_mission"),
    ],
  },
  {
    id: "about_values", label: "القيم والأهداف", icon: Heart,
    fields: [
      cf("about_values_title", "عنوان القيم (عربي)"), cf("about_values_title_en", "Values Title (EN)"),
      cf("about_values_desc", "وصف القيم (عربي)", "textarea"), cf("about_values_desc_en", "Values Desc (EN)", "textarea"),
      cf("about_goals_title", "عنوان الأهداف (عربي)"), cf("about_goals_title_en", "Goals Title (EN)"),
      cf("about_goals_desc", "وصف الأهداف (عربي)", "textarea"), cf("about_goals_desc_en", "Goals Desc (EN)", "textarea"),
      ...designFields("about_values"),
    ],
  },
  {
    id: "about_why", label: "لماذا تختارنا", icon: Star,
    fields: [
      cf("about_why_title", "العنوان (عربي)"), cf("about_why_title_en", "Title (EN)"),
      cf("about_why_subtitle", "الوصف (عربي)", "textarea"), cf("about_why_subtitle_en", "Subtitle (EN)", "textarea"),
      mf("about_why_image", "صورة القسم"),
      ...designFields("about_why"),
    ],
  },
]

const CONTACT_SECTIONS: SectionDef[] = [
  {
    id: "contact_hero", label: "صفحة التواصل", icon: Phone,
    fields: [
      cf("contact_page_title", "العنوان (عربي)"), cf("contact_page_title_en", "Title (EN)"),
      cf("contact_page_subtitle", "الوصف (عربي)", "textarea"), cf("contact_page_subtitle_en", "Subtitle (EN)", "textarea"),
      cf("contact_title", "عنوان التواصل (عربي)"), cf("contact_title_en", "Contact Title (EN)"),
      cf("contact_subtitle", "وصف التواصل (عربي)", "textarea"), cf("contact_subtitle_en", "Contact Subtitle (EN)", "textarea"),
      mf("contact_bg_image", "صورة خلفية القسم"),
      cf("contact_address", "العنوان"),
      cf("contact_phone", "الهاتف"),
      cf("contact_email", "البريد الإلكتروني"),
      cf("contact_map_embed", "رابط خريطة جوجل (Embed URL)"),
      ...designFields("contact_hero"),
    ],
  },
]

const PAGE_TABS = [
  { id: "home", label: "الرئيسية", icon: Layout },
  { id: "about", label: "من نحن", icon: Info },
  { id: "contact", label: "تواصل معنا", icon: Phone },
]

function getSectionsForPage(page: string, isSpeakora?: boolean): SectionDef[] {
  if (page === "about") return ABOUT_SECTIONS
  if (page === "contact") return CONTACT_SECTIONS
  if (isSpeakora) return SPEAKORA_HOME_SECTIONS
  return HOME_SECTIONS
}

// ─── FIELD RENDERER ──────────────────────────────────────────────

function FieldRenderer({
  field, value, onChange,
}: {
  field: FieldDef
  value: string
  onChange: (val: string) => void
}) {
  const isRtl = !field.key.endsWith("_en")

  const safeParseImages = (raw: string): string[] => {
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x || "").trim())
      }
      return []
    } catch {
      return raw
        .split("\n")
        .map((s) => s.trim())
    }
  }

  const writeImages = (arr: string[]) => {
    onChange(JSON.stringify(arr.map((s) => String(s || "").trim())))
  }

  switch (field.type) {
    case "textarea":
      return (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400/20 resize-none transition-all"
          dir={isRtl ? "rtl" : "ltr"}
        />
      )
    case "image":
      return <ImageUploader value={value} onChange={onChange} />
    case "images": {
      const images = safeParseImages(value)
      return (
        <div className="space-y-2">
          <div className="text-[10px] text-gray-400">
            ارفع كذا صورة. هيظهروا في كاروسيل رأسي تلقائي (4 صور ظاهرين).
          </div>
          <div className="space-y-2">
            {images.map((url, idx) => (
              <div key={`${idx}-${url}`} className="rounded-xl border border-gray-200 bg-white p-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-gray-500">صورة #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => writeImages(images.filter((_, i) => i !== idx))}
                    className="p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-500 transition-colors"
                    title="حذف"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <ImageUploader
                  value={url}
                  onChange={(newUrl) => {
                    const next = [...images]
                    next[idx] = newUrl
                    writeImages(next)
                  }}
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => writeImages([...images, ""])}
            className="w-full rounded-xl border border-dashed border-gray-200 bg-gray-50 px-3 py-2 text-[11px] font-bold text-gray-500 hover:border-violet-300 hover:text-violet-700 hover:bg-violet-50/40 transition-all"
          >
            + إضافة صورة
          </button>
        </div>
      )
    }
    case "color":
      return (
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={value || "#ffffff"}
            onChange={(e) => onChange(e.target.value)}
            className="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer p-0.5 shrink-0"
          />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 rounded-lg border border-gray-200 px-2 py-1.5 text-[11px] outline-none focus:border-violet-400"
            placeholder="#ffffff"
            dir="ltr"
          />
          {value && (
            <button onClick={() => onChange("")} className="p-1 text-gray-300 hover:text-red-500 transition-colors">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )
    case "select":
      return (
        <div className="flex flex-wrap gap-1">
          {field.options?.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onChange(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-medium border transition-all ${
                value === opt.value
                  ? "border-violet-400 bg-violet-50 text-violet-700"
                  : "border-gray-200 text-gray-500 hover:border-gray-300"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )
    case "range":
      return (
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={field.min ?? 0}
            max={field.max ?? 100}
            value={value || "0"}
            onChange={(e) => onChange(e.target.value)}
            dir="ltr"
            className="flex-1 h-1.5 accent-violet-600"
          />
          <span className="text-[10px] text-gray-500 min-w-[32px] text-center font-mono">{value || "0"}</span>
          {value && (
            <button onClick={() => onChange("")} className="p-0.5 text-gray-300 hover:text-red-500 transition-colors">
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      )
    case "toggle":
      return (
        <button
          onClick={() => onChange(value === "true" ? "false" : "true")}
          className={`relative w-10 h-5 rounded-full transition-colors ${value === "true" ? "bg-violet-500" : "bg-gray-200"}`}
        >
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${value === "true" ? "right-0.5" : "left-0.5"}`} />
        </button>
      )
    default:
      return (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400/20 transition-all"
          dir={isRtl ? "rtl" : "ltr"}
          placeholder={field.placeholder}
        />
      )
  }
}

// ─── ADD ELEMENT DIALOG ──────────────────────────────────────────

function AddElementDialog({
  sectionId, onAdd, onClose,
}: {
  sectionId: string
  onAdd: (el: CustomElement) => void
  onClose: () => void
}) {
  const [tab, setTab] = useState<"button" | "image">("button")
  const [textAr, setTextAr] = useState("")
  const [textEn, setTextEn] = useState("")
  const [link, setLink] = useState("")
  const [style, setStyle] = useState<"primary" | "secondary" | "outline">("primary")
  const [src, setSrc] = useState("")
  const [alt, setAlt] = useState("")

  const handleAdd = () => {
    const el: CustomElement = {
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: tab,
      section: sectionId,
    }
    if (tab === "button") { el.text_ar = textAr; el.text_en = textEn; el.link = link; el.style = style }
    else { el.src = src; el.alt = alt }
    onAdd(el)
    onClose()
  }

  return (
    <div className="border border-violet-200 rounded-xl bg-violet-50/50 p-3 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-violet-700">إضافة عنصر جديد</span>
        <button onClick={onClose} className="p-1 rounded hover:bg-violet-100"><X className="w-3 h-3 text-violet-500" /></button>
      </div>
      <div className="flex gap-1 bg-violet-100 rounded-lg p-0.5">
        {(["button", "image"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[11px] font-medium transition-all ${
              tab === t ? "bg-white text-violet-700 shadow-sm" : "text-violet-500"
            }`}
          >
            {t === "button" ? <><SquarePlus className="w-3 h-3" />زر</> : <><ImageIcon className="w-3 h-3" />صورة</>}
          </button>
        ))}
      </div>
      {tab === "button" ? (
        <div className="space-y-2">
          <input value={textAr} onChange={(e) => setTextAr(e.target.value)} placeholder="نص الزر (عربي)" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-violet-400" dir="rtl" />
          <input value={textEn} onChange={(e) => setTextEn(e.target.value)} placeholder="Button Text (EN)" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-violet-400" dir="ltr" />
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="الرابط (URL)" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-violet-400" dir="ltr" />
          <div className="flex gap-1.5">
            {(["primary", "secondary", "outline"] as const).map((s) => (
              <button key={s} onClick={() => setStyle(s)} className={`flex-1 py-1.5 rounded-lg text-[10px] font-medium border transition-all ${style === s ? "border-violet-400 bg-violet-100 text-violet-700" : "border-gray-200 text-gray-500"}`}>
                {s === "primary" ? "أساسي" : s === "secondary" ? "ثانوي" : "مخطط"}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <ImageUploader value={src} onChange={setSrc} />
          <input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="وصف الصورة" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-violet-400" dir="rtl" />
        </div>
      )}
      <button
        onClick={handleAdd}
        disabled={tab === "button" ? !textAr && !textEn : !src}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
      >
        <Plus className="w-3 h-3" />إضافة
      </button>
    </div>
  )
}

// ─── EDIT PANEL ──────────────────────────────────────────────────

const PANEL_TABS = [
  { id: "content", label: "محتوى", icon: Type },
  { id: "media", label: "وسائط", icon: ImageIcon },
  { id: "design", label: "تصميم", icon: Paintbrush },
] as const

type PanelTab = typeof PANEL_TABS[number]["id"]

function EditPanel({
  section, sc, theme, customElements, logo,
  onContentChange, onThemeChange, onAddElement, onRemoveElement, onClose,
}: {
  section: SectionDef
  sc: Record<string, string>
  theme: Record<string, string>
  customElements: CustomElement[]
  logo?: string
  onContentChange: (key: string, value: string) => void
  onThemeChange: (key: string, value: string) => void
  onAddElement: (el: CustomElement) => void
  onRemoveElement: (id: string) => void
  onClose: () => void
}) {
  const contentFields = section.fields.filter((f) => f.group === "content")
  const mediaFields = section.fields.filter((f) => f.group === "media")
  const designFieldsList = section.fields.filter((f) => f.group === "design")

  const availableTabs = PANEL_TABS.filter((t) => {
    if (t.id === "content") return contentFields.length > 0
    if (t.id === "media") return mediaFields.length > 0
    if (t.id === "design") return designFieldsList.length > 0
    return true
  })

  const [activeTab, setActiveTab] = useState<PanelTab>(availableTabs[0]?.id || "content")
  const [showTheme, setShowTheme] = useState(false)
  const [showAddElement, setShowAddElement] = useState(false)
  const sectionElements = customElements.filter((e) => e.section === section.id)

  const currentFields =
    activeTab === "content" ? contentFields
      : activeTab === "media" ? mediaFields
        : designFieldsList

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/50 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-violet-100 flex items-center justify-center">
            <section.icon className="w-3.5 h-3.5 text-violet-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">{section.label}</h3>
            <p className="text-[10px] text-gray-400">تعديل القسم</p>
          </div>
        </div>
        <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors">
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {/* Tabs */}
      {availableTabs.length > 1 && (
        <div className="flex items-center gap-0.5 px-3 py-2 border-b border-gray-100 bg-gray-50/30">
          {availableTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-medium transition-all ${
                activeTab === t.id
                  ? "bg-white text-violet-700 shadow-sm border border-violet-200"
                  : "text-gray-500 hover:text-gray-700 hover:bg-white/50"
              }`}
            >
              <t.icon className="w-3 h-3" />{t.label}
            </button>
          ))}
        </div>
      )}

      {/* Fields */}
      <div className="flex-1 overflow-y-auto">
        {currentFields.length > 0 && (
          <div className="p-4 space-y-3">
            {currentFields.map((field) => (
              <div key={field.key}>
                <label className="block text-[11px] font-medium text-gray-500 mb-1.5">{field.label}</label>
                <FieldRenderer field={field} value={field.key === "site_logo" ? (logo || "") : (sc[field.key] || "")} onChange={(v) => onContentChange(field.key, v)} />
              </div>
            ))}
          </div>
        )}

        {currentFields.length === 0 && activeTab === "content" && (
          <div className="p-6 text-center">
            <Layers className="w-8 h-8 text-gray-200 mx-auto mb-2" />
            <p className="text-xs text-gray-400">هذا القسم يعرض بيانات ديناميكية</p>
            <p className="text-[10px] text-gray-300 mt-1">يمكنك إخفاءه أو تعديل تصميمه</p>
          </div>
        )}

        {/* Custom Elements */}
        <div className="border-t border-gray-100">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
                <PlusCircle className="w-3 h-3" />عناصر إضافية
              </div>
              <button
                onClick={() => setShowAddElement(!showAddElement)}
                className="flex items-center gap-1 text-[10px] font-bold text-violet-600 hover:text-violet-700 transition-colors"
              >
                <Plus className="w-3 h-3" />{showAddElement ? "إلغاء" : "إضافة"}
              </button>
            </div>
            {showAddElement && (
              <AddElementDialog sectionId={section.id} onAdd={(el) => { onAddElement(el); setShowAddElement(false) }} onClose={() => setShowAddElement(false)} />
            )}
            {sectionElements.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {sectionElements.map((el) => (
                  <div key={el.id} className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-gray-50 border border-gray-100">
                    <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${el.type === "button" ? "bg-violet-100" : "bg-blue-100"}`}>
                      {el.type === "button" ? <SquarePlus className="w-3 h-3 text-violet-600" /> : <ImageIcon className="w-3 h-3 text-blue-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-medium text-gray-700 truncate">{el.type === "button" ? (el.text_ar || el.text_en || "زر") : (el.alt || "صورة")}</p>
                    </div>
                    <button onClick={() => onRemoveElement(el.id)} className="p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-500 transition-colors shrink-0">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Global Theme Colors */}
        <div className="border-t border-gray-100">
          <button
            onClick={() => setShowTheme(!showTheme)}
            className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2"><Palette className="w-3 h-3" />ألوان الموقع العامة</div>
            <ChevronDown className={`w-3 h-3 transition-transform ${showTheme ? "rotate-180" : ""}`} />
          </button>
          {showTheme && (
            <div className="px-4 pb-4 space-y-3">
              {[
                { key: "primary_color", label: "اللون الأساسي" },
                { key: "header_bg", label: "خلفية الهيدر" },
                { key: "header_text", label: "نص الهيدر" },
                { key: "footer_bg", label: "خلفية الفوتر" },
                { key: "footer_text", label: "نص الفوتر" },
                { key: "body_bg", label: "خلفية الموقع" },
                { key: "button_bg", label: "خلفية الأزرار" },
                { key: "button_text", label: "نص الأزرار" },
              ].map((c) => (
                <div key={c.key} className="flex items-center gap-2">
                  <input type="color" value={theme[c.key] || "#EB2D3C"} onChange={(e) => onThemeChange(c.key, e.target.value)} className="w-7 h-7 rounded-lg border border-gray-200 cursor-pointer p-0.5" />
                  <input type="text" value={theme[c.key] || ""} onChange={(e) => onThemeChange(c.key, e.target.value)} className="flex-1 rounded-lg border border-gray-200 px-2 py-1.5 text-[10px] outline-none focus:border-violet-400" dir="ltr" />
                  <span className="text-[10px] text-gray-400 min-w-[60px]">{c.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── MAIN EDITOR ─────────────────────────────────────────────────

export default function LiveEditorPage() {
  const params = useParams()
  const router = useRouter()
  const tenantId = params.id as string

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [tenant, setTenant] = useState<any>(null)
  const [siteContent, setSiteContent] = useState<Record<string, string>>({})
  const [sectionConfig, setSectionConfig] = useState<Record<string, boolean>>({})
  const [theme, setTheme] = useState<Record<string, string>>({})
  const [enabledFeatures, setEnabledFeatures] = useState<Record<string, boolean>>({})
  const [pageConfig, setPageConfig] = useState<Record<string, boolean>>({})
  const [logo, setLogo] = useState("")
  const [activePage, setActivePage] = useState("home")
  const [selectedSection, setSelectedSection] = useState<string | null>(null)
  const [sectionOrder, setSectionOrder] = useState<string[]>([])
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop")
  const [msg, setMsg] = useState("")
  const [hasChanges, setHasChanges] = useState(false)
  const [fullPreview, setFullPreview] = useState(false)
  const [customElements, setCustomElements] = useState<CustomElement[]>([])
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const configSentRef = useRef(false)

  const buildSiteContentPayload = useCallback(() => ({
    ...siteContent,
    section_order_json: JSON.stringify(sectionOrder),
    custom_elements_json: JSON.stringify(customElements),
  }), [siteContent, sectionOrder, customElements])

  const sendToPreview = useCallback(
    (type: string, extra: Record<string, any> = {}) => {
      iframeRef.current?.contentWindow?.postMessage(
        {
          type,
          siteContent: buildSiteContentPayload(),
          theme,
          sectionConfig,
          customElements,
          logo,
          enabled_features: enabledFeatures,
          pageConfig,
          business_name: tenant?.name || "",
          tenant_subdomain: tenant?.subdomain || "",
          ...extra,
        },
        "*"
      )
    },
    [buildSiteContentPayload, theme, sectionConfig, customElements, logo, enabledFeatures, pageConfig, tenant?.name, tenant?.subdomain]
  )

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      const data = e.data
      if (!data || typeof data.type !== "string") return
      if (data.type === "PREVIEW_READY") {
        sendToPreview("EDITOR_INIT")
        configSentRef.current = true
      }
      if (data.type === "SECTION_CLICKED") {
        setSelectedSection(data.sectionId)
        setActivePage("home")
      }
    }
    window.addEventListener("message", handler)
    return () => window.removeEventListener("message", handler)
  }, [sendToPreview])

  useEffect(() => {
    if (!configSentRef.current) return
    const timer = setTimeout(() => sendToPreview("EDITOR_CONFIG_UPDATE"), 120)
    return () => clearTimeout(timer)
  }, [sendToPreview, siteContent, theme, sectionConfig, customElements, logo, enabledFeatures, pageConfig])

  useEffect(() => {
    if (configSentRef.current) {
      sendToPreview("EDITOR_SELECT_SECTION", { sectionId: selectedSection })
    }
  }, [selectedSection, sendToPreview])

  useEffect(() => {
    if (configSentRef.current) {
      sendToPreview("EDITOR_SET_INTERACTIVE", { interactive: fullPreview })
    }
  }, [fullPreview, sendToPreview])

  const fetchTenant = useCallback(async () => {
    setLoading(true)
    const res = await api.getSuperAdminTenant(tenantId)
    if (res.success && res.data) {
      const d = res.data as any
      setTenant(d)
      setSiteContent({ ...(d.siteContent || {}) })
      setSectionConfig(d.sectionConfig || {})
      setTheme(d.theme || {})
      setEnabledFeatures(d.features || {})
      setPageConfig(d.pageConfig || {})
      setLogo(d.logo_url || d.logo || "")
      const speakora = isSpeakoraTenantRecord(d)
      const savedOrder = d.siteContent?.section_order_json
      if (savedOrder) {
        try {
          const parsed = JSON.parse(savedOrder)
          const hasSpeakoraIds = Array.isArray(parsed) && parsed.some((id: string) => String(id).startsWith("speakora_"))
          if (speakora && !hasSpeakoraIds) {
            setSectionOrder(SPEAKORA_DEFAULT_SECTION_ORDER)
          } else if (Array.isArray(parsed)) {
            setSectionOrder(parsed)
          } else {
            setSectionOrder(speakora ? SPEAKORA_DEFAULT_SECTION_ORDER : HOME_SECTIONS.map((s) => s.id))
          }
        } catch {
          setSectionOrder(speakora ? SPEAKORA_DEFAULT_SECTION_ORDER : HOME_SECTIONS.map((s) => s.id))
        }
      } else {
        setSectionOrder(speakora ? SPEAKORA_DEFAULT_SECTION_ORDER : HOME_SECTIONS.map((s) => s.id))
      }
      const savedElements = d.siteContent?.custom_elements_json
      if (savedElements) {
        try { setCustomElements(JSON.parse(savedElements)) } catch { setCustomElements([]) }
      }
    }
    setLoading(false)
  }, [tenantId])

  useEffect(() => { fetchTenant() }, [fetchTenant])

  const updateContent = (key: string, value: string) => {
    if (key === "site_logo") {
      setLogo(value)
      setSiteContent((prev) => ({ ...prev, navbar_logo_url: value }))
    } else if (key === "footer_logo" || key === "footer_logo_url") {
      setSiteContent((prev) => ({ ...prev, [key]: value, footer_logo: value, footer_logo_url: value }))
    } else {
      setSiteContent((prev) => ({ ...prev, [key]: value }))
    }
    setHasChanges(true)
  }
  const updateTheme = (key: string, value: string) => {
    setTheme((prev) => ({ ...prev, [key]: value }))
    setHasChanges(true)
  }
  const toggleSection = (key: string) => {
    setSectionConfig((prev) => ({ ...prev, [key]: prev[key] === false ? true : false }))
    setHasChanges(true)
  }
  const moveSection = (id: string, direction: "up" | "down") => {
    setSectionOrder((prev) => {
      const idx = prev.indexOf(id)
      if (idx < 0) return prev
      const newIdx = direction === "up" ? idx - 1 : idx + 1
      if (newIdx < 0 || newIdx >= prev.length) return prev
      const arr = [...prev]
      ;[arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]]
      return arr
    })
    setHasChanges(true)
  }
  const addCustomElement = (el: CustomElement) => {
    setCustomElements((prev) => [...prev, el])
    setHasChanges(true)
  }
  const removeCustomElement = (id: string) => {
    setCustomElements((prev) => prev.filter((e) => e.id !== id))
    setHasChanges(true)
  }

  const saveAll = async () => {
    setSaving(true)
    setMsg("")
    const res = await api.updateTenant(tenantId, { theme, sectionConfig, siteContent: buildSiteContentPayload(), logo })
    if (res.success) {
      setMsg("تم الحفظ بنجاح!")
      setHasChanges(false)
      setTimeout(() => setMsg(""), 3000)
    } else {
      setMsg("خطأ في الحفظ")
    }
    setSaving(false)
  }

  const isSpeakora = isSpeakoraTenantRecord(tenant)
  const sections = getSectionsForPage(activePage, isSpeakora)
  const orderedSections =
    activePage === "home"
      ? sectionOrder.map((id) => sections.find((s) => s.id === id)).filter(Boolean) as SectionDef[]
      : sections

  const selectedDef = sections.find((s) => s.id === selectedSection)
  const iframeWidth = device === "mobile" ? "max-w-[390px]" : device === "tablet" ? "max-w-[768px]" : "max-w-full"

  if (loading) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-6 h-6 text-violet-600 animate-spin" />
          <span className="text-sm text-gray-400">جاري تحميل المحرر...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#f0f2f5]" dir="rtl">
      {/* ─── HEADER ─── */}
      <header className="flex items-center justify-between px-4 h-12 bg-white border-b border-gray-200 shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push(`/super-admin/tenants/${tenantId}/manage`)} className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4" /><span className="hidden sm:inline">رجوع</span>
          </button>
          <div className="h-5 w-px bg-gray-200" />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-violet-100 flex items-center justify-center"><Pencil className="w-3 h-3 text-violet-600" /></div>
            <span className="text-sm font-bold text-gray-900">المحرر المرئي</span>
            {tenant?.name && <span className="text-xs text-gray-400 hidden sm:inline">— {tenant.name}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center bg-gray-100 rounded-lg p-0.5">
            {PAGE_TABS.map((p) => (
              <button key={p.id} onClick={() => { setActivePage(p.id); setSelectedSection(null) }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-medium transition-all ${activePage === p.id ? "bg-white text-violet-700 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                <p.icon className="w-3 h-3" />{p.label}
              </button>
            ))}
          </div>
          <div className="h-5 w-px bg-gray-200 hidden md:block" />
          <div className="hidden sm:flex items-center bg-gray-100 rounded-lg p-0.5">
            {([["desktop", Monitor], ["tablet", Tablet], ["mobile", Smartphone]] as const).map(([d, Icon]) => (
              <button key={d} onClick={() => setDevice(d as any)}
                className={`p-1.5 rounded-md transition-all ${device === d ? "bg-white text-violet-700 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}>
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          <div className="h-5 w-px bg-gray-200" />
          <button onClick={() => setFullPreview(!fullPreview)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all ${fullPreview ? "bg-violet-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
            {fullPreview ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {fullPreview ? "خروج" : "معاينة"}
          </button>
          <div className="h-5 w-px bg-gray-200" />
          {msg && <span className={`text-xs font-medium ${msg.includes("خطأ") ? "text-red-600" : "text-emerald-600"}`}>{msg}</span>}
          <Button onClick={saveAll} disabled={saving || !hasChanges} size="sm"
            className={`rounded-lg gap-1.5 text-xs h-8 ${hasChanges ? "bg-violet-600 hover:bg-violet-700 text-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"}`}>
            {saving ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
            {saving ? "جاري..." : hasChanges ? "حفظ" : "محفوظ"}
          </Button>
        </div>
      </header>

      {/* ─── BODY ─── */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT: Section list */}
        {!fullPreview && (
          <aside className="w-[240px] bg-white border-l border-gray-200 flex flex-col shrink-0 overflow-hidden">
            <div className="px-3 py-2.5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-violet-600" />
                <span className="text-xs font-bold text-gray-700">الأقسام</span>
              </div>
              <span className="text-[10px] text-gray-400">{orderedSections.length} قسم</span>
            </div>
            <div className="flex-1 overflow-y-auto py-1.5">
              {orderedSections.map((section, idx) => {
                const isHidden = section.toggleKey ? sectionConfig[section.toggleKey] === false : false
                const isSelected = selectedSection === section.id
                return (
                  <div key={section.id} className={`mx-1.5 mb-0.5 rounded-lg transition-all ${isSelected ? "bg-violet-50 border border-violet-200" : "border border-transparent hover:bg-gray-50"} ${isHidden ? "opacity-40" : ""}`}>
                    <div className="flex items-center gap-1.5 px-2 py-2">
                      {activePage === "home" && (
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button onClick={() => moveSection(section.id, "up")} disabled={idx === 0} className="p-0.5 rounded hover:bg-gray-200 disabled:opacity-20 transition-colors"><ChevronUp className="w-3 h-3 text-gray-400" /></button>
                          <button onClick={() => moveSection(section.id, "down")} disabled={idx === orderedSections.length - 1} className="p-0.5 rounded hover:bg-gray-200 disabled:opacity-20 transition-colors"><ChevronDown className="w-3 h-3 text-gray-400" /></button>
                        </div>
                      )}
                      <button onClick={() => setSelectedSection(isSelected ? null : section.id)} className="flex-1 flex items-center gap-2 min-w-0 text-right">
                        <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${isSelected ? "bg-violet-600" : "bg-gray-100"}`}>
                          <section.icon className={`w-3 h-3 ${isSelected ? "text-white" : "text-gray-500"}`} />
                        </div>
                        <span className={`text-[11px] font-medium truncate ${isSelected ? "text-violet-700" : "text-gray-700"}`}>{section.label}</span>
                      </button>
                      {section.toggleKey && (
                        <button onClick={() => toggleSection(section.toggleKey!)}
                          className={`p-1 rounded-md transition-colors shrink-0 ${isHidden ? "text-gray-300 hover:text-gray-500 hover:bg-gray-100" : "text-emerald-500 hover:bg-emerald-50"}`}
                          title={isHidden ? "إظهار القسم" : "إخفاء القسم"}>
                          {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              {activePage === "home" && (
                <div className="mx-1.5 mt-2 pt-2 border-t border-gray-100">
                  {HOME_SECTIONS
                    .filter((s) => s.toggleKey && sectionConfig[s.toggleKey] === false && !sectionOrder.includes(s.id))
                    .map((section) => (
                      <button key={section.id}
                        onClick={() => {
                          setSectionConfig((prev) => ({ ...prev, [section.toggleKey!]: true }))
                          if (!sectionOrder.includes(section.id)) setSectionOrder((prev) => [...prev, section.id])
                          setHasChanges(true)
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1.5 text-[11px] text-gray-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors">
                        <Plus className="w-3 h-3" />إضافة: {section.label}
                      </button>
                    ))}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* CENTER: Real Preview */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#e8eaed]">
          {activePage === "home" ? (
            <div className={`flex-1 overflow-hidden ${fullPreview ? "" : "p-3"}`}>
              <div className={`h-full mx-auto transition-all duration-300 ${fullPreview ? "max-w-full" : iframeWidth}`}>
                <div className={`h-full bg-white ${fullPreview ? "" : "rounded-xl shadow-lg border border-gray-200/80"} overflow-hidden`}>
                  <iframe ref={iframeRef} src={`/editor-preview/${tenantId}`} className="w-full h-full border-0" title="معاينة الموقع" />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-2xl mx-auto">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 p-8">
                  <div className="text-center mb-6">
                    <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center mx-auto mb-3">
                      {activePage === "about" ? <Info className="w-6 h-6 text-violet-600" /> : <Phone className="w-6 h-6 text-violet-600" />}
                    </div>
                    <h2 className="text-lg font-bold text-gray-900">{activePage === "about" ? "تعديل صفحة من نحن" : "تعديل صفحة التواصل"}</h2>
                    <p className="text-xs text-gray-400 mt-1">اختر قسماً للتعديل</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {sections.map((s) => (
                      <button key={s.id} onClick={() => setSelectedSection(s.id)}
                        className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${selectedSection === s.id ? "border-violet-400 bg-violet-50" : "border-gray-100 hover:border-violet-200"}`}>
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${selectedSection === s.id ? "bg-violet-600" : "bg-gray-100"}`}>
                          <s.icon className={`w-4 h-4 ${selectedSection === s.id ? "text-white" : "text-gray-500"}`} />
                        </div>
                        <span className="text-sm font-medium text-gray-700">{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Edit Panel */}
        {selectedDef && !fullPreview && (
          <aside className="w-[330px] border-r border-gray-200 shrink-0 overflow-hidden">
            <EditPanel
              section={selectedDef}
              sc={siteContent}
              theme={theme}
              customElements={customElements}
              logo={logo}
              onContentChange={updateContent}
              onThemeChange={updateTheme}
              onAddElement={addCustomElement}
              onRemoveElement={removeCustomElement}
              onClose={() => setSelectedSection(null)}
            />
          </aside>
        )}
      </div>

      {/* Floating indicators */}
      {hasChanges && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-2 z-10">
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          لديك تغييرات غير محفوظة
          <button onClick={saveAll} disabled={saving} className="bg-violet-600 hover:bg-violet-500 px-3 py-1 rounded-full text-[10px] font-bold transition-colors mr-1">
            {saving ? "جاري..." : "حفظ الآن"}
          </button>
        </div>
      )}
      {fullPreview && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-black/80 text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-2 z-10 backdrop-blur-sm">
          <MousePointer className="w-3 h-3" />وضع المعاينة الكاملة
          <button onClick={() => setFullPreview(false)} className="bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full text-[10px] font-bold transition-colors mr-1">خروج</button>
        </div>
      )}
    </div>
  )
}
