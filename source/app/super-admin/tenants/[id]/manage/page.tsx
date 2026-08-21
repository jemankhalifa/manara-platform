"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft, Save, Sparkles, Plus, X, Check, BookOpen, Settings,
  Layout, FileText, Users, Palette, Share2, Phone, Globe, Image, Moon,
  RefreshCw, Trash2, Eye, EyeOff, Pencil, Link2, Shield, CheckCircle2,
  AlertCircle, Copy, ExternalLink, Loader2, FolderPlus, ChevronDown, ChevronUp, CreditCard, Upload,
} from "lucide-react"
import { BrandAssetField } from "@/components/super-admin/brand-asset-field"
import { TenantHandoffDownloadButton } from "@/components/super-admin/tenant-handoff-download-button"
import { api } from "@/lib/api"
import { sanitizeApiKey } from "@/lib/sanitize-api-key"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { requestTenantThemeRefresh } from "@/lib/platform-config"
import { generateDarkThemeFromLight } from "@/lib/theme-mode"
import type { TenantFullTheme, TenantThemeModeSettings } from "@/lib/tenant-theme"
import { formatTenantPublicLabel, getTenantPublicUrl } from "@/lib/tenant-public-url"

const SECTION_LABELS: Record<string, string> = {
  hero: "البانر الرئيسي", categories: "التصنيفات", latest_products: "أحدث المنتجات",
  partners: "الشركاء", services: "الخدمات (خطوات)", student_projects: "مشاريع الطلاب (عرض)", personal_partners: "شركاء أفراد",
  corporate_partners: "شركاء مؤسسات", features: "المميزات", masterclasses: "ماستر كلاس",
  faq_home: "الأسئلة الشائعة (FAQ)",
  courses: "الدورات",
  why_embryobloom: "سكشن لماذا EmbryoBloom",
  dr_sera_learning_experience: "سكشن Dr. Sera AI",
  embryobloom_support: "سكشن الدعم والاستشارة",
  instructors: "المدربون", about: "من نحن", cta: "دعوة للعمل",
  testimonials: "قالوا عنا (They Said About Us)",
}

const PAGE_LABELS: Record<string, string> = {
  home: "الرئيسية", courses: "الدورات", store: "المتجر",
  about: "من نحن", contact: "تواصل معنا", community: "المجتمع", instructors: "المدربون",
  blog: "المدونة", recommendations: "التوصيات", plans: "الاشتراكات",
  events: "الفعاليات والورش",
}

const DEFAULT_FEATURES_MANAGE: Record<string, boolean> = {
  courses: true,
  store: true,
  community: true,
  instructors: true,
  exams: true,
  certificates: true,
  assignments: true,
  live_sessions: true,
  teams_integration: false,
  messages: true,
  subscriptions: false,
  blog: true,
  recommendations: true,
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
  manual_payment_methods: false,
  access_codes: false,
}

const COURSE_CONTROL_KEYS = [
  "course_age",
  "course_level",
  "course_details",
  "course_learning_outcomes",
  "course_duration",
  "demo_class_booking",
] as const

const COURSE_CONTROL_LABELS: Record<string, string> = {
  course_age: "عمر الطالب (نطاق + تسمية)",
  course_level: "مستوى الدورة",
  course_details: "تفاصيل الدورة (قسم منفصل)",
  course_learning_outcomes: "مخرجات التعلم",
  course_duration: "مدة الدورة",
  demo_class_booking: "حجز الحصة التجريبية",
}

const FEATURE_LABELS: Record<string, string> = {
  courses: "الدورات",
  store: "المتجر",
  community: "المجتمع",
  instructors: "المدربون",
  exams: "الامتحانات",
  certificates: "الشهادات",
  assignments: "الواجبات",
  live_sessions: "البث المباشر",
  teams_integration: "تكامل Microsoft Teams (حصص مباشرة)",
  messages: "الرسائل",
  subscriptions: "الاشتراكات",
  blog: "المدونة",
  recommendations: "التوصيات",
  scorm: "SCORM (رفع دورات SCORM)",
  interactive_lessons: "دروس تفاعلية (تدفق، بطاقات، صورة تفاعلية)",
  lesson_attached_quiz: "اختبار داخل الدرس (فيديو / PDF / نص / مباشر / SCORM)",
  brochure: "البروشور (تحميل، طلبات، روابط الدورات)",
  theme_toggle: "تبديل الوضع الفاتح / الداكن (للزوار)",
  course_discussions: "مناقشة الدورة (أسئلة الطلاب وردود الإدارة)",
  course_instructor_profile:
    "ملف المدرب في صفحة الدورة (صورة، نبذة، دورات أخرى، بريد وواتساب)",
  course_completion_exam_request:
    "طلب إتمام الدورة والامتحان (زر بريد للطالب عند 100% — للمتابعة من إدارة المنصة)",
  hero_upward_slider: "صور السلايدر الصاعد في الهيرو (Hero Upward Slider Images)",
  about_cta_highlight: "نص بجانب زر «تعرف على المزيد» في قسم من نحن (About CTA highlight)",
  cta_whatsapp_link: "ربط زر CTA (احجز الآن) بواتساب — CTA WhatsApp link",
  contact_map: "خريطة الموقع في صفحة التواصل (يحددها مدير المنصة)",
  events_workshops: "الفعاليات والورش (قوائم، تسجيل، عد تنازلي)",
  contact_inquiry_forms: "نماذج الاستفسار في صفحة التواصل (منشئ النماذج)",
  gamification: "التلعيب (شارات، لوحة المتصدرين، تحديات، مكافآت، إنجازات)",
  student_portfolio: "معرض مشاريع الطلاب (برمجة)",
  recorded_sessions: "مكتبة الجلسات المسجلة",
  ai_chat: "مساعد الذكاء الاصطناعي في لوحة الطالب",
  manual_payment_methods: "الدفع اليدوي (InstaPay، فودافون كاش، تحويل بنكي)",
  access_codes: "تسجيل الدخول برمز وصول (بدون كلمة مرور)",
  schedule: "جدول الحصص للطلاب",
  parent_dashboard: "لوحة ولي الأمر (تفعيل البوابة)",
  parent_progress: "ولي الأمر — تتبع التقدم",
  parent_attendance: "ولي الأمر — تقارير الحضور",
  parent_grades: "ولي الأمر — الدرجات والتقييم",
  parent_certificates: "ولي الأمر — الشهادات",
  parent_payments: "ولي الأمر — سجل المدفوعات",
  parent_upcoming_classes: "ولي الأمر — الحصص القادمة",
  parent_notifications: "ولي الأمر — الإشعارات",
  parent_whatsapp: "ولي الأمر — دعم واتساب",
  parent_reports: "ولي الأمر — تقارير قابلة للتحميل",
  parent_messages: "ولي الأمر — الرسائل",
  classes: "الحصص (إدارة الفصول للمدربين)",
  attendance: "الحضور والغياب",
  schedule: "الجدول الدراسي",
  student_evaluations: "تقييم الطلاب",
  performance_reports: "تقارير الأداء للمدربين",
  free_preview_lessons: "معاينة الدروس المجانية قبل شراء الدورة (يحددها مدير المنصة في المحتوى)",
}

const CONTENT_LABELS: Record<string, string> = {
  hero_title: "عنوان البانر (عربي)", hero_subtitle: "وصف البانر (عربي)", hero_cta: "زر البانر (عربي)",
  hero_title_en: "Hero Title (EN)", hero_subtitle_en: "Hero Subtitle (EN)", hero_cta_en: "Hero CTA (EN)",
  about_title: "عنوان من نحن (عربي)", about_description: "وصف من نحن (عربي)",
  about_title_en: "About Title (EN)", about_description_en: "About Description (EN)",
  features_title: "عنوان المميزات (عربي)", features_subtitle: "وصف المميزات (عربي)",
  features_title_en: "Features Title (EN)", features_subtitle_en: "Features Subtitle (EN)",
  courses_title: "عنوان الدورات (عربي)", courses_subtitle: "وصف الدورات (عربي)",
  courses_title_en: "Courses Title (EN)", courses_subtitle_en: "Courses Subtitle (EN)",
  courses_page_hero_title: "عنوان هيرو صفحة الدورات (عربي)",
  courses_page_hero_subtitle: "وصف هيرو صفحة الدورات (عربي)",
  courses_page_hero_title_en: "Courses Hero Title (EN)",
  courses_page_hero_subtitle_en: "Courses Hero Subtitle (EN)",
  instructors_title: "عنوان المدربون (عربي)", instructors_subtitle: "وصف المدربون (عربي)",
  instructors_title_en: "Instructors Title (EN)", instructors_subtitle_en: "Instructors Subtitle (EN)",
  testimonials_title: "عنوان الآراء (عربي)", testimonials_subtitle: "وصف الآراء (عربي)",
  testimonials_title_en: "Testimonials Title (EN)", testimonials_subtitle_en: "Testimonials Subtitle (EN)",
  cta_title: "عنوان CTA (عربي)", cta_subtitle: "وصف CTA (عربي)", cta_button: "زر CTA (عربي)",
  cta_title_en: "CTA Title (EN)", cta_subtitle_en: "CTA Subtitle (EN)", cta_button_en: "CTA Button (EN)",
  footer_description: "وصف الفوتر (عربي)", footer_description_en: "Footer Description (EN)",
  categories_title: "عنوان التصنيفات (عربي)", categories_subtitle: "وصف التصنيفات (عربي)",
  categories_title_en: "Categories Title (EN)", categories_subtitle_en: "Categories Subtitle (EN)",
  partners_title: "عنوان الشركاء (عربي)", partners_title_en: "Partners Title (EN)",
  contact_title: "عنوان التواصل (عربي)", contact_subtitle: "وصف التواصل (عربي)",
  contact_title_en: "Contact Title (EN)", contact_subtitle_en: "Contact Subtitle (EN)",
  navbar_tagline: "شعار الناف بار (عربي)", navbar_tagline_en: "Navbar Tagline (EN)",
  navbar_logo_subtitle: "وصف اللوجو (عربي)", navbar_logo_subtitle_en: "Logo Subtitle (EN)",
  about_page_badge: "بادج صفحة من نحن (عربي)", about_page_badge_en: "About Page Badge (EN)",
  about_page_hero_title: "عنوان صفحة من نحن (عربي)", about_page_hero_title_en: "About Page Title (EN)",
  about_page_hero_subtitle: "وصف صفحة من نحن (عربي)", about_page_hero_subtitle_en: "About Page Subtitle (EN)",
  about_story_title: "عنوان القصة (عربي)", about_story_title_en: "Story Title (EN)",
  about_story_text: "نص القصة (عربي)", about_story_text_en: "Story Text (EN)",
  about_cta_highlight_ar: "نص بجانب زر من نحن (عربي)", about_cta_highlight_en: "About CTA highlight (EN)",
  cta_whatsapp_number: "رقم واتساب لزر CTA (احجز الآن) — يتطلب تفعيل الميزة",
  about_mission_title: "عنوان الرسالة (عربي)", about_mission_title_en: "Mission Title (EN)",
  about_mission_desc: "وصف الرسالة (عربي)", about_mission_desc_en: "Mission Description (EN)",
  about_vision_title: "عنوان الرؤية (عربي)", about_vision_title_en: "Vision Title (EN)",
  about_vision_desc: "وصف الرؤية (عربي)", about_vision_desc_en: "Vision Description (EN)",
  about_values_title: "عنوان القيم (عربي)", about_values_title_en: "Values Title (EN)",
  about_values_desc: "وصف القيم (عربي)", about_values_desc_en: "Values Description (EN)",
  about_goals_title: "عنوان الأهداف (عربي)", about_goals_title_en: "Goals Title (EN)",
  about_goals_desc: "وصف الأهداف (عربي)", about_goals_desc_en: "Goals Description (EN)",
  about_why_title: "عنوان لماذا تختارنا (عربي)", about_why_title_en: "Why Choose Us Title (EN)",
  contact_page_title: "عنوان صفحة التواصل (عربي)", contact_page_title_en: "Contact Page Title (EN)",
  contact_page_subtitle: "وصف صفحة التواصل (عربي)", contact_page_subtitle_en: "Contact Page Subtitle (EN)",
  hero_badge: "بادج البانر (عربي)", hero_badge_en: "Hero Badge (EN)",
  hero_cta_primary: "زر البانر الأول (عربي)", hero_cta_primary_en: "Primary CTA (EN)",
  hero_cta_secondary: "زر البانر الثاني (عربي)", hero_cta_secondary_en: "Secondary CTA (EN)",
  feature_1_title: "ميزة 1 عنوان (عربي)", feature_1_title_en: "Feature 1 Title (EN)",
  feature_1_desc: "ميزة 1 وصف (عربي)", feature_1_desc_en: "Feature 1 Desc (EN)",
  feature_2_title: "ميزة 2 عنوان (عربي)", feature_2_title_en: "Feature 2 Title (EN)",
  feature_2_desc: "ميزة 2 وصف (عربي)", feature_2_desc_en: "Feature 2 Desc (EN)",
  feature_3_title: "ميزة 3 عنوان (عربي)", feature_3_title_en: "Feature 3 Title (EN)",
  feature_3_desc: "ميزة 3 وصف (عربي)", feature_3_desc_en: "Feature 3 Desc (EN)",
  feature_4_title: "ميزة 4 عنوان (عربي)", feature_4_title_en: "Feature 4 Title (EN)",
  feature_4_desc: "ميزة 4 وصف (عربي)", feature_4_desc_en: "Feature 4 Desc (EN)",
  feature_5_title: "ميزة 5 عنوان (عربي)", feature_5_title_en: "Feature 5 Title (EN)",
  feature_5_desc: "ميزة 5 وصف (عربي)", feature_5_desc_en: "Feature 5 Desc (EN)",
  feature_6_title: "ميزة 6 عنوان (عربي)", feature_6_title_en: "Feature 6 Title (EN)",
  feature_6_desc: "ميزة 6 وصف (عربي)", feature_6_desc_en: "Feature 6 Desc (EN)",
  cta_badge: "بادج CTA (عربي)", cta_badge_en: "CTA Badge (EN)",
  newsletter_title: "عنوان النشرة (عربي)", newsletter_title_en: "Newsletter Title (EN)",
  newsletter_subtitle: "وصف النشرة (عربي)", newsletter_subtitle_en: "Newsletter Subtitle (EN)",
  copyright_text: "نص الحقوق (عربي)", copyright_text_en: "Copyright Text (EN)",
  categories_section_label: "تسمية قسم المسارات (عربي)", categories_section_label_en: "Category strip label (EN)",
  categories_view_all: "زر عرض الكل (عربي)", categories_view_all_en: "View all CTA (EN)",
  categories_card_cta: "زر البطاقة (عربي)", categories_card_cta_en: "Card CTA (EN)",
  partners_section_headline: "عنوان شركاء (عربي)", partners_section_headline_en: "Partners headline (EN)",
  partners_section_body: "وصف شركاء (عربي)", partners_section_body_en: "Partners body (EN)",
  why_embryobloom_badge_en: "Why EmbryoBloom Badge (EN)",
  why_embryobloom_title_en: "Why EmbryoBloom Title (EN)",
  why_embryobloom_subtitle_en: "Why EmbryoBloom Subtitle (EN)",
  why_embryobloom_gains_title_en: "Why EmbryoBloom Gains Title (EN)",
  why_embryobloom_audience_title_en: "Why EmbryoBloom Audience Title (EN)",
  why_embryobloom_trust_title_en: "Why EmbryoBloom Trust Title (EN)",
  why_embryobloom_cta_title_en: "Why EmbryoBloom CTA Title (EN)",
  why_embryobloom_cta_button_en: "Why EmbryoBloom CTA Button (EN)",
  why_embryobloom_cta_note_en: "Why EmbryoBloom CTA Note (EN)",
  embryobloom_support_hero_title_en: "Support Hero Title (EN)",
  embryobloom_support_hero_subtitle_en: "Support Hero Subtitle (EN)",
  embryobloom_support_stat_1_label_en: "Support Stat 1 Label (EN)",
  embryobloom_support_stat_2_label_en: "Support Stat 2 Label (EN)",
  embryobloom_support_section_title_en: "Support Section Title (EN)",
  embryobloom_support_section_subtitle_en: "Support Section Subtitle (EN)",
  embryobloom_support_ai_badge_en: "Support AI Badge (EN)",
  embryobloom_support_ai_title_en: "Support AI Card Title (EN)",
  embryobloom_support_ai_desc_en: "Support AI Card Description (EN)",
  embryobloom_support_ai_button_en: "Support AI Card Button (EN)",
  embryobloom_support_whatsapp_badge_en: "Support WhatsApp Badge (EN)",
  embryobloom_support_whatsapp_title_en: "Support WhatsApp Card Title (EN)",
  embryobloom_support_whatsapp_desc_en: "Support WhatsApp Card Description (EN)",
  embryobloom_support_whatsapp_button_en: "Support WhatsApp Card Button (EN)",
  embryobloom_support_whatsapp_number: "Support WhatsApp Number",
  dr_sera_learning_badge_en: "Dr. Sera Section Badge (EN)",
  dr_sera_learning_title_en: "Dr. Sera Section Title (EN)",
  dr_sera_learning_intro_en: "Dr. Sera Intro Paragraph (EN)",
  dr_sera_learning_meet_line_en: "Dr. Sera Meet Line (EN)",
  dr_sera_learning_content_badge_en: "Dr. Sera Content Badge (EN)",
  dr_sera_learning_content_en: "Dr. Sera Content Paragraph (EN)",
  dr_sera_learning_unique_title_en: "Dr. Sera Unique Title (EN)",
  dr_sera_learning_unique_points_en: "Dr. Sera Bullet Points (EN, one per line)",
  dr_sera_brand_story_badge_en: "Dr. Sera Brand Story Badge (EN)",
  dr_sera_brand_story_teaser_en: "Dr. Sera Brand Story Teaser (EN)",
  dr_sera_brand_story_button_en: "Dr. Sera Brand Story Button Text (EN)",
  dr_sera_brand_story_body_en: "Dr. Sera Brand Story Body (EN)",
  brand_story_page_title_en: "Brand Story Page Title (EN)",
  brand_story_page_subtitle_en: "Brand Story Page Subtitle (EN)",
  brand_story_page_body_en: "Brand Story Page Body (EN)",
  brand_story_video_title_en: "Brand Story Video Title (EN)",
  brand_story_video_upload_url: "Brand Story Video Upload URL",
  brand_story_video_url: "Brand Story Video URL (fallback)",
  brand_story_video_poster_url: "Brand Story Video Poster URL",
  brand_story_video_empty_en: "Brand Story Empty Video Message (EN)",
  categories_grid_json: "JSON مسارات التعلم (AI)", partners_grid_json: "JSON الشركاء (AI)",
  services_steps_json: "JSON خطوات الخدمات",
  personal_partners_grid_json: "JSON شركاء أفراد",
  corporate_partners_grid_json: "JSON شركاء مؤسسات",
  services_title: "عنوان الخدمات (عربي)", services_subtitle: "وصف الخدمات (عربي)",
  services_title_en: "Services Title (EN)", services_subtitle_en: "Services Subtitle (EN)",
  personal_partners_title: "عنوان شركاء أفراد (عربي)", personal_partners_subtitle: "وصف شركاء أفراد (عربي)",
  personal_partners_title_en: "Personal Partners Title (EN)", personal_partners_subtitle_en: "Personal Partners Subtitle (EN)",
  corporate_partners_title: "عنوان شركاء مؤسسات (عربي)", corporate_partners_subtitle: "وصف شركاء مؤسسات (عربي)",
  corporate_partners_title_en: "Corporate Partners Title (EN)", corporate_partners_subtitle_en: "Corporate Partners Subtitle (EN)",
  faq_home_json: "JSON الأسئلة الشائعة (FAQ)",
}

const REGISTRATION_LABELS: Record<string, string> = {
  student: "طالب", instructor: "مدرب", teacher: "معلم", parent: "ولي أمر",
}

const SOCIAL_PLATFORMS = [
  { id: "facebook", label: "Facebook" }, { id: "twitter", label: "X (Twitter)" },
  { id: "instagram", label: "Instagram" }, { id: "youtube", label: "YouTube" },
  { id: "linkedin", label: "LinkedIn" }, { id: "tiktok", label: "TikTok" },
  { id: "telegram", label: "Telegram" }, { id: "snapchat", label: "Snapchat" },
]

const LANGUAGES = [
  { code: "ar", label: "العربية" }, { code: "en", label: "English" },
  { code: "fr", label: "Français" }, { code: "tr", label: "Türkçe" },
]

const FIELD_TYPES = [
  { value: "text", label: "نص" }, { value: "number", label: "رقم" },
  { value: "email", label: "بريد" }, { value: "phone", label: "هاتف" },
  { value: "date", label: "تاريخ" }, { value: "select", label: "قائمة" },
  { value: "textarea", label: "نص طويل" },
]

type TabKey =
  | "content"
  | "sections"
  | "community"
  | "pagebuilder"
  | "languages"
  | "settings"
  | "payment"
  | "branding"
  | "categories"
  | "registration"
  | "admins"
  | "domain"

const DEFAULT_PAGE_BUILDER_CONFIG = { version: 1 as const, pages: {} as any }

const DEFAULT_ENABLED_LANGUAGES = { ar: true, en: true, fr: false, tr: false }

const DEFAULT_COMMUNITY_CONFIG = {
  version: 1,
  theme: {
    pageBackground: "#f9fafb",
    containerMaxWidth: "max-w-2xl",
    cardRadius: "1rem",
    accentColor: "#EB2D3C",
  },
  blocks: [
    { id: "hero", type: "hero", enabled: true },
    { id: "stats", type: "stats", enabled: true },
    { id: "composer", type: "composer", enabled: true },
    { id: "feed", type: "feed", enabled: true },
  ],
  content: {
    badgeAr: "المجتمع التعليمي",
    badgeEn: "Learning Community",
    titleAr: "مجتمع أطباء الأسنان",
    titleEn: "Dental Professionals Community",
    subtitleAr: "شارك خبراتك وتعلم من زملائك في مجتمعنا التعليمي",
    subtitleEn: "Share your experiences and learn from peers in our learning community",
    loginPromptAr: "سجل دخولك لتشارك في المجتمع",
    loginPromptEn: "Login to share and interact with the community",
    loginButtonAr: "تسجيل الدخول",
    loginButtonEn: "Login to Post",
  },
}

function TabButton({ active, label, icon, onClick }: {
  active: boolean; label: string; icon: React.ReactNode; onClick: () => void
}) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${
        active ? "bg-violet-600 text-white shadow-sm" : "bg-white text-[#64748B] hover:bg-[#F8FAFC] border border-[#E2E8F0]"
      }`}>
      {icon}{label}
    </button>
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

export default function ManageTenantPage() {
  const params = useParams()
  const router = useRouter()
  const tenantId = (params?.id as string) || ""

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiCourseLoading, setAiCourseLoading] = useState(false)
  const [tab, setTab] = useState<TabKey>("content")
  const [tenant, setTenant] = useState<any>(null)
  const [siteContent, setSiteContent] = useState<Record<string, string>>({})
  const [sectionConfig, setSectionConfig] = useState<Record<string, boolean>>({})
  const [pageConfig, setPageConfig] = useState<Record<string, boolean>>({})
  const [features, setFeatures] = useState<Record<string, boolean>>({})
  const [theme, setTheme] = useState<Record<string, string>>({})
  const [socialMedia, setSocialMedia] = useState<{ platform: string; url: string }[]>([])
  const [registrationConfig, setRegistrationConfig] = useState<Record<string, boolean>>({})
  const [loginConfig, setLoginConfig] = useState<{ method: string }>({ method: "both" })
  const [generalSettings, setGeneralSettings] = useState<Record<string, any>>({})
  const [enabledLanguages, setEnabledLanguages] = useState<{ ar: boolean; en: boolean; fr: boolean; tr: boolean }>(
    DEFAULT_ENABLED_LANGUAGES
  )
  const [defaultLanguage, setDefaultLanguage] = useState<"ar" | "en" | "fr" | "tr">("ar")
  const [pageBuilderConfig, setPageBuilderConfig] = useState<any>(DEFAULT_PAGE_BUILDER_CONFIG)
  const [pageBuilderPage, setPageBuilderPage] = useState<"home" | "about" | "contact" | "community" | "instructors" | "courses" | "store">("home")
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [customFields, setCustomFields] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [newCategory, setNewCategory] = useState("")
  const [newCategoryEn, setNewCategoryEn] = useState("")
  const [newCategoryParent, setNewCategoryParent] = useState<string | null>(null)
  const [editingCat, setEditingCat] = useState<any>(null)
  const [editCatName, setEditCatName] = useState("")
  const [editCatNameEn, setEditCatNameEn] = useState("")
  const [editCatParent, setEditCatParent] = useState<string | null>(null)
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set())
  const [newSocial, setNewSocial] = useState({ platform: "facebook", url: "" })
  const [newField, setNewField] = useState({ id: "", name: "", type: "text", required: false, options: [] as string[] })
  const [openaiKey, setOpenaiKey] = useState("")
  const [msg, setMsg] = useState("")
  const [adminMsg, setAdminMsg] = useState<{ text: string; type: "success" | "error" } | null>(null)
  const [adminCreating, setAdminCreating] = useState(false)
  const [adminForm, setAdminForm] = useState({ name: "", email: "", password: "" })
  const [domainInput, setDomainInput] = useState("")
  const [domainInfo, setDomainInfo] = useState<any>(null)
  const [domainLoading, setDomainLoading] = useState(false)
  const [domainVerifying, setDomainVerifying] = useState(false)
  const [domainMsg, setDomainMsg] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [paymentSaving, setPaymentSaving] = useState(false)
  const [paymentMsg, setPaymentMsg] = useState<{ text: string; type: "success" | "error" } | null>(null)
  const [paymentSettings, setPaymentSettings] = useState({
    fawaterakEnabled: false,
    fawaterakApiKey: "",
    fawaterakSecretKey: "",
    fawaterakMerchantCode: "",
  })

  const [tenantInfo, setTenantInfo] = useState({
    name: "", description: "", language: "ar", logo: "",
    contactEmail: "", contactPhone: "", whatsapp: "", address: "",
  })
  const [communityConfig, setCommunityConfig] = useState<any>(DEFAULT_COMMUNITY_CONFIG)

  const fetchTenant = useCallback(async () => {
    setLoading(true)
    const res = await api.getSuperAdminTenant(tenantId)
    if (res.success && res.data) {
      const d = res.data as any
      setTenant(d)
      const sc = d.siteContent || {}
      setSiteContent({
        ...sc,
        navbar_logo_url: sc.navbar_logo_url || d.logo || "",
        footer_logo_url: sc.footer_logo_url || sc.footer_logo || "",
        favicon_url: sc.favicon_url || "",
      })
      setSectionConfig(d.sectionConfig || {})
      setPageConfig(d.pageConfig || {})
      setFeatures({ ...DEFAULT_FEATURES_MANAGE, ...(d.features || {}) })
      setTheme(d.theme || {})
      setSocialMedia(d.socialMedia || [])
      setRegistrationConfig(d.registrationConfig || {})
      setLoginConfig(d.loginConfig || { method: "both" })
      const gs = d.generalSettings || {}
      setGeneralSettings(gs)
      const el = gs.enabled_languages || {}
      const mergedEnabled = {
        ar: el.ar !== false,
        en: el.en !== false,
        fr: el.fr === true,
        tr: el.tr === true,
      }
      setEnabledLanguages(mergedEnabled)
      const dl = String(gs.default_language || d.language || "ar") as any
      setDefaultLanguage(dl === "ar" || dl === "en" || dl === "fr" || dl === "tr" ? dl : "ar")
      setCustomFields(d.customFields || [])
      setCommunityConfig(d.communityConfig || DEFAULT_COMMUNITY_CONFIG)
      setPageBuilderConfig(d.pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG)
      setTenantInfo({
        name: d.name || "", description: d.description || "",
        language: d.language || "ar", logo: d.logo || "",
        contactEmail: d.contactEmail || "", contactPhone: d.contactPhone || "",
        whatsapp: d.whatsapp || "", address: d.address || "",
      })
    }
    setLoading(false)
  }, [tenantId])

  const fetchCategories = useCallback(async () => {
    const res = await api.getTenantCategories(tenantId)
    if (res.success && res.data) {
      setCategories(res.data as any[])
    }
  }, [tenantId])

  const fetchDomainInfo = useCallback(async () => {
    const res = await api.request(`/super-admin/tenants/${tenantId}/custom-domain`)
    if (res.success && res.data) {
      setDomainInfo(res.data)
    }
  }, [tenantId])

  const fetchPaymentSettings = useCallback(async () => {
    const res = await api.getSuperAdminTenantPaymentSettings(tenantId)
    if (res.success && res.data) {
      const data = res.data as {
        fawaterakEnabled?: boolean
        fawaterakApiKey?: string
        fawaterakSecretKey?: string
        fawaterakMerchantCode?: string
      }
      setPaymentSettings({
        fawaterakEnabled: data.fawaterakEnabled === true,
        fawaterakApiKey: data.fawaterakApiKey || "",
        fawaterakSecretKey: data.fawaterakSecretKey || "",
        fawaterakMerchantCode: data.fawaterakMerchantCode || "",
      })
    }
  }, [tenantId])

  const handleAddDomain = async () => {
    if (!domainInput.trim()) return
    setDomainLoading(true)
    setDomainMsg(null)
    try {
      const res = await api.request(`/super-admin/tenants/${tenantId}/custom-domain`, {
        method: "POST",
        body: { domain: domainInput.trim() },
      })
      if (res.success && res.data) {
        setDomainInfo(res.data)
        setDomainInput("")
        setDomainMsg({ text: "تم إضافة الدومين. قم بإعداد سجلات DNS أدناه.", type: "success" })
      } else {
        setDomainMsg({ text: res.message || "فشل إضافة الدومين", type: "error" })
      }
    } catch (err: any) {
      setDomainMsg({ text: err?.message || "خطأ غير متوقع", type: "error" })
    }
    setDomainLoading(false)
  }

  const handleVerifyDomain = async () => {
    setDomainVerifying(true)
    setDomainMsg(null)
    try {
      const res = await api.request(`/super-admin/tenants/${tenantId}/custom-domain/verify`, {
        method: "POST",
      })
      if (res.success && res.data) {
        const data = res.data as any
        if (data.verified) {
          setDomainMsg({ text: "تم التحقق وتفعيل الدومين بنجاح!", type: "success" })
          fetchDomainInfo()
          fetchTenant()
        } else {
          const errorsList = data.errors?.join(". ") || "فشل التحقق من DNS"
          setDomainMsg({ text: errorsList, type: "error" })
          setDomainInfo((prev: any) => ({ ...prev, status: data.status, checks: data.checks }))
        }
      } else {
        setDomainMsg({ text: res.message || "فشل التحقق", type: "error" })
      }
    } catch (err: any) {
      setDomainMsg({ text: err?.message || "خطأ في التحقق", type: "error" })
    }
    setDomainVerifying(false)
  }

  const handleRemoveDomain = async () => {
    setDomainLoading(true)
    setDomainMsg(null)
    try {
      const res = await api.request(`/super-admin/tenants/${tenantId}/custom-domain`, {
        method: "DELETE",
      })
      if (res.success) {
        setDomainInfo(null)
        setDomainMsg({ text: "تم إزالة الدومين المخصص", type: "info" })
        fetchTenant()
      } else {
        setDomainMsg({ text: res.message || "فشل الإزالة", type: "error" })
      }
    } catch (err: any) {
      setDomainMsg({ text: err?.message || "خطأ غير متوقع", type: "error" })
    }
    setDomainLoading(false)
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopied(label)
    setTimeout(() => setCopied(null), 2000)
  }

  useEffect(() => {
    fetchTenant()
    fetchCategories()
    fetchDomainInfo()
    fetchPaymentSettings()
  }, [fetchTenant, fetchCategories, fetchDomainInfo, fetchPaymentSettings])

  const saveAll = async () => {
    setSaving(true)
    setMsg("")
    const contactEmail = tenantInfo.contactEmail.trim()
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      setMsg("خطأ: البريد الإلكتروني غير صالح — أدخل بريداً صحيحاً أو اترك الحقل فارغاً")
      setSaving(false)
      return
    }
    const navbarLogo = (siteContent.navbar_logo_url || tenantInfo.logo || "").trim()
    const nextSiteContent = {
      ...siteContent,
      navbar_logo_url: navbarLogo,
      footer_logo_url: (siteContent.footer_logo_url || siteContent.footer_logo || "").trim(),
      favicon_url: (siteContent.favicon_url || "").trim(),
    }
    const res = await api.updateTenant(tenantId, {
      name: tenantInfo.name,
      description: tenantInfo.description,
      language: tenantInfo.language,
      logo: navbarLogo || null,
      contactEmail: contactEmail || null,
      contactPhone: tenantInfo.contactPhone || null,
      whatsapp: tenantInfo.whatsapp || null,
      address: tenantInfo.address || null,
      theme,
      features,
      sectionConfig,
      pageConfig,
      socialMedia,
      registrationConfig,
      loginConfig,
      generalSettings: {
        ...(generalSettings || {}),
        enabled_languages: enabledLanguages,
        default_language: defaultLanguage,
      },
      customFields,
      siteContent: nextSiteContent,
      communityConfig,
      pageBuilderConfig,
    })
    if (res.success) {
      requestTenantThemeRefresh()
      setMsg("تم الحفظ بنجاح!")
      setTimeout(() => setMsg(""), 3000)
    } else {
      setMsg("خطأ: " + (res.message || "فشل الحفظ"))
    }
    setSaving(false)
  }

  const savePaymentSettings = async () => {
    setPaymentMsg(null)
    const apiKey = paymentSettings.fawaterakApiKey.trim()
    const secretKey = paymentSettings.fawaterakSecretKey.trim()
    const merchantCode = paymentSettings.fawaterakMerchantCode.trim()
    if (paymentSettings.fawaterakEnabled && (!apiKey || !secretKey || !merchantCode)) {
      setPaymentMsg({ text: "لا يمكن تفعيل فواتيرك بدون إدخال كل بيانات الربط.", type: "error" })
      return
    }

    setPaymentSaving(true)
    try {
      const res = await api.updateSuperAdminTenantPaymentSettings(tenantId, {
        fawaterakEnabled: paymentSettings.fawaterakEnabled,
        fawaterakApiKey: apiKey,
        fawaterakSecretKey: secretKey,
        fawaterakMerchantCode: merchantCode,
      })
      if (res.success && res.data) {
        const data = res.data as {
          fawaterakEnabled?: boolean
          fawaterakApiKey?: string
          fawaterakSecretKey?: string
          fawaterakMerchantCode?: string
        }
        setPaymentSettings({
          fawaterakEnabled: data.fawaterakEnabled === true,
          fawaterakApiKey: data.fawaterakApiKey || "",
          fawaterakSecretKey: data.fawaterakSecretKey || "",
          fawaterakMerchantCode: data.fawaterakMerchantCode || "",
        })
        setPaymentMsg({ text: "تم حفظ إعدادات فواتيرك بنجاح.", type: "success" })
      } else {
        setPaymentMsg({ text: res.message || "فشل حفظ إعدادات الدفع.", type: "error" })
      }
    } catch (err: any) {
      setPaymentMsg({ text: err?.message || "حدث خطأ غير متوقع أثناء حفظ الإعدادات.", type: "error" })
    }
    setPaymentSaving(false)
  }

  const handleGenerateAI = async () => {
    setAiLoading(true)
    setMsg("جاري توليد المحتوى… قد يستغرق حتى دقيقتين")
    try {
      const res = await api.generateTenantAIContent(tenantId, openaiKey || undefined)
      if (res.success && res.data) {
        const generated = res.data as Record<string, string>
        setSiteContent(generated)
        setMsg("تم توليد المحتوى بنجاح! جاري الحفظ…")
        await fetchTenant()
        setMsg("تم توليد وحفظ المحتوى بنجاح!")
        setTimeout(() => setMsg(""), 5000)
      } else {
        setMsg("خطأ: " + ((res as any).message || "فشل التوليد"))
      }
    } catch (err: any) {
      setMsg("خطأ: " + (err?.message || "انتهت مهلة الطلب. حاول مرة أخرى."))
    }
    setAiLoading(false)
  }

  const handleSetAsDefault = async () => {
    try {
      const res = await api.request(`/super-admin/tenants/${tenantId}/set-default`, { method: 'POST' })
      if (res.success) {
        setMsg("تم تعيين المنصة كافتراضية!")
        setTimeout(() => setMsg(""), 5000)
      } else {
        setMsg("خطأ: " + ((res as any).message || "فشل التعيين"))
      }
    } catch (err: any) {
      setMsg("خطأ: " + (err?.message || "فشل التعيين"))
    }
  }

  const handleGenerateAICourses = async () => {
    setAiCourseLoading(true)
    const res = await api.generateTenantAICourses(tenantId, openaiKey || undefined)
    if (res.success) {
      setMsg("تم إنشاء الدورات التجريبية بنجاح!")
      setTimeout(() => setMsg(""), 3000)
    } else {
      setMsg("خطأ: " + ((res as any).message || "فشل إنشاء الدورات"))
    }
    setAiCourseLoading(false)
  }

  const handleCreateAdmin = async () => {
    if (!adminForm.name.trim() || !adminForm.email.trim() || !adminForm.password.trim()) return
    setAdminCreating(true)
    setAdminMsg(null)
    const res = await api.createSuperAdminTenantAdmin(tenantId, {
      name: adminForm.name.trim(),
      email: adminForm.email.trim().toLowerCase(),
      password: adminForm.password,
    })
    if (res.success) {
      setAdminMsg({ text: "تم إنشاء حساب المدير بنجاح", type: "success" })
      setAdminForm({ name: "", email: "", password: "" })
      fetchTenant()
    } else {
      setAdminMsg({ text: res.message || "فشل إنشاء الحساب", type: "error" })
    }
    setAdminCreating(false)
  }

  const addCategory = async () => {
    if (!newCategory.trim()) return
    const res = await api.request(`/super-admin/tenants/${tenantId}/categories`, {
      method: "POST",
      body: {
        name: newCategory.trim(),
        nameEn: newCategoryEn.trim() || undefined,
        parentId: newCategoryParent || undefined,
      },
    })
    if (res.success) {
      setNewCategory("")
      setNewCategoryEn("")
      setNewCategoryParent(null)
      fetchCategories()
    }
  }

  const updateCategory = async () => {
    if (!editingCat || !editCatName.trim()) return
    const res = await api.request(`/super-admin/tenants/${tenantId}/categories/${editingCat.id}`, {
      method: "PUT",
      body: {
        name: editCatName.trim(),
        nameEn: editCatNameEn.trim() || undefined,
        parentId: editCatParent,
      },
    })
    if (res.success) {
      setEditingCat(null)
      fetchCategories()
    }
  }

  const deleteCategory = async (catId: string) => {
    await api.deleteTenantCategory(tenantId, catId)
    fetchCategories()
  }

  const startEditCategory = (cat: any) => {
    setEditingCat(cat)
    setEditCatName(cat.name)
    setEditCatNameEn(cat.nameEn || "")
    setEditCatParent(cat.parentId || null)
  }

  const toggleExpandCat = (catId: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev)
      if (next.has(catId)) next.delete(catId)
      else next.add(catId)
      return next
    })
  }

  const startAddSubCategory = (parentId: string) => {
    setNewCategoryParent(parentId)
    setExpandedCats((prev) => new Set(prev).add(parentId))
  }

  const rootCategories = categories.filter((c: any) => !c.parentId)
  const getChildren = (parentId: string) => categories.filter((c: any) => c.parentId === parentId)

  const addSocial = () => {
    if (!newSocial.url) return
    setSocialMedia((prev) => [...prev, { ...newSocial }])
    setNewSocial({ platform: "facebook", url: "" })
  }

  const addCustomField = () => {
    if (!newField.name.trim()) return
    setCustomFields((prev) => [...prev, { ...newField, id: `field_${Date.now()}` }])
    setNewField({ id: "", name: "", type: "text", required: false, options: [] })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="w-6 h-6 text-violet-600 animate-spin" />
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="text-center py-20">
        <p className="text-[#64748B]">المنصة غير موجودة</p>
        <Link href="/super-admin/tenants"><Button variant="outline" className="mt-4">رجوع</Button></Link>
      </div>
    )
  }

  const sectionEntries = Object.entries(SECTION_LABELS).filter(([key]) =>
    (key === "masterclasses" || key === "faq_home") ? tenant?.subdomain === "money-map" : true
  )

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10" dir="rtl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/super-admin/tenants">
            <Button variant="ghost" size="sm" className="rounded-xl gap-1">
              <ArrowLeft className="w-4 h-4" />رجوع
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">إدارة: {tenant.name}</h1>
            <p className="text-xs text-[#64748B]">{formatTenantPublicLabel(tenant)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {msg && (
            <span className={`text-sm font-medium ${msg.startsWith("خطأ") ? "text-red-600" : "text-emerald-600"}`}>
              {msg}
            </span>
          )}
          <Link href={`/super-admin/tenants/${tenantId}/editor`}>
            <Button variant="outline" size="sm"
              className="rounded-xl gap-1 text-xs border-violet-300 text-violet-700 hover:bg-violet-50">
              <Pencil className="w-3.5 h-3.5" />المحرر المرئي
            </Button>
          </Link>
          <TenantHandoffDownloadButton
            tenantId={tenantId}
            className="rounded-xl gap-1 text-xs border-slate-300 text-slate-700 hover:bg-slate-50"
            label="تسليم المصدر للعميل"
          />
          <Button variant="outline" size="sm" onClick={handleSetAsDefault}
            className="rounded-xl gap-1 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50"
            title="اجعل هذه المنصة الافتراضية">
            <Globe className="w-3.5 h-3.5" />معاينة
          </Button>
          <Button onClick={saveAll} disabled={saving}
            className="bg-violet-600 hover:bg-violet-700 rounded-xl gap-2">
            <Save className="w-4 h-4" />{saving ? "جاري الحفظ..." : "حفظ التغييرات"}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <TabButton active={tab === "content"} label="المحتوى" icon={<FileText className="w-4 h-4" />} onClick={() => setTab("content")} />
        <TabButton active={tab === "sections"} label="الأقسام والصفحات" icon={<Layout className="w-4 h-4" />} onClick={() => setTab("sections")} />
        <TabButton active={tab === "community"} label="Community Builder" icon={<Users className="w-4 h-4" />} onClick={() => setTab("community")} />
        <TabButton active={tab === "pagebuilder"} label="Page Builder" icon={<Layout className="w-4 h-4" />} onClick={() => setTab("pagebuilder")} />
        <TabButton active={tab === "languages"} label="اللغات" icon={<Globe className="w-4 h-4" />} onClick={() => setTab("languages")} />
        <TabButton active={tab === "branding"} label="الهوية والألوان" icon={<Palette className="w-4 h-4" />} onClick={() => setTab("branding")} />
        <TabButton active={tab === "settings"} label="الإعدادات العامة" icon={<Settings className="w-4 h-4" />} onClick={() => setTab("settings")} />
        <TabButton active={tab === "payment"} label="بوابات الدفع" icon={<CreditCard className="w-4 h-4" />} onClick={() => setTab("payment")} />
        <TabButton active={tab === "registration"} label="التسجيل والدخول" icon={<Users className="w-4 h-4" />} onClick={() => setTab("registration")} />
        <TabButton active={tab === "admins"} label="إدارة المدراء" icon={<Shield className="w-4 h-4" />} onClick={() => setTab("admins")} />
        <TabButton active={tab === "categories"} label="التصنيفات والدورات" icon={<BookOpen className="w-4 h-4" />} onClick={() => setTab("categories")} />
        <TabButton active={tab === "domain"} label="الدومين المخصص" icon={<Link2 className="w-4 h-4" />} onClick={() => setTab("domain")} />
      </div>

      {/* ============ LANGUAGES TAB ============ */}
      {tab === "languages" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">لغات المنصة</h3>
          <p className="text-xs text-[#94A3B8]">اختر اللغات المفعّلة للـ Tenant وحدد اللغة الافتراضية.</p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([
              { key: "ar", label: "العربية" },
              { key: "en", label: "English" },
              { key: "fr", label: "Français" },
              { key: "tr", label: "Türkçe" },
            ] as const).map((x) => {
              const enabledCount = Object.values(enabledLanguages).filter(Boolean).length
              const checked = enabledLanguages[x.key]
              return (
                <label key={x.key} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-700">{x.label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const next = { ...enabledLanguages, [x.key]: e.target.checked }
                      if (enabledCount <= 1 && !e.target.checked) return
                      setEnabledLanguages(next)
                      if (defaultLanguage === x.key && !e.target.checked) {
                        const first = (Object.entries(next).find(([, v]) => v)?.[0] || "ar") as any
                        setDefaultLanguage(first)
                      }
                      if (e.target.checked && !next[defaultLanguage]) setDefaultLanguage(x.key as any)
                    }}
                  />
                </label>
              )
            })}
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500 mb-2">اللغة الافتراضية</div>
            <div className="flex flex-wrap gap-3">
              {(["ar", "en", "fr", "tr"] as const)
                .filter((k) => enabledLanguages[k])
                .map((k) => (
                  <label key={k} className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="radio" name="default_language" checked={defaultLanguage === k} onChange={() => setDefaultLanguage(k)} />
                    {k.toUpperCase()}
                  </label>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ============ PAGE BUILDER TAB ============ */}
      {tab === "pagebuilder" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">Page Builder (Marketing)</h3>
              <p className="text-xs text-[#94A3B8]">أضف Blocks ورتبها وغيّر المحتوى لكل صفحة. إذا أضفت Blocks لصفحة معيّنة ستظهر بدل الصفحة الحالية.</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={pageBuilderPage}
                onChange={(e) => { setPageBuilderPage(e.target.value as any); setSelectedBlockId(null) }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="home">Home</option>
                <option value="about">About</option>
                <option value="contact">Contact</option>
                <option value="community">Community</option>
                <option value="instructors">Instructors</option>
                <option value="courses">Courses</option>
                <option value="store">Store</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => {
                  const id = `b_${Date.now()}`
                  const next = JSON.parse(JSON.stringify(pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG))
                  next.version = 1
                  next.pages = next.pages || {}
                  next.pages[pageBuilderPage] = next.pages[pageBuilderPage] || { blocks: [] }
                  next.pages[pageBuilderPage].blocks = next.pages[pageBuilderPage].blocks || []
                  next.pages[pageBuilderPage].blocks.push({
                    id,
                    enabled: true,
                    type: "successStories",
                    data: {
                      title: { en: "Success Stories" },
                      subtitle: {
                        en: "From Students to Embryologists; where learning transforms into real clinical confidence.",
                      },
                      items: [
                        { name: "Student Name", text: "Write the story text here..." },
                        { name: "Student Name", text: "Write the story text here..." },
                        { name: "Student Name", text: "Write the story text here..." },
                      ],
                      speedSeconds: 28,
                    },
                  })
                  setPageBuilderConfig(next)
                  setSelectedBlockId(id)
                }}
              >
                <Plus className="w-4 h-4" /> إضافة Block
              </Button>
            </div>
          </div>

          {(() => {
            const page = pageBuilderConfig?.pages?.[pageBuilderPage]
            const blocks = (page?.blocks || []) as any[]
            const selected = blocks.find((b) => b?.id === selectedBlockId) || null
            return (
              <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="text-xs font-semibold text-slate-600">Blocks</div>
                  {blocks.length === 0 ? (
                    <div className="text-xs text-slate-400">لا يوجد Blocks لهذه الصفحة بعد.</div>
                  ) : (
                    <div className="space-y-2">
                      {blocks.map((b, idx) => (
                        <button
                          key={b.id}
                          onClick={() => setSelectedBlockId(b.id)}
                          className={`w-full text-left rounded-xl border px-3 py-2 text-sm flex items-center justify-between gap-2 ${
                            selectedBlockId === b.id ? "border-violet-300 bg-white" : "border-slate-200 bg-white/70"
                          }`}
                        >
                          <span className="font-medium text-slate-700">{b.type} #{idx + 1}</span>
                          <span className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                const next = JSON.parse(JSON.stringify(pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG))
                                const arr = next.pages?.[pageBuilderPage]?.blocks || []
                                const i = arr.findIndex((x: any) => x.id === b.id)
                                if (i >= 0) arr[i].enabled = !(arr[i].enabled !== false)
                                setPageBuilderConfig(next)
                              }}
                              className="text-slate-500 hover:text-slate-900"
                              title="Toggle"
                            >
                              {b.enabled === false ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                const next = JSON.parse(JSON.stringify(pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG))
                                const arr = next.pages?.[pageBuilderPage]?.blocks || []
                                const i = arr.findIndex((x: any) => x.id === b.id)
                                if (i > 0) { const tmp = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = tmp }
                                setPageBuilderConfig(next)
                              }}
                              className="text-slate-500 hover:text-slate-900"
                              title="Up"
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                const next = JSON.parse(JSON.stringify(pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG))
                                const arr = next.pages?.[pageBuilderPage]?.blocks || []
                                const i = arr.findIndex((x: any) => x.id === b.id)
                                if (i >= 0 && i < arr.length - 1) { const tmp = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = tmp }
                                setPageBuilderConfig(next)
                              }}
                              className="text-slate-500 hover:text-slate-900"
                              title="Down"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                const next = JSON.parse(JSON.stringify(pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG))
                                const arr = next.pages?.[pageBuilderPage]?.blocks || []
                                next.pages[pageBuilderPage].blocks = arr.filter((x: any) => x.id !== b.id)
                                setPageBuilderConfig(next)
                                if (selectedBlockId === b.id) setSelectedBlockId(null)
                              }}
                              className="text-red-500 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold text-slate-800">Edit Block</div>
                    {selected ? (
                      <select
                        value={selected.type}
                        onChange={(e) => {
                          const nextType = e.target.value
                          const next = JSON.parse(JSON.stringify(pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG))
                          const arr = next.pages?.[pageBuilderPage]?.blocks || []
                          const i = arr.findIndex((x: any) => x.id === selected.id)
                          if (i >= 0) arr[i].type = nextType
                          setPageBuilderConfig(next)
                        }}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      >
                        <option value="hero">Hero</option>
                        <option value="richText">RichText</option>
                        <option value="cta">CTA</option>
                        <option value="successStories">Success Stories</option>
                      </select>
                    ) : null}
                  </div>

                  {!selected ? (
                    <div className="text-sm text-slate-500">اختر Block من القائمة لتعديله.</div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">JSON (data)</label>
                        <textarea
                          value={JSON.stringify(selected.data || {}, null, 2)}
                          onChange={(e) => {
                            try {
                              const parsed = JSON.parse(e.target.value || "{}")
                              const next = JSON.parse(JSON.stringify(pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG))
                              const arr = next.pages?.[pageBuilderPage]?.blocks || []
                              const i = arr.findIndex((x: any) => x.id === selected.id)
                              if (i >= 0) arr[i].data = parsed
                              setPageBuilderConfig(next)
                            } catch {
                              // ignore invalid json while typing
                            }
                          }}
                          rows={12}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-violet-400"
                        />
                        <p className="text-[11px] text-slate-400 mt-1">
                          مثال للـ hero: {`{ "title": { "en": "Title" }, "subtitle": { "en": "..." } }`}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {/* ============ CONTENT TAB ============ */}
      {tab === "content" && (
        <div className="space-y-5">
          <div className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-2xl p-5 border border-violet-100 space-y-4">
            <h3 className="text-sm font-bold text-violet-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />توليد المحتوى بالذكاء الاصطناعي
            </h3>
            <p className="text-xs text-violet-600">سيقوم AI بتحديث جميع نصوص الموقع بناءً على وصف المنصة. لن يزيد عدد الكلمات عن المحتوى الحالي.</p>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">وصف المنصة (مطلوب لتوليد المحتوى)</label>
              <textarea value={tenantInfo.description}
                onChange={(e) => setTenantInfo((p) => ({ ...p, description: e.target.value }))}
                rows={2} className="w-full rounded-xl border border-violet-200 px-3 py-2 text-sm outline-none focus:border-violet-400 resize-none"
                placeholder="صف مجال ونشاط المنصة..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">مفتاح OpenAI (اختياري)</label>
              <input type="password" value={openaiKey} onChange={(e) => setOpenaiKey(sanitizeApiKey(e.target.value))}
                placeholder="sk-..." className="w-full rounded-xl border border-violet-200 px-3 py-2 text-sm outline-none focus:border-violet-400" />
            </div>
            <div className="flex gap-3">
              <Button onClick={handleGenerateAI} disabled={aiLoading || !tenantInfo.description}
                className="bg-violet-600 hover:bg-violet-700 rounded-xl text-sm gap-2">
                <Sparkles className="w-4 h-4" />{aiLoading ? "جاري التوليد..." : "توليد محتوى الموقع"}
              </Button>
              <Button onClick={handleGenerateAICourses} disabled={aiCourseLoading || !tenantInfo.description}
                className="bg-indigo-600 hover:bg-indigo-700 rounded-xl text-sm gap-2">
                <BookOpen className="w-4 h-4" />{aiCourseLoading ? "جاري الإنشاء..." : "إنشاء دورات تجريبية"}
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">محتوى الموقع</h3>
            <p className="text-xs text-[#94A3B8]">يمكنك تعديل جميع النصوص الظاهرة في الموقع</p>
            <div className="space-y-3">
              {Object.entries(CONTENT_LABELS).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">{label}</label>
                  {key.includes("json") || key.includes("description") || key.includes("subtitle") || key.includes("_text") || key.includes("_desc") ? (
                    <textarea value={siteContent[key] || ""} rows={key.includes("json") ? 12 : 2}
                      onChange={(e) => setSiteContent((p) => ({ ...p, [key]: e.target.value }))}
                      className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400 resize-none" />
                  ) : (
                    <input value={siteContent[key] || ""}
                      onChange={(e) => setSiteContent((p) => ({ ...p, [key]: e.target.value }))}
                      className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============ SECTIONS TAB ============ */}
      {tab === "sections" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">أقسام الصفحة الرئيسية</h3>
            <p className="text-xs text-[#94A3B8]">تحكم في ظهور أو إخفاء كل قسم من الصفحة الرئيسية</p>
            <div className="grid grid-cols-2 gap-3">
              {sectionEntries.map(([key, label]) => {
                const sectionOn = sectionConfig[key] !== false
                return (
                <button key={key} type="button"
                  onClick={() => setSectionConfig((p) => ({ ...p, [key]: sectionOn ? false : true }))}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                    sectionOn
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                  }`}>
                  <span>{label}</span>
                  {sectionOn ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              )})}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Users className="w-4 h-4 text-violet-600" />أزرار البانر الرئيسي
            </h3>
            <p className="text-xs text-[#94A3B8]">تحكم في ظهور أو إخفاء أزرار البانر</p>
            <button
              type="button"
              onClick={() => setSiteContent((p) => ({ ...p, show_community_button: p.show_community_button === "false" ? "true" : "false" }))}
              className={`flex items-center justify-between w-full px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                siteContent.show_community_button === "false"
                  ? "border-[#E2E8F0] bg-white text-[#94A3B8]"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              <span>زر "انضم للمجتمع" في البانر</span>
              {siteContent.show_community_button === "false" ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">الصفحات</h3>
            <p className="text-xs text-[#94A3B8]">تفعيل أو تعطيل صفحات الموقع</p>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(PAGE_LABELS).map(([key, label]) => {
                const pageOn = pageConfig[key] !== false
                return (
                <button key={key} type="button"
                  onClick={() => setPageConfig((p) => ({ ...p, [key]: pageOn ? false : true }))}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                    pageOn
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                  }`}>
                  <span>{label}</span>
                  {pageOn ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              )})}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">الميزات</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {Object.entries(FEATURE_LABELS).map(([key, label]) => (
                <button key={key} type="button"
                  onClick={() => setFeatures((p) => ({ ...p, [key]: !p[key] }))}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                    features[key] !== false ? "border-violet-200 bg-violet-50 text-violet-700" : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                  }`}>
                  <div className={`w-4 h-4 rounded-md flex items-center justify-center ${features[key] !== false ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                    {features[key] !== false && <Check className="w-3 h-3 text-white" />}
                  </div>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">ضوابط الدورة (Course Controls)</h3>
            <p className="text-xs text-[#64748B]">
              تفعيل هذه الميزات يسمح لمدير المنصة بتشغيلها — كلها معطّلة افتراضياً حتى التفعيل صراحةً.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {COURSE_CONTROL_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFeatures((p) => ({ ...p, [key]: p[key] === true ? false : true }))}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                    features[key] === true
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-md flex items-center justify-center ${
                      features[key] === true ? "bg-emerald-600" : "bg-[#E2E8F0]"
                    }`}
                  >
                    {features[key] === true && <Check className="w-3 h-3 text-white" />}
                  </div>
                  {COURSE_CONTROL_LABELS[key]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============ COMMUNITY BUILDER TAB ============ */}
      {tab === "community" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">ترتيب وظهور بلوكات صفحة المجتمع</h3>
            <div className="space-y-2">
              {(communityConfig?.blocks || []).map((block: any, index: number, arr: any[]) => (
                <div key={block.id} className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0]/60 rounded-xl px-3 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (index === 0) return
                      const next = [...arr]
                      ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                      setCommunityConfig((p: any) => ({ ...p, blocks: next }))
                    }}
                    className="p-1.5 rounded-lg hover:bg-white disabled:opacity-40"
                    disabled={index === 0}
                  >
                    <ChevronUp className="w-4 h-4 text-[#64748B]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (index === arr.length - 1) return
                      const next = [...arr]
                      ;[next[index + 1], next[index]] = [next[index], next[index + 1]]
                      setCommunityConfig((p: any) => ({ ...p, blocks: next }))
                    }}
                    className="p-1.5 rounded-lg hover:bg-white disabled:opacity-40"
                    disabled={index === arr.length - 1}
                  >
                    <ChevronDown className="w-4 h-4 text-[#64748B]" />
                  </button>
                  <span className="flex-1 text-sm font-medium text-[#0F172A]">{block.type}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...arr]
                      next[index] = { ...next[index], enabled: !next[index].enabled }
                      setCommunityConfig((p: any) => ({ ...p, blocks: next }))
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-medium ${block.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
                  >
                    {block.enabled ? "ظاهر" : "مخفي"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">نصوص صفحة المجتمع</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input value={communityConfig?.content?.titleAr || ""} onChange={(e) => setCommunityConfig((p: any) => ({ ...p, content: { ...(p.content || {}), titleAr: e.target.value } }))} className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm" placeholder="عنوان الصفحة (عربي)" />
              <input value={communityConfig?.content?.titleEn || ""} onChange={(e) => setCommunityConfig((p: any) => ({ ...p, content: { ...(p.content || {}), titleEn: e.target.value } }))} className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm" placeholder="Title (EN)" dir="ltr" />
              <textarea value={communityConfig?.content?.subtitleAr || ""} onChange={(e) => setCommunityConfig((p: any) => ({ ...p, content: { ...(p.content || {}), subtitleAr: e.target.value } }))} className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm md:col-span-2" rows={2} placeholder="وصف الصفحة (عربي)" />
              <textarea value={communityConfig?.content?.subtitleEn || ""} onChange={(e) => setCommunityConfig((p: any) => ({ ...p, content: { ...(p.content || {}), subtitleEn: e.target.value } }))} className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm md:col-span-2" rows={2} placeholder="Subtitle (EN)" dir="ltr" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">ستايل صفحة المجتمع</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#64748B] mb-1">لون الخلفية</label>
                <input value={communityConfig?.theme?.pageBackground || ""} onChange={(e) => setCommunityConfig((p: any) => ({ ...p, theme: { ...(p.theme || {}), pageBackground: e.target.value } }))} className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm w-full" />
              </div>
              <div>
                <label className="block text-xs text-[#64748B] mb-1">لون العنصر الأساسي</label>
                <input value={communityConfig?.theme?.accentColor || ""} onChange={(e) => setCommunityConfig((p: any) => ({ ...p, theme: { ...(p.theme || {}), accentColor: e.target.value } }))} className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm w-full" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ BRANDING TAB ============ */}
      {tab === "branding" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Image className="w-4 h-4 text-violet-600" />معلومات المنصة
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">اسم المنصة</label>
                <input value={tenantInfo.name}
                  onChange={(e) => setTenantInfo((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">اللغة</label>
                <select value={tenantInfo.language}
                  onChange={(e) => setTenantInfo((p) => ({ ...p, language: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none bg-white focus:border-violet-400">
                  {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">اسم الموقع الظاهر في الواجهة</label>
                <input
                  value={siteContent.site_name || ""}
                  onChange={(e) => setSiteContent((p) => ({ ...p, site_name: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                  placeholder="مثال: Medex Academy"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">حجم اللوجو في الهيدر (px)</label>
                <input
                  type="number"
                  min={24}
                  max={120}
                  value={siteContent.navbar_logo_size || "44"}
                  onChange={(e) => setSiteContent((p) => ({ ...p, navbar_logo_size: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <BrandAssetField
                label="أيقونة المتصفح (Favicon)"
                hint="تظهر في تبويب المتصفح. يُفضّل صورة مربعة 32×32 أو 64×64."
                value={siteContent.favicon_url || ""}
                onChange={(url) => setSiteContent((p) => ({ ...p, favicon_url: url }))}
                previewClassName="max-h-10"
              />
              <BrandAssetField
                label="شعار النافبار"
                hint="الشعار في شريط التنقل العلوي."
                value={siteContent.navbar_logo_url || tenantInfo.logo || ""}
                onChange={(url) => {
                  setSiteContent((p) => ({ ...p, navbar_logo_url: url }))
                  setTenantInfo((p) => ({ ...p, logo: url }))
                }}
              />
              <BrandAssetField
                label="شعار الفوتر"
                hint="إن تُرك فارغاً يُستخدم شعار النافبار."
                value={siteContent.footer_logo_url || siteContent.footer_logo || ""}
                onChange={(url) => setSiteContent((p) => ({ ...p, footer_logo_url: url, footer_logo: url }))}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Layout className="w-4 h-4 text-violet-600" />تصميم الصفحة الرئيسية
            </h3>
            <p className="text-xs text-[#94A3B8]">اختر شكل وتصميم الصفحة الرئيسية للمنصة</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Layout 1 */}
              <button
                type="button"
                onClick={() => setSiteContent((p) => ({ ...p, home_layout: "1" }))}
                className={`relative flex flex-col gap-3 rounded-2xl border-2 p-4 text-start transition-all ${
                  (siteContent.home_layout || "1") === "1"
                    ? "border-violet-500 bg-violet-50"
                    : "border-[#E2E8F0] bg-white hover:border-violet-200"
                }`}
              >
                {(siteContent.home_layout || "1") === "1" && (
                  <span className="absolute top-3 left-3 flex h-5 w-5 items-center justify-center rounded-full bg-violet-600">
                    <Check className="w-3 h-3 text-white" />
                  </span>
                )}
                {/* Mini preview of layout 1 */}
                <div className="w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-gradient-to-br from-gray-900 to-gray-800 aspect-video flex flex-col">
                  <div className="flex gap-1 px-2 py-1 bg-black/30">
                    <div className="h-1 w-4 rounded bg-white/40" />
                    <div className="h-1 w-6 rounded bg-white/20" />
                    <div className="h-1 w-3 rounded bg-white/20" />
                  </div>
                  <div className="flex-1 flex gap-2 p-2 items-center">
                    <div className="flex-1 space-y-1">
                      <div className="h-2 w-3/4 rounded bg-white/80" />
                      <div className="h-1.5 w-1/2 rounded bg-white/50" />
                      <div className="mt-2 flex gap-1">
                        <div className="h-2 w-8 rounded bg-red-400/80" />
                        <div className="h-2 w-6 rounded bg-white/20" />
                      </div>
                    </div>
                    <div className="w-1/3 rounded-lg bg-white/10 aspect-square" />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#0F172A]">التصميم الأول</p>
                  <p className="text-xs text-[#94A3B8]">التصميم الكلاسيكي مع خلفية داكنة أو ملونة</p>
                </div>
              </button>

              {/* Layout 2 */}
              <button
                type="button"
                onClick={() => setSiteContent((p) => ({ ...p, home_layout: "2" }))}
                className={`relative flex flex-col gap-3 rounded-2xl border-2 p-4 text-start transition-all ${
                  siteContent.home_layout === "2"
                    ? "border-violet-500 bg-violet-50"
                    : "border-[#E2E8F0] bg-white hover:border-violet-200"
                }`}
              >
                {siteContent.home_layout === "2" && (
                  <span className="absolute top-3 left-3 flex h-5 w-5 items-center justify-center rounded-full bg-violet-600">
                    <Check className="w-3 h-3 text-white" />
                  </span>
                )}
                {/* Mini preview of layout 2 */}
                <div className="w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-white aspect-video flex flex-col">
                  <div className="flex gap-1 px-2 py-1 bg-gray-50 border-b border-[#E2E8F0]">
                    <div className="h-1 w-4 rounded bg-gray-300" />
                    <div className="h-1 w-6 rounded bg-gray-200" />
                    <div className="h-1 w-3 rounded bg-gray-200" />
                  </div>
                  <div className="flex-1 flex gap-2 p-2 items-center">
                    <div className="flex-1 space-y-1">
                      <div className="h-1 w-10 rounded-full bg-violet-200" />
                      <div className="h-2.5 w-3/4 rounded bg-gray-800" />
                      <div className="h-1.5 w-full rounded bg-gray-300" />
                      <div className="mt-1.5 flex gap-1">
                        <div className="h-2 w-8 rounded bg-violet-500" />
                        <div className="h-2 w-6 rounded border border-violet-300" />
                      </div>
                    </div>
                    <div className="w-1/3 rounded-xl bg-gray-100 aspect-square flex items-center justify-center">
                      <div className="h-4 w-4 rounded bg-gray-300" />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 px-2 pb-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="rounded bg-gray-50 border border-[#E2E8F0] p-1 flex flex-col items-center gap-0.5">
                        <div className="h-2 w-2 rounded-full bg-violet-200" />
                        <div className="h-1 w-full rounded bg-gray-200" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#0F172A]">التصميم الثاني</p>
                  <p className="text-xs text-[#94A3B8]">تصميم مودرن بخلفية فاتحة وقسم مميزات</p>
                </div>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Phone className="w-4 h-4 text-violet-600" />معلومات التواصل
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">البريد الإلكتروني</label>
                <input value={tenantInfo.contactEmail}
                  onChange={(e) => setTenantInfo((p) => ({ ...p, contactEmail: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">الهاتف</label>
                <input value={tenantInfo.contactPhone}
                  onChange={(e) => setTenantInfo((p) => ({ ...p, contactPhone: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">واتساب</label>
                <input value={tenantInfo.whatsapp}
                  onChange={(e) => setTenantInfo((p) => ({ ...p, whatsapp: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">العنوان</label>
                <input value={tenantInfo.address}
                  onChange={(e) => setTenantInfo((p) => ({ ...p, address: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Share2 className="w-4 h-4 text-violet-600" />السوشيال ميديا
            </h3>
            {socialMedia.map((s, i) => (
              <div key={i} className="flex items-center gap-2 bg-[#F8FAFC] rounded-xl px-3 py-2">
                <span className="text-sm font-medium text-violet-700 min-w-[80px]">
                  {SOCIAL_PLATFORMS.find((p) => p.id === s.platform)?.label || s.platform}
                </span>
                <span className="text-xs text-[#64748B] truncate flex-1">{s.url}</span>
                <button type="button" onClick={() => setSocialMedia((p) => p.filter((_, idx) => idx !== i))}
                  className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
              </div>
            ))}
            <div className="flex gap-2 items-end">
              <select value={newSocial.platform}
                onChange={(e) => setNewSocial((p) => ({ ...p, platform: e.target.value }))}
                className="rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none bg-white focus:border-violet-400">
                {SOCIAL_PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
              <input value={newSocial.url} onChange={(e) => setNewSocial((p) => ({ ...p, url: e.target.value }))}
                className="flex-1 rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                placeholder="https://..." />
              <Button type="button" onClick={addSocial} size="sm" className="rounded-xl bg-violet-600 hover:bg-violet-700">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Palette className="w-4 h-4 text-violet-600" />ألوان الموقع
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <ColorField label="اللون الأساسي" value={theme.primary_color || "#EB2D3C"} onChange={(v) => setTheme((p) => ({ ...p, primary_color: v }))} />
              <ColorField label="اللون الثانوي" value={theme.secondary_color || "#1a1a2e"} onChange={(v) => setTheme((p) => ({ ...p, secondary_color: v }))} />
              <ColorField label="لون التمييز" value={theme.accent_color || "#EB2D3C"} onChange={(v) => setTheme((p) => ({ ...p, accent_color: v }))} />
              <ColorField label="خلفية الهيدر" value={theme.header_bg || "#ffffff"} onChange={(v) => setTheme((p) => ({ ...p, header_bg: v }))} />
              <ColorField label="نص الهيدر" value={theme.header_text || "#0F172A"} onChange={(v) => setTheme((p) => ({ ...p, header_text: v }))} />
              <ColorField label="خلفية الفوتر" value={theme.footer_bg || "#1a1a2e"} onChange={(v) => setTheme((p) => ({ ...p, footer_bg: v }))} />
              <ColorField label="نص الفوتر" value={theme.footer_text || "#ffffff"} onChange={(v) => setTheme((p) => ({ ...p, footer_text: v }))} />
              <ColorField label="خلفية الموقع" value={theme.body_bg || "#ffffff"} onChange={(v) => setTheme((p) => ({ ...p, body_bg: v }))} />
              <ColorField label="نص الموقع" value={theme.body_text || "#0F172A"} onChange={(v) => setTheme((p) => ({ ...p, body_text: v }))} />
              <ColorField label="خلفية الأزرار" value={theme.button_bg || "#EB2D3C"} onChange={(v) => setTheme((p) => ({ ...p, button_bg: v }))} />
              <ColorField label="نص الأزرار" value={theme.button_text || "#ffffff"} onChange={(v) => setTheme((p) => ({ ...p, button_text: v }))} />
              <ColorField label="لون الروابط" value={theme.link_color || "#EB2D3C"} onChange={(v) => setTheme((p) => ({ ...p, link_color: v }))} />
              <ColorField label="خلفية السايدبار" value={theme.sidebar_bg || "#1a1a2e"} onChange={(v) => setTheme((p) => ({ ...p, sidebar_bg: v }))} />
              <ColorField label="نص السايدبار" value={theme.sidebar_text || "#ffffff"} onChange={(v) => setTheme((p) => ({ ...p, sidebar_text: v }))} />
            </div>
          </div>

          {features.theme_toggle === true && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                <Moon className="w-4 h-4 text-violet-600" />
                الوضع الداكن (للزوار)
              </h3>
              <p className="text-xs text-[#64748B]">
                عند تفعيل ميزة تبديل الوضع، يمكن توليد ألوان داكنة تلقائياً من ألوان الوضع الفاتح أو ضبطها يدوياً.
              </p>
              {(() => {
                const tm = (theme.theme_mode || {}) as TenantThemeModeSettings
                const dark = (tm.dark || {}) as Partial<TenantFullTheme>
                const patchThemeMode = (patch: Partial<TenantThemeModeSettings>) =>
                  setTheme((p) => ({
                    ...p,
                    theme_mode: { auto_generate_dark: true, default_mode: "light", ...tm, ...patch },
                  }))
                const patchDark = (key: keyof TenantFullTheme, value: string) =>
                  patchThemeMode({
                    dark: { ...dark, [key]: value },
                    auto_generate_dark: false,
                  })
                const lightSnapshot = theme as TenantFullTheme
                return (
                  <>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          patchThemeMode({
                            auto_generate_dark: tm.auto_generate_dark === false,
                          })
                        }
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                          tm.auto_generate_dark !== false
                            ? "border-violet-200 bg-violet-50 text-violet-700"
                            : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-md flex items-center justify-center ${tm.auto_generate_dark !== false ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                          {tm.auto_generate_dark !== false && <Check className="w-3 h-3 text-white" />}
                        </div>
                        توليد الألوان الداكنة تلقائياً
                      </button>
                      <select
                        value={tm.default_mode === "dark" ? "dark" : "light"}
                        onChange={(e) =>
                          patchThemeMode({
                            default_mode: e.target.value as "light" | "dark",
                          })
                        }
                        className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none bg-white focus:border-violet-400"
                      >
                        <option value="light">الافتراضي: فاتح</option>
                        <option value="dark">الافتراضي: داكن</option>
                      </select>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-xl gap-2"
                        onClick={() =>
                          patchThemeMode({
                            dark: generateDarkThemeFromLight(lightSnapshot),
                            auto_generate_dark: false,
                          })
                        }
                      >
                        <RefreshCw className="w-4 h-4" />
                        توليد من الألوان الفاتحة
                      </Button>
                    </div>
                    {tm.auto_generate_dark === false && (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                        <ColorField label="خلفية الموقع (داكن)" value={dark.body_bg || "#0f1729"} onChange={(v) => patchDark("body_bg", v)} />
                        <ColorField label="نص الموقع (داكن)" value={dark.body_text || "#f1f5f9"} onChange={(v) => patchDark("body_text", v)} />
                        <ColorField label="خلفية الهيدر (داكن)" value={dark.header_bg || "#111827"} onChange={(v) => patchDark("header_bg", v)} />
                        <ColorField label="نص الهيدر (داكن)" value={dark.header_text || "#ffffff"} onChange={(v) => patchDark("header_text", v)} />
                        <ColorField label="خلفية الفوتر (داكن)" value={dark.footer_bg || "#0b1220"} onChange={(v) => patchDark("footer_bg", v)} />
                        <ColorField label="نص الفوتر (داكن)" value={dark.footer_text || "#ffffff"} onChange={(v) => patchDark("footer_text", v)} />
                        <ColorField label="خلفية الأزرار (داكن)" value={dark.button_bg || theme.primary_color || "#EB2D3C"} onChange={(v) => patchDark("button_bg", v)} />
                        <ColorField label="نص الأزرار (داكن)" value={dark.button_text || "#ffffff"} onChange={(v) => patchDark("button_text", v)} />
                        <ColorField label="لون الروابط (داكن)" value={dark.link_color || theme.link_color || "#EB2D3C"} onChange={(v) => patchDark("link_color", v)} />
                      </div>
                    )}
                  </>
                )
              })()}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Settings className="w-4 h-4 text-violet-600" />خطوط الموقع
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">الخط العربي</label>
                <select
                  value={theme.arabic_font || "Cairo"}
                  onChange={(e) => setTheme((p) => ({ ...p, arabic_font: e.target.value }))}
                  className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none"
                >
                  <option value="Cairo">Cairo</option>
                  <option value="Tajawal">Tajawal</option>
                  <option value="Noto Sans Arabic">Noto Sans Arabic</option>
                  <option value="IBM Plex Sans Arabic">IBM Plex Sans Arabic</option>
                  <option value="Almarai">Almarai</option>
                  <option value="Changa">Changa</option>
                  <option value="Readex Pro">Readex Pro</option>
                </select>
                <p className="text-xs text-[#94A3B8] mt-1">يُستخدم للمحتوى العربي</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">الخط الإنجليزي</label>
                <select
                  value={theme.english_font || "Inter"}
                  onChange={(e) => setTheme((p) => ({ ...p, english_font: e.target.value }))}
                  className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none"
                >
                  <option value="Inter">Inter</option>
                  <option value="Poppins">Poppins</option>
                  <option value="Montserrat">Montserrat</option>
                  <option value="Roboto">Roboto</option>
                  <option value="Open Sans">Open Sans</option>
                  <option value="Space Grotesk">Space Grotesk</option>
                  <option value="Lato">Lato</option>
                  <option value="Nunito">Nunito</option>
                  <option value="Raleway">Raleway</option>
                  <option value="Outfit">Outfit</option>
                </select>
                <p className="text-xs text-[#94A3B8] mt-1">يُستخدم للمحتوى الإنجليزي</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ SETTINGS TAB ============ */}
      {tab === "settings" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">إعدادات عامة</h3>

            <button type="button"
              onClick={() => setGeneralSettings((p) => ({ ...p, multi_trainer: !p.multi_trainer }))}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                generalSettings.multi_trainer !== false
                  ? "border-violet-200 bg-violet-50 text-violet-700"
                  : "border-[#E2E8F0] bg-white text-[#94A3B8]"
              }`}>
              <div>
                <span className="block">منصة متعددة المدربين</span>
                <span className="text-xs opacity-70">عند الإيقاف: إخفاء صفحات المدربين وخيار تسجيلهم</span>
              </div>
              <div className={`w-10 h-5 rounded-full transition-all relative ${generalSettings.multi_trainer !== false ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${generalSettings.multi_trainer !== false ? "right-0.5" : "right-5"}`} />
              </div>
            </button>

            <button type="button"
              onClick={() => setGeneralSettings((p) => ({ ...p, show_categories_in_header: !p.show_categories_in_header }))}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                generalSettings.show_categories_in_header !== false
                  ? "border-violet-200 bg-violet-50 text-violet-700"
                  : "border-[#E2E8F0] bg-white text-[#94A3B8]"
              }`}>
              <span>عرض التصنيفات في الهيدر</span>
              <div className={`w-10 h-5 rounded-full transition-all relative ${generalSettings.show_categories_in_header !== false ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${generalSettings.show_categories_in_header !== false ? "right-0.5" : "right-5"}`} />
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setGeneralSettings((p) => ({
                  ...p,
                  navbar_top_bar_enabled: p.navbar_top_bar_enabled === false ? true : false,
                }))
              }
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                generalSettings.navbar_top_bar_enabled !== false
                  ? "border-violet-200 bg-violet-50 text-violet-700"
                  : "border-[#E2E8F0] bg-white text-[#94A3B8]"
              }`}
            >
              <div>
                <span className="block">الشريط العلوي فوق الناف بار</span>
                <span className="text-xs opacity-70">الهاتف، البريد، الشعار، ومبدّل اللغة</span>
              </div>
              <div className={`w-10 h-5 rounded-full transition-all relative ${generalSettings.navbar_top_bar_enabled !== false ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${generalSettings.navbar_top_bar_enabled !== false ? "right-0.5" : "right-5"}`} />
              </div>
            </button>

            <Link
              href={`/super-admin/settings?tenantId=${encodeURIComponent(tenantId)}`}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-violet-200 bg-violet-50/60 text-sm font-medium text-violet-800 hover:bg-violet-50 transition-all"
            >
              <div>
                <span className="block font-semibold">أوضاع الشراء لهذه المنصة</span>
                <span className="text-xs opacity-80">
                  شراء الدورة، حزمة التصنيف، الاشتراكات، الفصل، الدرس
                </span>
              </div>
              <span className="text-xs font-bold shrink-0">Purchase modes →</span>
            </Link>

            <button
              type="button"
              onClick={() =>
                setGeneralSettings((p) => ({ ...p, sequential_lessons_enabled: p.sequential_lessons_enabled !== false ? false : true }))
              }
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                generalSettings.sequential_lessons_enabled !== false
                  ? "border-violet-200 bg-violet-50 text-violet-700"
                  : "border-[#E2E8F0] bg-white text-[#94A3B8]"
              }`}
            >
              <div>
                <span className="block">إجبار ترتيب الدروس (يجب إنهاء الدرس قبل التالي)</span>
                <span className="text-xs opacity-70">عند التعطيل يستطيع الطالب فتح أي درس داخل المحتوى الذي يملكه</span>
              </div>
              <div className={`w-10 h-5 rounded-full transition-all relative ${generalSettings.sequential_lessons_enabled !== false ? "bg-violet-600" : "bg-[#E2E8F0]"}`}>
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${generalSettings.sequential_lessons_enabled !== false ? "right-0.5" : "right-5"}`} />
              </div>
            </button>

          </div>
        </div>
      )}

      {/* ============ PAYMENT TAB ============ */}
      {tab === "payment" && (
        <div className="space-y-5">
          {paymentMsg && (
            <div className={`px-4 py-3 rounded-xl text-sm font-medium border ${
              paymentMsg.type === "success"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-red-50 text-red-700 border-red-200"
            }`}>
              {paymentMsg.text}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">بوابة Fawaterak</h3>
            <p className="text-xs text-[#94A3B8]">
              يمكنك تفعيل أو تعطيل بوابة فواتيرك لكل منصة، مع إدارة بيانات الربط من لوحة السوبر أدمن.
            </p>

            <button
              type="button"
              onClick={() => setPaymentSettings((p) => ({ ...p, fawaterakEnabled: !p.fawaterakEnabled }))}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                paymentSettings.fawaterakEnabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-[#E2E8F0] bg-white text-[#94A3B8]"
              }`}
            >
              <div>
                <span className="block">تفعيل فواتيرك</span>
                <span className="text-xs opacity-70">عند التعطيل لن تظهر طريقة فواتيرك في صفحة الدفع</span>
              </div>
              <div className={`w-10 h-5 rounded-full transition-all relative ${paymentSettings.fawaterakEnabled ? "bg-emerald-600" : "bg-[#E2E8F0]"}`}>
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${paymentSettings.fawaterakEnabled ? "right-0.5" : "right-5"}`} />
              </div>
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">API Key</label>
                <input
                  value={paymentSettings.fawaterakApiKey}
                  onChange={(e) => setPaymentSettings((p) => ({ ...p, fawaterakApiKey: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                  placeholder="Fawaterak API Key"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Secret Key</label>
                <input
                  type="password"
                  value={paymentSettings.fawaterakSecretKey}
                  onChange={(e) => setPaymentSettings((p) => ({ ...p, fawaterakSecretKey: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                  placeholder="Fawaterak Secret Key"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Merchant Code</label>
                <input
                  value={paymentSettings.fawaterakMerchantCode}
                  onChange={(e) => setPaymentSettings((p) => ({ ...p, fawaterakMerchantCode: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                  placeholder="Merchant Code"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={savePaymentSettings}
                disabled={paymentSaving}
                className="bg-violet-600 hover:bg-violet-700 rounded-xl gap-2"
              >
                <Save className="w-4 h-4" />
                {paymentSaving ? "جاري الحفظ..." : "حفظ إعدادات الدفع"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ============ REGISTRATION TAB ============ */}
      {tab === "registration" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">أنواع التسجيل المتاحة</h3>
            <p className="text-xs text-[#94A3B8]">المفعّل يظهر في صفحة التسجيل والمعطّل يختفي</p>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(REGISTRATION_LABELS).map(([key, label]) => (
                <button key={key} type="button"
                  onClick={() => setRegistrationConfig((p) => ({ ...p, [key]: !p[key] }))}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                    registrationConfig[key] !== false
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                  }`}>
                  <span>{label}</span>
                  <div className={`w-10 h-5 rounded-full transition-all relative ${registrationConfig[key] !== false ? "bg-emerald-600" : "bg-[#E2E8F0]"}`}>
                    <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${registrationConfig[key] !== false ? "right-0.5" : "right-5"}`} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">طريقة تسجيل الدخول</h3>
            <div className="flex gap-3">
              {[
                { value: "email", label: "بريد إلكتروني فقط" },
                { value: "phone", label: "رقم الموبايل فقط" },
                { value: "both", label: "كلاهما" },
              ].map((opt) => (
                <button key={opt.value} type="button"
                  onClick={() => setLoginConfig({ method: opt.value })}
                  className={`flex-1 px-3 py-3 rounded-xl border text-sm font-medium transition-all text-center ${
                    loginConfig.method === opt.value
                      ? "border-violet-200 bg-violet-50 text-violet-700"
                      : "border-[#E2E8F0] bg-white text-[#94A3B8]"
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">حقول تسجيل إضافية</h3>
            <p className="text-xs text-[#94A3B8]">حقول مخصصة تظهر في إنشاء الحساب وتعمل مع فلتر التقارير</p>
            {customFields.map((f, i) => (
              <div key={i} className="flex items-center gap-2 bg-[#F8FAFC] rounded-xl px-3 py-2">
                <span className="text-sm font-medium text-[#0F172A] flex-1">{f.name}</span>
                <span className="text-xs text-[#94A3B8]">{FIELD_TYPES.find((t) => t.value === f.type)?.label}</span>
                {f.required && <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-lg">مطلوب</span>}
                <button type="button" onClick={() => setCustomFields((p) => p.filter((_, idx) => idx !== i))}
                  className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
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
                    {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              {newField.type === "select" && (
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">الخيارات (مفصولة بفاصلة)</label>
                  <input value={newField.options?.join(", ") || ""}
                    onChange={(e) => setNewField((p) => ({ ...p, options: e.target.value.split(",").map((s) => s.trim()) }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400" />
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
          </div>
        </div>
      )}

      {/* ============ ADMINS TAB ============ */}
      {tab === "admins" && (
        <div className="space-y-5">
          {adminMsg && (
            <div className={`px-4 py-3 rounded-xl text-sm font-medium border ${
              adminMsg.type === "success"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-red-50 text-red-700 border-red-200"
            }`}>
              {adminMsg.text}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A]">مدراء المنصة</h3>
              <span className="text-xs text-[#94A3B8]">{tenant?.adminUsers?.length || 0} مدير</span>
            </div>
            <div className="space-y-2">
              {tenant?.adminUsers?.length ? tenant.adminUsers.map((admin: any) => (
                <div key={admin.id} className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2 border border-[#E2E8F0]/60">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">{admin.name}</p>
                    <p className="text-xs text-[#64748B]" dir="ltr">{admin.email}</p>
                  </div>
                  <span className="text-[10px] px-2 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200">
                    {admin.status === "ACTIVE" ? "نشط" : admin.status}
                  </span>
                </div>
              )) : (
                <p className="text-xs text-[#94A3B8] text-center py-3">لا يوجد مدراء إضافيون بعد</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">إنشاء حساب مدير جديد</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">الاسم</label>
                <input
                  value={adminForm.name}
                  onChange={(e) => setAdminForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                  placeholder="اسم المدير"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={adminForm.email}
                  onChange={(e) => setAdminForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                  placeholder="admin@example.com"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">كلمة المرور</label>
                <input
                  type="password"
                  value={adminForm.password}
                  onChange={(e) => setAdminForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                  placeholder="6+ characters"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                onClick={handleCreateAdmin}
                disabled={adminCreating || !adminForm.name.trim() || !adminForm.email.trim() || !adminForm.password.trim()}
                className="bg-violet-600 hover:bg-violet-700 rounded-xl gap-2"
              >
                {adminCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {adminCreating ? "جاري الإنشاء..." : "إنشاء حساب المدير"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ============ CATEGORIES TAB ============ */}
      {tab === "categories" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A]">تصنيفات المنصة</h3>
              <span className="text-xs text-[#94A3B8]">{categories.length} تصنيف</span>
            </div>

            {/* Category Tree */}
            <div className="space-y-2">
              {rootCategories.length === 0 && categories.length === 0 && (
                <p className="text-xs text-[#94A3B8] text-center py-4">لا توجد تصنيفات بعد</p>
              )}
              {rootCategories.map((cat: any) => {
                const children = getChildren(cat.id)
                const isExpanded = expandedCats.has(cat.id)
                return (
                  <div key={cat.id} className="space-y-1">
                    {/* Parent Category */}
                    <div className="flex items-center gap-2 bg-[#F8FAFC] rounded-xl px-4 py-2.5 group hover:bg-violet-50/50 transition-colors">
                      {children.length > 0 ? (
                        <button type="button" onClick={() => toggleExpandCat(cat.id)} className="text-[#94A3B8] hover:text-violet-600">
                          <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? "" : "-rotate-90"}`} />
                        </button>
                      ) : (
                        <div className="w-4" />
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-[#0F172A]">{cat.name}</span>
                        {cat.nameEn && <span className="text-xs text-[#94A3B8] mr-2">({cat.nameEn})</span>}
                        {children.length > 0 && (
                          <span className="text-[10px] bg-violet-100 text-violet-600 px-1.5 py-0.5 rounded-md mr-2">{children.length} فرعي</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button type="button" onClick={() => startAddSubCategory(cat.id)}
                          className="p-1.5 rounded-lg hover:bg-violet-100 text-violet-500" title="إضافة تصنيف فرعي">
                          <FolderPlus className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => startEditCategory(cat)}
                          className="p-1.5 rounded-lg hover:bg-blue-100 text-blue-500" title="تعديل">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => deleteCategory(cat.id)}
                          className="p-1.5 rounded-lg hover:bg-red-100 text-red-400 hover:text-red-600" title="حذف">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Children */}
                    {isExpanded && children.length > 0 && (
                      <div className="mr-6 border-r-2 border-violet-200/60 pr-3 space-y-1">
                        {children.map((sub: any) => (
                          <div key={sub.id} className="flex items-center gap-2 bg-white rounded-xl px-3 py-2 border border-[#E2E8F0]/60 group hover:border-violet-200 transition-colors">
                            <div className="w-1.5 h-1.5 rounded-full bg-violet-300 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <span className="text-sm text-[#0F172A]">{sub.name}</span>
                              {sub.nameEn && <span className="text-xs text-[#94A3B8] mr-2">({sub.nameEn})</span>}
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button type="button" onClick={() => startEditCategory(sub)}
                                className="p-1 rounded-lg hover:bg-blue-100 text-blue-500">
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button type="button" onClick={() => deleteCategory(sub.id)}
                                className="p-1 rounded-lg hover:bg-red-100 text-red-400 hover:text-red-600">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Add Category Form */}
            <div className="bg-[#F8FAFC] rounded-xl p-4 space-y-3 border border-[#E2E8F0]/60">
              <h4 className="text-xs font-semibold text-[#64748B]">إضافة تصنيف جديد</h4>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-[#94A3B8] mb-1">الاسم (عربي) *</label>
                  <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCategory() } }}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400"
                    placeholder="مثال: البرمجة" />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-[#94A3B8] mb-1">الاسم (إنجليزي)</label>
                  <input value={newCategoryEn} onChange={(e) => setNewCategoryEn(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-violet-400"
                    placeholder="e.g. Programming" dir="ltr" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-medium text-[#94A3B8] mb-1">التصنيف الأب (اختياري)</label>
                <select value={newCategoryParent || ""}
                  onChange={(e) => setNewCategoryParent(e.target.value || null)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none bg-white focus:border-violet-400">
                  <option value="">— تصنيف رئيسي —</option>
                  {rootCategories.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}{c.nameEn ? ` (${c.nameEn})` : ""}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end">
                <Button type="button" onClick={addCategory} disabled={!newCategory.trim()}
                  className="rounded-xl bg-violet-600 hover:bg-violet-700 gap-1 text-sm">
                  <Plus className="w-4 h-4" />{newCategoryParent ? "إضافة تصنيف فرعي" : "إضافة تصنيف رئيسي"}
                </Button>
              </div>
            </div>
          </div>

          {/* Edit Category Modal */}
          {editingCat && (
            <div className="bg-white rounded-2xl border border-blue-200 p-5 space-y-4 shadow-lg">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0F172A]">تعديل التصنيف: {editingCat.name}</h3>
                <button type="button" onClick={() => setEditingCat(null)} className="text-[#94A3B8] hover:text-[#0F172A]">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">الاسم (عربي)</label>
                  <input value={editCatName} onChange={(e) => setEditCatName(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-blue-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">الاسم (إنجليزي)</label>
                  <input value={editCatNameEn} onChange={(e) => setEditCatNameEn(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-blue-400" dir="ltr" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">التصنيف الأب</label>
                <select value={editCatParent || ""}
                  onChange={(e) => setEditCatParent(e.target.value || null)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none bg-white focus:border-blue-400">
                  <option value="">— تصنيف رئيسي —</option>
                  {rootCategories.filter((c: any) => c.id !== editingCat.id).map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}{c.nameEn ? ` (${c.nameEn})` : ""}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" size="sm" onClick={() => setEditingCat(null)} className="rounded-xl">إلغاء</Button>
                <Button size="sm" onClick={updateCategory} className="rounded-xl bg-blue-600 hover:bg-blue-700 gap-1">
                  <Check className="w-3.5 h-3.5" />حفظ التعديلات
                </Button>
              </div>
            </div>
          )}

          <div className="bg-gradient-to-br from-indigo-50 to-violet-50 rounded-2xl p-5 border border-indigo-100 space-y-4">
            <h3 className="text-sm font-bold text-indigo-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />إنشاء دورات تجريبية بالذكاء الاصطناعي
            </h3>
            <p className="text-xs text-indigo-600">سيتم إنشاء دورة مجانية ودورة مدفوعة بناءً على وصف المنصة</p>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">مفتاح OpenAI (اختياري)</label>
              <input type="password" value={openaiKey} onChange={(e) => setOpenaiKey(sanitizeApiKey(e.target.value))}
                placeholder="sk-..." className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm outline-none focus:border-indigo-400" />
            </div>
            <Button onClick={handleGenerateAICourses} disabled={aiCourseLoading}
              className="bg-indigo-600 hover:bg-indigo-700 rounded-xl text-sm gap-2">
              <BookOpen className="w-4 h-4" />{aiCourseLoading ? "جاري الإنشاء..." : "إنشاء دورات تجريبية"}
            </Button>
          </div>
        </div>
      )}

      {/* ============ DOMAIN TAB ============ */}
      {tab === "domain" && (
        <div className="space-y-5">
          {domainMsg && (
            <div className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium ${
              domainMsg.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
              domainMsg.type === "error" ? "bg-red-50 text-red-700 border border-red-200" :
              "bg-blue-50 text-blue-700 border border-blue-200"
            }`}>
              {domainMsg.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> :
               domainMsg.type === "error" ? <AlertCircle className="w-4 h-4 shrink-0" /> :
               <AlertCircle className="w-4 h-4 shrink-0" />}
              <span className="flex-1">{domainMsg.text}</span>
              <button onClick={() => setDomainMsg(null)} className="text-current opacity-50 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Current Status Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Globe className="w-4 h-4 text-violet-600" />حالة الدومين
            </h3>
            <div className="bg-[#F8FAFC] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#64748B]">الدومين الحالي (Subdomain)</span>
                <span className="text-sm font-mono font-medium text-[#0F172A]">
                  {formatTenantPublicLabel(tenant)}
                </span>
              </div>
              {domainInfo?.customDomain && (
                <>
                  <div className="border-t border-[#E2E8F0]" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#64748B]">الدومين المخصص</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-medium text-[#0F172A]">{domainInfo.customDomain}</span>
                      {domainInfo.status === "active" ? (
                        <span className="flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-lg">
                          <CheckCircle2 className="w-3 h-3" />متصل
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-lg">
                          <AlertCircle className="w-3 h-3" />في انتظار DNS
                        </span>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Add / Manage Domain */}
          {!domainInfo?.customDomain ? (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-5 border border-blue-100 space-y-4">
              <h3 className="text-sm font-bold text-blue-800 flex items-center gap-2">
                <Link2 className="w-4 h-4" />ربط دومين مخصص
              </h3>
              <p className="text-xs text-blue-600">
                أدخل الدومين الذي تريد ربطه بهذه المنصة. سيتم عرض سجلات DNS المطلوبة بعد الإضافة.
              </p>
              <div className="flex gap-2">
                <input
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddDomain() } }}
                  className="flex-1 rounded-xl border border-blue-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 font-mono"
                  placeholder="example.com"
                  dir="ltr"
                />
                <Button onClick={handleAddDomain} disabled={domainLoading || !domainInput.trim()}
                  className="bg-blue-600 hover:bg-blue-700 rounded-xl gap-2">
                  {domainLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  إضافة الدومين
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* DNS Records */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
                <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                  <Shield className="w-4 h-4 text-violet-600" />سجلات DNS المطلوبة
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  أضف هذه السجلات في لوحة تحكم DNS الخاصة بمزود الدومين (مثل GoDaddy, Namecheap, Cloudflare)
                </p>

                <div className="space-y-3">
                  {domainInfo.dnsRecords?.map((record: any, i: number) => (
                    <div key={i} className="bg-[#F8FAFC] rounded-xl p-4 space-y-2.5 border border-[#E2E8F0]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                            record.type === "CNAME" ? "bg-violet-100 text-violet-700" : "bg-amber-100 text-amber-700"
                          }`}>
                            {record.type}
                          </span>
                          <span className="text-xs text-[#64748B]">{record.description}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="block text-[10px] uppercase font-semibold text-[#94A3B8] mb-1">Name / Host</span>
                          <div className="flex items-center gap-1.5 bg-white rounded-lg border border-[#E2E8F0] px-3 py-2">
                            <code className="text-xs font-mono text-[#0F172A] flex-1 truncate" dir="ltr">{record.name}</code>
                            <button onClick={() => copyToClipboard(record.name, `name-${i}`)}
                              className="text-[#94A3B8] hover:text-violet-600 transition-colors">
                              {copied === `name-${i}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase font-semibold text-[#94A3B8] mb-1">Value / Target</span>
                          <div className="flex items-center gap-1.5 bg-white rounded-lg border border-[#E2E8F0] px-3 py-2">
                            <code className="text-xs font-mono text-[#0F172A] flex-1 truncate" dir="ltr">{record.value}</code>
                            <button onClick={() => copyToClipboard(record.value, `value-${i}`)}
                              className="text-[#94A3B8] hover:text-violet-600 transition-colors">
                              {copied === `value-${i}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-amber-50 rounded-xl p-3 border border-amber-100">
                  <p className="text-xs text-amber-700 leading-relaxed">
                    <strong>ملاحظة:</strong> قد يستغرق انتشار سجلات DNS من بضع دقائق إلى 48 ساعة حسب مزود الدومين. بعد إضافة السجلات، انتظر قليلاً ثم اضغط "التحقق من الاتصال".
                  </p>
                </div>
              </div>

              {/* Verify & Actions */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
                <h3 className="text-sm font-semibold text-[#0F172A]">إجراءات</h3>
                <div className="flex flex-wrap gap-3">
                  {domainInfo.status !== "active" && (
                    <Button onClick={handleVerifyDomain} disabled={domainVerifying}
                      className="bg-emerald-600 hover:bg-emerald-700 rounded-xl gap-2">
                      {domainVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      {domainVerifying ? "جاري التحقق..." : "التحقق من الاتصال"}
                    </Button>
                  )}
                  {domainInfo.status === "active" && (
                    <a href={`https://${domainInfo.customDomain}`} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" className="rounded-xl gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50">
                        <ExternalLink className="w-4 h-4" />فتح الدومين
                      </Button>
                    </a>
                  )}
                  <Button onClick={handleRemoveDomain} disabled={domainLoading}
                    variant="outline" className="rounded-xl gap-2 border-red-300 text-red-600 hover:bg-red-50">
                    {domainLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    إزالة الدومين المخصص
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* Help Section */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">كيف يعمل ربط الدومين؟</h3>
            <div className="space-y-2">
              {[
                { step: "1", text: "أدخل الدومين المخصص (مثال: academy.yoursite.com أو learn.company.com)" },
                { step: "2", text: "أضف سجلات DNS (CNAME و TXT) في لوحة تحكم مزود الدومين" },
                { step: "3", text: "انتظر انتشار DNS (قد يستغرق دقائق إلى ساعات)" },
                { step: "4", text: "اضغط 'التحقق من الاتصال' — عند النجاح يتم تفعيل الدومين تلقائياً" },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {item.step}
                  </div>
                  <p className="text-sm text-[#64748B]">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
