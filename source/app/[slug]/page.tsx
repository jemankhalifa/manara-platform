"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { SafeHtmlContent } from "@/components/content/safe-html-content"
import ServicesInfographicSection from "@/components/home/services-infographic-section"
import { SuccessStoriesBlock } from "@/components/page-builder/blocks/success-stories-block"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { isServicesLandingPageSlug } from "@/lib/landing-pages"
import {
  getHomeSuccessStoriesBlock,
  isTmceduAboutSlug,
  isTmceduCertificationsSlug,
  isTmceduProgramsSlug,
  isTmceduStudentProjectsSlug,
  isTmceduTenant,
} from "@/lib/tmcedu"
import {
  isMathapexTenant,
  MATHAPEX_FURTHER_RESOURCES_ANCHOR,
  MATHAPEX_FURTHER_RESOURCES_SLUG,
  MATHAPEX_PLATFORM_FEATURES_ANCHOR,
  MATHAPEX_RESOURCES_SLUG,
} from "@/lib/mathapex"
import { TmceduAboutPageContent } from "@/components/home/tmcedu/tmcedu-about-page-content"
import { TmceduCertificationsPageContent } from "@/components/home/tmcedu/tmcedu-certifications-page-content"
import { TmceduServicesSection } from "@/components/home/tmcedu/tmcedu-services-section"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

type LandingPage = {
  id: string
  title: string
  titleAr?: string
  content?: string
  contentAr?: string
  slug?: string
  image?: string
  status?: string
}

function pageImage(src?: string) {
  return toSameOriginUploadSrc(resolveImageUrl(src || "", "")) || ""
}

export default function TenantLandingPage() {
  const params = useParams()
  const router = useRouter()
  const slug = String(params?.slug || "")
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const tenantHost =
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  const tmceduTenant = isTmceduTenant(
    tenantHost,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const mathapexTenant = isMathapexTenant(
    tenantHost,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const mathapexResourcesRedirect =
    mathapexTenant && slug === MATHAPEX_RESOURCES_SLUG
  const mathapexFurtherResourcesRedirect =
    mathapexTenant && slug === MATHAPEX_FURTHER_RESOURCES_SLUG

  useEffect(() => {
    if (mathapexResourcesRedirect) {
      router.replace(`/#${MATHAPEX_PLATFORM_FEATURES_ANCHOR}`)
      return
    }
    if (mathapexFurtherResourcesRedirect) {
      router.replace(`/#${MATHAPEX_FURTHER_RESOURCES_ANCHOR}`)
    }
  }, [mathapexResourcesRedirect, mathapexFurtherResourcesRedirect, router])

  if (mathapexResourcesRedirect || mathapexFurtherResourcesRedirect) {
    return null
  }
  const useSuccessStoriesLayout =
    tmceduTenant && isTmceduStudentProjectsSlug(slug)
  const useTmceduAboutLayout = tmceduTenant && isTmceduAboutSlug(slug)
  const useTmceduCertificationsLayout = tmceduTenant && isTmceduCertificationsSlug(slug)
  const useTmceduProgramsLayout = tmceduTenant && isTmceduProgramsSlug(slug)
  const tmceduBuiltInLayout =
    useTmceduAboutLayout || useTmceduCertificationsLayout || useTmceduProgramsLayout || useSuccessStoriesLayout
  const successStoriesBlock = useSuccessStoriesLayout
    ? getHomeSuccessStoriesBlock(themeCtx?.config?.pageBuilderConfig)
    : null

  const { data: page, loading } = useApi<LandingPage>(() => api.getPublicPageBySlug(slug), {
    deps: [slug],
    immediate: !tmceduBuiltInLayout,
  })

  const isServicesPage = isServicesLandingPageSlug(slug)
  const title = page ? (isAr ? page.titleAr || page.title : page.title) : ""
  const body = page ? (isAr ? page.contentAr || page.content || "" : page.content || page.contentAr || "") : ""
  const heroSrc = page?.image ? pageImage(page.image) : ""
  const themeLoading = useSuccessStoriesLayout && !(themeCtx?.ready ?? true)

  return (
    <div dir={dir} className="min-h-screen bg-[#F5F8FA] text-[#081827]">
      <Navbar />
      <main className="container mx-auto px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#102D44] hover:text-[#0EA5E9]"
        >
          <ArrowRight className="h-4 w-4" />
          {isAr ? "العودة للرئيسية" : "Back to home"}
        </Link>

        {loading || themeLoading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            {isAr ? "جاري تحميل الصفحة..." : "Loading page..."}
          </div>
        ) : useTmceduAboutLayout ? (
          <TmceduAboutPageContent />
        ) : useTmceduCertificationsLayout ? (
          <TmceduCertificationsPageContent />
        ) : useTmceduProgramsLayout ? (
          <div className="-mx-4 sm:-mx-6 lg:-mx-8">
            <TmceduServicesSection />
          </div>
        ) : !page && !tmceduBuiltInLayout ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
            <h1 className="text-xl font-bold">{isAr ? "الصفحة غير موجودة" : "Page not found"}</h1>
            <p className="mt-2 text-sm text-slate-500">
              {isAr ? "تأكد أن الصفحة منشورة وأن الرابط صحيح." : "Make sure the page is published and the URL is correct."}
            </p>
          </div>
        ) : isServicesPage ? (
          <ServicesInfographicSection />
        ) : useSuccessStoriesLayout && successStoriesBlock ? (
          <div className="-mx-4 sm:-mx-6 lg:-mx-8">
            {title ? (
              <div className="container mx-auto px-4 pb-2 sm:px-6 lg:px-8">
                <h1 className="text-3xl font-black text-[#081827] md:text-4xl">{title}</h1>
              </div>
            ) : null}
            <SuccessStoriesBlock block={successStoriesBlock} />
          </div>
        ) : useSuccessStoriesLayout && !successStoriesBlock ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
            <h1 className="text-xl font-bold">{title || (isAr ? "مشاريع الطلاب" : "Student Projects")}</h1>
            <p className="mt-2 text-sm text-slate-500">
              {isAr
                ? "أضف قصص النجاح من لوحة التحكم → الإعدادات → الصفحة الرئيسية — قصص النجاح."
                : "Add success stories in Admin → Settings → Home Page — Success Stories."}
            </p>
          </div>
        ) : (
          <article className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
            {heroSrc ? (
              <div className="relative h-[220px] md:h-[360px]">
                <Image src={heroSrc} alt={title} fill className="object-cover" sizes="100vw" unoptimized={heroSrc.startsWith("/uploads")} />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081827]/70 via-transparent to-transparent" />
                <div className="absolute bottom-0 p-6 text-white sm:p-8">
                  <h1 className="max-w-4xl text-3xl font-black leading-tight md:text-4xl">{title}</h1>
                </div>
              </div>
            ) : (
              <div className="border-b border-slate-100 px-6 py-8 sm:px-8">
                <h1 className="text-3xl font-black text-[#081827] md:text-4xl">{title}</h1>
              </div>
            )}
            <div className="px-6 py-8 sm:px-8">
              <SafeHtmlContent html={body} />
            </div>
          </article>
        )}
      </main>
      <Footer />
    </div>
  )
}
