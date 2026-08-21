"use client"

import { CheckCircle2, Sparkles } from "lucide-react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { getCoursesBrowseHref } from "@/lib/tenant-theme"

const pillars = [
  {
    title: "Real Lab Thinking",
    description:
      "Train your mind like a real embryologist through step-by-step clinical reasoning, not just memorization.",
  },
  {
    title: "AI-Powered Case Training",
    description:
      "Experience rare and complex IVF scenarios that are difficult to capture in real labs.",
  },
  {
    title: "Hands-On Mindset",
    description:
      "We don't just teach procedures - we build precision, confidence, and decision-making skills.",
  },
]

const gains = [
  {
    title: "Clinical Decision-Making Skills",
    description: "Handle real IVF situations with confidence and accuracy",
  },
  {
    title: "Deep Understanding of IVF Lab Workflow",
    description: "From semen prep to embryo transfer",
  },
  {
    title: "Strong Career Foundation",
    description: "Be ready for real lab opportunities, not just exams",
  },
]

const audience = [
  "Biotechnology & science graduates",
  "Lab specialists entering IVF",
  "Doctors starting reproductive medicine",
  "Anyone serious about becoming an embryologist",
]

const trustPoints = [
  "Real IVF-based training, not just theory",
  "Designed by experienced embryology professionals",
  "Focused on real-world skills and confidence",
  "AI-supported advanced learning experience",
]

export default function WhyEmbryoBloomSection() {
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent || {}
  const coursesBrowseHref = getCoursesBrowseHref(themeCtx?.config?.pageConfig)

  return (
    <section className="bg-[var(--color-body-bg)] py-16 sm:py-20">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="rounded-3xl border border-[var(--color-body-text)]/10 bg-white/80 p-6 shadow-sm sm:p-8 lg:p-10">
            <div className="mb-8 text-center">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-medex-red/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-medex-red">
                <Sparkles className="h-3.5 w-3.5" />
                {sc.why_embryobloom_badge_en || "Why EmbryoBloom"}
              </p>
              <h2 className="text-2xl font-bold text-[var(--color-body-text)] sm:text-3xl lg:text-4xl">
                {sc.why_embryobloom_title_en || "Why EmbryoBloom Academy?"}
              </h2>
              <p className="mx-auto mt-3 max-w-3xl text-sm text-[var(--color-body-text)]/70 sm:text-base">
                {sc.why_embryobloom_subtitle_en || "Not just courses - a complete transformation into a confident IVF professional."}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {pillars.map((item) => (
                <article
                  key={item.title}
                  className="group rounded-2xl border border-[var(--color-body-text)]/10 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:border-[var(--color-body-text)]/20"
                >
                  <h3 className="mb-2 text-lg font-bold text-[var(--color-body-text)] inline-flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-medex-red transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-0.5" />
                    {item.title}
                  </h3>
                  <p className="text-sm leading-6 text-[var(--color-body-text)]/70">{item.description}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-[var(--color-body-text)]/10 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="mb-5 text-xl font-bold text-[var(--color-body-text)] sm:text-2xl">{sc.why_embryobloom_gains_title_en || "What You Will Gain"}</h3>
              <div className="space-y-4">
                {gains.map((item) => (
                  <div key={item.title} className="rounded-2xl border border-[var(--color-body-text)]/10 p-4">
                    <p className="text-base font-semibold text-[var(--color-body-text)]">{item.title}</p>
                    <p className="mt-1 text-sm text-[var(--color-body-text)]/70">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--color-body-text)]/10 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="mb-5 text-xl font-bold text-[var(--color-body-text)] sm:text-2xl">{sc.why_embryobloom_audience_title_en || "Who Is This Program For?"}</h3>
              <ul className="space-y-3">
                {audience.map((item) => (
                  <li key={item} className="group flex items-start gap-2.5 rounded-xl border border-[var(--color-body-text)]/10 p-3 text-sm text-[var(--color-body-text)]/80 transition-colors duration-300 hover:border-[var(--color-body-text)]/20">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-medex-red transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-3xl border border-[var(--color-body-text)]/10 bg-white p-6 shadow-sm sm:p-8">
            <h3 className="mb-5 text-xl font-bold text-[var(--color-body-text)] sm:text-2xl">{sc.why_embryobloom_trust_title_en || "Why Students Choose Us"}</h3>
            <ul className="grid gap-3 sm:grid-cols-2">
              {trustPoints.map((item) => (
                <li key={item} className="group flex items-start gap-2.5 rounded-xl border border-[var(--color-body-text)]/10 p-3 text-sm text-[var(--color-body-text)]/80 transition-colors duration-300 hover:border-[var(--color-body-text)]/20">
                  <span className="text-base leading-none text-amber-500">⭐</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl bg-medex-dark px-6 py-8 text-center text-white shadow-lg sm:px-10">
            <h3 className="text-2xl font-bold sm:text-3xl">{sc.why_embryobloom_cta_title_en || "Start Your Journey Into IVF Today"}</h3>
            <a
              href={coursesBrowseHref}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-medex-red px-8 py-3 text-base font-semibold text-white transition hover:bg-medex-red-dark"
            >
              {sc.why_embryobloom_cta_button_en || "Enroll Now"}
            </a>
            <p className="mt-3 text-sm text-white/75">
              {sc.why_embryobloom_cta_note_en || "Limited seats to ensure quality training experience"}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
