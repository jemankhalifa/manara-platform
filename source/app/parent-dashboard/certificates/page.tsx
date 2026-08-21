"use client"

import { useState, useMemo } from "react"
import { motion } from "framer-motion"
import { Award, Download, ChevronDown, Loader2 } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useParentFeatureGuard } from "@/hooks/use-parent-features"
import { Button } from "@/components/ui/button"

type Certificate = {
  id: string
  certificateNo: string
  issuedAt?: string
  grade?: number | null
  course?: { title?: string; titleAr?: string }
}

export default function ParentCertificatesPage() {
  useParentFeatureGuard("parent_certificates")
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const [selectedChild, setSelectedChild] = useState(0)
  const [downloading, setDownloading] = useState<string | null>(null)

  const { data: childrenData } = useApi(() => api.getParentChildren())
  const children = useMemo(() => {
    if (!Array.isArray(childrenData)) return []
    return childrenData.map((c: { id: string; name?: unknown }) => ({
      id: c.id,
      name: typeof c.name === "string" ? c.name : "Child",
    }))
  }, [childrenData])

  const childId = children[Math.min(selectedChild, Math.max(children.length - 1, 0))]?.id
  const { data: achievementsData, loading } = useApi(
    () => (childId ? api.getChildAchievements(childId) : Promise.resolve({ success: false })),
    { deps: [childId], immediate: !!childId },
  )

  const certificates = useMemo(() => {
    const d = achievementsData as { certificates?: Certificate[] } | null
    return d?.certificates ?? []
  }, [achievementsData])

  const handleDownload = async (certId: string, certNo: string) => {
    if (!childId) return
    setDownloading(certId)
    try {
      await api.downloadChildCertificate(childId, certId, `certificate-${certNo}.pdf`)
    } catch {
      window.open(`${window.location.origin}/verify-certificate/${certNo}`, "_blank")
    } finally {
      setDownloading(null)
    }
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "الشهادات" : "Certificates"}</h2>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr ? "عرض وتحميل شهادات أبنائك" : "View and download your children's certificates"}
        </p>
      </motion.div>

      {children.length > 1 && (
        <div className="relative max-w-xs">
          <select
            value={selectedChild}
            onChange={(e) => setSelectedChild(Number(e.target.value))}
            className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#EC4899]/20"
          >
            {children.map((c, i) => (
              <option key={c.id} value={i}>{c.name}</option>
            ))}
          </select>
          <ChevronDown className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] pointer-events-none" />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-[#EC4899]" /></div>
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center text-[#64748B]">
          {isAr ? "لا توجد شهادات بعد" : "No certificates yet"}
        </div>
      ) : (
        <div className="space-y-4">
          {certificates.map((cert, i) => (
            <motion.div
              key={cert.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center">
                  <Award className="w-6 h-6 text-[#F59E0B]" />
                </div>
                <div>
                  <p className="font-semibold text-[#0F172A]">
                    {isAr ? cert.course?.titleAr || cert.course?.title : cert.course?.title}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {cert.certificateNo}
                    {cert.issuedAt ? ` · ${new Date(cert.issuedAt).toLocaleDateString(isAr ? "ar-SA" : "en-US")}` : ""}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                className="rounded-xl gap-2"
                disabled={downloading === cert.id}
                onClick={() => handleDownload(cert.id, cert.certificateNo)}
              >
                {downloading === cert.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {isAr ? "تحميل" : "Download"}
              </Button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
