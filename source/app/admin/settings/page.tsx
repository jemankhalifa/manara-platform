"use client"

import React, { useMemo, useRef, useState, useEffect } from "react"
import {
  EMPTY_MANUAL_PAYMENT_STATE,
  parseManualPaymentAdminState,
  serializeManualPaymentConfig,
  type ManualPaymentAdminState,
} from "@/lib/manual-payment-config"
import { sanitizeApiKey } from "@/lib/sanitize-api-key"
import { motion } from "framer-motion"
import { useApi, api } from "@/hooks/use-api"
import {
  Settings,
  Globe,
  Mail,
  CreditCard,
  Palette,
  Save,
  Upload,
  Eye,
  EyeOff,
  Loader2,
  Check,
  SendHorizonal,
  Image,
  Phone,
  Share2,
  Presentation,
  MessageSquare,
  MessageCircle,
  Video,
  Percent,
  Bot,
  MapPin,
  Plus,
  Trash2,
  BookOpen,
  Download,
  ClipboardList,
  Key,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { resolveImageUrl } from "@/lib/utils"
import {
  BRANDING_STORAGE_REVISION_KEY,
  clearBrandingCache,
  requestTenantThemeRefresh,
} from "@/lib/platform-config"
import { TENANT_THEME_REFRESH_EVENT } from "@/lib/platform-config"
import { clearCurrencyCache } from "@/lib/currency"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import type { TenantFeatureKey } from "@/lib/tenant-theme"
import { FeatureGate } from "@/components/feature-gate"
import {
  isManaraInstituteTenantConfig,
  isManaraInstituteTenantHost,
} from "@/lib/is-manara-institute-tenant"
import { isAresTenant, isAresTenantHost } from "@/lib/is-ares-tenant"
import {
  parseContactAddressesJson,
  type TenantContactAddress,
} from "@/lib/tenant-contact-settings"
import { getCourseCurrencySelectOptions } from "@/lib/course-currency-options"
import { formatGoalsTargetsAdminUploadError, isGoalsTargetsTenant } from "@/lib/goals-targets"
import { isTmceduTenant } from "@/lib/tmcedu"
import { isSpeakoraTenant } from "@/lib/is-speakora-tenant"

interface SiteLogosState {
  navbar_logo_url: string
  navbar_logo_url_en: string
  footer_logo_url: string
  footer_logo_url_en: string
  navbar_logo_size: string
  footer_logo_size: string
}

const EMPTY_SITE_LOGOS: SiteLogosState = {
  navbar_logo_url: "",
  navbar_logo_url_en: "",
  footer_logo_url: "",
  footer_logo_url_en: "",
  navbar_logo_size: "44",
  footer_logo_size: "44",
}

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const stagger = { animate: { transition: { staggerChildren: 0.05 } } }

const tabs = [
  { key: "account", icon: Image, en: "Account", ar: "الحساب" },
  { key: "general", icon: Globe, en: "General", ar: "عام" },
  { key: "features", icon: Settings, en: "Features", ar: "الميزات" },
  { key: "course_controls", icon: BookOpen, en: "Course Controls", ar: "ضوابط الدورة" },
  { key: "home", icon: Presentation, en: "Home Page", ar: "الصفحة الرئيسية" },
  { key: "branding", icon: Image, en: "Branding", ar: "الهوية والعلامة" },
  { key: "email", icon: Mail, en: "Email", ar: "البريد الإلكتروني" },
  { key: "payment", icon: CreditCard, en: "Payment", ar: "المدفوعات" },
  { key: "zoom", icon: Video, en: "Zoom API", ar: "Zoom API" },
  { key: "teams", icon: Video, en: "Microsoft Teams", ar: "Microsoft Teams" },
  { key: "ai", icon: Bot, en: "AI", ar: "الذكاء الاصطناعي" },
  { key: "appearance", icon: Palette, en: "Appearance", ar: "المظهر" },
  { key: "contact", icon: MapPin, en: "Contact Page", ar: "صفحة التواصل" },
]

const PRIMARY_COLORS = ["#2563EB", "#0EA5E9", "#8B5CF6", "#059669", "#F59E0B", "#EC4899"]
const SECONDARY_COLORS = ["#f65404", "#F59E0B", "#EC4899", "#8B5CF6", "#059669", "#0EA5E9"]
const BUTTON_STYLES = [
  { value: "rounded-xl", en: "Rounded", ar: "مستدير" },
  { value: "rounded-lg", en: "Semi-Rounded", ar: "شبه مستدير" },
  { value: "rounded-md", en: "Square", ar: "مربع" },
]

const COURSE_CONTROL_SETTING_KEYS = [
  "course_age",
  "course_level",
  "course_details",
  "course_learning_outcomes",
  "course_duration",
  "demo_class_booking",
] as const satisfies readonly TenantFeatureKey[]

const COURSE_CONTROL_SETTING_ITEMS: {
  key: (typeof COURSE_CONTROL_SETTING_KEYS)[number]
  en: string
  ar: string
}[] = [
  { key: "course_age", en: "Student age (range + label)", ar: "عمر الطالب" },
  { key: "course_level", en: "Course level", ar: "مستوى الدورة" },
  { key: "course_details", en: "Course details section", ar: "تفاصيل الدورة" },
  { key: "course_learning_outcomes", en: "Learning outcomes", ar: "مخرجات التعلم" },
  { key: "course_duration", en: "Course duration", ar: "مدة الدورة" },
  { key: "demo_class_booking", en: "Demo class booking", ar: "حجز الحصة التجريبية" },
]

interface GeneralState {
  platformName: string
  siteUrl: string
  defaultLanguage: string
  currency: string
  timezone: string
  supportEmail: string
}

interface EmailState {
  emailProvider: string
  fromEmail: string
  smtpHost: string
  smtpPort: string
  smtpUsername: string
  smtpPassword: string
}

interface PaymentState {
  stripeEnabled: boolean
  paypalEnabled: boolean
  tapEnabled: boolean
  adminApprovalEnabled: boolean
  couponEnabled: boolean
  /** When false, students cannot add single lessons to cart / buy lessons separately (tenant generalSettings). */
  lessonPurchaseEnabled: boolean
  /** Platform-wide: monthly timed access vs forever. */
  studentAccessMode: "monthly" | "forever"
  studentAccessDurationDays: number
  subscriptionExpiryAlertDays: number
  stripePublicKey: string
  stripeSecretKey: string
  platformCommission: number
  manualPayment: ManualPaymentAdminState
}

interface AppearanceState {
  primaryColor: string
  secondaryColor: string
  fontFamily: string
  buttonStyle: string
  customCss: string
}

interface AIState {
  enabled: boolean
  provider: string
  apiKey: string
  model: string
  systemPrompt: string
  temperature: string
}

interface BrandingState {
  platformName: string
  logo: string
  headerColor: string
  footerColor: string
  contactPhone: string
  contactEmail: string
  contactAddress: string
  whatsapp: string
  stickyWhatsappEnabled: boolean
  footerEmailVisible: boolean
  socialTwitter: string
  socialLinkedin: string
  socialYoutube: string
  socialFacebook: string
  socialInstagram: string
}

export default function SettingsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { user, refreshUser, showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const contactMapFeatureEnabled = themeCtx?.isFeatureEnabled("contact_map") === true
  const inquiryFormsFeatureEnabled = themeCtx?.isFeatureEnabled("contact_inquiry_forms") === true
  const manualPaymentFeatureEnabled = themeCtx?.isFeatureEnabled("manual_payment_methods") === true
  const accessCodesFeatureEnabled = themeCtx?.isFeatureEnabled("access_codes") === true
  const teamsIntegrationEnabled = themeCtx?.isFeatureEnabled("teams_integration") === true
  const [manaraHost, setManaraHost] = useState(false)
  const [activeTab, setActiveTab] = useState("account")
  const [showSmtpPass, setShowSmtpPass] = useState(false)
  const [showAiApiKey, setShowAiApiKey] = useState(false)
  const [showTeamsSecret, setShowTeamsSecret] = useState(false)
  const [savingTab, setSavingTab] = useState<string | null>(null)
  const [teamsConnecting, setTeamsConnecting] = useState(false)
  const [teamsDisconnecting, setTeamsDisconnecting] = useState(false)
  const [teamsRedirectHint, setTeamsRedirectHint] = useState("")
  const [testingEmail, setTestingEmail] = useState(false)
  const [testEmailTo, setTestEmailTo] = useState("")
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string>("")

  const { data: settingsRes, loading: fetching } = useApi(() => api.getAdminSettings())
  const settings = (settingsRes as Record<string, string> | undefined) ?? {}

  const { data: ssRes } = useApi(() => api.getAdminSuccessStories())
  const { data: heroSliderRes } = useApi(() => api.getAdminHeroSlider())
  const ssBlock = (ssRes as any)?.block ?? (ssRes as any)?.data?.block ?? null
  const ssData = (ssBlock?.data && typeof ssBlock.data === "object") ? ssBlock.data : {}
  const [ssTitleAr, setSsTitleAr] = useState("")
  const [ssTitleEn, setSsTitleEn] = useState("")
  const [ssSubtitleAr, setSsSubtitleAr] = useState("")
  const [ssSubtitleEn, setSsSubtitleEn] = useState("")
  const [ssSpeedSeconds, setSsSpeedSeconds] = useState("28")
  const [ssItems, setSsItems] = useState<Array<{ label: string; text: string; imageUrl: string; videoUrl: string }>>([])
  const [heroSliderItems, setHeroSliderItems] = useState<string[]>([])
  const [aboutCtaHighlightAr, setAboutCtaHighlightAr] = useState("")
  const [aboutCtaHighlightEn, setAboutCtaHighlightEn] = useState("")
  const [ctaWhatsappNumber, setCtaWhatsappNumber] = useState("")
  const [catalogEnabled, setCatalogEnabled] = useState(false)
  const [companyProfilePdfUrl, setCompanyProfilePdfUrl] = useState("")
  const [uploadingCompanyProfilePdf, setUploadingCompanyProfilePdf] = useState(false)
  const [savingCompanyProfilePdf, setSavingCompanyProfilePdf] = useState(false)
  const companyProfilePdfInputRef = useRef<HTMLInputElement>(null)
  const [aresHost, setAresHost] = useState(false)
  const [gtHeroCardImageUrl, setGtHeroCardImageUrl] = useState("")
  const [uploadingGtHeroCardImage, setUploadingGtHeroCardImage] = useState(false)
  const gtHeroCardImageInputRef = useRef<HTMLInputElement>(null)
  const [siteLogos, setSiteLogos] = useState<SiteLogosState>(EMPTY_SITE_LOGOS)
  const [uploadingSiteLogoKey, setUploadingSiteLogoKey] = useState<string | null>(null)
  const siteLogoInputRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const goalsTargetsTenant = isGoalsTargetsTenant(
    themeCtx?.config?.tenantRequestHost ||
      (typeof window !== "undefined" ? window.location.host : ""),
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const tmceduTenant = isTmceduTenant(
    themeCtx?.config?.tenantRequestHost ||
      (typeof window !== "undefined" ? window.location.host : ""),
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const speakoraTenant = isSpeakoraTenant(
    themeCtx?.config,
    themeCtx?.config?.tenantRequestHost ||
      (typeof window !== "undefined" ? window.location.host : "")
  )
  const aresTenant =
    aresHost || isAresTenant(themeCtx?.config, themeCtx?.config?.tenantRequestHost)

  useEffect(() => {
    if (!tmceduTenant) return
    let cancelled = false
    const sc = themeCtx?.config?.siteContent || {}
    api
      .getAdminSiteLogos()
      .then((res) => {
        if (cancelled) return
        const data = (res as any)?.data ?? res ?? {}
        setSiteLogos({
          navbar_logo_url: String(data.navbar_logo_url || sc.navbar_logo_url || ""),
          navbar_logo_url_en: String(data.navbar_logo_url_en || sc.navbar_logo_url_en || ""),
          footer_logo_url: String(data.footer_logo_url || sc.footer_logo_url || sc.footer_logo || ""),
          footer_logo_url_en: String(data.footer_logo_url_en || sc.footer_logo_url_en || ""),
          navbar_logo_size: String(data.navbar_logo_size || sc.navbar_logo_size || "44"),
          footer_logo_size: String(data.footer_logo_size || sc.footer_logo_size || "44"),
        })
      })
      .catch(() => {
        if (cancelled) return
        setSiteLogos({
          navbar_logo_url: String(sc.navbar_logo_url || ""),
          navbar_logo_url_en: String(sc.navbar_logo_url_en || ""),
          footer_logo_url: String(sc.footer_logo_url || sc.footer_logo || ""),
          footer_logo_url_en: String(sc.footer_logo_url_en || ""),
          navbar_logo_size: String(sc.navbar_logo_size || "44"),
          footer_logo_size: String(sc.footer_logo_size || "44"),
        })
      })
    return () => {
      cancelled = true
    }
  }, [tmceduTenant, themeCtx?.config?.siteContent])

  useEffect(() => {
    if (!ssBlock) return
    const d = ssData || {}
    setSsTitleAr(String(d?.title?.ar ?? ""))
    setSsTitleEn(String(d?.title?.en ?? ""))
    setSsSubtitleAr(String(d?.subtitle?.ar ?? ""))
    setSsSubtitleEn(String(d?.subtitle?.en ?? ""))
    setSsSpeedSeconds(String(d?.speedSeconds ?? 28))
    const nextItems = Array.isArray(d.items)
      ? d.items.map((x: any) => ({
          label: String(x?.label ?? x?.name ?? (isAr ? "طالب" : "Student")),
          text: typeof x?.text === "string" ? x.text : (typeof x?.story === "string" ? x.story : ""),
          imageUrl: String(x?.imageUrl ?? x?.image_url ?? ""),
          videoUrl: String(x?.videoUrl ?? x?.video_url ?? ""),
        }))
      : []
    setSsItems(nextItems.length ? nextItems : [{ label: isAr ? "طالب" : "Student", text: "", imageUrl: "", videoUrl: "" }])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ssRes, isAr])

  useEffect(() => {
    const raw = (heroSliderRes as any)?.data ?? heroSliderRes ?? {}
    setCatalogEnabled(raw?.catalog_enabled === "true" || raw?.catalog_enabled === true)
    setCompanyProfilePdfUrl(typeof raw?.company_profile_pdf_url === "string" ? raw.company_profile_pdf_url : "")
    setGtHeroCardImageUrl(typeof raw?.gt_hero_card_image_url === "string" ? raw.gt_hero_card_image_url : "")
    setAboutCtaHighlightAr(typeof raw?.about_cta_highlight_ar === "string" ? raw.about_cta_highlight_ar : "")
    setAboutCtaHighlightEn(typeof raw?.about_cta_highlight_en === "string" ? raw.about_cta_highlight_en : "")
    setCtaWhatsappNumber(typeof raw?.cta_whatsapp_number === "string" ? raw.cta_whatsapp_number : "")
    const heroImagesRaw = typeof raw?.hero_images_json === "string" ? raw.hero_images_json : ""
    if (!heroImagesRaw.trim()) {
      setHeroSliderItems([])
      return
    }
    try {
      const parsed = JSON.parse(heroImagesRaw)
      if (Array.isArray(parsed)) {
        setHeroSliderItems(parsed.map((x: unknown) => String(x || "").trim()).filter(Boolean))
        return
      }
    } catch {
      // fallback to line-separated format
    }
    setHeroSliderItems(
      heroImagesRaw
        .split("\n")
        .map((x: string) => x.trim())
        .filter(Boolean)
    )
  }, [heroSliderRes])

  const currentAvatarSrc = useMemo(() => {
    const base = resolveImageUrl(user?.avatar ?? "/user-avatar.png", "/user-avatar.png")
    return avatarPreviewUrl || base
  }, [avatarPreviewUrl, user?.avatar])

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl)
    }
  }, [avatarPreviewUrl])

  const [general, setGeneral] = useState<GeneralState>({
    platformName: "",
    siteUrl: "",
    defaultLanguage: "ar",
    currency: "USD",
    timezone: "UTC+3",
    supportEmail: "",
  })

  const [email, setEmail] = useState<EmailState>({
    emailProvider: "smtp",
    fromEmail: "",
    smtpHost: "",
    smtpPort: "587",
    smtpUsername: "",
    smtpPassword: "",
  })

  const [payment, setPayment] = useState<PaymentState>({
    stripeEnabled: true,
    paypalEnabled: false,
    tapEnabled: true,
    adminApprovalEnabled: true,
    couponEnabled: true,
    lessonPurchaseEnabled: false,
    studentAccessMode: "forever",
    studentAccessDurationDays: 30,
    subscriptionExpiryAlertDays: 7,
    stripePublicKey: "",
    stripeSecretKey: "",
    platformCommission: 30,
    manualPayment: { ...EMPTY_MANUAL_PAYMENT_STATE },
  })

  const [appearance, setAppearance] = useState<AppearanceState>({
    primaryColor: "#2563EB",
    secondaryColor: "#f65404",
    fontFamily: "inter",
    buttonStyle: "rounded-xl",
    customCss: "",
  })

  const [instructorsEnabled, setInstructorsEnabled] = useState(true)
  const [courseControls, setCourseControls] = useState({
    course_age: false,
    course_level: false,
    course_details: false,
    course_learning_outcomes: false,
    course_duration: false,
    demo_class_booking: false,
  })
  const [videoWatermarkEnabled, setVideoWatermarkEnabled] = useState(false)
  const [chatEnabled, setChatEnabled] = useState(true)
  const [registrationEnabled, setRegistrationEnabled] = useState(true)

  const [zoom, setZoom] = useState({
    zoomClientId: "",
    zoomClientSecret: "",
    zoomAccountId: "",
  })

  const [teams, setTeams] = useState({
    enabled: false,
    clientId: "",
    clientSecret: "",
    azureTenantId: "",
    connected: false,
    connectedEmail: "",
  })

  const [ai, setAi] = useState<AIState>({
    enabled: false,
    provider: "openai",
    apiKey: "",
    model: "gpt-4o-mini",
    systemPrompt: "",
    temperature: "0.3",
  })

  const [contactAddresses, setContactAddresses] = useState<TenantContactAddress[]>([
    { address: "", addressAr: "" },
  ])

  useEffect(() => {
    if (typeof window === "undefined") return
    setManaraHost(isManaraInstituteTenantHost(window.location.hostname))
  }, [])

  const isManaraTenant =
    manaraHost || isManaraInstituteTenantConfig(themeCtx?.config)

  const isSuperAdminCourseControlAllowed = (key: (typeof COURSE_CONTROL_SETTING_KEYS)[number]) => {
    const fromAllowed = themeCtx?.config?.course_controls_allowed?.[key] === true
    const fromFeatures = themeCtx?.isFeatureEnabled(key) === true
    return fromAllowed || fromFeatures
  }

  const hasAnyCourseControlAllowed = useMemo(() => {
    if (!themeCtx || themeCtx.loading) return false
    return COURSE_CONTROL_SETTING_KEYS.some((key) => isSuperAdminCourseControlAllowed(key))
  }, [themeCtx, themeCtx?.config?.course_controls_allowed, themeCtx?.config?.enabled_features])

  const visibleTabs = useMemo(
    () =>
      tabs.filter((t) => {
        if (t.key === "contact" && !isManaraTenant) return false
        if (t.key === "course_controls" && !hasAnyCourseControlAllowed) return false
        if (t.key === "teams" && !teamsIntegrationEnabled) return false
        return true
      }),
    [isManaraTenant, hasAnyCourseControlAllowed, teamsIntegrationEnabled]
  )

  useEffect(() => {
    if (activeTab === "course_controls" && !hasAnyCourseControlAllowed) {
      setActiveTab("features")
    }
    if (activeTab === "teams" && !teamsIntegrationEnabled) {
      setActiveTab("features")
    }
  }, [activeTab, hasAnyCourseControlAllowed, teamsIntegrationEnabled])

  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const tab = params.get("tab")
    const teamsResult = params.get("teams")
    const teamsMsg = params.get("teams_msg")
    if (tab === "teams" && teamsIntegrationEnabled) {
      setActiveTab("teams")
    }
    if (teamsResult === "connected") {
      showToast(isAr ? "تم ربط حساب Microsoft بنجاح" : "Microsoft account connected", "success")
    } else if (teamsResult === "error") {
      showToast(
        teamsMsg || (isAr ? "فشل ربط Microsoft Teams" : "Failed to connect Microsoft Teams"),
        "error"
      )
    }
    if (tab || teamsResult) {
      const url = new URL(window.location.href)
      url.searchParams.delete("tab")
      url.searchParams.delete("teams")
      url.searchParams.delete("teams_msg")
      window.history.replaceState({}, "", url.pathname + url.search)
    }
  }, [teamsIntegrationEnabled])

  const generalCurrencyOptions = useMemo(
    () =>
      getCourseCurrencySelectOptions(isAr ? "ar" : "en", isManaraTenant),
    [isAr, isManaraTenant]
  )

  const [branding, setBranding] = useState<BrandingState>({
    platformName: "Scholigo",
    logo: "/scholigo-logo.png",
    headerColor: "#1d2856",
    footerColor: "#1d2856",
    contactPhone: "",
    contactEmail: "",
    contactAddress: "",
    whatsapp: "",
    stickyWhatsappEnabled: false,
    footerEmailVisible: true,
    socialTwitter: "",
    socialLinkedin: "",
    socialYoutube: "",
    socialFacebook: "",
    socialInstagram: "",
  })

  useEffect(() => {
    if (!settingsRes) return
    const res = settingsRes as Record<string, Record<string, string>>
    const g = res?.general ?? {}
    const e = res?.email ?? {}
    const p = res?.payment ?? {}
    const a = res?.appearance ?? {}
    const b = res?.branding ?? {}
    const f = res?.features ?? {}
    const z = res?.zoom ?? {}
    const aiCfg = res?.ai ?? {}
    setInstructorsEnabled((f.instructors_enabled ?? "true") === "true")
    setVideoWatermarkEnabled((f.video_watermark_enabled ?? "false") === "true")
    setChatEnabled((f.chat_enabled ?? "true") === "true")
    setRegistrationEnabled((f.registration_enabled ?? "true") === "true")
    const cc = res?.course_controls ?? {}
    setCourseControls({
      course_age: cc.course_age === "true",
      course_level: cc.course_level === "true",
      course_details: cc.course_details === "true",
      course_learning_outcomes: cc.course_learning_outcomes === "true",
      course_duration: cc.course_duration === "true",
      demo_class_booking: cc.demo_class_booking === "true",
    })
    setGeneral({
      platformName: g.platform_name ?? g.platformName ?? "Anmka Academy",
      siteUrl: g.site_url ?? g.siteUrl ?? "https://anmka.academy",
      defaultLanguage: g.default_language ?? g.defaultLanguage ?? "ar",
      currency: g.currency ?? "USD",
      timezone: g.timezone ?? "UTC+3",
      supportEmail: g.support_email ?? g.supportEmail ?? "support@anmka.academy",
    })
    setEmail({
      emailProvider: e.provider ?? e.emailProvider ?? "smtp",
      fromEmail: e.from_email ?? e.fromEmail ?? "noreply@anmka.academy",
      smtpHost: e.smtp_host ?? e.smtpHost ?? "smtp.example.com",
      smtpPort: e.smtp_port ?? e.smtpPort ?? "587",
      smtpUsername: e.smtp_username ?? e.smtpUsername ?? "noreply@anmka.academy",
      smtpPassword: e.smtp_password ?? e.smtpPassword ?? "",
    })
    setPayment({
      stripeEnabled: (p.stripe_enabled ?? p.stripeEnabled) !== "false",
      paypalEnabled: (p.paypal_enabled ?? p.paypalEnabled) === "true",
      tapEnabled: (p.tap_enabled ?? p.tapEnabled) !== "false",
      adminApprovalEnabled: (p.admin_approval_enabled ?? p.adminApprovalEnabled) !== "false",
      couponEnabled: (p.coupon_enabled ?? p.couponEnabled) !== "false",
      lessonPurchaseEnabled: (p.lesson_purchase_enabled ?? p.lessonPurchaseEnabled) === "true",
      studentAccessMode:
        String(p.student_access_mode ?? p.studentAccessMode ?? "forever").toLowerCase() === "monthly"
          ? "monthly"
          : "forever",
      studentAccessDurationDays: Math.max(
        1,
        Number(p.student_access_duration_days ?? p.studentAccessDurationDays) || 30
      ),
      subscriptionExpiryAlertDays: Math.max(
        1,
        Number(p.subscription_expiry_alert_days ?? p.subscriptionExpiryAlertDays) || 7
      ),
      stripePublicKey: p.stripePublicKey ?? "pk_live_...",
      stripeSecretKey: p.stripeSecretKey ?? "sk_live_...",
      platformCommission: Number(p.platformCommission ?? p.platform_commission_rate) || 30,
      manualPayment: parseManualPaymentAdminState(p.manual_payment_config),
    })
    setAppearance({
      primaryColor: a.primary_color ?? a.primaryColor ?? "#2563EB",
      secondaryColor: a.secondary_color ?? a.secondaryColor ?? "#f65404",
      fontFamily: a.font ?? a.fontFamily ?? "inter",
      buttonStyle: a.button_style ?? a.buttonStyle ?? "rounded-xl",
      customCss: a.custom_css ?? a.customCss ?? "",
    })
    setBranding({
      platformName: b.platformName ?? "Scholigo",
      logo: b.logo ?? "/scholigo-logo.png",
      headerColor: b.headerColor ?? "#1d2856",
      footerColor: b.footerColor ?? "#1d2856",
      contactPhone: b.contactPhone ?? "",
      contactEmail: b.contactEmail ?? "",
      contactAddress: b.contactAddress ?? "",
      whatsapp: b.whatsapp ?? "",
      stickyWhatsappEnabled: (b.sticky_whatsapp_enabled ?? "false") === "true",
      footerEmailVisible: (b.footer_email_visible ?? "true") !== "false",
      socialTwitter: b.socialTwitter ?? "",
      socialLinkedin: b.socialLinkedin ?? "",
      socialYoutube: b.socialYoutube ?? "",
      socialFacebook: b.socialFacebook ?? "",
      socialInstagram: b.socialInstagram ?? "",
    })
    const parsedAddresses = parseContactAddressesJson(b.contact_addresses_json)
    setContactAddresses(
      parsedAddresses.length > 0
        ? parsedAddresses
        : [{ address: b.contactAddress ?? "", addressAr: "" }]
    )
    setZoom({
      zoomClientId: z.zoom_client_id ?? "",
      zoomClientSecret: z.zoom_client_secret ?? "",
      zoomAccountId: z.zoom_account_id ?? "",
    })
    const t = res?.teams ?? {}
    setTeams({
      enabled: (t.teams_enabled ?? "false") === "true",
      clientId: t.teams_client_id ?? "",
      clientSecret: t.teams_client_secret ?? "",
      azureTenantId: t.teams_azure_tenant_id ?? "",
      connected: (t.teams_connected ?? "false") === "true",
      connectedEmail: t.teams_connected_email ?? "",
    })
    setAi({
      enabled: (aiCfg.ai_enabled ?? "false") === "true",
      provider: aiCfg.ai_provider ?? "openai",
      apiKey: aiCfg.ai_api_key ?? "",
      model: aiCfg.ai_model ?? "gpt-4o-mini",
      systemPrompt: aiCfg.ai_system_prompt ?? "",
      temperature: aiCfg.ai_temperature ?? "0.3",
    })
  }, [settingsRes])

  const handleSave = async (group: string, data: Record<string, string>) => {
    setSavingTab(group)
    try {
      const res = await api.updateAdminSettings(group, data)
      if (res.success) {
        if (group === "branding") {
          clearBrandingCache()
          requestTenantThemeRefresh()
          try {
            localStorage.setItem(BRANDING_STORAGE_REVISION_KEY, String(Date.now()))
          } catch {
            /* ignore */
          }
        }
        if (group === "general") clearCurrencyCache()
        if (group === "appearance") {
          try {
            const { clearAppearanceCache } = await import("@/lib/platform-appearance")
            clearAppearanceCache()
            window.dispatchEvent(new Event("appearance-update"))
          } catch {}
        }
        if (group === "features" && typeof data.instructors_enabled === "string") {
          localStorage.setItem("lms_instructors_enabled", data.instructors_enabled)
          window.dispatchEvent(new Event("instructors-toggle"))
        }
        if (group === "features" && typeof data.chat_enabled === "string") {
          localStorage.setItem("lms_chat_enabled", data.chat_enabled)
          window.dispatchEvent(new Event("chat-toggle"))
        }
        if (group === "features" && typeof data.registration_enabled === "string") {
          requestTenantThemeRefresh()
        }
        if (group === "payment" && typeof data.lesson_purchase_enabled === "string") {
          requestTenantThemeRefresh()
        }
        if (group === "course_controls") {
          requestTenantThemeRefresh()
        }
        showToast(isAr ? "تم حفظ الإعدادات بنجاح" : "Settings saved successfully", "success")
      } else {
        showToast(res.message || (isAr ? "فشل حفظ الإعدادات" : "Failed to save settings"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء الحفظ" : "An error occurred while saving", "error")
    } finally {
      setSavingTab(null)
    }
  }

  const handleTestEmail = async () => {
    setTestingEmail(true)
    try {
      const res = await api.testAdminEmail(testEmailTo.trim() || undefined)
      if (res.success) {
        showToast(isAr ? "تم إرسال البريد التجريبي بنجاح" : "Test email sent successfully", "success")
      } else {
        showToast(res.message || (isAr ? "فشل إرسال البريد التجريبي" : "Failed to send test email"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء الإرسال" : "An error occurred while sending", "error")
    } finally {
      setTestingEmail(false)
    }
  }

  const saveFeatures = () =>
    handleSave("features", {
      instructors_enabled: String(instructorsEnabled),
      video_watermark_enabled: String(videoWatermarkEnabled),
      chat_enabled: String(chatEnabled),
      ...(accessCodesFeatureEnabled ? { registration_enabled: String(registrationEnabled) } : {}),
    })

  const saveCourseControls = () =>
    handleSave("course_controls", {
      course_age: String(courseControls.course_age),
      course_level: String(courseControls.course_level),
      course_details: String(courseControls.course_details),
      course_learning_outcomes: String(courseControls.course_learning_outcomes),
      course_duration: String(courseControls.course_duration),
      demo_class_booking: String(courseControls.demo_class_booking),
    })

  const saveZoom = () =>
    handleSave("zoom", {
      zoom_client_id: zoom.zoomClientId,
      zoom_client_secret: zoom.zoomClientSecret,
      zoom_account_id: zoom.zoomAccountId,
    })

  const saveTeams = async () => {
    await handleSave("teams", {
      teams_enabled: teams.enabled ? "true" : "false",
      teams_client_id: teams.clientId,
      teams_client_secret: teams.clientSecret,
      teams_azure_tenant_id: teams.azureTenantId,
    })
    try {
      const statusRes = await api.getTeamsIntegrationStatus()
      if (statusRes.success && statusRes.data) {
        const s = statusRes.data as {
          connected?: boolean
          connectedEmail?: string | null
          redirectUriHint?: string | null
        }
        setTeams((prev) => ({
          ...prev,
          connected: !!s.connected,
          connectedEmail: s.connectedEmail || "",
        }))
        if (s.redirectUriHint) setTeamsRedirectHint(s.redirectUriHint)
      }
    } catch {
      /* ignore */
    }
  }

  const connectTeams = async () => {
    setTeamsConnecting(true)
    try {
      await saveTeams()
      const res = await api.connectTeamsIntegration()
      const url = (res.data as { authorizeUrl?: string } | undefined)?.authorizeUrl
      if (!res.success || !url) {
        showToast(res.message || (isAr ? "تعذر بدء الربط" : "Could not start connect"), "error")
        return
      }
      window.location.href = url
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Connect failed", "error")
    } finally {
      setTeamsConnecting(false)
    }
  }

  const disconnectTeams = async () => {
    setTeamsDisconnecting(true)
    try {
      const res = await api.disconnectTeamsIntegration()
      if (res.success) {
        setTeams((prev) => ({ ...prev, connected: false, connectedEmail: "" }))
        showToast(isAr ? "تم قطع الاتصال" : "Disconnected", "success")
      } else {
        showToast(res.message || "Failed", "error")
      }
    } finally {
      setTeamsDisconnecting(false)
    }
  }

  const saveAI = () =>
    handleSave("ai", {
      ai_enabled: String(ai.enabled),
      ai_provider: ai.provider,
      ai_api_key: ai.apiKey,
      ai_model: ai.model,
      ai_system_prompt: ai.systemPrompt,
      ai_temperature: ai.temperature,
    })

  const saveGeneral = () =>
    handleSave("general", {
      platform_name: general.platformName,
      site_url: general.siteUrl,
      default_language: general.defaultLanguage,
      currency: general.currency,
      timezone: general.timezone,
      support_email: general.supportEmail,
    })

  const saveEmail = () =>
    handleSave("email", {
      provider: email.emailProvider,
      from_email: email.fromEmail,
      smtp_host: email.smtpHost,
      smtp_port: email.smtpPort,
      smtp_username: email.smtpUsername,
      smtp_password: email.smtpPassword,
    })

  const savePayment = () =>
    handleSave("payment", {
      stripe_enabled: String(payment.stripeEnabled),
      paypal_enabled: String(payment.paypalEnabled),
      tap_enabled: String(payment.tapEnabled),
      admin_approval_enabled: String(payment.adminApprovalEnabled),
      coupon_enabled: String(payment.couponEnabled),
      lesson_purchase_enabled: String(payment.lessonPurchaseEnabled),
      student_access_mode: payment.studentAccessMode,
      student_access_duration_days: String(Math.max(1, payment.studentAccessDurationDays || 30)),
      subscription_expiry_alert_days: String(Math.max(1, payment.subscriptionExpiryAlertDays || 7)),
      platform_commission_rate: String(payment.platformCommission),
      stripePublicKey: payment.stripePublicKey,
      stripeSecretKey: payment.stripeSecretKey,
      manual_payment_config: serializeManualPaymentConfig(payment.manualPayment),
    })

  const saveAppearance = () =>
    handleSave("appearance", {
      primary_color: appearance.primaryColor,
      secondary_color: appearance.secondaryColor,
      font: appearance.fontFamily,
      button_style: appearance.buttonStyle,
      custom_css: appearance.customCss,
    })

  const saveBranding = () =>
    handleSave("branding", {
      platformName: branding.platformName,
      logo: branding.logo,
      headerColor: branding.headerColor,
      footerColor: branding.footerColor,
      contactPhone: branding.contactPhone,
      contactEmail: branding.contactEmail,
      contactAddress: branding.contactAddress,
      whatsapp: branding.whatsapp,
      sticky_whatsapp_enabled: String(branding.stickyWhatsappEnabled),
      footer_email_visible: String(branding.footerEmailVisible),
      socialTwitter: branding.socialTwitter,
      socialLinkedin: branding.socialLinkedin,
      socialYoutube: branding.socialYoutube,
      socialFacebook: branding.socialFacebook,
      socialInstagram: branding.socialInstagram,
    })

  const saveContactPageSettings = () =>
    handleSave("branding", {
      socialTwitter: branding.socialTwitter,
      socialLinkedin: branding.socialLinkedin,
      socialYoutube: branding.socialYoutube,
      socialFacebook: branding.socialFacebook,
      socialInstagram: branding.socialInstagram,
      contact_addresses_json: JSON.stringify(
        contactAddresses
          .map((a) => ({
            label: (a.label ?? "").trim(),
            labelAr: (a.labelAr ?? "").trim(),
            address: a.address.trim(),
            addressAr: (a.addressAr ?? "").trim(),
          }))
          .filter((a) => a.address)
      ),
      contactAddress:
        contactAddresses.map((a) => a.address.trim()).find(Boolean) || branding.contactAddress,
    })

  const saveSuccessStories = async () => {
    setSavingTab("home")
    try {
      const payload = {
        id: ssBlock?.id || "success-stories",
        enabled: ssBlock?.enabled !== false,
        data: {
          title: { ar: ssTitleAr, en: ssTitleEn },
          subtitle: { ar: ssSubtitleAr, en: ssSubtitleEn },
          speedSeconds: Number(ssSpeedSeconds || 28),
          items: ssItems.map((it) => ({
            label: it.label,
            text: it.text, // preserve whitespace; no trimming
            imageUrl: it.imageUrl,
            videoUrl: it.videoUrl,
          })),
        },
      }
      const res = await api.updateAdminSuccessStories(payload as any)
      if ((res as any)?.success) {
        window.dispatchEvent(new Event(TENANT_THEME_REFRESH_EVENT))
        showToast(isAr ? "تم حفظ قصص النجاح" : "Success stories saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء الحفظ" : "Save failed", "error")
    } finally {
      setSavingTab(null)
    }
  }

  const handleCompanyProfilePdfUpload = async (file?: File) => {
    if (!file) return
    setUploadingCompanyProfilePdf(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const uploadedUrl = (res as any)?.data?.url || ""
      if (res?.success && uploadedUrl) {
        setCompanyProfilePdfUrl(uploadedUrl)
        showToast(
          isAr ? "تم رفع ملف الكتالوج بنجاح" : "Company profile PDF uploaded successfully",
          "success"
        )
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الملف" : "Failed to upload file"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء رفع الملف" : "An error occurred while uploading file", "error")
    } finally {
      setUploadingCompanyProfilePdf(false)
      if (companyProfilePdfInputRef.current) companyProfilePdfInputRef.current.value = ""
    }
  }

  const saveCatalogSettings = async () => {
    setSavingCompanyProfilePdf(true)
    try {
      const res = await api.updateAdminHeroSlider({
        hero_images_json: JSON.stringify(heroSliderItems.map((x) => x.trim()).filter(Boolean)),
        catalog_enabled: catalogEnabled ? "true" : "false",
        company_profile_pdf_url: companyProfilePdfUrl.trim(),
      })
      if ((res as any)?.success) {
        window.dispatchEvent(new Event(TENANT_THEME_REFRESH_EVENT))
        showToast(
          isAr ? "تم حفظ إعدادات الكتالوج" : "Catalog settings saved",
          "success"
        )
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSavingCompanyProfilePdf(false)
    }
  }

  const saveHeroSlider = async () => {
    setSavingTab("home")
    try {
      const raw = (heroSliderRes as any)?.data ?? heroSliderRes ?? {}
      const payload = {
        hero_images_json: JSON.stringify(heroSliderItems.map((x) => x.trim()).filter(Boolean)),
        hero_image_position: typeof raw?.hero_image_position === "string" ? raw.hero_image_position : "right",
        hero_image_size: typeof raw?.hero_image_size === "string" ? raw.hero_image_size : "large",
        hero_image_radius: typeof raw?.hero_image_radius === "string" ? raw.hero_image_radius : "24",
        catalog_enabled: catalogEnabled ? "true" : "false",
        company_profile_pdf_url: companyProfilePdfUrl.trim(),
      }
      const res = await api.updateAdminHeroSlider(payload)
      if ((res as any)?.success) {
        window.dispatchEvent(new Event(TENANT_THEME_REFRESH_EVENT))
        showToast(isAr ? "تم حفظ صور السلايدر" : "Hero slider images saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء الحفظ" : "Save failed", "error")
    } finally {
      setSavingTab(null)
    }
  }

  const saveAboutCtaHighlight = async () => {
    setSavingTab("home")
    try {
      const res = await api.updateAdminHeroSlider({
        about_cta_highlight_ar: aboutCtaHighlightAr.trim(),
        about_cta_highlight_en: aboutCtaHighlightEn.trim(),
      })
      if ((res as any)?.success) {
        window.dispatchEvent(new Event(TENANT_THEME_REFRESH_EVENT))
        showToast(isAr ? "تم حفظ نص بجانب زر من نحن" : "About CTA highlight saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء الحفظ" : "Save failed", "error")
    } finally {
      setSavingTab(null)
    }
  }

  const saveCtaWhatsapp = async () => {
    setSavingTab("home")
    try {
      const res = await api.updateAdminHeroSlider({
        cta_whatsapp_number: ctaWhatsappNumber.trim(),
      })
      if ((res as any)?.success) {
        window.dispatchEvent(new Event(TENANT_THEME_REFRESH_EVENT))
        showToast(isAr ? "تم حفظ رقم واتساب CTA" : "CTA WhatsApp number saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء الحفظ" : "Save failed", "error")
    } finally {
      setSavingTab(null)
    }
  }

  const uploadGtHeroCardImage = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى اختيار صورة" : "Please select an image", "error")
      return
    }
    setUploadingGtHeroCardImage(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await api.uploadAdminFile(fd)
      const url = (res as any)?.data?.url as string | undefined
      if ((res as any)?.success && url) {
        setGtHeroCardImageUrl(url)
        showToast(isAr ? "تم رفع الصورة" : "Image uploaded", "success")
      } else {
        showToast(
          formatGoalsTargetsAdminUploadError(
            (res as any)?.message,
            isAr,
            typeof window !== "undefined" ? window.location.host : undefined
          ),
          "error"
        )
      }
    } catch {
      showToast(isAr ? "فشل رفع الصورة" : "Upload failed", "error")
    } finally {
      setUploadingGtHeroCardImage(false)
      if (gtHeroCardImageInputRef.current) gtHeroCardImageInputRef.current.value = ""
    }
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      setAresHost(isAresTenantHost(window.location.hostname))
    }
  }, [])

  const uploadSiteLogo = async (file: File, key: keyof SiteLogosState) => {
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى اختيار صورة" : "Please select an image", "error")
      return
    }
    setUploadingSiteLogoKey(key)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await api.uploadAdminFile(fd)
      const url = (res as any)?.data?.url as string | undefined
      if ((res as any)?.success && url) {
        setSiteLogos((prev) => ({ ...prev, [key]: url }))
        showToast(isAr ? "تم رفع الصورة" : "Image uploaded", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الصورة" : "Upload failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل رفع الصورة" : "Upload failed", "error")
    } finally {
      setUploadingSiteLogoKey(null)
    }
  }

  const saveSiteLogos = async () => {
    setSavingTab("site_logos")
    try {
      const res = await api.updateAdminSiteLogos(siteLogos)
      if ((res as any)?.success) {
        requestTenantThemeRefresh()
        showToast(isAr ? "تم حفظ الشعارات" : "Logos saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSavingTab(null)
    }
  }

  const saveGtHeroCardImage = async () => {
    setSavingTab("home")
    try {
      const res = await api.updateAdminHeroSlider({ gt_hero_card_image_url: gtHeroCardImageUrl.trim() })
      if ((res as any)?.success) {
        window.dispatchEvent(new Event(TENANT_THEME_REFRESH_EVENT))
        showToast(isAr ? "تم حفظ صورة بطاقة الهيرو" : "Hero card image saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء الحفظ" : "Save failed", "error")
    } finally {
      setSavingTab(null)
    }
  }

  const uploadHeroSliderImage = async (file: File, idx: number) => {
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى اختيار صورة" : "Please select an image", "error")
      return
    }
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await api.uploadAdminFile(fd)
      const url = (res as any)?.data?.url as string | undefined
      if ((res as any)?.success && url) {
        setHeroSliderItems((prev) => prev.map((it, i) => (i === idx ? url : it)))
        showToast(isAr ? "تم رفع الصورة" : "Image uploaded", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الصورة" : "Upload failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل رفع الصورة" : "Upload failed", "error")
    }
  }

  const uploadStoryImage = async (file: File, idx: number) => {
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى اختيار صورة" : "Please select an image", "error")
      return
    }
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await api.uploadAdminFile(fd)
      const url = (res as any)?.data?.url as string | undefined
      if ((res as any)?.success && url) {
        setSsItems((prev) => prev.map((it, i) => (i === idx ? { ...it, imageUrl: url } : it)))
        showToast(isAr ? "تم رفع الصورة" : "Image uploaded", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الصورة" : "Upload failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل رفع الصورة" : "Upload failed", "error")
    }
  }

  const uploadStoryVideo = async (file: File, idx: number) => {
    if (!file.type.startsWith("video/")) {
      showToast(isAr ? "يرجى اختيار فيديو" : "Please select a video", "error")
      return
    }
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await api.uploadAdminFile(fd)
      const url = (res as any)?.data?.url as string | undefined
      if ((res as any)?.success && url) {
        setSsItems((prev) => prev.map((it, i) => (i === idx ? { ...it, videoUrl: url } : it)))
        showToast(isAr ? "تم رفع الفيديو" : "Video uploaded", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الفيديو" : "Upload failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل رفع الفيديو" : "Upload failed", "error")
    }
  }

  const inputCls = "w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary transition-colors"
  const selectCls = "w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none bg-white"

  const handlePickAvatar = async (file: File | null) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى اختيار صورة" : "Please select an image", "error")
      return
    }

    const nextPreview = URL.createObjectURL(file)
    setAvatarPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return nextPreview
    })

    setUploadingAvatar(true)
    try {
      const res = await api.uploadAvatar(file)
      if ((res as any)?.success) {
        await refreshUser()
        showToast(isAr ? "تم تحديث صورة الحساب" : "Account image updated", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الصورة" : "Failed to upload image"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء رفع الصورة" : "Upload failed", "error")
    } finally {
      setUploadingAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  if (fetching) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    )
  }

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "إعدادات المنصة" : "Platform Settings"}</h1>
        <p className="text-sm text-[#64748B] mt-1">{isAr ? "تخصيص وإدارة إعدادات المنصة" : "Customize and manage platform settings"}</p>
      </motion.div>

      <motion.div variants={fadeUp}>
        <div className="flex gap-1 bg-[#F1F5F9] rounded-xl p-1 w-fit">
          {visibleTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab.key ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" /> {isAr ? tab.ar : tab.en}
            </button>
          ))}
        </div>
      </motion.div>

      {activeTab === "account" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "إعدادات الحساب" : "Account Settings"}
          </h3>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-[#E2E8F0]/60 bg-[#F8FAFC]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={currentAvatarSrc} alt={isAr ? "صورة الحساب" : "Account image"} className="h-full w-full object-cover" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-[#0F172A] truncate">{user?.name || (isAr ? "الأدمن" : "Admin")}</div>
              <div className="text-xs text-[#94A3B8] truncate">{user?.email || ""}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePickAvatar(e.target.files?.[0] ?? null)}
                />
                <Button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
                >
                  {uploadingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {isAr ? "رفع صورة" : "Upload image"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    setAvatarPreviewUrl((prev) => {
                      if (prev) URL.revokeObjectURL(prev)
                      return ""
                    })
                    await refreshUser()
                  }}
                  className="rounded-xl"
                >
                  {isAr ? "إلغاء المعاينة" : "Reset preview"}
                </Button>
              </div>
              <div className="mt-2 text-xs text-[#64748B]">
                {isAr ? "PNG / JPG. يفضل صورة مربعة." : "PNG/JPG recommended. Prefer a square image."}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === "features" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "تفعيل الميزات" : "Feature Toggles"}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr ? "تفعيل أو إلغاء تفعيل المدربين والمدرسين في التسجيل والهوم بيدج والهيدر" : "Enable or disable instructors and teachers in registration, home page, and header"}
          </p>
          <div className="flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0]/60">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B5CF6]/10">
                <Presentation className="w-6 h-6 text-[#8B5CF6]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{isAr ? "تفعيل المدربين والمدرسين" : "Instructors & Teachers"}</p>
                <p className="text-xs text-[#94A3B8]">
                  {isAr ? "إظهار خيار التسجيل كمدرب/مدرس، قسم الخبراء في الهوم، ورابط المدربين في الهيدر" : "Show instructor/teacher registration, experts section on home, and instructors link in header"}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={instructorsEnabled}
                onChange={e => setInstructorsEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full"></div>
            </label>
          </div>
          <div className="flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0]/60 mt-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Phone className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{isAr ? "علامة مائية (اسم ورقم هاتف الطالب)" : "Video Watermark (Student Name & Phone)"}</p>
                <p className="text-xs text-[#94A3B8]">
                  {isAr ? "عرض اسم الطالب ورقم هاتفه كعلامة مائية متحركة على مشغل الفيديو" : "Show student name and phone as a moving watermark on the video player"}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={videoWatermarkEnabled}
                onChange={e => setVideoWatermarkEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full"></div>
            </label>
          </div>
          <div className="flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0]/60 mt-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#10B981]/10">
                <MessageSquare className="w-6 h-6 text-[#10B981]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{isAr ? "الشات والكوميونتي" : "Chat & Communities"}</p>
                <p className="text-xs text-[#94A3B8]">
                  {isAr ? "إظهار صفحات الرسائل والكوميونتي للطلاب والمدربين" : "Show messages and communities pages for students and instructors"}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={chatEnabled}
                onChange={e => setChatEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full"></div>
            </label>
          </div>
          {accessCodesFeatureEnabled && (
          <div className="flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0]/60 mt-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F59E0B]/10">
                <Key className="w-6 h-6 text-[#F59E0B]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{isAr ? "التسجيل العام للمستخدمين" : "Public Registration"}</p>
                <p className="text-xs text-[#94A3B8]">
                  {isAr ? "عند الإيقاف، يمكن للطلاب الدخول برمز الوصول فقط" : "When off, students can only sign in with access codes"}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={registrationEnabled}
                onChange={e => setRegistrationEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full"></div>
            </label>
          </div>
          )}
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button onClick={saveFeatures} disabled={savingTab === "features"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "features" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "course_controls" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "ضوابط الدورة" : "Course Controls"}
          </h3>
          {COURSE_CONTROL_SETTING_ITEMS.map((item) => {
            const allowed = isSuperAdminCourseControlAllowed(item.key)
            return (
              <div
                key={item.key}
                className={`flex items-center justify-between p-4 rounded-xl border ${
                  allowed ? "border-[#E2E8F0]/60" : "border-[#E2E8F0]/40 bg-[#F8FAFC] opacity-70"
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{isAr ? item.ar : item.en}</p>
                  {item.key === "course_level" && courseControls.course_level && allowed && (
                    <Link
                      href="/admin/course-levels"
                      className="text-xs text-primary font-semibold hover:underline mt-1 inline-block"
                    >
                      {isAr ? "إدارة المستويات" : "Manage levels"}
                    </Link>
                  )}
                </div>
                <label className={`relative inline-flex items-center ${allowed ? "cursor-pointer" : "cursor-not-allowed"}`}>
                  <input
                    type="checkbox"
                    disabled={!allowed}
                    checked={courseControls[item.key]}
                    onChange={(e) =>
                      setCourseControls((p) => ({ ...p, [item.key]: e.target.checked }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full peer-disabled:opacity-50"></div>
                </label>
              </div>
            )
          })}
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button
              onClick={saveCourseControls}
              disabled={savingTab === "course_controls"}
              className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
            >
              {savingTab === "course_controls" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "home" && goalsTargetsTenant && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-4 mb-6">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "Goals Targets — صورة بطاقة الهيرو" : "Goals Targets — Hero Card Image"}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "الصورة داخل البطاقة على يمين الصفحة الرئيسية (بورصة · توصيات · تعليم)."
              : "Image inside the home hero card on the right (Bourse · Signals · Education)."}
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E2E8F0]/60 bg-[#081827] p-3">
              {gtHeroCardImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gtHeroCardImageUrl} alt="" className="h-full w-full object-contain" />
              ) : (
                <span className="text-center text-[11px] text-[#94A3B8]">{isAr ? "معاينة" : "Preview"}</span>
              )}
            </div>
            <div className="flex-1 space-y-3">
              <input
                value={gtHeroCardImageUrl}
                onChange={(e) => setGtHeroCardImageUrl(e.target.value)}
                placeholder="/uploads/..."
                className={inputCls}
                dir="ltr"
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={gtHeroCardImageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) uploadGtHeroCardImage(f)
                    e.currentTarget.value = ""
                  }}
                />
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => gtHeroCardImageInputRef.current?.click()} disabled={uploadingGtHeroCardImage}>
                  {uploadingGtHeroCardImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span className="ms-2">{isAr ? "رفع صورة" : "Upload image"}</span>
                </Button>
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setGtHeroCardImageUrl("")} disabled={!gtHeroCardImageUrl}>
                  {isAr ? "إزالة" : "Clear"}
                </Button>
                <Button type="button" className="rounded-xl bg-primary hover:bg-primary-hover text-white" onClick={saveGtHeroCardImage} disabled={savingTab === "home"}>
                  {savingTab === "home" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span className="ms-2">{isAr ? "حفظ" : "Save"}</span>
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === "home" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "الصفحة الرئيسية — قصص النجاح" : "Home Page — Success Stories"}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "كل كارت يمكن أن يعرض النص والصورة والفيديو معاً."
              : "Each card can show text, an image, and a video together."}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "العنوان (عربي)" : "Title (AR)"}</label>
              <input value={ssTitleAr} onChange={(e) => setSsTitleAr(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "العنوان (إنجليزي)" : "Title (EN)"}</label>
              <input value={ssTitleEn} onChange={(e) => setSsTitleEn(e.target.value)} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الوصف (عربي)" : "Subtitle (AR)"}</label>
              <input value={ssSubtitleAr} onChange={(e) => setSsSubtitleAr(e.target.value)} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الوصف (إنجليزي)" : "Subtitle (EN)"}</label>
              <input value={ssSubtitleEn} onChange={(e) => setSsSubtitleEn(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "السرعة (ثواني)" : "Speed (seconds)"}</label>
              <input value={ssSpeedSeconds} onChange={(e) => setSsSpeedSeconds(e.target.value)} className={inputCls} />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0]/60 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-[#0F172A]">{isAr ? "الكروت" : "Cards"}</h4>
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => setSsItems((prev) => [...prev, { label: isAr ? "طالب" : "Student", text: "", imageUrl: "", videoUrl: "" }])}
              >
                {isAr ? "إضافة كارت" : "Add card"}
              </Button>
            </div>

            <div className="space-y-4">
              {ssItems.map((it, idx) => (
                <div key={idx} className="rounded-2xl border border-[#E2E8F0]/60 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#64748B]">{isAr ? `كارت #${idx + 1}` : `Card #${idx + 1}`}</div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-xl"
                        onClick={() => setSsItems((prev) => prev.filter((_, i) => i !== idx))}
                        disabled={ssItems.length <= 1}
                      >
                        {isAr ? "حذف" : "Remove"}
                      </Button>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الوسم (Label)" : "Label"}</label>
                    <input
                      value={it.label}
                      onChange={(e) => setSsItems((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
                      className={inputCls}
                      placeholder={isAr ? "طالب" : "Student"}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "النص (بدون قص)" : "Text (no trimming)"}</label>
                    <textarea
                      rows={5}
                      value={it.text}
                      onChange={(e) => setSsItems((prev) => prev.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)))}
                      className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary resize-none"
                    />
                    <div className="mt-1 text-xs text-[#94A3B8]">
                      {isAr ? "سيتم حفظ النص كما هو (يشمل المسافات والأسطر الجديدة)." : "Text is saved exactly as typed (including whitespace/newlines)."}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "صورة الكارت" : "Card image"}</label>
                    <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                      <div className="h-24 w-40 rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] overflow-hidden flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {it.imageUrl ? <img src={it.imageUrl} alt="" className="h-full w-full object-contain" /> : <span className="text-xs text-[#94A3B8]">{isAr ? "لا توجد صورة" : "No image"}</span>}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) uploadStoryImage(f, idx)
                          e.currentTarget.value = ""
                        }}
                        className="block text-sm"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => setSsItems((prev) => prev.map((x, i) => (i === idx ? { ...x, imageUrl: "" } : x)))}
                      >
                        {isAr ? "إزالة" : "Clear"}
                      </Button>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "فيديو الكارت" : "Card video"}</label>
                    <input
                      value={it.videoUrl}
                      onChange={(e) => setSsItems((prev) => prev.map((x, i) => (i === idx ? { ...x, videoUrl: e.target.value } : x)))}
                      className={inputCls}
                      placeholder={isAr ? "رابط YouTube/Vimeo أو ملف مرفوع" : "YouTube/Vimeo URL or uploaded file"}
                      dir="ltr"
                    />
                    <div className="mt-2 flex flex-col sm:flex-row gap-3 sm:items-center">
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) uploadStoryVideo(f, idx)
                          e.currentTarget.value = ""
                        }}
                        className="block text-sm"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => setSsItems((prev) => prev.map((x, i) => (i === idx ? { ...x, videoUrl: "" } : x)))}
                      >
                        {isAr ? "إزالة الفيديو" : "Clear video"}
                      </Button>
                    </div>
                    <div className="mt-1 text-xs text-[#94A3B8]">
                      {isAr
                        ? "يمكن إضافة رابط YouTube أو Vimeo، أو رفع ملف فيديو. يُعرض مع النص والصورة."
                        : "Add a YouTube/Vimeo link or upload a video file. Shown together with text and image."}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0]/60 space-y-4">
            <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-[#E2E8F0]/60">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0EA5E9]/10">
                  <Download className="w-6 h-6 text-[#0EA5E9]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">
                    {isAr ? "الملف التعريفي / كتالوج الشركة" : "Company Profile / Catalog"}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    {isAr
                      ? "عند التفعيل يظهر زر التحميل في الهيرو والفوتر."
                      : "When enabled, a download link appears in the hero and footer."}
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={catalogEnabled}
                  onChange={(e) => setCatalogEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full" />
              </label>
            </div>
            {catalogEnabled && (
              <>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? "ارفع ملف PDF أو الصق رابطاً مباشراً للتحميل."
                    : "Upload a PDF file or paste a direct download URL."}
                </p>
                <input
                  ref={companyProfilePdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleCompanyProfilePdfUpload(f)
                  }}
                />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    value={companyProfilePdfUrl}
                    onChange={(e) => setCompanyProfilePdfUrl(e.target.value)}
                    className={inputCls}
                    placeholder={isAr ? "رابط PDF أو ارفع ملفاً" : "PDF URL or upload a file"}
                    dir="ltr"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl shrink-0"
                    disabled={uploadingCompanyProfilePdf}
                    onClick={() => companyProfilePdfInputRef.current?.click()}
                  >
                    {uploadingCompanyProfilePdf ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {isAr ? "رفع PDF" : "Upload PDF"}
                  </Button>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    onClick={saveCatalogSettings}
                    disabled={savingCompanyProfilePdf}
                    className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
                  >
                    {savingCompanyProfilePdf ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {isAr ? "حفظ الكتالوج" : "Save catalog"}
                  </Button>
                </div>
              </>
            )}
          </div>

          <FeatureGate
            feature="hero_upward_slider"
            fallback={
              <div className="hidden" /> /* <div className="pt-4 border-t border-[#E2E8F0]/60">
              //   <p className="text-xs text-[#64748B]">
              //     {isAr
              //       ? "ميزة صور السلايدر الصاعد في الهيرو معطّلة. يمكن تفعيلها من لوحة مدير المنصة (Super Admin) → إدارة المستأجر → الميزات."
              //       : "Hero upward slider images are disabled. Enable them in Super Admin → tenant manage → Features."}
              //   </p>
              // </div>
            }
            */ }
          >
          <div className="pt-4 border-t border-[#E2E8F0]/60 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-[#0F172A]">
                {isAr ? "صور السلايدر الصاعد في الهيرو" : "Hero Upward Slider Images"}
              </h4>
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => setHeroSliderItems((prev) => [...prev, ""])}
              >
                {isAr ? "إضافة صورة" : "Add image"}
              </Button>
            </div>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? "هذه الصور هي التي تظهر في السلايدر الذي يتحرك للأعلى داخل قسم الهيرو."
                : "These images are used in the upward-moving slider inside the hero section."}
            </p>
            <div className="space-y-3">
              {heroSliderItems.map((url, idx) => (
                <div key={`hero-slider-${idx}`} className="rounded-xl border border-[#E2E8F0]/60 p-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="text-xs font-semibold text-[#64748B]">
                      {isAr ? `صورة #${idx + 1}` : `Image #${idx + 1}`}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      onClick={() => setHeroSliderItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      {isAr ? "حذف" : "Remove"}
                    </Button>
                  </div>
                  <input
                    value={url}
                    onChange={(e) =>
                      setHeroSliderItems((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))
                    }
                    className={inputCls}
                    placeholder={isAr ? "رابط الصورة" : "Image URL"}
                    dir="ltr"
                  />
                  <div className="mt-2 flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) uploadHeroSliderImage(f, idx)
                        e.currentTarget.value = ""
                      }}
                      className="block text-sm"
                    />
                    {url && (
                      <div className="h-16 w-28 rounded-lg border border-[#E2E8F0]/60 overflow-hidden bg-[#F8FAFC]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="" className="h-full w-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {heroSliderItems.length === 0 && (
                <div className="text-xs text-[#94A3B8]">
                  {isAr ? "لا توجد صور حالياً. أضف صورة واحدة على الأقل." : "No images yet. Add at least one image."}
                </div>
              )}
            </div>
            <div className="flex justify-end pt-2">
              <Button
                onClick={saveHeroSlider}
                disabled={savingTab === "home"}
                className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
              >
                {savingTab === "home" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isAr ? "حفظ صور السلايدر" : "Save Slider Images"}
              </Button>
            </div>
          </div>
          </FeatureGate>

          <FeatureGate feature="about_cta_highlight" fallback={<div className="hidden" />}>
            <div className="pt-4 border-t border-[#E2E8F0]/60 space-y-4">
              <h4 className="text-sm font-semibold text-[#0F172A]">
                {isAr ? "نص بجانب زر «تعرف على المزيد» (قسم من نحن)" : "About section CTA highlight"}
              </h4>
              <p className="text-xs text-[#64748B]">
                {isAr
                  ? "يظهر بجانب زر «تعرف على المزيد» في قسم من نحن بالصفحة الرئيسية — مثل: 15 سنة خبرة"
                  : "Shown beside the Learn more button in the homepage about section — e.g. 15 years experience"}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                    {isAr ? "النص (عربي)" : "Text (Arabic)"}
                  </label>
                  <input
                    value={aboutCtaHighlightAr}
                    onChange={(e) => setAboutCtaHighlightAr(e.target.value)}
                    className={inputCls}
                    placeholder={isAr ? "15 سنة خبرة" : "15 years experience"}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                    {isAr ? "النص (إنجليزي)" : "Text (English)"}
                  </label>
                  <input
                    value={aboutCtaHighlightEn}
                    onChange={(e) => setAboutCtaHighlightEn(e.target.value)}
                    className={inputCls}
                    placeholder="15 years experience"
                    dir="ltr"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button
                  onClick={saveAboutCtaHighlight}
                  disabled={savingTab === "home"}
                  className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
                >
                  {savingTab === "home" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {isAr ? "حفظ النص" : "Save highlight text"}
                </Button>
              </div>
            </div>
          </FeatureGate>

          <FeatureGate feature="cta_whatsapp_link" fallback={<div className="hidden" />}>
            <div className="pt-4 border-t border-[#E2E8F0]/60 space-y-4">
              <h4 className="text-sm font-semibold text-[#0F172A]">
                {isAr ? "ربط زر CTA (احجز الآن) بواتساب" : "CTA button WhatsApp link"}
              </h4>
              <p className="text-xs text-[#64748B]">
                {isAr
                  ? "عند التفعيل، يفتح زر «احجز الآن» / cta_button محادثة واتساب بدلاً من صفحة التسجيل."
                  : "When enabled, the Book now / cta_button opens WhatsApp instead of the register page."}
              </p>
              <div>
                <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                  {isAr ? "رقم واتساب أو رابط wa.me" : "WhatsApp number or wa.me link"}
                </label>
                <input
                  value={ctaWhatsappNumber}
                  onChange={(e) => setCtaWhatsappNumber(e.target.value)}
                  className={inputCls}
                  placeholder={isAr ? "مثال: 01017436268 أو +201017436268" : "e.g. 01017436268 or +201017436268"}
                  dir="ltr"
                />
              </div>
              <div className="flex justify-end pt-2">
                <Button
                  onClick={saveCtaWhatsapp}
                  disabled={savingTab === "home"}
                  className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
                >
                  {savingTab === "home" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {isAr ? "حفظ رقم الواتساب" : "Save WhatsApp number"}
                </Button>
              </div>
            </div>
          </FeatureGate>

          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button onClick={saveSuccessStories} disabled={savingTab === "home"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "home" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "zoom" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "ربط Zoom API" : "Zoom API Integration"}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr ? "أدخل بيانات تطبيق Zoom Server-to-Server OAuth لإنشاء حصص مباشرة تلقائياً. احصل على البيانات من Zoom Marketplace." : "Enter Zoom Server-to-Server OAuth app credentials to create live sessions automatically. Get credentials from Zoom Marketplace."}
          </p>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "Client ID" : "Client ID"}</label>
              <input
                type="text"
                value={zoom.zoomClientId}
                onChange={e => setZoom(s => ({ ...s, zoomClientId: e.target.value }))}
                className={inputCls}
                placeholder="xxxxxxxxxxxxxxxxxxxx"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "Client Secret" : "Client Secret"}</label>
              <input
                type="password"
                value={zoom.zoomClientSecret}
                onChange={e => setZoom(s => ({ ...s, zoomClientSecret: e.target.value }))}
                className={inputCls}
                placeholder="••••••••••••••••••••"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "Account ID" : "Account ID"}</label>
              <input
                type="text"
                value={zoom.zoomAccountId}
                onChange={e => setZoom(s => ({ ...s, zoomAccountId: e.target.value }))}
                className={inputCls}
                placeholder="xxxxxxxxxx"
              />
            </div>
          </div>
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button onClick={saveZoom} disabled={savingTab === "zoom"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "zoom" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "teams" && teamsIntegrationEnabled && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "تكامل Microsoft Teams" : "Microsoft Teams Integration"}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "سجّل تطبيق Azure AD الخاص بالمستأجر، أدخل بيانات التطبيق، ثم اربط حساب Microsoft لإنشاء حصص Teams تلقائياً."
              : "Register your tenant’s Azure AD app, enter credentials, then connect a Microsoft account to auto-create Teams live sessions."}
          </p>
          <div className="flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0]/60">
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">{isAr ? "تفعيل Teams" : "Enable Teams"}</p>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isAr ? "يجب التفعيل بعد حفظ بيانات Azure وربط Microsoft" : "Turn on after saving Azure credentials and connecting Microsoft"}
              </p>
            </div>
            <input
              type="checkbox"
              checked={teams.enabled}
              onChange={(e) => setTeams((s) => ({ ...s, enabled: e.target.checked }))}
              className="h-5 w-5 rounded border-slate-300"
            />
          </div>
          {(teamsRedirectHint || typeof window !== "undefined") && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">{isAr ? "Redirect URI (أضفه في Azure)" : "Redirect URI (add in Azure)"}</p>
              <code className="block break-all text-[11px]">
                {teamsRedirectHint ||
                  (typeof window !== "undefined"
                    ? `${window.location.origin}/api/admin/integrations/teams/callback`
                    : "/api/admin/integrations/teams/callback")}
              </code>
              <p>
                {isAr
                  ? "الصلاحيات المطلوبة: OnlineMeetings.ReadWrite، User.Read، offline_access (Delegated)"
                  : "Required delegated permissions: OnlineMeetings.ReadWrite, User.Read, offline_access"}
              </p>
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">Client ID</label>
              <input
                type="text"
                value={teams.clientId}
                onChange={(e) => setTeams((s) => ({ ...s, clientId: e.target.value }))}
                className={inputCls}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">Client Secret</label>
              <div className="relative">
                <input
                  type={showTeamsSecret ? "text" : "password"}
                  value={teams.clientSecret}
                  onChange={(e) => setTeams((s) => ({ ...s, clientSecret: e.target.value }))}
                  className={inputCls}
                  placeholder="••••••••••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowTeamsSecret((v) => !v)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showTeamsSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                {isAr ? "Azure Tenant ID (اختياري)" : "Azure Tenant ID (optional)"}
              </label>
              <input
                type="text"
                value={teams.azureTenantId}
                onChange={(e) => setTeams((s) => ({ ...s, azureTenantId: e.target.value }))}
                className={inputCls}
                placeholder="organizations"
              />
            </div>
          </div>
          <div className="rounded-xl border border-[#E2E8F0]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">
                {teams.connected
                  ? isAr
                    ? "متصل بـ Microsoft"
                    : "Connected to Microsoft"
                  : isAr
                    ? "غير متصل"
                    : "Not connected"}
              </p>
              {teams.connectedEmail ? (
                <p className="text-xs text-[#64748B] mt-0.5">{teams.connectedEmail}</p>
              ) : null}
            </div>
            <div className="flex gap-2">
              {teams.connected ? (
                <Button
                  variant="outline"
                  onClick={disconnectTeams}
                  disabled={teamsDisconnecting}
                  className="rounded-xl"
                >
                  {teamsDisconnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {isAr ? "قطع الاتصال" : "Disconnect"}
                </Button>
              ) : (
                <Button
                  onClick={connectTeams}
                  disabled={teamsConnecting || savingTab === "teams"}
                  className="rounded-xl bg-[#5059C9] hover:bg-[#4048b0] text-white"
                >
                  {teamsConnecting ? <Loader2 className="w-4 h-4 animate-spin me-2" /> : null}
                  {isAr ? "ربط Microsoft" : "Connect Microsoft"}
                </Button>
              )}
            </div>
          </div>
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button
              onClick={saveTeams}
              disabled={savingTab === "teams"}
              className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
            >
              {savingTab === "teams" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "ai" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "إعدادات DR Sera AI" : "DR Sera AI Settings"}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "اضبط مزود الذكاء الاصطناعي ومفتاح API الخاص بالمستأجر. المفتاح يُستخدم على السيرفر فقط."
              : "Configure tenant AI provider and API key. The key is used server-side only."}
          </p>
          <div className="flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0]/60">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B5CF6]/10">
                <Bot className="w-6 h-6 text-[#8B5CF6]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{isAr ? "تفعيل DR Sera" : "Enable DR Sera"}</p>
                <p className="text-xs text-[#94A3B8]">
                  {isAr ? "السماح للطلاب والمستخدمين داخل المنصة باستخدام الشات" : "Allow tenant users to access the chat"}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={ai.enabled}
                onChange={e => setAi(s => ({ ...s, enabled: e.target.checked }))}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full"></div>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "مزود الذكاء الاصطناعي" : "AI Provider"}</label>
              <select
                value={ai.provider}
                onChange={e => setAi(s => ({ ...s, provider: e.target.value }))}
                className={selectCls}
              >
                <option value="openai">OpenAI</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الموديل" : "Model"}</label>
              <input
                value={ai.model}
                onChange={e => setAi(s => ({ ...s, model: e.target.value }))}
                className={inputCls}
                placeholder="gpt-4o-mini"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "API Key" : "API Key"}</label>
              <div className="relative">
                <input
                  type={showAiApiKey ? "text" : "password"}
                  value={ai.apiKey}
                  onChange={e => setAi(s => ({ ...s, apiKey: sanitizeApiKey(e.target.value) }))}
                  className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 pe-10 text-sm outline-none focus:border-primary font-mono"
                  placeholder="sk-..."
                />
                <button type="button" onClick={() => setShowAiApiKey(!showAiApiKey)} className="absolute end-2 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-[#F1F5F9]">
                  {showAiApiKey ? <EyeOff className="w-4 h-4 text-[#94A3B8]" /> : <Eye className="w-4 h-4 text-[#94A3B8]" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "Temperature" : "Temperature"}</label>
              <input
                value={ai.temperature}
                onChange={e => setAi(s => ({ ...s, temperature: e.target.value }))}
                className={inputCls}
                placeholder="0.3"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "System Prompt (اختياري)" : "System Prompt (optional)"}</label>
              <textarea
                rows={4}
                value={ai.systemPrompt}
                onChange={e => setAi(s => ({ ...s, systemPrompt: e.target.value }))}
                className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary resize-none"
              />
            </div>
          </div>
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button onClick={saveAI} disabled={savingTab === "ai"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "ai" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "general" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "الإعدادات العامة" : "General Settings"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "اسم المنصة" : "Platform Name"}</label>
              <input
                value={general.platformName}
                onChange={e => setGeneral(s => ({ ...s, platformName: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "عنوان URL" : "Site URL"}</label>
              <input
                value={general.siteUrl}
                onChange={e => setGeneral(s => ({ ...s, siteUrl: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "اللغة الافتراضية" : "Default Language"}</label>
              <select
                value={general.defaultLanguage}
                onChange={e => setGeneral(s => ({ ...s, defaultLanguage: e.target.value }))}
                className={selectCls}
              >
                <option value="ar">{isAr ? "العربية" : "Arabic"}</option>
                <option value="en">{isAr ? "الإنجليزية" : "English"}</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "العملة" : "Currency"}</label>
              <select
                value={general.currency}
                onChange={e => setGeneral(s => ({ ...s, currency: e.target.value }))}
                className={selectCls}
              >
                {generalCurrencyOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {isManaraTenant && (
                <p className="mt-1.5 text-xs text-[#64748B]">
                  {isAr
                    ? "على الموقع: العربية تعرض ج.م، الإنجليزية تعرض EGP (حسب عملة كل دورة)."
                    : "On the site: Arabic shows ج.م, English shows EGP (per course currency)."}
                </p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "المنطقة الزمنية" : "Timezone"}</label>
              <select
                value={general.timezone}
                onChange={e => setGeneral(s => ({ ...s, timezone: e.target.value }))}
                className={selectCls}
              >
                <option value="UTC+0">UTC+0 (London)</option>
                <option value="UTC+2">UTC+2 (Cairo)</option>
                <option value="UTC+3">UTC+3 (Riyadh)</option>
                <option value="UTC+4">UTC+4 (Dubai)</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "البريد الإلكتروني للدعم" : "Support Email"}</label>
              <input
                value={general.supportEmail}
                onChange={e => setGeneral(s => ({ ...s, supportEmail: e.target.value }))}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "شعار المنصة" : "Platform Logo"}</label>
            <div className="border-2 border-dashed border-[#E2E8F0] rounded-xl p-6 text-center hover:border-primary/30 transition-colors cursor-pointer">
              <Upload className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
              <p className="text-xs text-[#94A3B8]">{isAr ? "انقر لرفع شعار جديد" : "Click to upload new logo"}</p>
            </div>
          </div>
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button onClick={saveGeneral} disabled={savingTab === "general"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "general" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ الإعدادات" : "Save Settings"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "branding" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "الهوية والعلامة التجارية" : "Branding & Identity"}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr ? "اسم المنصة، الشعار، ألوان الهيدر والفوتر، معلومات التواصل، وروابط السوشيال ميديا" : "Platform name, logo, header/footer colors, contact info, and social media links"}
          </p>
          {tmceduTenant && (
            <div className="rounded-2xl border border-[#E2E8F0]/60 bg-[#F8FAFC] p-5 space-y-5">
              <div>
                <h4 className="text-sm font-semibold text-[#0F172A]">
                  {isAr ? "TMC Edu — شعارات النافبار والفوتر" : "TMC Edu — Navbar & Footer Logos"}
                </h4>
                <p className="mt-1 text-xs text-[#64748B]">
                  {isAr
                    ? "ارفع شعاراً مختلفاً للعربية والإنجليزية. إذا تُرك فارغاً يُستخدم الشعار الافتراضي للمنصة."
                    : "Upload separate logos for Arabic and English. Leave empty to use the default platform lockup."}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                    {isAr ? "حجم شعار النافبار (px)" : "Navbar logo height (px)"}
                  </label>
                  <input
                    type="number"
                    min={24}
                    max={120}
                    value={siteLogos.navbar_logo_size}
                    onChange={(e) => setSiteLogos((s) => ({ ...s, navbar_logo_size: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                    {isAr ? "حجم شعار الفوتر (px)" : "Footer logo height (px)"}
                  </label>
                  <input
                    type="number"
                    min={24}
                    max={120}
                    value={siteLogos.footer_logo_size}
                    onChange={(e) => setSiteLogos((s) => ({ ...s, footer_logo_size: e.target.value }))}
                    className={inputCls}
                  />
                </div>
              </div>
              {(
                [
                  {
                    key: "navbar_logo_url" as const,
                    labelAr: "شعار النافبار (عربي)",
                    labelEn: "Navbar logo (Arabic)",
                  },
                  {
                    key: "navbar_logo_url_en" as const,
                    labelAr: "شعار النافبار (إنجليزي)",
                    labelEn: "Navbar logo (English)",
                  },
                  {
                    key: "footer_logo_url" as const,
                    labelAr: "شعار الفوتر (عربي)",
                    labelEn: "Footer logo (Arabic)",
                  },
                  {
                    key: "footer_logo_url_en" as const,
                    labelAr: "شعار الفوتر (إنجليزي)",
                    labelEn: "Footer logo (English)",
                  },
                ] as const
              ).map((field) => (
                <div key={field.key} className="rounded-xl border border-[#E2E8F0]/60 bg-white p-4 space-y-3">
                  <label className="text-sm font-medium text-[#0F172A] block">
                    {isAr ? field.labelAr : field.labelEn}
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <div className="flex h-20 w-full max-w-[220px] items-center justify-center rounded-xl border border-[#E2E8F0]/60 bg-[#0a1628] p-3">
                      {siteLogos[field.key] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={siteLogos[field.key]}
                          alt=""
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-center text-[11px] text-white/50">
                          {isAr ? "معاينة" : "Preview"}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <input
                        value={siteLogos[field.key]}
                        onChange={(e) =>
                          setSiteLogos((s) => ({ ...s, [field.key]: e.target.value }))
                        }
                        placeholder="/uploads/..."
                        className={inputCls}
                        dir="ltr"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={(el) => {
                            siteLogoInputRefs.current[field.key] = el
                          }}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) uploadSiteLogo(f, field.key)
                            e.currentTarget.value = ""
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-xl"
                          onClick={() => siteLogoInputRefs.current[field.key]?.click()}
                          disabled={uploadingSiteLogoKey === field.key}
                        >
                          {uploadingSiteLogoKey === field.key ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4" />
                          )}
                          <span className="ms-2">{isAr ? "رفع" : "Upload"}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-xl"
                          onClick={() => setSiteLogos((s) => ({ ...s, [field.key]: "" }))}
                          disabled={!siteLogos[field.key]}
                        >
                          {isAr ? "إزالة" : "Clear"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={saveSiteLogos}
                  disabled={savingTab === "site_logos"}
                  className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
                >
                  {savingTab === "site_logos" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {isAr ? "حفظ الشعارات" : "Save logos"}
                </Button>
              </div>
            </div>
          )}
          {contactMapFeatureEnabled && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {isAr ? "خريطة صفحة التواصل" : "Contact page map"}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? "حدد موقع منشأتك على الخريطة ليظهر للزوار في صفحة التواصل."
                      : "Set your location on the map to show on the public contact page."}
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" className="shrink-0 rounded-xl border-primary/30">
                <Link href="/admin/contact-map">
                  {isAr ? "إعداد الموقع على الخريطة" : "Set map location"}
                </Link>
              </Button>
            </div>
          )}
          {inquiryFormsFeatureEnabled && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <ClipboardList className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {isAr ? "نماذج الاستفسار" : "Contact inquiry forms"}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? "أنشئ نماذج استفسار مخصصة تظهر في صفحة التواصل."
                      : "Build custom inquiry forms shown on the contact page."}
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" className="shrink-0 rounded-xl border-primary/30">
                <Link href="/admin/inquiry-forms">
                  {isAr ? "إدارة النماذج" : "Manage forms"}
                </Link>
              </Button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "اسم المنصة" : "Platform Name"}</label>
              <input
                value={branding.platformName}
                onChange={e => setBranding(s => ({ ...s, platformName: e.target.value }))}
                className={inputCls}
                placeholder="Scholigo"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "رابط الشعار" : "Logo URL"}</label>
              <input
                value={branding.logo}
                onChange={e => setBranding(s => ({ ...s, logo: e.target.value }))}
                className={inputCls}
                placeholder="/scholigo-logo.png"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "لون الهيدر" : "Header Color"}</label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={branding.headerColor}
                  onChange={e => setBranding(s => ({ ...s, headerColor: e.target.value }))}
                  className="w-12 h-10 rounded-lg border border-[#E2E8F0] cursor-pointer p-0"
                />
                <input
                  value={branding.headerColor}
                  onChange={e => setBranding(s => ({ ...s, headerColor: e.target.value }))}
                  className={`${inputCls} flex-1 font-mono`}
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "لون الفوتر" : "Footer Color"}</label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={branding.footerColor}
                  onChange={e => setBranding(s => ({ ...s, footerColor: e.target.value }))}
                  className="w-12 h-10 rounded-lg border border-[#E2E8F0] cursor-pointer p-0"
                />
                <input
                  value={branding.footerColor}
                  onChange={e => setBranding(s => ({ ...s, footerColor: e.target.value }))}
                  className={`${inputCls} flex-1 font-mono`}
                />
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0]/60">
            <h4 className="text-sm font-semibold text-[#0F172A] mb-3 flex items-center gap-2">
              <Phone className="w-4 h-4" />
              {isAr ? "معلومات التواصل" : "Contact Info"}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "رقم الهاتف" : "Phone"}</label>
                <input
                  value={branding.contactPhone}
                  onChange={e => setBranding(s => ({ ...s, contactPhone: e.target.value }))}
                  className={inputCls}
                  placeholder="+966 50 000 0000"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "البريد الإلكتروني" : "Email"}</label>
                <input
                  value={branding.contactEmail}
                  onChange={e => setBranding(s => ({ ...s, contactEmail: e.target.value }))}
                  className={inputCls}
                  placeholder="info@academy.com"
                />
                {speakoraTenant ? (
                  <label className="mt-3 flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={branding.footerEmailVisible}
                      onChange={e => setBranding(s => ({ ...s, footerEmailVisible: e.target.checked }))}
                      className="rounded border-[#E2E8F0] text-primary focus:ring-primary"
                    />
                    <span className="text-sm text-[#0F172A]">
                      {isAr ? "إظهار البريد الإلكتروني في تذييل الموقع" : "Show email in site footer"}
                    </span>
                  </label>
                ) : null}
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "العنوان" : "Address"}</label>
                <input
                  value={branding.contactAddress}
                  onChange={e => setBranding(s => ({ ...s, contactAddress: e.target.value }))}
                  className={inputCls}
                  placeholder={isAr ? "الرياض، المملكة العربية السعودية" : "Riyadh, Saudi Arabia"}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-[#0F172A] block mb-1.5 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  {isAr ? "واتساب (رقم أو رابط)" : "WhatsApp (number or link)"}
                </label>
                <input
                  value={branding.whatsapp}
                  onChange={e => setBranding(s => ({ ...s, whatsapp: e.target.value }))}
                  className={inputCls}
                  placeholder={
                    isAr
                      ? "مثال: 01012345678 أو https://wa.me/... أو رابط قناة واتساب"
                      : "e.g. phone, https://wa.me/..., or https://whatsapp.com/channel/..."
                  }
                />
                <p className="text-xs text-[#64748B] mt-1.5">
                  {isAr
                    ? "يُستخدم لزر واتساب العائم عند تفعيله. يُقبل رقم الهاتف أو wa.me أو رابط قناة (whatsapp.com/channel). الأرقام التي تبدأ بـ 0 تُحوّل بكود الدولة 20."
                    : "Used for the floating button when enabled. Accepts a phone number, wa.me / api.whatsapp.com links, or WhatsApp channel URLs (whatsapp.com/channel/...). Local numbers starting with 0 use default country code 20."}
                </p>
                <label className="mt-3 flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={branding.stickyWhatsappEnabled}
                    onChange={e => setBranding(s => ({ ...s, stickyWhatsappEnabled: e.target.checked }))}
                    className="rounded border-[#E2E8F0] text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-[#0F172A]">
                    {isAr ? "إظهار زر واتساب عائم في أسفل الصفحة" : "Show floating WhatsApp button (bottom corner)"}
                  </span>
                </label>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0]/60">
            <h4 className="text-sm font-semibold text-[#0F172A] mb-3 flex items-center gap-2">
              <Share2 className="w-4 h-4" />
              {isAr ? "السوشيال ميديا" : "Social Media"}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                { key: "socialTwitter" as const, label: "Twitter / X", placeholder: "https://twitter.com/..." },
                { key: "socialLinkedin" as const, label: "LinkedIn", placeholder: "https://linkedin.com/..." },
                { key: "socialYoutube" as const, label: "YouTube", placeholder: "https://youtube.com/..." },
                { key: "socialFacebook" as const, label: "Facebook", placeholder: "https://facebook.com/..." },
                { key: "socialInstagram" as const, label: "Instagram", placeholder: "https://instagram.com/..." },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{label}</label>
                  <input
                    value={branding[key]}
                    onChange={e => setBranding(s => ({ ...s, [key]: e.target.value }))}
                    className={inputCls}
                    placeholder={placeholder}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button onClick={saveBranding} disabled={savingTab === "branding"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "branding" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "contact" && isManaraTenant && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-6">
          <motion.div>
            <h3 className="text-sm font-bold text-[#0F172A] pb-1">
              {isAr ? "صفحة التواصل — معهد المنارة" : "Contact Page — Manara Institute"}
            </h3>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? "روابط السوشيال ميديا والعناوين تظهر في صفحة تواصل معنا والفوتر."
                : "Social links and addresses appear on the public Contact page and footer."}
            </p>
          </motion.div>

          <div className="pt-2 border-t border-[#E2E8F0]/60">
            <h4 className="text-sm font-semibold text-[#0F172A] mb-3 flex items-center gap-2">
              <Share2 className="w-4 h-4" />
              {isAr ? "السوشيال ميديا" : "Social Media"}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                { key: "socialTwitter" as const, label: "Twitter / X", placeholder: "https://twitter.com/..." },
                { key: "socialLinkedin" as const, label: "LinkedIn", placeholder: "https://linkedin.com/..." },
                { key: "socialYoutube" as const, label: "YouTube", placeholder: "https://youtube.com/..." },
                { key: "socialFacebook" as const, label: "Facebook", placeholder: "https://facebook.com/..." },
                { key: "socialInstagram" as const, label: "Instagram", placeholder: "https://instagram.com/..." },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{label}</label>
                  <input
                    value={branding[key]}
                    onChange={(e) => setBranding((s) => ({ ...s, [key]: e.target.value }))}
                    className={inputCls}
                    placeholder={placeholder}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0]/60">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                {isAr ? "العناوين" : "Addresses"}
              </h4>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1 rounded-xl"
                onClick={() =>
                  setContactAddresses((prev) => [...prev, { address: "", addressAr: "" }])
                }
              >
                <Plus className="h-4 w-4" />
                {isAr ? "إضافة عنوان" : "Add address"}
              </Button>
            </div>
            <div className="space-y-4">
              {contactAddresses.map((row, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E2E8F0]/80 bg-[#F8FAFC]/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#64748B]">
                      {isAr ? `عنوان ${idx + 1}` : `Address ${idx + 1}`}
                    </span>
                    {contactAddresses.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setContactAddresses((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {isAr ? "حذف" : "Remove"}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <motion.div>
                      <label className="text-xs font-medium text-[#64748B] block mb-1">
                        {isAr ? "التسمية (إنجليزي)" : "Label (English)"}
                      </label>
                      <input
                        value={row.label ?? ""}
                        onChange={(e) =>
                          setContactAddresses((prev) =>
                            prev.map((a, i) => (i === idx ? { ...a, label: e.target.value } : a))
                          )
                        }
                        className={inputCls}
                        placeholder={isAr ? "مثال: Main branch" : "e.g. Main branch"}
                      />
                    </motion.div>
                    <motion.div>
                      <label className="text-xs font-medium text-[#64748B] block mb-1">
                        {isAr ? "التسمية (عربي)" : "Label (Arabic)"}
                      </label>
                      <input
                        value={row.labelAr ?? ""}
                        onChange={(e) =>
                          setContactAddresses((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, labelAr: e.target.value } : a
                            )
                          )
                        }
                        className={inputCls}
                        placeholder={isAr ? "مثال: الفرع الرئيسي" : "e.g. الفرع الرئيسي"}
                      />
                    </motion.div>
                    <motion.div>
                      <label className="text-xs font-medium text-[#64748B] block mb-1">
                        {isAr ? "العنوان (إنجليزي)" : "Address (English)"} *
                      </label>
                      <input
                        value={row.address}
                        onChange={(e) =>
                          setContactAddresses((prev) =>
                            prev.map((a, i) => (i === idx ? { ...a, address: e.target.value } : a))
                          )
                        }
                        className={inputCls}
                        placeholder={isAr ? "Cairo, Egypt" : "Cairo, Egypt"}
                      />
                    </motion.div>
                    <motion.div>
                      <label className="text-xs font-medium text-[#64748B] block mb-1">
                        {isAr ? "العنوان (عربي)" : "Address (Arabic)"}
                      </label>
                      <input
                        value={row.addressAr ?? ""}
                        onChange={(e) =>
                          setContactAddresses((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, addressAr: e.target.value } : a
                            )
                          )
                        }
                        className={inputCls}
                        placeholder={isAr ? "القاهرة، مصر" : "القاهرة، مصر"}
                      />
                    </motion.div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button
              onClick={saveContactPageSettings}
              disabled={savingTab === "branding"}
              className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white"
            >
              {savingTab === "branding" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isAr ? "حفظ صفحة التواصل" : "Save contact page"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "email" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "إعدادات البريد الإلكتروني" : "Email Settings"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "مزود البريد" : "Email Provider"}</label>
              <select
                value={email.emailProvider}
                onChange={e => setEmail(s => ({ ...s, emailProvider: e.target.value }))}
                className={selectCls}
              >
                <option value="smtp">SMTP</option>
                <option value="sendgrid">SendGrid</option>
                <option value="mailgun">Mailgun</option>
                <option value="ses">Amazon SES</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "البريد المرسل" : "From Email"}</label>
              <input
                value={email.fromEmail}
                onChange={e => setEmail(s => ({ ...s, fromEmail: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "خادم SMTP" : "SMTP Host"}</label>
              <input
                value={email.smtpHost}
                onChange={e => setEmail(s => ({ ...s, smtpHost: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "المنفذ" : "SMTP Port"}</label>
              <input
                value={email.smtpPort}
                onChange={e => setEmail(s => ({ ...s, smtpPort: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "اسم المستخدم" : "SMTP Username"}</label>
              <input
                value={email.smtpUsername}
                onChange={e => setEmail(s => ({ ...s, smtpUsername: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "كلمة المرور" : "SMTP Password"}</label>
              <div className="relative">
                <input
                  type={showSmtpPass ? "text" : "password"}
                  value={email.smtpPassword}
                  onChange={e => setEmail(s => ({ ...s, smtpPassword: e.target.value }))}
                  className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 pe-10 text-sm outline-none focus:border-primary"
                />
                <button onClick={() => setShowSmtpPass(!showSmtpPass)} className="absolute end-2 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-[#F1F5F9]">
                  {showSmtpPass ? <EyeOff className="w-4 h-4 text-[#94A3B8]" /> : <Eye className="w-4 h-4 text-[#94A3B8]" />}
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-3 pt-3 border-t border-[#E2E8F0]/60">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs font-medium text-[#64748B] block mb-1">{isAr ? "البريد المستلم (للاختبار)" : "Recipient (for test)"}</label>
              <input
                type="email"
                value={testEmailTo}
                onChange={e => setTestEmailTo(e.target.value)}
                placeholder={isAr ? "أدخل البريد للإرسال إليه" : "Enter email to send test to"}
                className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <Button variant="outline" onClick={handleTestEmail} disabled={testingEmail} className="gap-2 rounded-xl">
              {testingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <SendHorizonal className="w-4 h-4" />}
              {isAr ? "إرسال بريد تجريبي" : "Send Test Email"}
            </Button>
            <Button onClick={saveEmail} disabled={savingTab === "email"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "email" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "payment" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "إعدادات المدفوعات" : "Payment Settings"}
          </h3>

          <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                {isAr ? "وصول الطلاب" : "Student access"}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {isAr
                  ? "يحدد مدة وصول الطلاب بعد الدفع لكل المنصة."
                  : "Controls how long students keep access after payment across the platform."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                { key: "monthly" as const, en: "Monthly", ar: "شهري / لمدة محددة" },
                { key: "forever" as const, en: "Forever", ar: "مدى الحياة" },
              ]).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPayment((s) => ({ ...s, studentAccessMode: opt.key }))}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold border transition ${
                    payment.studentAccessMode === opt.key
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-primary/40"
                  }`}
                >
                  {isAr ? opt.ar : opt.en}
                </button>
              ))}
            </div>
            {payment.studentAccessMode === "monthly" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#0F172A]">
                    {isAr ? "مدة الوصول (أيام)" : "Access duration (days)"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                    value={payment.studentAccessDurationDays}
                    onChange={(e) =>
                      setPayment((s) => ({
                        ...s,
                        studentAccessDurationDays: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                  />
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    {isAr
                      ? "بعد الدفع يحصل الطالب على هذا العدد من الأيام ثم ينتهي الوصول."
                      : "After payment, students get this many days of access, then it ends."}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#0F172A]">
                    {isAr ? "تنبيه قبل الانتهاء (أيام)" : "Alert when ending within (days)"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                    value={payment.subscriptionExpiryAlertDays}
                    onChange={(e) =>
                      setPayment((s) => ({
                        ...s,
                        subscriptionExpiryAlertDays: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                  />
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    {isAr
                      ? "إشعار داخل المنصة للطالب والأدمن قبل انتهاء الوصول."
                      : "In-app alert for students and admins before access ends."}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-violet-100 bg-violet-50/40 p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-800">
              {isAr ? "الدورات" : "Courses"}
            </p>
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E2E8F0]/60 bg-white">
              <div>
                <p className="text-sm font-bold text-[#0F172A]">
                  {isAr ? "السماح بشراء الدرس منفردًا" : "Allow buying individual lessons"}
                </p>
                <p className="text-xs text-[#94A3B8]">
                  {isAr
                    ? "باقي أوضاع الشراء (دورة، تصنيف، اشتراك، فصل) من Super Admin → Purchase modes لهذه المنصة."
                    : "Other purchase modes are configured in Super Admin → Purchase modes for this platform."}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={payment.lessonPurchaseEnabled}
                  onChange={(e) => setPayment((s) => ({ ...s, lessonPurchaseEnabled: e.target.checked }))}
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full" />
              </label>
            </div>
          </div>
          <div className="space-y-4">
            {([
              { key: "stripeEnabled" as const, name: "Stripe", desc: isAr ? "بوابة دفع عالمية" : "Global payment gateway" },
              { key: "paypalEnabled" as const, name: "PayPal", desc: isAr ? "مدفوعات باي بال" : "PayPal payments" },
              { key: "tapEnabled" as const, name: "Tap", desc: isAr ? "بوابة دفع لمنطقة الخليج" : "Gulf region payment gateway" },
              { key: "adminApprovalEnabled" as const, name: isAr ? "طلب موافقة الأدمن" : "Admin Approval", desc: isAr ? "إرسال طلب للأدمن للموافقة على الدفع" : "Student sends request for admin approval" },
              { key: "couponEnabled" as const, name: isAr ? "الشراء بكوبون" : "Coupon Purchase", desc: isAr ? "السماح بالشراء باستخدام كوبون خصم" : "Allow purchase with discount coupon" },
            ]).map(gw => (
              <div key={gw.key} className="flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0]/60">
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{gw.name}</p>
                  <p className="text-xs text-[#94A3B8]">{gw.desc}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payment[gw.key]}
                    onChange={e => setPayment(s => ({ ...s, [gw.key]: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-[#E2E8F0] rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all rtl:peer-checked:after:-translate-x-full"></div>
                </label>
              </div>
            ))}
          </div>
          {manualPaymentFeatureEnabled && (
            <div className="space-y-4 rounded-2xl border border-[#E2E8F0]/60 bg-[#F8FAFC] p-5">
              <div>
                <h4 className="text-sm font-bold text-[#0F172A]">
                  {isAr ? "الدفع اليدوي (InstaPay / فودافون كاش / تحويل بنكي)" : "Manual payments (InstaPay / Vodafone Cash / Bank transfer)"}
                </h4>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {isAr
                    ? "يظهر للطلاب عند الدفع. الطلبات تصل إلى طلبات الطلاب للمراجعة والموافقة."
                    : "Shown at checkout. Requests appear in Student Requests for review and approval."}
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-[#E2E8F0]/60 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0F172A]">InstaPay</p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 rounded-lg text-xs"
                      onClick={() =>
                        setPayment((s) => ({
                          ...s,
                          manualPayment: {
                            ...s.manualPayment,
                            instapayAccounts: [...s.manualPayment.instapayAccounts, { account: "", label: "" }],
                          },
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {isAr ? "إضافة" : "Add"}
                    </Button>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={payment.manualPayment.instapayEnabled}
                        onChange={(e) =>
                          setPayment((s) => ({
                            ...s,
                            manualPayment: { ...s.manualPayment, instapayEnabled: e.target.checked },
                          }))
                        }
                        className="peer sr-only"
                      />
                      <div className="h-5 w-10 rounded-full bg-[#E2E8F0] after:absolute after:start-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] rtl:peer-checked:after:-translate-x-full" />
                    </label>
                  </div>
                </div>
                <div className="space-y-3">
                  {payment.manualPayment.instapayAccounts.map((row, idx) => (
                    <div key={`instapay-${idx}`} className="grid gap-3 rounded-lg border border-[#E2E8F0]/80 bg-[#F8FAFC] p-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#64748B]">
                          {isAr ? "رقم InstaPay / IPA" : "InstaPay account / IPA"}
                        </label>
                        <input
                          value={row.account}
                          onChange={(e) =>
                            setPayment((s) => ({
                              ...s,
                              manualPayment: {
                                ...s.manualPayment,
                                instapayAccounts: s.manualPayment.instapayAccounts.map((r, i) =>
                                  i === idx ? { ...r, account: e.target.value } : r
                                ),
                              },
                            }))
                          }
                          className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                          dir="ltr"
                        />
                      </div>
                      <div className="flex gap-2">
                        <div className="min-w-0 flex-1">
                          <label className="mb-1 block text-xs font-medium text-[#64748B]">
                            {isAr ? "اسم الحساب (اختياري)" : "Account label (optional)"}
                          </label>
                          <input
                            value={row.label}
                            onChange={(e) =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  instapayAccounts: s.manualPayment.instapayAccounts.map((r, i) =>
                                    i === idx ? { ...r, label: e.target.value } : r
                                  ),
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                          />
                        </div>
                        {payment.manualPayment.instapayAccounts.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  instapayAccounts: s.manualPayment.instapayAccounts.filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            className="mt-5 shrink-0 rounded-lg p-2 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-[#E2E8F0]/60 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0F172A]">{isAr ? "فودافون كاش" : "Vodafone Cash"}</p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 rounded-lg text-xs"
                      onClick={() =>
                        setPayment((s) => ({
                          ...s,
                          manualPayment: {
                            ...s.manualPayment,
                            vodafoneNumbers: [...s.manualPayment.vodafoneNumbers, { number: "", label: "" }],
                          },
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {isAr ? "إضافة" : "Add"}
                    </Button>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={payment.manualPayment.vodafoneEnabled}
                        onChange={(e) =>
                          setPayment((s) => ({
                            ...s,
                            manualPayment: { ...s.manualPayment, vodafoneEnabled: e.target.checked },
                          }))
                        }
                        className="peer sr-only"
                      />
                      <div className="h-5 w-10 rounded-full bg-[#E2E8F0] after:absolute after:start-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] rtl:peer-checked:after:-translate-x-full" />
                    </label>
                  </div>
                </div>
                <div className="space-y-3">
                  {payment.manualPayment.vodafoneNumbers.map((row, idx) => (
                    <div key={`vodafone-${idx}`} className="grid gap-3 rounded-lg border border-[#E2E8F0]/80 bg-[#F8FAFC] p-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#64748B]">
                          {isAr ? "رقم المحفظة" : "Wallet number"}
                        </label>
                        <input
                          value={row.number}
                          onChange={(e) =>
                            setPayment((s) => ({
                              ...s,
                              manualPayment: {
                                ...s.manualPayment,
                                vodafoneNumbers: s.manualPayment.vodafoneNumbers.map((r, i) =>
                                  i === idx ? { ...r, number: e.target.value } : r
                                ),
                              },
                            }))
                          }
                          className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                          dir="ltr"
                        />
                      </div>
                      <div className="flex gap-2">
                        <div className="min-w-0 flex-1">
                          <label className="mb-1 block text-xs font-medium text-[#64748B]">
                            {isAr ? "تسمية (اختياري)" : "Label (optional)"}
                          </label>
                          <input
                            value={row.label}
                            onChange={(e) =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  vodafoneNumbers: s.manualPayment.vodafoneNumbers.map((r, i) =>
                                    i === idx ? { ...r, label: e.target.value } : r
                                  ),
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                          />
                        </div>
                        {payment.manualPayment.vodafoneNumbers.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  vodafoneNumbers: s.manualPayment.vodafoneNumbers.filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            className="mt-5 shrink-0 rounded-lg p-2 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-[#E2E8F0]/60 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0F172A]">{isAr ? "تحويل بنكي" : "Bank transfer"}</p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 rounded-lg text-xs"
                      onClick={() =>
                        setPayment((s) => ({
                          ...s,
                          manualPayment: {
                            ...s.manualPayment,
                            bankAccounts: [
                              ...s.manualPayment.bankAccounts,
                              { bankName: "", accountName: "", iban: "", instructions: "" },
                            ],
                          },
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {isAr ? "إضافة حساب" : "Add account"}
                    </Button>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={payment.manualPayment.bankEnabled}
                        onChange={(e) =>
                          setPayment((s) => ({
                            ...s,
                            manualPayment: { ...s.manualPayment, bankEnabled: e.target.checked },
                          }))
                        }
                        className="peer sr-only"
                      />
                      <div className="h-5 w-10 rounded-full bg-[#E2E8F0] after:absolute after:start-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] rtl:peer-checked:after:-translate-x-full" />
                    </label>
                  </div>
                </div>
                <div className="space-y-3">
                  {payment.manualPayment.bankAccounts.map((row, idx) => (
                    <div key={`bank-${idx}`} className="space-y-3 rounded-lg border border-[#E2E8F0]/80 bg-[#F8FAFC] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#64748B]">
                          {isAr ? `حساب بنكي ${idx + 1}` : `Bank account ${idx + 1}`}
                        </p>
                        {payment.manualPayment.bankAccounts.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  bankAccounts: s.manualPayment.bankAccounts.filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "اسم البنك" : "Bank name"}</label>
                          <input
                            value={row.bankName}
                            onChange={(e) =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  bankAccounts: s.manualPayment.bankAccounts.map((r, i) =>
                                    i === idx ? { ...r, bankName: e.target.value } : r
                                  ),
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "اسم صاحب الحساب" : "Account holder"}</label>
                          <input
                            value={row.accountName}
                            onChange={(e) =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  bankAccounts: s.manualPayment.bankAccounts.map((r, i) =>
                                    i === idx ? { ...r, accountName: e.target.value } : r
                                  ),
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-medium text-[#64748B]">IBAN</label>
                          <input
                            value={row.iban}
                            onChange={(e) =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  bankAccounts: s.manualPayment.bankAccounts.map((r, i) =>
                                    i === idx ? { ...r, iban: e.target.value } : r
                                  ),
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
                            dir="ltr"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-medium text-[#64748B]">
                            {isAr ? "تعليمات إضافية (اختياري)" : "Extra instructions (optional)"}
                          </label>
                          <textarea
                            value={row.instructions}
                            onChange={(e) =>
                              setPayment((s) => ({
                                ...s,
                                manualPayment: {
                                  ...s.manualPayment,
                                  bankAccounts: s.manualPayment.bankAccounts.map((r, i) =>
                                    i === idx ? { ...r, instructions: e.target.value } : r
                                  ),
                                },
                              }))
                            }
                            rows={2}
                            className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {!manualPaymentFeatureEnabled && (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
              {isAr
                ? "الدفع اليدوي (InstaPay، فودافون كاش، تحويل بنكي) معطّل على هذه المنصة. فعّله من Super Admin → إدارة المنصة → الميزات."
                : "Manual payments (InstaPay, Vodafone Cash, bank transfer) are disabled for this platform. Enable from Super Admin → Manage tenant → Features."}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4">
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">Stripe {isAr ? "المفتاح العام" : "Public Key"}</label>
              <input
                value={payment.stripePublicKey}
                onChange={e => setPayment(s => ({ ...s, stripePublicKey: e.target.value }))}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#0F172A] block mb-1.5">Stripe {isAr ? "المفتاح السري" : "Secret Key"}</label>
              <input
                type="password"
                value={payment.stripeSecretKey}
                onChange={e => setPayment(s => ({ ...s, stripeSecretKey: e.target.value }))}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>
          <div className="bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]/60 p-4">
            <p className="text-sm font-medium text-[#0F172A]">{isAr ? "حساب عمولات المدربين والمدرسين" : "Instructor & Teacher Commission"}</p>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              {isAr
                ? "نسبة مئوية، قيمة ثابتة لكل طالب، أو شرائح متدرجة"
                : "Percentage, fixed per student, or tiered"}
            </p>
            <Link href="/admin/commission">
              <Button variant="outline" size="sm" className="mt-3 rounded-xl gap-2">
                <Percent className="w-4 h-4" />
                {isAr ? "إعدادات العمولات" : "Commission Settings"}
              </Button>
            </Link>
          </div>
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button onClick={savePayment} disabled={savingTab === "payment"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "payment" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}

      {activeTab === "appearance" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]/60">
            {isAr ? "إعدادات المظهر" : "Appearance Settings"}
          </h3>
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-2">{isAr ? "اللون الأساسي" : "Primary Color"}</label>
            <div className="flex gap-3">
              {PRIMARY_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => setAppearance(s => ({ ...s, primaryColor: color }))}
                  className="w-10 h-10 rounded-xl border-2 shadow-md hover:scale-110 transition-transform relative"
                  style={{
                    backgroundColor: color,
                    borderColor: appearance.primaryColor === color ? "#0F172A" : "white",
                  }}
                >
                  {appearance.primaryColor === color && (
                    <Check className="w-4 h-4 text-white absolute inset-0 m-auto" />
                  )}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-2">{isAr ? "اللون الثانوي" : "Secondary Color"}</label>
            <div className="flex gap-3">
              {SECONDARY_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => setAppearance(s => ({ ...s, secondaryColor: color }))}
                  className="w-10 h-10 rounded-xl border-2 shadow-md hover:scale-110 transition-transform relative"
                  style={{
                    backgroundColor: color,
                    borderColor: appearance.secondaryColor === color ? "#0F172A" : "white",
                  }}
                >
                  {appearance.secondaryColor === color && (
                    <Check className="w-4 h-4 text-white absolute inset-0 m-auto" />
                  )}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-2">{isAr ? "نمط الخط" : "Font Family"}</label>
            <select
              value={appearance.fontFamily}
              onChange={e => setAppearance(s => ({ ...s, fontFamily: e.target.value }))}
              className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none bg-white max-w-xs"
            >
              <option value="inter">Inter / Cairo</option>
              <option value="poppins">Poppins / Tajawal</option>
              <option value="nunito">Nunito / Almarai</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-2">{isAr ? "نمط الأزرار" : "Button Style"}</label>
            <div className="flex gap-3">
              {BUTTON_STYLES.map(style => (
                <button
                  key={style.value}
                  onClick={() => setAppearance(s => ({ ...s, buttonStyle: style.value }))}
                  className={`px-4 py-2 text-white text-xs font-semibold ${style.value} transition-all ${
                    appearance.buttonStyle === style.value
                      ? "bg-primary ring-2 ring-primary/30 ring-offset-2"
                      : "bg-[#94A3B8]"
                  }`}
                >
                  {isAr ? style.ar : style.en}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-2">{isAr ? "CSS مخصص" : "Custom CSS"}</label>
            <textarea
              rows={4}
              value={appearance.customCss}
              onChange={e => setAppearance(s => ({ ...s, customCss: e.target.value }))}
              placeholder={isAr ? "أضف CSS مخصص هنا..." : "Add custom CSS here..."}
              className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary resize-none font-mono"
            />
          </div>
          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]/60">
            <Button onClick={saveAppearance} disabled={savingTab === "appearance"} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
              {savingTab === "appearance" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
