"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { BookOpen, GraduationCap } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import type { MathapexCourseItem } from "@/components/mathapex/mathapex-course-types"
import { MathapexCourseDetailsModal } from "@/components/mathapex/mathapex-course-details-modal"
import { MathapexCourseTermsModal } from "@/components/mathapex/mathapex-course-terms-modal"

function thumbSrc(url?: string) {
  if (!url) return "/course-1.png"
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || resolveImageUrl(url, "") || url
}

function formatPrice(price: number, currency: string | undefined, isAr: boolean) {
  if (!price || price <= 0) return isAr ? "مجاني" : "Free"
  const cur = (currency || "EGP").toUpperCase()
  return isAr ? `${price} ${cur}` : `${cur} ${price}`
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
  const title = isAr ? course.titleAr || course.titleEn : course.titleEn || course.titleAr
  const description = isAr
    ? course.descriptionAr || course.descriptionEn
    : course.descriptionEn || course.descriptionAr

  const [detailsOpen, setDetailsOpen] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)

  return (
    <>
      <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-100">
          <Image
            src={thumbSrc(course.thumbnail)}
            alt={title}
            fill
            className="object-cover transition duration-500 group-hover:scale-105"
            sizes="(max-width:768px) 100vw, 33vw"
            unoptimized
          />
        </div>

        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-lg font-bold leading-snug text-black">{title}</h3>
            <span className="shrink-0 rounded-full bg-medex-red/10 px-2.5 py-1 text-xs font-bold text-medex-red">
              {formatPrice(course.price, course.currency, isAr)}
            </span>
          </div>

          {description ? (
            <p className="line-clamp-2 text-sm leading-6 text-neutral-500">{description}</p>
          ) : null}

          <div className="mt-auto flex items-center gap-4 text-xs font-medium text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              {course.lessons} {isAr ? "درس" : "lessons"}
            </span>
            {hasGlobalAccess ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-600">
                <GraduationCap className="h-3.5 w-3.5" />
                {isAr ? "مشمول في الاشتراك" : "Included"}
              </span>
            ) : null}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl text-xs"
              onClick={() => setDetailsOpen(true)}
            >
              {isAr ? "التفاصيل" : "Details"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl text-xs"
              onClick={() => setTermsOpen(true)}
            >
              {isAr ? "الشروط" : "Terms"}
            </Button>
            <Button asChild className="col-span-2 rounded-xl bg-medex-red text-white hover:bg-medex-red/90">
              <Link href={`/courses/${course.id}`}>{isAr ? "عرض الدورة" : "View course"}</Link>
            </Button>
          </div>
        </div>
      </article>

      <MathapexCourseDetailsModal course={course} open={detailsOpen} onOpenChange={setDetailsOpen} />
      <MathapexCourseTermsModal course={course} open={termsOpen} onOpenChange={setTermsOpen} />
    </>
  )
}

export default MathapexCourseCard
