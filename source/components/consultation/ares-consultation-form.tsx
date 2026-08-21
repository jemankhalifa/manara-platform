"use client"

import { useEffect, useState, type FormEvent } from "react"
import { motion } from "framer-motion"
import { CalendarCheck, Loader2, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"

type FormState = {
  name: string
  email: string
  phone: string
  company: string
  jobTitle: string
  interest: string
  contactPref: string
  message: string
}

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  phone: "",
  company: "",
  jobTitle: "",
  interest: "",
  contactPref: "",
  message: "",
}

const PROGRAM_INTEREST_OPTIONS = {
  ar: [
    { value: "discovery", label: "01 — جلسة التعارف (مجاناً)" },
    { value: "expert", label: "02 — استشارة الخبراء (99 USD)" },
    { value: "strategic", label: "03 — الاستشارة الاستراتيجية (299 USD)" },
    { value: "executive", label: "04 — الشراكة التنفيذية (من 1200 USD/شهر)" },
    { value: "other", label: "أخرى / غير محدد" },
  ],
  en: [
    { value: "discovery", label: "01 — Discovery Session (Complimentary)" },
    { value: "expert", label: "02 — Expert Consultation (99 USD)" },
    { value: "strategic", label: "03 — Strategic Advisory (299 USD)" },
    { value: "executive", label: "04 — Executive Partnership (from 1200 USD/mo)" },
    { value: "other", label: "Other / not sure yet" },
  ],
} as const

const CONTACT_PREF_OPTIONS = {
  ar: [
    { value: "email", label: "البريد الإلكتروني" },
    { value: "phone", label: "الهاتف" },
    { value: "whatsapp", label: "واتساب" },
  ],
  en: [
    { value: "email", label: "Email" },
    { value: "phone", label: "Phone" },
    { value: "whatsapp", label: "WhatsApp" },
  ],
} as const

type Props = {
  locale: "ar" | "en"
  dir: "rtl" | "ltr"
  initialInterest?: string
  selectedProgramLabel?: string
}

export function AresConsultationForm({
  locale,
  dir,
  initialInterest = "",
  selectedProgramLabel,
}: Props) {
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM, interest: initialInterest })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const updateField = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.message.trim()) {
      showToast(
        isAr ? "يرجى تعبئة جميع الحقول المطلوبة" : "Please complete all required fields",
        "error"
      )
      return
    }
    if (form.message.trim().length < 10) {
      showToast(
        isAr ? "يرجى كتابة رسالة أوضح (10 أحرف على الأقل)" : "Please provide more detail (at least 10 characters)",
        "error"
      )
      return
    }

    setSubmitting(true)
    try {
      const res = await api.submitConsultationLead({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        company: form.company.trim() || undefined,
        jobTitle: form.jobTitle.trim() || undefined,
        interest: form.interest || undefined,
        contactPref: form.contactPref || undefined,
        message: form.message.trim(),
        source: "free_consultation_page",
      })
      if (!res?.success) {
        showToast(isAr ? "تعذر إرسال الطلب" : "Failed to submit request", "error")
        return
      }
      setSubmitted(true)
      setForm(EMPTY_FORM)
      showToast(
        isAr ? "تم استلام طلبك بنجاح" : "Your consultation request was received",
        "success"
      )
    } catch {
      showToast(isAr ? "تعذر إرسال الطلب" : "Failed to submit request", "error")
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (initialInterest) {
      setForm((prev) => ({ ...prev, interest: initialInterest }))
    }
  }, [initialInterest])

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border bg-card p-10 text-center shadow-sm"
        dir={dir}
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-50">
          <CalendarCheck className="h-7 w-7 text-green-600" />
        </div>
        <h2 className="text-xl font-bold text-foreground">
          {isAr ? "شكراً لك!" : "Thank you!"}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {isAr
            ? "استلمنا طلب الاستشارة المجانية. سيتواصل معك فريق Ares قريباً."
            : "We received your free consultation request. The Ares team will contact you shortly."}
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-6 rounded-xl"
          onClick={() => setSubmitted(false)}
        >
          {isAr ? "إرسال طلب آخر" : "Submit another request"}
        </Button>
      </motion.div>
    )
  }

  const interestOptions = PROGRAM_INTEREST_OPTIONS[locale]
  const contactOptions = CONTACT_PREF_OPTIONS[locale]

  return (
    <motion.form
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
      dir={dir}
    >
      {selectedProgramLabel ? (
        <p className="mb-5 rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-4 py-3 text-sm text-muted-foreground">
          <span className="font-semibold text-[var(--color-primary)]">
            {isAr ? "البرنامج المختار: " : "Selected program: "}
          </span>
          {selectedProgramLabel}
        </p>
      ) : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {isAr ? "الاسم الكامل *" : "Full name *"}
          </label>
          <Input
            required
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {isAr ? "البريد الإلكتروني *" : "Email *"}
          </label>
          <Input
            required
            type="email"
            dir="ltr"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {isAr ? "رقم الهاتف *" : "Phone *"}
          </label>
          <Input
            required
            dir="ltr"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {isAr ? "الشركة / المؤسسة" : "Company / organization"}
          </label>
          <Input
            value={form.company}
            onChange={(e) => updateField("company", e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {isAr ? "المسمى الوظيفي" : "Job title"}
          </label>
          <Input
            value={form.jobTitle}
            onChange={(e) => updateField("jobTitle", e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {isAr ? "برنامج الاستشارة" : "Consultation program"}
          </label>
          <select
            value={form.interest}
            onChange={(e) => updateField("interest", e.target.value)}
            className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">{isAr ? "اختر..." : "Select..."}</option>
            {interestOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {isAr ? "طريقة التواصل المفضلة" : "Preferred contact method"}
          </label>
          <select
            value={form.contactPref}
            onChange={(e) => updateField("contactPref", e.target.value)}
            className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">{isAr ? "اختر..." : "Select..."}</option>
            {contactOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {isAr ? "تفاصيل الطلب *" : "Request details *"}
          </label>
          <Textarea
            required
            rows={5}
            value={form.message}
            onChange={(e) => updateField("message", e.target.value)}
            placeholder={
              isAr
                ? "صف احتياجك، أهدافك، والجدول الزمني المتوقع..."
                : "Describe your needs, goals, and expected timeline..."
            }
            className="rounded-xl resize-none"
          />
        </div>
      </div>
      <Button
        type="submit"
        disabled={submitting}
        className="mt-6 h-12 w-full rounded-xl gap-2 font-semibold sm:w-auto sm:px-10"
        style={{ background: "var(--color-primary)" }}
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        {isAr ? "إرسال طلب الاستشارة" : "Submit consultation request"}
      </Button>
    </motion.form>
  )
}
