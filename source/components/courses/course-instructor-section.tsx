"use client"

import Image from "next/image"
import Link from "next/link"
import { BookOpen, Mail, MessageCircle, Star, Users } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"

export type InstructorOtherCourse = {
  id: string
  title: string
  titleAr?: string | null
  slug: string
  thumbnail?: string | null
  price: number
  averageRating?: number
  totalStudents?: number
}

export type InstructorContact = {
  email?: string
  whatsapp?: string
}

export interface CourseInstructorSectionProps {
  locale: string
  dir?: "ltr" | "rtl"
  instructorName: string
  instructorAvatar: string
  instructorBio?: string
  instructorId?: string
  specialty?: string
  rating?: number
  students?: number
  totalCourses?: number
  otherCourses?: InstructorOtherCourse[]
  contact?: InstructorContact
  className?: string
}

function whatsAppHref(phone: string): string {
  const digits = phone.replace(/\D/g, "")
  return digits ? `https://wa.me/${digits}` : ""
}

function courseHref(slug: string, id: string): string {
  return slug?.trim() ? `/courses/${slug}` : `/courses/${id}`
}

export function CourseInstructorSection({
  locale,
  dir = "ltr",
  instructorName,
  instructorAvatar,
  instructorBio,
  instructorId,
  specialty,
  rating,
  students,
  totalCourses,
  otherCourses = [],
  contact,
  className,
}: CourseInstructorSectionProps) {
  const isAr = locale === "ar"
  const { formatCurrency } = usePlatformCurrency()
  const avatarSrc =
    toSameOriginUploadSrc(resolveImageUrl(instructorAvatar, "")) || "/user-avatar.png"
  const bioText =
    instructorBio?.trim() ||
    (isAr
      ? "مدرب متمرس بخبرة في المجال. شغوف بالتعليم ومساعدة الطلاب على تحقيق أهدافهم."
      : "An experienced instructor passionate about teaching and helping students succeed.")
  const hasEmail = Boolean(contact?.email?.trim())
  const waHref = contact?.whatsapp?.trim() ? whatsAppHref(contact.whatsapp) : ""
  const hasWhatsApp = Boolean(waHref)

  return (
    <div
      dir={dir}
      className={cn(
        "rounded-[20px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8",
        className
      )}
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <Avatar className="h-24 w-24 shrink-0 border-4 border-primary/15 sm:h-28 sm:w-28">
          <AvatarImage src={avatarSrc} alt={instructorName} />
          <AvatarFallback className="text-2xl font-bold">{instructorName[0]}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            {isAr ? "مدرب الدورة" : "Course instructor"}
          </p>
          <h3 className="mt-1 text-2xl font-bold text-gray-900">{instructorName}</h3>
          {specialty?.trim() ? (
            <p className="mt-1 text-sm text-gray-500">{specialty}</p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-600">
            {rating != null && rating > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-bold">{rating}</span>
              </span>
            ) : null}
            {students != null ? (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-gray-400" />
                {students.toLocaleString(isAr ? "ar-EG" : "en-US")}{" "}
                {isAr ? "طالب" : "students"}
              </span>
            ) : null}
            {totalCourses != null ? (
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-gray-400" />
                {totalCourses} {isAr ? "دورة" : "courses"}
              </span>
            ) : null}
          </div>
          {(hasEmail || hasWhatsApp) && (
            <div className="mt-5 flex flex-wrap gap-3">
              {hasEmail ? (
                <Button asChild variant="default" className="gap-2 rounded-xl">
                  <a href={`mailto:${contact!.email}`}>
                    <Mail className="h-4 w-4" />
                    {isAr ? "تواصل بالبريد" : "Email instructor"}
                  </a>
                </Button>
              ) : null}
              {hasWhatsApp ? (
                <Button
                  asChild
                  variant="outline"
                  className="gap-2 rounded-xl border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                >
                  <a href={waHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    {isAr ? "واتساب" : "WhatsApp"}
                  </a>
                </Button>
              ) : null}
            </div>
          )}
          {instructorId ? (
            <p className="mt-4">
              <Link
                href={`/instructors/${instructorId}`}
                className="text-sm font-semibold text-primary hover:underline"
              >
                {isAr ? "عرض الملف الكامل للمدرب" : "View full instructor profile"}
              </Link>
            </p>
          ) : null}
        </div>
      </div>

      <Separator className="my-6" />

      <p className="leading-relaxed text-gray-600">{bioText}</p>

      {otherCourses.length > 0 ? (
        <>
          <Separator className="my-6" />
          <h4 className="mb-4 text-lg font-bold text-gray-900">
            {isAr ? "دورات أخرى من نفس المدرب" : "More courses by this instructor"}
          </h4>
          <ul className="grid gap-4 sm:grid-cols-2">
            {otherCourses.map((c) => {
              const title = isAr && c.titleAr?.trim() ? c.titleAr : c.title
              const thumb =
                toSameOriginUploadSrc(resolveImageUrl(c.thumbnail || "", "")) ||
                "/course-1.png"
              return (
                <li key={c.id}>
                  <Link
                    href={courseHref(c.slug, c.id)}
                    className="group flex gap-3 rounded-xl border border-gray-100 bg-gray-50/80 p-3 transition hover:border-primary/30 hover:bg-white hover:shadow-sm"
                  >
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-200">
                      <Image
                        src={thumb}
                        alt=""
                        fill
                        className="object-cover transition group-hover:scale-105"
                        sizes="96px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-gray-900 group-hover:text-primary">
                        {title}
                      </p>
                      <p className="mt-1 text-xs font-medium text-gray-600">
                        {formatCurrency(c.price)}
                      </p>
                      {(c.averageRating ?? 0) > 0 || (c.totalStudents ?? 0) > 0 ? (
                        <p className="mt-0.5 text-xs text-gray-500">
                          {(c.averageRating ?? 0) > 0 && (
                            <span>
                              ★ {c.averageRating}{" "}
                            </span>
                          )}
                          {(c.totalStudents ?? 0) > 0 && (
                            <span>
                              · {c.totalStudents}{" "}
                              {isAr ? "طالب" : "students"}
                            </span>
                          )}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      ) : null}
    </div>
  )
}
