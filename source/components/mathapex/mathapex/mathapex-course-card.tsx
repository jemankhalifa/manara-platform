"use client"

import { useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { GraduationCap, Clapperboard, FileText, Rocket } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { api } from "@/lib/api"
import { useApi } from "@/hooks/use-api"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import type { MathapexCourseItem } from "@/components/mathapex/mathapex-course-types"
import { MathapexCourseDetailsModal } from "@/components/mathapex/mathapex-course-details-modal"
import { MathapexCourseTermsModal } from "@/components/mathapex/mathapex-course-terms-modal"

function thumbSrc(url?: string) {
  if (!url) return "/course-1.png"
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

export function MathapexCourseCard({
  course,
  hasGlobalAccess = false,
}: {
  course: MathapexCourseItem
  hasGlobalAccess?: boolean
}) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const { addToCart, isInCart, isPurchased, enrollFree, isLoggedIn, showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const coursePurchaseEnabled = themeCtx?.config?.generalSettings?.course_purchase_enabled === true
  const { data: paymentMethodsRes } = useApi(() => api.getPaymentMethods())
  const adminApprovalEnabled =
    (paymentMethodsRes as { adminApproval?: boolean } | undefined)?.adminApproval !== false

  const [detailsOpen, setDetailsOpen] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)

  const title = isAr ? course.titleAr || course.titleEn : course.titleEn || course.titleAr
  const description = isAr ? course.descriptionAr || course.descriptionEn : course.descriptionEn || course.descriptionAr
  const excerpt = description.replace(/\s+/g, " ").trim().slice(0, 140)
  const isFree = course.price === 0
  const videoCount = course.freeVideos.length || course.lessons

  const handleSubscribe = async () => {
    if (isPurchased(course.id) || hasGlobalAccess) {
      router.push(`/learning/${course.id}`)
      return
    }
    if (!isLoggedIn) {
      router.push("/login")
      return
    }
    if (isFree) {
      const ok = await enrollFree(course.id)
      if (ok) router.push(`/learning/${course.id}`)
      return
    }
    // When admin approval is enabled, send a subscription request for the teacher/admin to review.
    if (!adminApprovalEnabled && coursePurchaseEnabled) {
      addToCart(course.id)
      router.push("/cart")
      return
    }
    try {
      const r = await api.createPaymentRequest([{ courseId: course.id }])
      if (r.success) {
        const created = (r.data as { created?: string[] })?.created ?? []
        showToast(
          created.length > 0
            ? isAr
              ? "تم إرسال طلب الاشتراك — سيتم تفعيله بعد الموافقة"
              : "Subscription request sent — awaiting approval"
            : isAr
              ? "لديك طلب اشتراك قيد المراجعة بالفعل"
              : "You already have a pending subscription request",
          created.length > 0 ? "success" : "info"
        )
        return
      }
      showToast(r.message || (isAr ? "فشل طلب الاشتراك" : "Subscription request failed"), "error")
    } catch {
      addToCart(course.id)
      router.push("/checkout")
    }
  }

  return (
    <>
      <article className="flex h-full flex-col overflow-hidden rounded-2xl bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
        <div className="relative mx-auto mb-5 aspect-square w-full max-w-[220px] overflow-hidden rounded-2xl bg-[#F8FAFC]">
          <Image src={thumbSrc(course.thumbnail)} alt={title} fill className="object-cover" sizes="220px" unoptimized />
        </div>

        <div className="flex flex-1 flex-col text-center">
          <h3 className="mb-3 flex items-start justify-center gap-2 text-lg font-bold leading-snug text-[#1E293B]">
            <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-medex-red" />
            <span>{title}</span>
          </h3>

          {excerpt ? (
            <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-[#64748B]">{excerpt}{description.length > 140 ? "..." : ""}</p>
          ) : null}

          <div className="mb-5 flex items-center justify-center gap-2 text-sm text-[#64748B]">
            <Clapperboard className="h-4 w-4" />
            <span>
              {videoCount} {isAr ? "فيديوهات" : "videos"}
            </span>
          </div>

          <div className="mt-auto space-y-2.5">
            <Button
              onClick={handleSubscribe}
              className="h-11 w-full rounded-xl bg-medex-red text-sm font-semibold text-white hover:bg-medex-red-dark"
            >
              <Rocket className="h-4 w-4" />
              {isPurchased(course.id) || hasGlobalAccess
                ? isAr
                  ? "ابدأ التعلم"
                  : "Start learning"
                : isInCart(course.id)
                  ? isAr
                    ? "في السلة ✓"
                    : "In cart ✓"
                  : isAr
                    ? "اشترك الآن"
                    : "Subscribe now"}
            </Button>
            <Button
              variant="outline"
              onClick={() => setDetailsOpen(true)}
              className="h-11 w-full rounded-xl border-0 bg-red-50 text-sm font-semibold text-medex-red hover:bg-red-100"
            >
              {isAr ? "تفاصيل الكورس" : "Course details"}
            </Button>
            <Button
              variant="outline"
              onClick={() => setTermsOpen(true)}
              className="h-11 w-full rounded-xl border-0 bg-red-50 text-sm font-semibold text-medex-red hover:bg-red-100"
            >
              <FileText className="h-4 w-4 text-medex-red" />
              {isAr ? "شروط ونظام الكورس" : "Course terms"}
            </Button>
          </div>
        </div>
      </article>

      <MathapexCourseDetailsModal course={course} open={detailsOpen} onOpenChange={setDetailsOpen} />
      <MathapexCourseTermsModal course={course} open={termsOpen} onOpenChange={setTermsOpen} />
    </>
  )
}
