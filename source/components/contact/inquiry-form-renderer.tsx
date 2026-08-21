"use client"

import { useMemo, useState, type FormEvent } from "react"
import { Loader2, Mail } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import {
  displayInquiryLabel,
  validateInquiryPayload,
  type InquiryFormDefinition,
} from "@/lib/inquiry-forms"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import api from "@/lib/api"

type InquiryFormRendererProps = {
  form: InquiryFormDefinition
  onSuccess?: () => void
}

export function InquiryFormRenderer({ form, onSuccess }: InquiryFormRendererProps) {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const title = displayInquiryLabel(form.title, form.titleAr, isAr ? "ar" : "en")
  const description = displayInquiryLabel(form.description, form.descriptionAr, isAr ? "ar" : "en")

  const fieldErrors = useMemo(() => errors, [errors])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const validated = validateInquiryPayload(form, values)
    if (!validated.ok) {
      setErrors(validated.errors)
      return
    }
    setErrors({})
    setSending(true)
    try {
      const res = await api.submitInquiryForm({ formId: form.id, payload: validated.data })
      if (res.success) {
        setSent(true)
        setValues({})
        onSuccess?.()
        setTimeout(() => setSent(false), 4000)
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" dir={dir}>
      <div>
        <h3 className="text-lg font-bold">{title}</h3>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>

      {form.fields.map((field) => {
        const label = displayInquiryLabel(field.label, field.labelAr, isAr ? "ar" : "en")
        const placeholder = displayInquiryLabel(
          field.placeholder,
          field.placeholderAr,
          isAr ? "ar" : "en"
        )
        const value = values[field.id] ?? ""
        const error = fieldErrors[field.id]

        if (field.type === "textarea") {
          return (
            <div key={field.id}>
              <label className="mb-2 block text-sm font-medium">
                {label}
                {field.required ? " *" : ""}
              </label>
              <Textarea
                value={value}
                onChange={(e) => setValues((p) => ({ ...p, [field.id]: e.target.value }))}
                placeholder={placeholder}
                rows={4}
                className="resize-none"
                dir={dir}
              />
              {error ? <p className="mt-1 text-xs text-red-600">{isAr ? "مطلوب" : "Required"}</p> : null}
            </div>
          )
        }

        if (field.type === "select") {
          return (
            <div key={field.id}>
              <label className="mb-2 block text-sm font-medium">
                {label}
                {field.required ? " *" : ""}
              </label>
              <select
                value={value}
                onChange={(e) => setValues((p) => ({ ...p, [field.id]: e.target.value }))}
                className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                dir={dir}
              >
                <option value="">{isAr ? "اختر..." : "Select..."}</option>
                {(field.options ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {displayInquiryLabel(opt.label, opt.labelAr, isAr ? "ar" : "en")}
                  </option>
                ))}
              </select>
              {error ? <p className="mt-1 text-xs text-red-600">{isAr ? "مطلوب" : "Required"}</p> : null}
            </div>
          )
        }

        return (
          <div key={field.id}>
            <label className="mb-2 block text-sm font-medium">
              {label}
              {field.required ? " *" : ""}
            </label>
            <Input
              type={field.type === "number" ? "number" : field.type === "email" ? "email" : "text"}
              value={value}
              onChange={(e) => setValues((p) => ({ ...p, [field.id]: e.target.value }))}
              placeholder={placeholder}
              className="h-11"
              dir={field.type === "email" || field.type === "phone" ? "ltr" : dir}
            />
            {error ? <p className="mt-1 text-xs text-red-600">{isAr ? "مطلوب" : "Required"}</p> : null}
          </div>
        )
      })}

      <Button type="submit" size="lg" disabled={sending} className="gap-2">
        {sending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isAr ? "جاري الإرسال..." : "Sending..."}
          </>
        ) : (
          <>
            <Mail className="h-4 w-4" />
            {isAr ? "إرسال الاستفسار" : "Submit inquiry"}
          </>
        )}
      </Button>

      {sent ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {isAr ? "تم إرسال استفسارك بنجاح." : "Your inquiry was submitted successfully."}
        </p>
      ) : null}
    </form>
  )
}
