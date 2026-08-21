"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Share2, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { clearWorkshopConfirmation } from "@/lib/tmcedu-workshop-booking"

export function WorkshopSuccessActions() {
  const router = useRouter()
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()

  const loginUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/login`
      : "/login"

  const handleShare = async () => {
    const text = isAr
      ? "سجّل دخولك لحضور ورشة TMC Edu"
      : "Log in to attend your TMC Edu workshop"
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: "TMC Edu", text, url: loginUrl })
        return
      }
      await navigator.clipboard.writeText(loginUrl)
      showToast(isAr ? "تم نسخ الرابط" : "Link copied")
    } catch {
      showToast(isAr ? "تعذر المشاركة" : "Could not share", "error")
    }
  }

  const handleAddAnother = () => {
    clearWorkshopConfirmation()
    router.push("/book-free-workshop")
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
      <Button
        asChild
        className="h-12 rounded-xl bg-[#f59e0b] px-6 text-base font-bold text-white hover:bg-[#d97706]"
      >
        <Link href="/dashboard" className="inline-flex items-center gap-2">
          {isAr ? "اذهب إلى لوحة التحكم" : "Go to dashboard"}
          <ArrowRight className="h-5 w-5" />
        </Link>
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={handleShare}
        className="h-12 rounded-xl border-2 border-[#f59e0b] px-6 text-base font-bold text-[#f59e0b] hover:bg-[#fff7ed]"
      >
        <Share2 className="h-5 w-5 me-2" />
        {isAr ? "مشاركة رابط الدخول" : "Share login link"}
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={handleAddAnother}
        className="h-12 rounded-xl border-2 border-[#f59e0b] px-6 text-base font-bold text-[#f59e0b] hover:bg-[#fff7ed]"
      >
        <UserPlus className="h-5 w-5 me-2" />
        {isAr ? "إضافة طالب آخر" : "Add another student"}
      </Button>
    </div>
  )
}
