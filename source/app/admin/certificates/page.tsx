"use client"

import React, { useState, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Award,
  Search,
  Download,
  CheckCircle,
  FileText,
  Eye,
  Shield,
  Hash,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit,
  Trash2,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import CertificateTemplateEditor, { type OverlayField } from "@/components/admin/certificates/certificate-template-editor"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const stagger = { animate: { transition: { staggerChildren: 0.05 } } }

const PAGE_SIZE = 10

interface Certificate {
  id: string
  certificateNo?: string
  student?: string
  course?: string
  instructor?: string
  issuedDate?: string
  grade?: string
  verified?: boolean
  user?: { name?: string; email?: string }
  course?: { title?: string; titleAr?: string }
  issuedAt?: string
}

interface CertificateTemplate {
  id: string
  name: string
  nameAr?: string
  imageUrl?: string
  overlayFields?: string
  isDefault?: boolean
}

export default function CertificatesPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const [search, setSearch] = useState("")
  const [verifyId, setVerifyId] = useState("")
  const [verifyResult, setVerifyResult] = useState<"found" | "notfound" | null>(null)
  const [verifying, setVerifying] = useState(false)
  const [viewCert, setViewCert] = useState<Certificate | null>(null)
  const [page, setPage] = useState(1)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<CertificateTemplate | null>(null)
  const [templateName, setTemplateName] = useState("")
  const [templateNameAr, setTemplateNameAr] = useState("")
  const [templateImage, setTemplateImage] = useState("")
  const [templateOverlay, setTemplateOverlay] = useState<OverlayField[]>([])
  const [templateSaving, setTemplateSaving] = useState(false)

  const { data: certificatesRes, loading, error, refetch } = useApi(
    () => api.getAdminCertificates(),
    { immediate: true }
  )

  const { data: templatesRes, refetch: refetchTemplates } = useApi(
    () => api.getAdminCertificateTemplates(),
    { immediate: true }
  )

  const certificatesList = useMemo(() => {
    const raw = certificatesRes as any
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return list.map((c: any) => {
      const userVal = c.user
      const userName = typeof userVal === "string" ? userVal : userVal?.name
      const courseVal = c.course
      const courseTitle = typeof courseVal === "object" ? (courseVal?.titleAr ?? courseVal?.title ?? "") : (courseVal ?? "")
      const instructorVal = typeof courseVal === "object" ? courseVal?.instructor : null
      const instructorName = typeof instructorVal === "string" ? instructorVal : instructorVal?.name
      return {
      id: c.id ?? c.certificateNo,
      certificateNo: c.certificateNo ?? c.id,
      student: c.student ?? userName ?? "",
      course: courseTitle,
      instructor: c.instructor ?? instructorName ?? "",
      issuedDate: c.issuedDate ?? (c.issuedAt ? new Date(c.issuedAt).toLocaleDateString("ar-EG") : ""),
      grade: c.grade != null ? String(c.grade) : "",
      verified: !!c.verifiedAt,
    }
  })
  }, [certificatesRes])

  const templatesList = useMemo(() => {
    const raw = templatesRes as any
    return Array.isArray(raw) ? raw : raw?.data ?? []
  }, [templatesRes])

  const filtered = certificatesList.filter(c =>
    c.student?.toLowerCase().includes(search.toLowerCase()) ||
    c.id?.toLowerCase().includes(search.toLowerCase()) ||
    c.course?.toLowerCase().includes(search.toLowerCase())
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const handleVerify = async () => {
    if (!verifyId) return
    setVerifying(true)
    try {
      const result = await api.verifyCertificate(verifyId)
      if (result.success) {
        setVerifyResult("found")
        showToast(isAr ? "الشهادة صالحة وموثقة" : "Certificate is valid and verified", "success")
      } else {
        setVerifyResult("notfound")
        showToast(isAr ? "لم يتم العثور على شهادة بهذا الرقم" : "No certificate found with this ID", "error")
      }
    } catch {
      setVerifyResult("notfound")
      showToast(isAr ? "لم يتم العثور على شهادة بهذا الرقم" : "No certificate found with this ID", "error")
    } finally {
      setVerifying(false)
    }
  }

  const handleDownload = (certId: string) => {
    const base = typeof window !== "undefined" ? (process.env.NEXT_PUBLIC_API_URL || "https://e.anmka.com/api").replace(/\/api\/?$/, "") : "https://e.anmka.com"
    window.open(`${base}/api/certificates/${certId}/download`, "_blank")
  }

  const openCreateTemplate = () => {
    setEditingTemplate(null)
    setTemplateName("")
    setTemplateNameAr("")
    setTemplateImage("")
    setTemplateOverlay([])
    setShowTemplateModal(true)
  }

  const openEditTemplate = (t: CertificateTemplate) => {
    setEditingTemplate(t)
    setTemplateName(t.name)
    setTemplateNameAr(t.nameAr ?? "")
    setTemplateImage(t.imageUrl ?? "")
    try {
      setTemplateOverlay(t.overlayFields ? JSON.parse(t.overlayFields) : [])
    } catch {
      setTemplateOverlay([])
    }
    setShowTemplateModal(true)
  }

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      showToast(isAr ? "اسم القالب مطلوب" : "Template name required", "error")
      return
    }
    if (!templateImage.trim()) {
      showToast(isAr ? "يرجى رفع صورة الشهادة أولاً" : "Please upload a certificate image first", "error")
      return
    }
    setTemplateSaving(true)
    try {
      const overlayStr = JSON.stringify(templateOverlay)
      const payload = {
        name: templateName.trim(),
        nameAr: templateNameAr.trim() || undefined,
        imageUrl: templateImage.trim(),
        overlayFields: overlayStr,
      }
      const res = editingTemplate
        ? await api.updateAdminCertificateTemplate(editingTemplate.id, payload)
        : await api.createAdminCertificateTemplate(payload)

      if (!res.success) {
        showToast(res.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
        return
      }

      showToast(
        editingTemplate
          ? isAr
            ? "تم تحديث القالب"
            : "Template updated"
          : isAr
            ? "تم إنشاء القالب"
            : "Template created",
        "success"
      )
      setShowTemplateModal(false)
      refetchTemplates()
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setTemplateSaving(false)
    }
  }

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا القالب؟" : "Delete this template?")) return
    try {
      await api.deleteAdminCertificateTemplate(id)
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      refetchTemplates()
    } catch {
      showToast(isAr ? "فشل الحذف" : "Delete failed", "error")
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

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "إدارة الشهادات" : "Certificates Management"}</h1>
        <p className="text-sm text-[#64748B] mt-1">{isAr ? "إدارة قوالب وشهادات المنصة" : "Manage certificate templates and issued certificates"}</p>
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0]/60 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3"><Award className="w-5 h-5" /></div>
          <p className="text-2xl font-bold text-[#0F172A]">{certificatesList.length}</p>
          <p className="text-xs text-[#94A3B8]">{isAr ? "الشهادات الصادرة" : "Issued Certificates"}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0]/60 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#059669]/10 text-[#059669] mb-3"><CheckCircle className="w-5 h-5" /></div>
          <p className="text-2xl font-bold text-[#0F172A]">{certificatesList.filter(c => c.verified).length}</p>
          <p className="text-xs text-[#94A3B8]">{isAr ? "شهادات موثقة" : "Verified Certificates"}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0]/60 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B5CF6]/10 text-[#8B5CF6] mb-3"><FileText className="w-5 h-5" /></div>
          <p className="text-2xl font-bold text-[#0F172A]">{templatesList.length}</p>
          <p className="text-xs text-[#94A3B8]">{isAr ? "القوالب المتاحة" : "Available Templates"}</p>
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#0F172A]">{isAr ? "قوالب الشهادات" : "Certificate Templates"}</h3>
          <Button onClick={openCreateTemplate} size="sm" className="gap-1.5 rounded-xl bg-primary">
            <Plus className="w-4 h-4" /> {isAr ? "إنشاء قالب" : "Create Template"}
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {templatesList.map((t) => (
            <div key={t.id} className={`relative rounded-xl border-2 p-4 transition-all ${t.isDefault ? "border-primary shadow-md" : "border-[#E2E8F0]/60 hover:border-primary/30"}`}>
              <div
                className="h-24 rounded-lg flex items-center justify-center mb-3 overflow-hidden bg-slate-100"
                onClick={() => openEditTemplate(t)}
              >
                {t.imageUrl ? (
                  <img src={t.imageUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Award className="w-10 h-10 text-slate-400" />
                )}
              </div>
              <p className="text-sm font-semibold text-[#0F172A]">{isAr ? (t.nameAr || t.name) : t.name}</p>
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" className="flex-1 rounded-lg gap-1" onClick={() => openEditTemplate(t)}>
                  <Edit className="w-3 h-3" /> {isAr ? "تعديل" : "Edit"}
                </Button>
                <Button variant="outline" size="sm" className="rounded-lg text-red-500 hover:bg-red-50" onClick={() => handleDeleteTemplate(t.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
              {t.isDefault && (
                <span className="absolute top-2 end-2 bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                  {isAr ? "افتراضي" : "Default"}
                </span>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-5">
        <h3 className="text-sm font-bold text-[#0F172A] mb-3">{isAr ? "التحقق من شهادة" : "Verify Certificate"}</h3>
        <div className="flex gap-3">
          <div className="flex items-center gap-2 bg-[#F1F5F9] rounded-xl px-3 py-2 flex-1 max-w-md">
            <Hash className="w-4 h-4 text-[#94A3B8]" />
            <input
              type="text"
              value={verifyId}
              onChange={(e) => { setVerifyId(e.target.value); setVerifyResult(null) }}
              placeholder={isAr ? "أدخل رقم الشهادة..." : "Enter certificate ID..."}
              className="bg-transparent text-sm outline-none w-full text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>
          <Button onClick={handleVerify} disabled={verifying || !verifyId} className="rounded-xl bg-primary hover:bg-primary-hover text-white gap-2">
            {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />} {isAr ? "تحقق" : "Verify"}
          </Button>
        </div>
        {verifyResult === "found" && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-sm text-green-600 font-semibold flex items-center gap-1">
            <CheckCircle className="w-4 h-4" /> {isAr ? "الشهادة صالحة وموثقة" : "Certificate is valid and verified"}
          </motion.p>
        )}
        {verifyResult === "notfound" && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-sm text-red-500 font-semibold">
            {isAr ? "لم يتم العثور على شهادة بهذا الرقم" : "No certificate found with this ID"}
          </motion.p>
        )}
      </motion.div>

      <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm">
        <div className="p-4 border-b border-[#E2E8F0]/60">
          <div className="flex items-center gap-2 bg-[#F1F5F9] rounded-xl px-3 py-2 max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder={isAr ? "بحث عن شهادة..." : "Search certificates..."}
              className="bg-transparent text-sm outline-none w-full text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F5F9] mb-4">
              <Award className="w-7 h-7 text-[#94A3B8]" />
            </div>
            <p className="text-sm font-semibold text-[#0F172A] mb-1">
              {isAr ? "لا توجد شهادات" : "No certificates found"}
            </p>
            <p className="text-xs text-[#94A3B8] text-center max-w-xs">
              {search
                ? (isAr ? "لا توجد نتائج تطابق بحثك. حاول تعديل الكلمات المفتاحية." : "No results match your search. Try adjusting your keywords.")
                : (isAr ? "لم يتم إصدار أي شهادات بعد." : "No certificates have been issued yet.")}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/40">
                    <th className="text-start px-5 py-3 font-semibold">{isAr ? "رقم الشهادة" : "Certificate ID"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الطالب" : "Student"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الدورة" : "Course"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "المدرب" : "Instructor"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "التاريخ" : "Date"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "التقدير" : "Grade"}</th>
                    <th className="text-start px-3 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((cert) => (
                    <tr key={cert.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC] transition-colors">
                      <td className="px-5 py-3 text-sm font-mono font-medium text-primary">{cert.id}</td>
                      <td className="px-3 py-3 text-sm font-medium text-[#0F172A]">{cert.student}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{cert.course}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{cert.instructor}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{cert.issuedDate}</td>
                      <td className="px-3 py-3"><span className="inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold bg-primary/10 text-primary">{cert.grade}</span></td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setViewCert(cert)}
                            className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDownload(cert.id)}
                            className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-[#E2E8F0]/40">
                <p className="text-xs text-[#94A3B8]">
                  {isAr
                    ? `عرض ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, filtered.length)} من ${filtered.length}`
                    : `Showing ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, filtered.length)} of ${filtered.length}`}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex items-center justify-center w-8 h-8 rounded-lg border border-[#E2E8F0]/60 text-[#64748B] hover:bg-[#F1F5F9] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-medium text-[#0F172A] min-w-[60px] text-center">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex items-center justify-center w-8 h-8 rounded-lg border border-[#E2E8F0]/60 text-[#64748B] hover:bg-[#F1F5F9] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>

      <AnimatePresence>
        {showTemplateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto"
            onClick={() => setShowTemplateModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-[#E2E8F0]/60 my-8"
            >
              <div className="flex items-center justify-between p-5 border-b border-[#E2E8F0]/60 sticky top-0 bg-white z-10">
                <h3 className="text-lg font-bold text-[#0F172A]">
                  {editingTemplate ? (isAr ? "تعديل القالب" : "Edit Template") : (isAr ? "إنشاء قالب شهادة" : "Create Certificate Template")}
                </h3>
                <button onClick={() => setShowTemplateModal(false)} className="p-2 rounded-lg hover:bg-[#F1F5F9]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium block mb-1">{isAr ? "اسم القالب" : "Template Name"}</label>
                    <Input value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder={isAr ? "مثال: شهادة إتمام" : "e.g. Completion Certificate"} className="rounded-xl" />
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-1">{isAr ? "الاسم بالعربية" : "Name (Arabic)"}</label>
                    <Input value={templateNameAr} onChange={(e) => setTemplateNameAr(e.target.value)} placeholder={isAr ? "اختياري" : "Optional"} className="rounded-xl" />
                  </div>
                </div>
                <CertificateTemplateEditor
                  imageUrl={templateImage}
                  overlayFields={templateOverlay}
                  onImageChange={setTemplateImage}
                  onOverlayChange={setTemplateOverlay}
                  onUploadError={(message) => showToast(message, "error")}
                  isAr={isAr}
                />
              </div>
              <div className="p-5 border-t border-[#E2E8F0]/60 flex gap-3 justify-end">
                <Button variant="outline" onClick={() => setShowTemplateModal(false)} className="rounded-xl">
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button onClick={handleSaveTemplate} disabled={templateSaving} className="rounded-xl bg-primary gap-2">
                  {templateSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {isAr ? "حفظ" : "Save"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setViewCert(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md border border-[#E2E8F0]/60"
            >
              <div className="flex items-center justify-between p-5 border-b border-[#E2E8F0]/60">
                <h3 className="text-sm font-bold text-[#0F172A]">{isAr ? "تفاصيل الشهادة" : "Certificate Details"}</h3>
                <button onClick={() => setViewCert(null)} className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{viewCert.student}</p>
                    <p className="text-xs text-[#94A3B8] font-mono">{viewCert.id}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#F8FAFC] rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-semibold mb-1">{isAr ? "الدورة" : "Course"}</p>
                    <p className="text-sm font-medium text-[#0F172A]">{viewCert.course}</p>
                  </div>
                  <div className="bg-[#F8FAFC] rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-semibold mb-1">{isAr ? "المدرب" : "Instructor"}</p>
                    <p className="text-sm font-medium text-[#0F172A]">{viewCert.instructor}</p>
                  </div>
                  <div className="bg-[#F8FAFC] rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-semibold mb-1">{isAr ? "تاريخ الإصدار" : "Issued Date"}</p>
                    <p className="text-sm font-medium text-[#0F172A]">{viewCert.issuedDate}</p>
                  </div>
                  <div className="bg-[#F8FAFC] rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-semibold mb-1">{isAr ? "التقدير" : "Grade"}</p>
                    <span className="inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold bg-primary/10 text-primary">{viewCert.grade}</span>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] rounded-xl p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-semibold mb-1">{isAr ? "الحالة" : "Status"}</p>
                  <span className={`inline-flex items-center gap-1 text-sm font-semibold ${viewCert.verified ? "text-green-600" : "text-amber-500"}`}>
                    <CheckCircle className="w-3.5 h-3.5" />
                    {viewCert.verified
                      ? (isAr ? "موثقة" : "Verified")
                      : (isAr ? "غير موثقة" : "Not Verified")}
                  </span>
                </div>
              </div>
              <div className="p-5 pt-0">
                <Button
                  onClick={() => handleDownload(viewCert.id)}
                  className="w-full rounded-xl bg-primary hover:bg-primary-hover text-white gap-2"
                >
                  <Download className="w-4 h-4" /> {isAr ? "تحميل الشهادة" : "Download Certificate"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
