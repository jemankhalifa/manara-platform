"use client"

import React, { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  FileEdit,
  Image as ImageIcon,
  FileText,
  HelpCircle,
  Layout,
  Plus,
  Edit,
  Trash2,
  Eye,
  X,
  Upload,
  Globe,
  Loader2,
  AlertTriangle,
  Inbox,
  Target,
  Download,
  FileUp,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import {
  slugifyContentTitle,
  downloadRecommendationImportTemplate,
  formatGoalsTargetsAdminUploadError,
  isGoalsTargetsTenant,
} from "@/lib/goals-targets"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  isEmbryobloomAcademyConfig,
  isEmbryobloomAcademyHostname,
} from "@/lib/is-embryobloom-academy-tenant"
import { LandingPageEditor } from "@/components/admin/landing-page-editor"
import { isServicesLandingPageSlug } from "@/lib/landing-pages"
import { TENANT_THEME_REFRESH_EVENT } from "@/lib/platform-config"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const stagger = { animate: { transition: { staggerChildren: 0.05 } } }

const tabs = [
  { key: "banners", icon: ImageIcon, en: "Home Banners", ar: "بانرات الرئيسية" },
  { key: "pages", icon: Layout, en: "Landing Pages", ar: "صفحات الهبوط" },
  { key: "trainers", icon: Globe, en: "Trainers", ar: "المدربون" },
  { key: "blog", icon: FileText, en: "Blog", ar: "المدونة" },
  { key: "recommendations", icon: Target, en: "Recommendations", ar: "التوصيات" },
  { key: "faq", icon: HelpCircle, en: "FAQ", ar: "الأسئلة الشائعة" },
]

/** Admin content tabs exclusive to Goals Targets (goals-targets.e.anmka.com). */
const GOALS_TARGETS_ONLY_TAB_KEYS = new Set(["recommendations", "faq"])

interface ContentItem {
  id: string
  type: string
  title: string
  titleAr?: string
  content?: string
  contentAr?: string
  image?: string
  status: "active" | "inactive" | "published" | "draft"
  position?: number
  slug?: string
  updatedAt?: string
  author?: string
  publishedAt?: string
  views?: number
  question?: string
  questionAr?: string
  answer?: string
  answerAr?: string
  category?: string
  showInNavbar?: boolean
  navLabel?: string
  navLabelAr?: string
  navParentId?: string | null
}

function getContentType(tab: string) {
  if (tab === "banners") return "BANNER"
  if (tab === "pages") return "PAGE"
  if (tab === "trainers") return "TRAINER"
  if (tab === "blog") return "BLOG"
  if (tab === "recommendations") return "RECOMMENDATION"
  return "FAQ"
}

/** Admin UI guard; backend allows up to ~8KB UTF-8 for TRAINER category (Short Role). */
const TRAINER_SHORT_ROLE_MAX_CHARS = 3500

function toSafePosition(value: string): number {
  const normalized = (value || "").replace(/[^\d-]/g, "")
  const parsed = Number.parseInt(normalized, 10)
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) return 0
  return parsed
}

type ContentStatus = "active" | "inactive" | "published" | "draft"

function normalizeContentStatus(value?: string | null): ContentStatus {
  const s = String(value || "active").trim().toLowerCase()
  if (s === "published" || s === "draft" || s === "inactive" || s === "active") return s
  return "active"
}

function pageStatusBadgeClass(status: ContentStatus) {
  if (status === "published") return "bg-green-100 text-green-700"
  if (status === "active") return "bg-blue-100 text-blue-700"
  if (status === "draft") return "bg-amber-100 text-amber-800"
  return "bg-gray-100 text-gray-700"
}

function EmptyState({ isAr, tab }: { isAr: boolean; tab: string }) {
  const labels: Record<string, { en: string; ar: string }> = {
    banners: { en: "No banners yet", ar: "لا توجد بانرات بعد" },
    pages: { en: "No pages yet", ar: "لا توجد صفحات بعد" },
    trainers: { en: "No trainers yet", ar: "لا يوجد مدربون بعد" },
    blog: { en: "No blog posts yet", ar: "لا توجد مقالات بعد" },
    recommendations: { en: "No recommendations yet", ar: "لا توجد توصيات بعد" },
    faq: { en: "No FAQ items yet", ar: "لا توجد أسئلة شائعة بعد" },
  }
  const label = labels[tab] || labels.banners
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Inbox className="w-12 h-12 text-[#CBD5E1] mb-3" />
      <p className="text-sm font-medium text-[#94A3B8]">{isAr ? label.ar : label.en}</p>
      <p className="text-xs text-[#CBD5E1] mt-1">
        {isAr ? "اضغط على \"إضافة جديد\" للبدء" : "Click \"Add New\" to get started"}
      </p>
    </div>
  )
}

export default function ContentPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()

  const [activeTab, setActiveTab] = useState("banners")
  const [showEditor, setShowEditor] = useState(false)
  const [editItem, setEditItem] = useState<ContentItem | null>(null)

  const [newTitle, setNewTitle] = useState("")
  const [newTitleAr, setNewTitleAr] = useState("")
  const [newContent, setNewContent] = useState("")
  const [newSlug, setNewSlug] = useState("")
  const [newQuestion, setNewQuestion] = useState("")
  const [newQuestionAr, setNewQuestionAr] = useState("")
  const [newAnswer, setNewAnswer] = useState("")
  const [newAnswerAr, setNewAnswerAr] = useState("")
  const [newCategory, setNewCategory] = useState("")
  const [newAuthor, setNewAuthor] = useState("")
  const [newPosition, setNewPosition] = useState("")
  const [newImage, setNewImage] = useState("")
  const [newStatus, setNewStatus] = useState<"active" | "inactive" | "published" | "draft">("active")
  const [newContentAr, setNewContentAr] = useState("")
  const [showInNavbar, setShowInNavbar] = useState(false)
  const [navLabel, setNavLabel] = useState("")
  const [navLabelAr, setNavLabelAr] = useState("")
  const [navParentId, setNavParentId] = useState("")

  const [saving, setSaving] = useState(false)
  const [uploadingTrainerImage, setUploadingTrainerImage] = useState(false)
  const [loadingCoursesBrochure, setLoadingCoursesBrochure] = useState(false)
  const [savingCoursesBrochure, setSavingCoursesBrochure] = useState(false)
  const [uploadingCoursesBrochure, setUploadingCoursesBrochure] = useState(false)
  const [coursesBrochureUrl, setCoursesBrochureUrl] = useState("")
  const [savingAiSection, setSavingAiSection] = useState(false)
  const [uploadingBrandStoryVideo, setUploadingBrandStoryVideo] = useState(false)
  const [uploadingBrandStoryPoster, setUploadingBrandStoryPoster] = useState(false)
  const [drSeraLearningTitleEn, setDrSeraLearningTitleEn] = useState("")
  const [drSeraLearningIntroEn, setDrSeraLearningIntroEn] = useState("")
  const [drSeraLearningContentEn, setDrSeraLearningContentEn] = useState("")
  const [drSeraLearningUniquePointsEn, setDrSeraLearningUniquePointsEn] = useState("")
  const [drSeraBrandStoryTeaserEn, setDrSeraBrandStoryTeaserEn] = useState("")
  const [drSeraBrandStoryButtonEn, setDrSeraBrandStoryButtonEn] = useState("")
  const [brandStoryPageTitleEn, setBrandStoryPageTitleEn] = useState("")
  const [brandStoryPageSubtitleEn, setBrandStoryPageSubtitleEn] = useState("")
  const [brandStoryPageBodyEn, setBrandStoryPageBodyEn] = useState("")
  const [brandStoryVideoUploadUrl, setBrandStoryVideoUploadUrl] = useState("")
  const [brandStoryVideoUrl, setBrandStoryVideoUrl] = useState("")
  const [brandStoryVideoPosterUrl, setBrandStoryVideoPosterUrl] = useState("")
  const [gtHeroCardImageUrl, setGtHeroCardImageUrl] = useState("")
  const [loadingGtHeroCardImage, setLoadingGtHeroCardImage] = useState(false)
  const [savingGtHeroCardImage, setSavingGtHeroCardImage] = useState(false)
  const [uploadingGtHeroCardImage, setUploadingGtHeroCardImage] = useState(false)
  const gtHeroCardImageInputRef = useRef<HTMLInputElement>(null)
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<ContentItem | null>(null)
  const [importFileName, setImportFileName] = useState<string | null>(null)
  const [importingRecs, setImportingRecs] = useState(false)
  const recommendationImportInputRef = useRef<HTMLInputElement>(null)
  const themeCtx = useThemeConfigOptional()
  const [embryobloomHost, setEmbryobloomHost] = useState(false)
  const goalsTargetsTenant = isGoalsTargetsTenant(
    themeCtx?.config?.tenantRequestHost ||
      (typeof window !== "undefined" ? window.location.host : ""),
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const visibleTabs = tabs.filter(
    (tab) => goalsTargetsTenant || !GOALS_TARGETS_ONLY_TAB_KEYS.has(tab.key)
  )
  const brochureEnabled = themeCtx?.isFeatureEnabled("brochure") ?? false
  const isEmbryobloomTenant =
    !goalsTargetsTenant &&
    (embryobloomHost || isEmbryobloomAcademyConfig(themeCtx?.config))
  const trainerImageInputRef = useRef<HTMLInputElement>(null)
  const coursesBrochureInputRef = useRef<HTMLInputElement>(null)
  const brandStoryVideoInputRef = useRef<HTMLInputElement>(null)
  const brandStoryPosterInputRef = useRef<HTMLInputElement>(null)

  const { data: contentData, loading, error, refetch } = useApi<ContentItem[]>(
    () => api.getAdminContent(getContentType(activeTab)),
    { immediate: true, deps: [activeTab] }
  )

  const contentList = contentData || []
  const normalizeType = (type?: string) => String(type || "").toUpperCase()
  const banners = contentList.filter(c => normalizeType(c.type) === "BANNER")
  const pages = contentList.filter(c => normalizeType(c.type) === "PAGE")
  const navChildCountByParentId = pages.reduce<Record<string, number>>((acc, page) => {
    if (page.navParentId) acc[page.navParentId] = (acc[page.navParentId] || 0) + 1
    return acc
  }, {})
  const navParentOptions = pages.filter(
    (page) => page.showInNavbar && !page.navParentId && page.id !== editItem?.id
  )
  const editingPageHasNavChildren = Boolean(editItem?.id && (navChildCountByParentId[editItem.id] || 0) > 0)
  const trainers = contentList.filter(c => normalizeType(c.type) === "TRAINER")
  const blog = contentList.filter(c => normalizeType(c.type) === "BLOG")
  const recommendations = contentList.filter(c => normalizeType(c.type) === "RECOMMENDATION")
  const faq = contentList.filter(c => normalizeType(c.type) === "FAQ")

  useEffect(() => {
    if (typeof window === "undefined") return
    setEmbryobloomHost(isEmbryobloomAcademyHostname(window.location.hostname))
  }, [])

  useEffect(() => {
    if (!goalsTargetsTenant && GOALS_TARGETS_ONLY_TAB_KEYS.has(activeTab)) {
      setActiveTab("banners")
    }
  }, [goalsTargetsTenant, activeTab])

  useEffect(() => {
    if (!isEmbryobloomTenant) return
    const loadCoursesBrochure = async () => {
      setLoadingCoursesBrochure(true)
      try {
        const res = await api.getAdminHomepageHeroSlider()
        const data = (res as any)?.data || {}
        const raw = data?.courses_brochure_pdf_url
        setCoursesBrochureUrl(typeof raw === "string" ? raw : "")
        setDrSeraLearningTitleEn(typeof data?.dr_sera_learning_title_en === "string" ? data.dr_sera_learning_title_en : "")
        setDrSeraLearningIntroEn(typeof data?.dr_sera_learning_intro_en === "string" ? data.dr_sera_learning_intro_en : "")
        setDrSeraLearningContentEn(typeof data?.dr_sera_learning_content_en === "string" ? data.dr_sera_learning_content_en : "")
        setDrSeraLearningUniquePointsEn(typeof data?.dr_sera_learning_unique_points_en === "string" ? data.dr_sera_learning_unique_points_en : "")
        setDrSeraBrandStoryTeaserEn(typeof data?.dr_sera_brand_story_teaser_en === "string" ? data.dr_sera_brand_story_teaser_en : "")
        setDrSeraBrandStoryButtonEn(typeof data?.dr_sera_brand_story_button_en === "string" ? data.dr_sera_brand_story_button_en : "")
        setBrandStoryPageTitleEn(typeof data?.brand_story_page_title_en === "string" ? data.brand_story_page_title_en : "")
        setBrandStoryPageSubtitleEn(typeof data?.brand_story_page_subtitle_en === "string" ? data.brand_story_page_subtitle_en : "")
        setBrandStoryPageBodyEn(typeof data?.brand_story_page_body_en === "string" ? data.brand_story_page_body_en : "")
        setBrandStoryVideoUploadUrl(typeof data?.brand_story_video_upload_url === "string" ? data.brand_story_video_upload_url : "")
        setBrandStoryVideoUrl(typeof data?.brand_story_video_url === "string" ? data.brand_story_video_url : "")
        setBrandStoryVideoPosterUrl(typeof data?.brand_story_video_poster_url === "string" ? data.brand_story_video_poster_url : "")
      } catch {
        // keep silent and allow manual save
      } finally {
        setLoadingCoursesBrochure(false)
      }
    }
    loadCoursesBrochure()
  }, [isEmbryobloomTenant])

  useEffect(() => {
    if (!goalsTargetsTenant) return
    const loadGtHeroCardImage = async () => {
      setLoadingGtHeroCardImage(true)
      try {
        const res = await api.getAdminHomepageHeroSlider()
        const data = (res as any)?.data || {}
        setGtHeroCardImageUrl(typeof data?.gt_hero_card_image_url === "string" ? data.gt_hero_card_image_url : "")
      } catch {
        // keep silent
      } finally {
        setLoadingGtHeroCardImage(false)
      }
    }
    loadGtHeroCardImage()
  }, [goalsTargetsTenant])

  const resetForm = () => {
    setNewTitle("")
    setNewTitleAr("")
    setNewContent("")
    setNewSlug("")
    setNewQuestion("")
    setNewQuestionAr("")
    setNewAnswer("")
    setNewAnswerAr("")
    setNewCategory("")
    setNewAuthor("")
    setNewPosition("")
    setNewImage("")
    setNewStatus("active")
    setNewContentAr("")
    setShowInNavbar(false)
    setNavLabel("")
    setNavLabelAr("")
    setNavParentId("")
    setEditItem(null)
  }

  const openCreateModal = () => {
    resetForm()
    setShowEditor(true)
  }

  const openEditModal = (item: ContentItem) => {
    setEditItem(item)
    setNewTitle(item.title || "")
    setNewTitleAr(item.titleAr || "")
    setNewContent(item.content || "")
    setNewContentAr(item.contentAr || "")
    setNewSlug(item.slug || "")
    setShowInNavbar(Boolean(item.showInNavbar))
    setNavLabel(item.navLabel || "")
    setNavLabelAr(item.navLabelAr || "")
    setNavParentId(item.navParentId || "")
    setNewQuestion(item.question || "")
    setNewQuestionAr(item.questionAr || "")
    setNewAnswer(item.answer || "")
    setNewAnswerAr(item.answerAr || item.contentAr || "")
    setNewCategory(item.category || "")
    setNewAuthor(item.author || "")
    setNewPosition(item.position != null ? String(item.position) : "")
    setNewImage(item.image || "")
    setNewStatus(normalizeContentStatus(item.status))
    setShowEditor(true)
  }

  const handlePageStatusChange = async (page: ContentItem, nextStatus: ContentStatus) => {
    const current = normalizeContentStatus(page.status)
    if (current === nextStatus) return
    setStatusUpdating(page.id)
    try {
      await api.updateAdminContent(page.id, { type: "PAGE", status: nextStatus })
      showToast(isAr ? "تم تحديث الحالة" : "Status updated", "success")
      refetch()
    } catch (err) {
      const msg = err instanceof Error ? err.message : isAr ? "فشل تحديث الحالة" : "Failed to update status"
      showToast(msg, "error")
    } finally {
      setStatusUpdating(null)
    }
  }

  const closeEditor = () => {
    setShowEditor(false)
    resetForm()
  }

  const isFaqTab = activeTab === "faq"
  const isTrainerTab = activeTab === "trainers"
  const isBlogTab = activeTab === "blog"
  const isRecommendationTab = activeTab === "recommendations"
  const isPagesTab = activeTab === "pages"
  const supportsPublicFields = isTrainerTab || isBlogTab || isRecommendationTab || isPagesTab
  const resolvedPageSlug = slugifyContentTitle(newSlug || newTitle)
  const isServicesLandingPage = isPagesTab && isServicesLandingPageSlug(resolvedPageSlug)

  const handleSaveContent = async () => {
    if (isFaqTab) {
      if (!newQuestion) return
    } else {
      if (!newTitle) return
    }

    setSaving(true)
    const type = getContentType(activeTab)

    try {
      if (editItem) {
        const payload: Record<string, unknown> = { type }
        if (isFaqTab) {
          payload.question = newQuestion
          payload.questionAr = newQuestionAr
          payload.answer = newAnswer
          payload.answerAr = newAnswerAr
          payload.category = newCategory
          payload.title = newQuestion
        } else {
          payload.title = newTitle
          payload.titleAr = newTitleAr
          payload.content = newContent
          if (isBlogTab || isRecommendationTab) payload.contentAr = newAnswerAr
          if (isPagesTab) {
            payload.contentAr = newContentAr
            payload.showInNavbar = showInNavbar
            payload.navLabel = navLabel.trim() || undefined
            payload.navLabelAr = navLabelAr.trim() || undefined
            payload.navParentId = showInNavbar && navParentId ? navParentId : null
          }
          if (activeTab === "pages" || supportsPublicFields) payload.slug = newSlug || slugifyContentTitle(newTitle)
          if (supportsPublicFields) {
            payload.author = newAuthor
            payload.category = newCategory
            payload.image = newImage
            payload.status = newStatus
            payload.position = toSafePosition(newPosition)
          }
          if (activeTab === "banners" && newPosition) payload.position = toSafePosition(newPosition)
        }

        await api.updateAdminContent(editItem.id, payload)
        showToast(isAr ? "تم تحديث المحتوى بنجاح" : "Content updated successfully", "success")
      } else {
        const payload: Record<string, unknown> = { type }
        if (isFaqTab) {
          payload.question = newQuestion
          payload.questionAr = newQuestionAr
          payload.answer = newAnswer
          payload.answerAr = newAnswerAr
          payload.category = newCategory
          payload.title = newQuestion
        } else {
          payload.title = newTitle
          payload.titleAr = newTitleAr
          payload.content = newContent
          if (isBlogTab || isRecommendationTab) payload.contentAr = newAnswerAr
          if (isPagesTab) {
            payload.contentAr = newContentAr
            payload.showInNavbar = showInNavbar
            payload.navLabel = navLabel.trim() || undefined
            payload.navLabelAr = navLabelAr.trim() || undefined
            payload.navParentId = showInNavbar && navParentId ? navParentId : null
          }
          if (activeTab === "pages" || supportsPublicFields) payload.slug = newSlug || slugifyContentTitle(newTitle)
          if (supportsPublicFields) {
            payload.author = newAuthor
            payload.category = newCategory
            payload.image = newImage
            payload.status = newStatus
            payload.position = toSafePosition(newPosition)
          }
          if (activeTab === "banners" && newPosition) payload.position = toSafePosition(newPosition)
        }

        await api.createAdminContent(payload)
        showToast(isAr ? "تم إنشاء المحتوى بنجاح" : "Content created successfully", "success")
      }

      closeEditor()
      refetch()
    } catch (err) {
      const msg = err instanceof Error ? err.message : isAr ? "حدث خطأ" : "Something went wrong"
      showToast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const requestDelete = (item: ContentItem) => {
    setDeleteConfirm(item)
  }

  const confirmDelete = async () => {
    if (!deleteConfirm) return
    const id = deleteConfirm.id
    setDeleteConfirm(null)
    setDeleting(id)
    try {
      await api.deleteAdminContent(id)
      showToast(isAr ? "تم حذف المحتوى بنجاح" : "Content deleted successfully", "success")
      refetch()
    } catch (err) {
      const msg = err instanceof Error ? err.message : isAr ? "فشل الحذف" : "Delete failed"
      showToast(msg, "error")
    } finally {
      setDeleting(null)
    }
  }

  const handlePreviewPage = (slug?: string) => {
    if (slug) {
      window.open(`/${slug}`, "_blank")
    }
  }

  const handleTrainerImageUpload = async (file?: File) => {
    if (!file) return
    setUploadingTrainerImage(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const uploadedUrl = (res as any)?.data?.url || ""
      if (res?.success && uploadedUrl) {
        setNewImage(uploadedUrl)
        showToast(isAr ? "تم رفع صورة المدرب بنجاح" : "Trainer image uploaded successfully", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الصورة" : "Failed to upload image"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء رفع الصورة" : "An error occurred while uploading image", "error")
    } finally {
      setUploadingTrainerImage(false)
      if (trainerImageInputRef.current) trainerImageInputRef.current.value = ""
    }
  }

  const handleCoursesBrochureUpload = async (file?: File) => {
    if (!file) return
    setUploadingCoursesBrochure(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const uploadedUrl = (res as any)?.data?.url || ""
      if (res?.success && uploadedUrl) {
        setCoursesBrochureUrl(uploadedUrl)
        showToast(isAr ? "تم رفع ملف البروشور بنجاح" : "Brochure PDF uploaded successfully", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الملف" : "Failed to upload file"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء رفع الملف" : "An error occurred while uploading file", "error")
    } finally {
      setUploadingCoursesBrochure(false)
      if (coursesBrochureInputRef.current) coursesBrochureInputRef.current.value = ""
    }
  }

  const saveCoursesBrochure = async () => {
    setSavingCoursesBrochure(true)
    try {
      const res = await api.updateAdminHomepageHeroSlider({
        courses_brochure_pdf_url: coursesBrochureUrl.trim(),
      })
      if (res?.success) {
        showToast(isAr ? "تم حفظ رابط بروشور الدورات" : "Courses brochure URL saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "تعذر الحفظ" : "Failed to save"), "error")
      }
    } catch {
      showToast(isAr ? "تعذر الحفظ" : "Failed to save", "error")
    } finally {
      setSavingCoursesBrochure(false)
    }
  }

  const handleBrandStoryAssetUpload = async (
    file: File | undefined,
    target: "video" | "poster"
  ) => {
    if (!file) return
    if (target === "video") setUploadingBrandStoryVideo(true)
    else setUploadingBrandStoryPoster(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const uploadedUrl = (res as any)?.data?.url || ""
      if (res?.success && uploadedUrl) {
        if (target === "video") setBrandStoryVideoUploadUrl(uploadedUrl)
        else setBrandStoryVideoPosterUrl(uploadedUrl)
        showToast(
          target === "video"
            ? (isAr ? "تم رفع فيديو Brand Story" : "Brand Story video uploaded")
            : (isAr ? "تم رفع صورة المعاينة" : "Brand Story poster uploaded"),
          "success"
        )
      } else {
        showToast((res as any)?.message || (isAr ? "فشل رفع الملف" : "Upload failed"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء رفع الملف" : "An error occurred while uploading", "error")
    } finally {
      setUploadingBrandStoryVideo(false)
      setUploadingBrandStoryPoster(false)
      if (brandStoryVideoInputRef.current) brandStoryVideoInputRef.current.value = ""
      if (brandStoryPosterInputRef.current) brandStoryPosterInputRef.current.value = ""
    }
  }

  const saveAiAndBrandStoryContent = async () => {
    setSavingAiSection(true)
    try {
      const res = await api.updateAdminHomepageHeroSlider({
        dr_sera_learning_title_en: drSeraLearningTitleEn,
        dr_sera_learning_intro_en: drSeraLearningIntroEn,
        dr_sera_learning_content_en: drSeraLearningContentEn,
        dr_sera_learning_unique_points_en: drSeraLearningUniquePointsEn,
        dr_sera_brand_story_teaser_en: drSeraBrandStoryTeaserEn,
        dr_sera_brand_story_button_en: drSeraBrandStoryButtonEn,
        brand_story_page_title_en: brandStoryPageTitleEn,
        brand_story_page_subtitle_en: brandStoryPageSubtitleEn,
        brand_story_page_body_en: brandStoryPageBodyEn,
        brand_story_video_upload_url: brandStoryVideoUploadUrl,
        brand_story_video_url: brandStoryVideoUrl,
        brand_story_video_poster_url: brandStoryVideoPosterUrl,
      })
      if (res?.success) {
        showToast(isAr ? "تم حفظ محتوى قسم الذكاء والـ Brand Story" : "AI section and Brand Story content saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "تعذر الحفظ" : "Failed to save"), "error")
      }
    } catch {
      showToast(isAr ? "تعذر الحفظ" : "Failed to save", "error")
    } finally {
      setSavingAiSection(false)
    }
  }

  const handleGtHeroCardImageUpload = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى اختيار صورة" : "Please select an image", "error")
      return
    }
    setUploadingGtHeroCardImage(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const uploadedUrl = (res as any)?.data?.url || ""
      if (res?.success && uploadedUrl) {
        setGtHeroCardImageUrl(uploadedUrl)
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

  const saveGtHeroCardImage = async () => {
    setSavingGtHeroCardImage(true)
    try {
      const res = await api.updateAdminHomepageHeroSlider({
        gt_hero_card_image_url: gtHeroCardImageUrl.trim(),
      })
      if (res?.success) {
        window.dispatchEvent(new Event(TENANT_THEME_REFRESH_EVENT))
        showToast(isAr ? "تم حفظ صورة بطاقة الهيرو" : "Hero card image saved", "success")
      } else {
        showToast((res as any)?.message || (isAr ? "تعذر الحفظ" : "Failed to save"), "error")
      }
    } catch {
      showToast(isAr ? "تعذر الحفظ" : "Failed to save", "error")
    } finally {
      setSavingGtHeroCardImage(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-red-500">{error}</p>
        <Button onClick={refetch} variant="outline">{isAr ? "إعادة المحاولة" : "Retry"}</Button>
      </div>
    )
  }

  const isFormValid = isFaqTab ? !!newQuestion : !!newTitle

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
      <motion.div variants={fadeUp} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "إدارة المحتوى" : "Content Management"}</h1>
          <p className="text-sm text-[#64748B] mt-1">{isAr ? "إدارة محتوى الموقع والصفحات" : "Manage website content and pages"}</p>
        </div>
        <Button onClick={openCreateModal} className="gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white">
          <Plus className="w-4 h-4" /> {isAr ? "إضافة جديد" : "Add New"}
        </Button>
      </motion.div>

      {goalsTargetsTenant && (
        <motion.div variants={fadeUp} className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-[#0F172A]">
            {isAr ? "صورة بطاقة الهيرو (Goals Targets)" : "Hero Card Image (Goals Targets)"}
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            {isAr
              ? "الصورة داخل البطاقة على يمين الصفحة الرئيسية (بورصة · توصيات · تعليم). يمكنك أيضاً تعديلها من: الإعدادات ← الصفحة الرئيسية."
              : "Image inside the home hero card on the right. You can also edit it under Settings → Home Page."}
          </p>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E2E8F0]/60 bg-[#081827] p-3">
              {gtHeroCardImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gtHeroCardImageUrl} alt="" className="h-full w-full object-contain" />
              ) : (
                <span className="text-center text-[11px] text-[#94A3B8]">
                  {isAr ? "معاينة" : "Preview"}
                </span>
              )}
            </div>

            <div className="flex-1 space-y-3">
              <input
                value={gtHeroCardImageUrl}
                onChange={(e) => setGtHeroCardImageUrl(e.target.value)}
                placeholder="/uploads/..."
                className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary"
                dir="ltr"
                disabled={loadingGtHeroCardImage}
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={gtHeroCardImageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleGtHeroCardImageUpload(e.target.files?.[0])}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => gtHeroCardImageInputRef.current?.click()}
                  disabled={uploadingGtHeroCardImage || loadingGtHeroCardImage}
                >
                  {uploadingGtHeroCardImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span className="ms-2">{isAr ? "رفع صورة" : "Upload image"}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => setGtHeroCardImageUrl("")}
                  disabled={!gtHeroCardImageUrl || loadingGtHeroCardImage}
                >
                  {isAr ? "إزالة" : "Clear"}
                </Button>
                <Button
                  type="button"
                  className="rounded-xl bg-primary hover:bg-primary-hover text-white"
                  onClick={saveGtHeroCardImage}
                  disabled={savingGtHeroCardImage || loadingGtHeroCardImage}
                >
                  {savingGtHeroCardImage ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span className={savingGtHeroCardImage ? "ms-2" : ""}>{isAr ? "حفظ" : "Save"}</span>
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {isEmbryobloomTenant && brochureEnabled && (
      <>
      <motion.div variants={fadeUp} className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-4 sm:p-5">
        <h2 className="text-base font-bold text-[#0F172A]">
          {isAr ? "بروشور صفحة الدورات (PDF)" : "Courses Brochure PDF"}
        </h2>
        <p className="mt-1 text-xs text-[#64748B]">
          {isAr
            ? "هذا الملف يظهر للزائر قبل عرض صفحة الدورات."
            : "This file appears to visitors before the courses page content."}
        </p>

        <div className="mt-3 space-y-3">
          <input
            value={coursesBrochureUrl}
            onChange={(e) => setCoursesBrochureUrl(e.target.value)}
            placeholder="/uploads/your-brochure.pdf"
            className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary"
            dir="ltr"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={coursesBrochureInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => handleCoursesBrochureUpload(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => coursesBrochureInputRef.current?.click()}
              disabled={uploadingCoursesBrochure || loadingCoursesBrochure}
            >
              {uploadingCoursesBrochure ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span className="ms-2">{isAr ? "رفع PDF" : "Upload PDF"}</span>
            </Button>
            <Button
              type="button"
              className="rounded-xl bg-primary hover:bg-primary-hover text-white"
              onClick={saveCoursesBrochure}
              disabled={savingCoursesBrochure || loadingCoursesBrochure}
            >
              {savingCoursesBrochure ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span className={savingCoursesBrochure ? "ms-2" : ""}>{isAr ? "حفظ" : "Save"}</span>
            </Button>
          </div>
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-4 sm:p-5 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">
          {isAr ? "قسم الذكاء الاصطناعي + Brand Story" : "AI Section + Brand Story"}
        </h2>
        <p className="text-xs text-[#64748B]">
          {isAr
            ? "هذه الحقول تتحكم في قسم Dr. Sera بالصفحة الرئيسية وصفحة /about/brand-story."
            : "These fields control Dr. Sera home section and /about/brand-story page content."}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Dr. Sera Learning Title (EN)</label>
            <input value={drSeraLearningTitleEn} onChange={(e) => setDrSeraLearningTitleEn(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Dr. Sera Learning Intro (EN)</label>
            <textarea value={drSeraLearningIntroEn} onChange={(e) => setDrSeraLearningIntroEn(e.target.value)} rows={3} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Dr. Sera Learning Content (EN)</label>
            <textarea value={drSeraLearningContentEn} onChange={(e) => setDrSeraLearningContentEn(e.target.value)} rows={3} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Unique Points (EN, one per line)</label>
            <textarea value={drSeraLearningUniquePointsEn} onChange={(e) => setDrSeraLearningUniquePointsEn(e.target.value)} rows={4} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Brand Story Teaser (EN)</label>
            <textarea value={drSeraBrandStoryTeaserEn} onChange={(e) => setDrSeraBrandStoryTeaserEn(e.target.value)} rows={3} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Brand Story Button (EN)</label>
            <input value={drSeraBrandStoryButtonEn} onChange={(e) => setDrSeraBrandStoryButtonEn(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Brand Story Page Title (EN)</label>
            <input value={brandStoryPageTitleEn} onChange={(e) => setBrandStoryPageTitleEn(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Brand Story Page Subtitle (EN)</label>
            <textarea value={brandStoryPageSubtitleEn} onChange={(e) => setBrandStoryPageSubtitleEn(e.target.value)} rows={2} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Brand Story Page Body (EN)</label>
            <textarea value={brandStoryPageBodyEn} onChange={(e) => setBrandStoryPageBodyEn(e.target.value)} rows={8} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary resize-y" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Brand Story Uploaded Video URL</label>
            <input value={brandStoryVideoUploadUrl} onChange={(e) => setBrandStoryVideoUploadUrl(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary" />
            <input ref={brandStoryVideoInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => handleBrandStoryAssetUpload(e.target.files?.[0], "video")} />
            <Button type="button" variant="outline" className="mt-2 rounded-xl" onClick={() => brandStoryVideoInputRef.current?.click()} disabled={uploadingBrandStoryVideo}>
              {uploadingBrandStoryVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span className="ms-2">{isAr ? "رفع فيديو" : "Upload video"}</span>
            </Button>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Brand Story Video URL (Fallback)</label>
            <input value={brandStoryVideoUrl} onChange={(e) => setBrandStoryVideoUrl(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#64748B] mb-1.5">Brand Story Poster URL</label>
            <input value={brandStoryVideoPosterUrl} onChange={(e) => setBrandStoryVideoPosterUrl(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0]/60 px-3 py-2.5 text-sm outline-none focus:border-primary" />
            <input ref={brandStoryPosterInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleBrandStoryAssetUpload(e.target.files?.[0], "poster")} />
            <Button type="button" variant="outline" className="mt-2 rounded-xl" onClick={() => brandStoryPosterInputRef.current?.click()} disabled={uploadingBrandStoryPoster}>
              {uploadingBrandStoryPoster ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span className="ms-2">{isAr ? "رفع صورة معاينة" : "Upload poster"}</span>
            </Button>
          </div>
        </div>

        <div>
          <Button type="button" className="rounded-xl bg-primary hover:bg-primary-hover text-white" onClick={saveAiAndBrandStoryContent} disabled={savingAiSection}>
            {savingAiSection ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span className={savingAiSection ? "ms-2" : ""}>{isAr ? "حفظ قسم الذكاء والـ Brand Story" : "Save AI section & Brand Story"}</span>
          </Button>
        </div>
      </motion.div>
      </>
      )}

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

      {/* Banners Tab */}
      {activeTab === "banners" && (
        <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {banners.length === 0 ? (
            <div className="col-span-full"><EmptyState isAr={isAr} tab="banners" /></div>
          ) : (
            banners.map((banner) => (
              <div key={banner.id} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden">
                <div className="relative h-36">
                  <Image src={banner.image || "/placeholder.png"} alt={banner.title} fill className="object-cover" />
                  <span className={`absolute top-2 end-2 px-2 py-0.5 rounded-md text-[10px] font-bold ${banner.status === "active" ? "bg-green-500 text-white" : "bg-gray-500 text-white"}`}>
                    {banner.status === "active" ? (isAr ? "نشط" : "Active") : (isAr ? "غير نشط" : "Inactive")}
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold text-[#0F172A]">{isAr ? (banner.titleAr || banner.title) : banner.title}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">{isAr ? "الموقع" : "Position"}: {banner.position || 1}</p>
                  <div className="flex gap-1.5 mt-3">
                    <button
                      onClick={() => openEditModal(banner)}
                      className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#F1F5F9] text-[#64748B] text-[11px] font-medium hover:bg-[#E2E8F0]"
                    >
                      <Edit className="w-3 h-3" /> {isAr ? "تعديل" : "Edit"}
                    </button>
                    <button
                      onClick={() => requestDelete(banner)}
                      disabled={deleting === banner.id}
                      className="flex items-center justify-center px-2 py-1.5 rounded-lg bg-[#F1F5F9] text-red-500 text-[11px] hover:bg-red-50 disabled:opacity-50"
                    >
                      {deleting === banner.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
          <div onClick={openCreateModal} className="bg-white rounded-2xl border-2 border-dashed border-[#E2E8F0] flex items-center justify-center min-h-[200px] cursor-pointer hover:border-primary/30 transition-colors">
            <div className="text-center">
              <Upload className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
              <p className="text-sm text-[#94A3B8]">{isAr ? "إضافة بانر جديد" : "Add New Banner"}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Pages Tab */}
      {activeTab === "pages" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden">
          {pages.length === 0 ? (
            <EmptyState isAr={isAr} tab="pages" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/40">
                    <th className="text-start px-5 py-3 font-semibold">{isAr ? "العنوان" : "Title"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الرابط" : "Slug"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "القائمة" : "Navbar"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "تحت قائمة" : "Under menu"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "آخر تحديث" : "Updated"}</th>
                    <th className="text-start px-3 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {pages.map(page => (
                    <tr key={page.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC] transition-colors">
                      <td className="px-5 py-3 text-sm font-medium text-[#0F172A]">{isAr ? (page.titleAr || page.title) : page.title}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B] font-mono">{page.slug || "—"}</td>
                      <td className="px-3 py-3">
                        {page.showInNavbar ? (
                          <span className="inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-100 text-blue-700">
                            {(navChildCountByParentId[page.id] || 0) > 0
                              ? isAr
                                ? `رئيسي (${navChildCountByParentId[page.id]})`
                                : `Parent (${navChildCountByParentId[page.id]})`
                              : page.navParentId
                                ? isAr
                                  ? "فرعي"
                                  : "Sub-link"
                                : isAr
                                  ? "ظاهر"
                                  : "Visible"}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#94A3B8]">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">
                        {page.navParentId
                          ? (() => {
                              const parent = pages.find((p) => p.id === page.navParentId)
                              return parent ? (isAr ? parent.titleAr || parent.title : parent.title) : "—"
                            })()
                          : "—"}
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={normalizeContentStatus(page.status)}
                          disabled={statusUpdating === page.id}
                          onChange={(e) => handlePageStatusChange(page, e.target.value as ContentStatus)}
                          className={`min-w-[120px] rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-[11px] font-semibold outline-none focus:border-primary bg-white disabled:opacity-60 ${pageStatusBadgeClass(normalizeContentStatus(page.status))}`}
                          title={isAr ? "تغيير الحالة" : "Change status"}
                        >
                          <option value="published">{isAr ? "منشور" : "Published"}</option>
                          <option value="active">{isAr ? "نشط" : "Active"}</option>
                          <option value="draft">{isAr ? "مسودة" : "Draft"}</option>
                          <option value="inactive">{isAr ? "غير نشط" : "Inactive"}</option>
                        </select>
                        {statusUpdating === page.id ? (
                          <Loader2 className="mt-1 h-3 w-3 animate-spin text-[#64748B]" />
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{page.updatedAt || "—"}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEditModal(page)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Edit className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handlePreviewPage(page.slug)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Eye className="w-3.5 h-3.5" /></button>
                          <button
                            onClick={() => requestDelete(page)}
                            disabled={deleting === page.id}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50"
                          >
                            {deleting === page.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}

      {/* Trainers Tab */}
      {activeTab === "trainers" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden">
          {trainers.length === 0 ? (
            <EmptyState isAr={isAr} tab="trainers" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/40">
                    <th className="text-start px-5 py-3 font-semibold">{isAr ? "الاسم" : "Name"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الدور" : "Role"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الرابط" : "Slug"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                    <th className="text-start px-3 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {trainers.map(trainer => (
                    <tr key={trainer.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC] transition-colors">
                      <td className="px-5 py-3 text-sm font-medium text-[#0F172A]">{isAr ? (trainer.titleAr || trainer.title) : trainer.title}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B] max-w-md">
                        <span className="line-clamp-2" title={trainer.category || ""}>{trainer.category || "—"}</span>
                      </td>
                      <td className="px-3 py-3 text-sm text-[#64748B] font-mono">{trainer.slug || "—"}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold ${(trainer.status === "active" || trainer.status === "published") ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
                          {(trainer.status === "active" || trainer.status === "published") ? (isAr ? "نشط" : "Active") : (isAr ? "غير نشط" : "Inactive")}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEditModal(trainer)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Edit className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handlePreviewPage(`about/trainers/${trainer.slug || ""}`)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Eye className="w-3.5 h-3.5" /></button>
                          <button
                            onClick={() => requestDelete(trainer)}
                            disabled={deleting === trainer.id}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50"
                          >
                            {deleting === trainer.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}

      {/* Blog Tab */}
      {activeTab === "blog" && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden">
          {blog.length === 0 ? (
            <EmptyState isAr={isAr} tab="blog" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/40">
                    <th className="text-start px-5 py-3 font-semibold">{isAr ? "العنوان" : "Title"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الكاتب" : "Author"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "المشاهدات" : "Views"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "تاريخ النشر" : "Published"}</th>
                    <th className="text-start px-3 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {blog.map(post => (
                    <tr key={post.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC] transition-colors">
                      <td className="px-5 py-3 text-sm font-medium text-[#0F172A]">{isAr ? (post.titleAr || post.title) : post.title}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{post.author || "—"}</td>
                      <td className="px-3 py-3 text-sm text-[#0F172A] font-medium">{(post.views || 0).toLocaleString()}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold ${post.status === "published" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
                          {post.status === "published" ? (isAr ? "منشور" : "Published") : (isAr ? "مسودة" : "Draft")}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{post.publishedAt || "—"}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEditModal(post)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Edit className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handlePreviewPage(`blog/${post.slug || ""}`)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Eye className="w-3.5 h-3.5" /></button>
                          <button
                            onClick={() => requestDelete(post)}
                            disabled={deleting === post.id}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50"
                          >
                            {deleting === post.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}

      {/* Recommendations Tab — Goals Targets bulk import */}
      {activeTab === "recommendations" && goalsTargetsTenant && (
        <motion.div variants={fadeUp} className="mb-4 rounded-2xl border border-cyan-200 bg-cyan-50/50 p-5">
          <h3 className="text-sm font-bold text-[#102D44]">
            {isAr ? "استيراد توصيات من ملف CSV" : "Import recommendations from CSV file"}
          </h3>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            {isAr
              ? "① حمّل القالب (يحتوي أمثلة) ② عدّل القيم في Excel أو Google Sheets ③ ارفع الملف هنا. الأهداف متعددة: استخدم | بين الأسعار (مثل 2335|2350)."
              : "① Download the template (includes examples) ② Edit values in Excel or Google Sheets ③ Upload the file here. Multiple targets: separate with | (e.g. 2335|2350)."}
          </p>

          <motion.div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl border-[#102D44]/25 bg-white"
              onClick={() => downloadRecommendationImportTemplate()}
            >
              <Download className="me-2 h-4 w-4" />
              {isAr ? "تحميل القالب" : "Download template"}
            </Button>
          </motion.div>

          <input
            ref={recommendationImportInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              if (!/\.csv$/i.test(file.name)) {
                showToast(isAr ? "يرجى رفع ملف CSV فقط" : "Please upload a CSV file only", "error")
                e.target.value = ""
                return
              }
              setImportFileName(file.name)
              setImportingRecs(true)
              try {
                const csv = await file.text()
                const r = await api.importRecommendations({ csv, publish: true })
                const payload = r.data as {
                  imported?: number
                  failed?: number
                  errors?: Array<{ index: number; message: string }>
                } | undefined
                if (r.success) {
                  const imported = payload?.imported ?? 0
                  const failed = payload?.failed ?? 0
                  showToast(
                    isAr
                      ? `تم استيراد ${imported} توصية${failed ? ` — فشل ${failed} صف` : ""}`
                      : `Imported ${imported} recommendation(s)${failed ? ` — ${failed} row(s) failed` : ""}`,
                    failed && !imported ? "error" : "success"
                  )
                  refetch()
                  setImportFileName(null)
                } else {
                  showToast(r.message ?? (isAr ? "فشل الاستيراد" : "Import failed"), "error")
                }
              } catch {
                showToast(isAr ? "تعذر قراءة الملف" : "Could not read file", "error")
              } finally {
                setImportingRecs(false)
                e.target.value = ""
              }
            }}
          />

          <button
            type="button"
            disabled={importingRecs}
            onClick={() => recommendationImportInputRef.current?.click()}
            className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-cyan-300/80 bg-white px-4 py-10 text-center transition-colors hover:border-[#102D44]/40 hover:bg-cyan-50/80 disabled:opacity-60"
          >
            {importingRecs ? (
              <Loader2 className="h-8 w-8 animate-spin text-[#102D44]" />
            ) : (
              <FileUp className="h-8 w-8 text-[#0EA5E9]" />
            )}
            <span className="text-sm font-semibold text-[#102D44]">
              {importingRecs
                ? isAr
                  ? "جاري الاستيراد..."
                  : "Importing..."
                : isAr
                  ? "اضغط لرفع ملف CSV"
                  : "Click to upload CSV file"}
            </span>
            <span className="text-xs text-slate-500">
              {importFileName
                ? importFileName
                : isAr
                  ? "الملفات المدعومة: .csv"
                  : "Supported: .csv"}
            </span>
          </button>
        </motion.div>
      )}

      {activeTab === "recommendations" && goalsTargetsTenant && (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden">
          {recommendations.length === 0 ? (
            <EmptyState isAr={isAr} tab="recommendations" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/40">
                    <th className="text-start px-5 py-3 font-semibold">{isAr ? "العنوان" : "Title"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "السوق/التصنيف" : "Market"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الاتجاه" : "Direction"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                    <th className="text-start px-3 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {recommendations.map(item => (
                    <tr key={item.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC] transition-colors">
                      <td className="px-5 py-3 text-sm font-medium text-[#0F172A]">{isAr ? (item.titleAr || item.title) : item.title}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{item.category || "—"}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{item.author || "—"}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold ${(item.status === "active" || item.status === "published") ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
                          {(item.status === "active" || item.status === "published") ? (isAr ? "منشور" : "Published") : (isAr ? "مسودة" : "Draft")}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEditModal(item)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Edit className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handlePreviewPage("recommendations")} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Eye className="w-3.5 h-3.5" /></button>
                          <button
                            onClick={() => requestDelete(item)}
                            disabled={deleting === item.id}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50"
                          >
                            {deleting === item.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}

      {/* FAQ Tab — Goals Targets only */}
      {activeTab === "faq" && goalsTargetsTenant && (
        <motion.div variants={fadeUp} className="space-y-3">
          {faq.length === 0 ? (
            <EmptyState isAr={isAr} tab="faq" />
          ) : (
            faq.map((faqItem) => (
              <div key={faqItem.id} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{isAr ? (faqItem.questionAr || faqItem.question || faqItem.title) : (faqItem.question || faqItem.title)}</p>
                    <p className="text-sm text-[#64748B] mt-1.5">{isAr ? (faqItem.answerAr || faqItem.answer) : faqItem.answer}</p>
                    <span className="inline-flex mt-2 px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[10px] font-semibold text-[#64748B]">{faqItem.category || "General"}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => openEditModal(faqItem)} className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"><Edit className="w-3.5 h-3.5" /></button>
                    <button
                      onClick={() => requestDelete(faqItem)}
                      disabled={deleting === faqItem.id}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50"
                    >
                      {deleting === faqItem.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </motion.div>
      )}

      {/* Create / Edit Modal */}
      {showEditor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`bg-white rounded-2xl shadow-xl w-full max-h-[90vh] flex flex-col ${isPagesTab ? "max-w-3xl" : "max-w-lg"}`}>
            <div className="flex items-center justify-between p-5 border-b border-[#E2E8F0]/60">
              <h3 className="text-lg font-bold text-[#0F172A]">
                {editItem
                  ? (isAr ? "تعديل المحتوى" : "Edit Content")
                  : (isAr ? "إضافة محتوى جديد" : "Add New Content")}
              </h3>
              <button onClick={closeEditor} className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#F1F5F9]"><X className="w-4 h-4 text-[#64748B]" /></button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              {isFaqTab ? (
                <>
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "السؤال (English)" : "Question (English)"}</label>
                    <input
                      value={newQuestion}
                      onChange={(e) => setNewQuestion(e.target.value)}
                      className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "السؤال (عربي)" : "Question (Arabic)"}</label>
                    <input
                      value={newQuestionAr}
                      onChange={(e) => setNewQuestionAr(e.target.value)}
                      dir="rtl"
                      className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الإجابة (English)" : "Answer (English)"}</label>
                    <textarea
                      value={newAnswer}
                      onChange={(e) => setNewAnswer(e.target.value)}
                      rows={4}
                      className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary resize-none"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الإجابة (عربي)" : "Answer (Arabic)"}</label>
                    <textarea
                      value={newAnswerAr}
                      onChange={(e) => setNewAnswerAr(e.target.value)}
                      rows={4}
                      dir="rtl"
                      className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary resize-none"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "التصنيف" : "Category"}</label>
                    <input
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "العنوان (English)" : "Title (English)"}</label>
                    <input
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "العنوان (عربي)" : "Title (Arabic)"}</label>
                    <input
                      value={newTitleAr}
                      onChange={(e) => setNewTitleAr(e.target.value)}
                      dir="rtl"
                      className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                    />
                  </div>
                  {activeTab === "pages" && (
                    <>
                      <div>
                        <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الرابط (Slug)" : "Slug"}</label>
                        <input
                          value={newSlug}
                          onChange={(e) => setNewSlug(e.target.value)}
                          placeholder="e.g. for-organization"
                          className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary font-mono"
                        />
                        <p className="mt-1 text-[11px] text-[#94A3B8]">
                          {isAr ? "يُحفظ بأحرف صغيرة. المعاينة: /" : "Saved lowercase. Preview: /"}
                          {newSlug ? slugifyContentTitle(newSlug) : slugifyContentTitle(newTitle) || "..."}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "صورة الغلاف (اختياري)" : "Cover image (optional)"}</label>
                        <input
                          value={newImage}
                          onChange={(e) => setNewImage(e.target.value)}
                          placeholder="/uploads/..."
                          className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الحالة" : "Status"}</label>
                          <select
                            value={newStatus}
                            onChange={(e) => setNewStatus(e.target.value as "active" | "inactive" | "published" | "draft")}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary bg-white"
                          >
                            <option value="published">{isAr ? "منشور" : "Published"}</option>
                            <option value="active">{isAr ? "نشط" : "Active"}</option>
                            <option value="draft">{isAr ? "مسودة" : "Draft"}</option>
                            <option value="inactive">{isAr ? "غير نشط" : "Inactive"}</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "ترتيب القائمة" : "Nav order"}</label>
                          <input
                            value={newPosition}
                            onChange={(e) => setNewPosition(e.target.value)}
                            type="number"
                            min={0}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showInNavbar}
                          onChange={(e) => setShowInNavbar(e.target.checked)}
                          className="rounded border-[#E2E8F0]"
                        />
                        <span className="text-sm font-medium text-[#0F172A]">{isAr ? "إظهار في قائمة الموقع" : "Show in site navbar"}</span>
                      </label>
                      {showInNavbar && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "نص القائمة (English)" : "Nav label (English)"}</label>
                            <input
                              value={navLabel}
                              onChange={(e) => setNavLabel(e.target.value)}
                              placeholder={newTitle || "Menu label"}
                              className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "نص القائمة (عربي)" : "Nav label (Arabic)"}</label>
                            <input
                              value={navLabelAr}
                              onChange={(e) => setNavLabelAr(e.target.value)}
                              placeholder={newTitleAr || newTitle || ""}
                              dir="rtl"
                              className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                            />
                          </div>
                        </div>
                      )}
                      {showInNavbar && !editingPageHasNavChildren && (
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                            {isAr ? "تحت قائمة رئيسية (اختياري)" : "Under main menu (optional)"}
                          </label>
                          <select
                            value={navParentId}
                            onChange={(e) => setNavParentId(e.target.value)}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary bg-white"
                          >
                            <option value="">{isAr ? "قائمة رئيسية مستقلة" : "Top-level menu item"}</option>
                            {navParentOptions.map((page) => (
                              <option key={page.id} value={page.id}>
                                {isAr ? page.titleAr || page.title : page.title}
                              </option>
                            ))}
                          </select>
                          <p className="mt-1 text-[11px] text-[#94A3B8]">
                            {isAr
                              ? "اختر قائمة رئيسية لإظهار هذه الصفحة كرابط فرعي تحتها (مثل التصنيفات)."
                              : "Pick a main navbar item to show this page as a sub-link beneath it (like categories)."}
                          </p>
                        </div>
                      )}
                      {showInNavbar && editingPageHasNavChildren && (
                        <p className="text-[11px] text-[#64748B]">
                          {isAr
                            ? "هذه الصفحة قائمة رئيسية لها روابط فرعية؛ لا يمكن وضعها تحت قائمة أخرى."
                            : "This page is a main menu with sub-links and cannot be placed under another menu."}
                        </p>
                      )}
                      <p className="text-[11px] text-[#94A3B8]">
                        {isAr
                          ? "يجب أن تكون الحالة «منشور» أو «نشط» لظهور الصفحة والرابط في القائمة."
                          : "Status must be Published or Active for the page and navbar link to appear publicly."}
                      </p>
                    </>
                  )}
                  {(isBlogTab || isRecommendationTab) && (
                    <>
                      <div>
                        <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الرابط (Slug)" : "Slug"}</label>
                        <input
                          value={newSlug}
                          onChange={(e) => setNewSlug(e.target.value)}
                          placeholder={slugifyContentTitle(newTitle)}
                          className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary font-mono"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                            {isRecommendationTab ? (isAr ? "السوق" : "Market") : (isAr ? "التصنيف" : "Category")}
                          </label>
                          <input
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                            placeholder={isRecommendationTab ? "EGX / US" : "Education"}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                            {isRecommendationTab ? (isAr ? "الاتجاه" : "Direction") : (isAr ? "الكاتب" : "Author")}
                          </label>
                          <input
                            value={newAuthor}
                            onChange={(e) => setNewAuthor(e.target.value)}
                            placeholder={isRecommendationTab ? "buy / sell / watch" : "Goals Targets"}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "رابط الصورة / المرفق" : "Image / Attachment URL"}</label>
                        <input
                          value={newImage}
                          onChange={(e) => setNewImage(e.target.value)}
                          placeholder="/uploads/..."
                          className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الحالة" : "Status"}</label>
                          <select
                            value={newStatus}
                            onChange={(e) => setNewStatus(e.target.value as "active" | "inactive" | "published" | "draft")}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary bg-white"
                          >
                            <option value="active">{isAr ? "نشط" : "Active"}</option>
                            <option value="published">{isAr ? "منشور" : "Published"}</option>
                            <option value="inactive">{isAr ? "غير نشط" : "Inactive"}</option>
                            <option value="draft">{isAr ? "مسودة" : "Draft"}</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الترتيب" : "Position"}</label>
                          <input
                            value={newPosition}
                            onChange={(e) => setNewPosition(e.target.value)}
                            type="number"
                            min={0}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    </>
                  )}
                  {isTrainerTab && (
                    <>
                      <div>
                        <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الرابط (Slug)" : "Slug"}</label>
                        <input
                          value={newSlug}
                          onChange={(e) => setNewSlug(e.target.value)}
                          placeholder="e.g. dr-sahar-afify-eissa"
                          className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary font-mono"
                        />
                      </div>
                      <div>
                        {/* <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الدور المختصر" : "Short Role"}</label> */}
                        <p className="mb-2 text-[11px] text-[#94A3B8]">{isAr ? "يُعرض في بطاقات صفحة «من نحن» فقط. الملف الكامل يظهر في صفحة المدرب." : "Shown on About cards only. Full bio is on the trainer profile page."}</p>
                        <textarea
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          maxLength={TRAINER_SHORT_ROLE_MAX_CHARS}
                          rows={5}
                          className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary resize-y min-h-[100px]"
                        />
                        <p className="mt-1 text-[11px] text-[#94A3B8]">{newCategory.length}/{TRAINER_SHORT_ROLE_MAX_CHARS}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "رابط الصورة" : "Image URL"}</label>
                        <input
                          value={newImage}
                          onChange={(e) => setNewImage(e.target.value)}
                          placeholder="/uploads/..."
                          className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                        />
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            ref={trainerImageInputRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleTrainerImageUpload(e.target.files?.[0])}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => trainerImageInputRef.current?.click()}
                            disabled={uploadingTrainerImage}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-60"
                          >
                            {uploadingTrainerImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                            {isAr ? "رفع من الجهاز" : "Upload from device"}
                          </button>
                          {newImage ? <span className="text-[11px] text-[#64748B] truncate">{newImage}</span> : null}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الحالة" : "Status"}</label>
                          <select
                            value={newStatus}
                            onChange={(e) => setNewStatus(e.target.value as "active" | "inactive" | "published" | "draft")}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary bg-white"
                          >
                            <option value="active">{isAr ? "نشط" : "Active"}</option>
                            <option value="published">{isAr ? "منشور" : "Published"}</option>
                            <option value="inactive">{isAr ? "غير نشط" : "Inactive"}</option>
                            <option value="draft">{isAr ? "مسودة" : "Draft"}</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الترتيب" : "Position"}</label>
                          <input
                            value={newPosition}
                            onChange={(e) => setNewPosition(e.target.value)}
                            type="number"
                            min={0}
                            className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    </>
                  )}
                  {activeTab === "banners" && (
                    <div>
                      <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "الموقع" : "Position"}</label>
                      <input
                        value={newPosition}
                        onChange={(e) => setNewPosition(e.target.value)}
                        type="number"
                        min={1}
                        className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                      />
                    </div>
                  )}
                  {isPagesTab ? (
                    isServicesLandingPage ? (
                      <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-4 text-sm text-sky-900">
                        <p className="font-semibold">
                          {isAr ? "محتوى صفحة الخدمات من إعدادات الرئيسية" : "Services page content comes from Homepage settings"}
                        </p>
                        <p className="mt-2 text-sky-800/90">
                          {isAr
                            ? "عنوان الخطوات والوصف يُعدّلان من لوحة الصفحة الرئيسية. هنا يمكنك ضبط عنوان الصفحة في القائمة والصورة الاختيارية فقط."
                            : "Titles, subtitles, and service steps are edited on the Homepage admin screen. Use this form for the nav label and optional hero image only."}
                        </p>
                        <Link
                          href="/admin/homepage"
                          className="mt-3 inline-flex font-semibold text-sky-700 underline-offset-2 hover:underline"
                        >
                          {isAr ? "فتح إعدادات الصفحة الرئيسية ←" : "Open Homepage settings →"}
                        </Link>
                      </div>
                    ) : (
                      <>
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "المحتوى (English)" : "Content (English)"}</label>
                          <LandingPageEditor value={newContent} onChange={setNewContent} dir="ltr" placeholder="Write page content..." />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "المحتوى (عربي)" : "Content (Arabic)"}</label>
                          <LandingPageEditor value={newContentAr} onChange={setNewContentAr} dir="rtl" placeholder="اكتب محتوى الصفحة..." />
                        </div>
                      </>
                    )
                  ) : (
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
                      {isRecommendationTab
                        ? (isAr ? "بيانات التوصية (JSON أو نص)" : "Recommendation Data (JSON or text)")
                        : isTrainerTab
                          ? (isAr ? "الوصف التفصيلي" : "Detailed Profile")
                          : (isAr ? "المحتوى (English)" : "Content (English)")}
                    </label>
                    <textarea
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      rows={isTrainerTab ? 14 : isRecommendationTab ? 10 : 6}
                      className={`w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary ${isTrainerTab || isRecommendationTab ? "resize-y min-h-[220px]" : "resize-none"}`}
                    />
                    {isRecommendationTab && (
                      <p className="mt-1 text-[11px] text-[#94A3B8]">
                        {isAr
                          ? "مثال JSON: symbol, market, direction, entry, targets, stopLoss, status, notes, notesAr"
                          : "JSON keys supported: symbol, market, direction, entry, targets, stopLoss, status, notes, notesAr"}
                      </p>
                    )}
                  </div>
                  )}
                  {(isBlogTab || isRecommendationTab) && (
                    <div>
                      <label className="text-sm font-medium text-[#0F172A] block mb-1.5">{isAr ? "المحتوى (عربي)" : "Content (Arabic)"}</label>
                      <textarea
                        value={newAnswerAr}
                        onChange={(e) => setNewAnswerAr(e.target.value)}
                        rows={isRecommendationTab ? 6 : 6}
                        dir="rtl"
                        className="w-full border border-[#E2E8F0]/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary resize-y min-h-[140px]"
                      />
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="p-5 border-t border-[#E2E8F0]/60 flex gap-3 justify-end">
              <Button variant="outline" onClick={closeEditor} className="rounded-xl">{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button
                onClick={handleSaveContent}
                disabled={saving || !isFormValid}
                className="rounded-xl bg-primary hover:bg-primary-hover text-white"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editItem ? (isAr ? "تحديث" : "Update") : (isAr ? "حفظ" : "Save")}
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
            <div className="p-6 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-2">{isAr ? "تأكيد الحذف" : "Confirm Delete"}</h3>
              <p className="text-sm text-[#64748B]">
                {isAr
                  ? `هل أنت متأكد من حذف "${deleteConfirm.question || deleteConfirm.title}"؟ لا يمكن التراجع عن هذا الإجراء.`
                  : `Are you sure you want to delete "${deleteConfirm.question || deleteConfirm.title}"? This action cannot be undone.`}
              </p>
            </div>
            <div className="p-5 border-t border-[#E2E8F0]/60 flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="rounded-xl">{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={confirmDelete} className="rounded-xl bg-red-500 hover:bg-red-600 text-white">
                {isAr ? "حذف" : "Delete"}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
