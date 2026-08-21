"use client"

import { motion } from "framer-motion"
import { MessageCircle, ExternalLink, Loader2 } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useParentFeatureGuard } from "@/hooks/use-parent-features"
import { Button } from "@/components/ui/button"

export default function ParentSupportPage() {
  useParentFeatureGuard("parent_whatsapp")
  const { locale } = useI18n()
  const isAr = locale === "ar"

  const { data: supportData, loading } = useApi(() => api.getParentWhatsAppSupport())

  const whatsapp = (supportData as { whatsapp?: string | null } | null)?.whatsapp
  const digits = whatsapp?.replace(/\D/g, "") ?? ""
  const waUrl = digits ? `https://wa.me/${digits}` : null

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "دعم واتساب" : "WhatsApp Support"}</h2>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr ? "تواصل مع فريق الدعم عبر واتساب" : "Contact support team via WhatsApp"}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-8 text-center max-w-lg"
      >
        {loading ? (
          <Loader2 className="w-8 h-8 animate-spin text-[#EC4899] mx-auto" />
        ) : waUrl ? (
          <>
            <div className="h-16 w-16 rounded-2xl bg-[#25D366]/10 flex items-center justify-center mx-auto mb-4">
              <MessageCircle className="w-8 h-8 text-[#25D366]" />
            </div>
            <p className="text-[#0F172A] font-semibold mb-1">{whatsapp}</p>
            <p className="text-sm text-[#64748B] mb-6">
              {isAr ? "اضغط للمحادثة مع الدعم" : "Tap to chat with support"}
            </p>
            <Button asChild className="bg-[#25D366] hover:bg-[#20BD5A] text-white rounded-xl gap-2">
              <a href={waUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" />
                {isAr ? "فتح واتساب" : "Open WhatsApp"}
              </a>
            </Button>
          </>
        ) : (
          <p className="text-[#64748B]">
            {isAr ? "رقم واتساب غير متوفر حالياً. يرجى التواصل مع إدارة المنصة." : "WhatsApp support number is not configured yet. Please contact platform administration."}
          </p>
        )}
      </motion.div>
    </div>
  )
}
