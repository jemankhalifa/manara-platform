"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { displayInquiryLabel, type InquiryFormDefinition } from "@/lib/inquiry-forms"
import { InquiryFormRenderer } from "@/components/contact/inquiry-form-renderer"

type InquiryFormsSectionProps = {
  forms: InquiryFormDefinition[]
  className?: string
}

export function InquiryFormsSection({ forms, className }: InquiryFormsSectionProps) {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const [activeId, setActiveId] = useState(forms[0]?.id ?? "")

  if (forms.length === 0) return null

  const activeForm = forms.find((f) => f.id === activeId) ?? forms[0]

  return (
    <section
      className={cn("mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8", className)}
      dir={dir}
    >
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold sm:text-3xl">
          {isAr ? "نماذج الاستفسار" : "Inquiry Forms"}
        </h2>
        <p className="mt-2 text-muted-foreground">
          {isAr
            ? "اختر النموذج المناسب وأرسل استفسارك — سنتواصل معك قريباً."
            : "Choose the right form and send your inquiry — we will get back to you soon."}
        </p>
      </div>

      {forms.length > 1 ? (
        <div className="mb-6 flex flex-wrap justify-center gap-2">
          {forms.map((form) => (
            <button
              key={form.id}
              type="button"
              onClick={() => setActiveId(form.id)}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                activeForm.id === form.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:border-primary/40"
              )}
            >
              {displayInquiryLabel(form.title, form.titleAr, isAr ? "ar" : "en")}
            </button>
          ))}
        </div>
      ) : null}

      <motion.div
        key={activeForm.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-2xl rounded-2xl border bg-card p-6 shadow-sm sm:p-8"
      >
        <InquiryFormRenderer form={activeForm} />
      </motion.div>
    </section>
  )
}
