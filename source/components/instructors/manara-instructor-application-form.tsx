"use client"

import { useState, type FormEvent } from "react"
import { motion } from "framer-motion"
import { GraduationCap, Loader2, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { MANARA_INSTRUCTOR_APPLICATION_FORM } from "@/lib/is-manara-institute-tenant"

type FormState = {
  name: string
  email: string
  phone: string
  specialization: string
  experienceYears: string
  portfolioUrl: string
  message: string
}

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  phone: "",
  specialization: "",
  experienceYears: "",
  portfolioUrl: "",
  message: "",
}

type Props = {
  locale: "ar" | "en"
  dir: "rtl" | "ltr"
}

export function ManaraInstructorApplicationForm({ locale, dir }: Props) {
  const copy = MANARA_INSTRUCTOR_APPLICATION_FORM[locale]
  const { showToast } = useStore()
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const updateField = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.specialization.trim() ||
      !form.message.trim()
    ) {
      showToast(copy.required, "error")
      return
    }

    setSubmitting(true)
    try {
      const res = await api.submitInstructorApplication({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        specialization: form.specialization.trim(),
        experienceYears: form.experienceYears.trim() || undefined,
        portfolioUrl: form.portfolioUrl.trim() || undefined,
        message: form.message.trim(),
        source: "manara_instructors_page",
      })
      if (!res?.success) {
        showToast(copy.error, "error")
        return
      }
      setSubmitted(true)
      setForm(EMPTY_FORM)
      showToast(copy.success, "success")
    } catch {
      showToast(copy.error, "error")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mt-16 border-t border-[#E2E8F0] pt-16" dir={dir}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5 }}
        className="mx-auto max-w-3xl"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-8 text-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white px-4 py-2 text-sm font-semibold text-primary"
          >
            <GraduationCap className="h-4 w-4" />
            {copy.badge}
          </motion.div>
          <h2 className="mb-3 text-2xl font-extrabold text-[#1d2856] sm:text-3xl">{copy.title}</h2>
          <p className="mx-auto max-w-xl text-[#64748B]">{copy.subtitle}</p>
        </motion.div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-5"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="grid gap-5 sm:grid-cols-2"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-[#334155]">{copy.name}</label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder={copy.name}
                  dir={dir}
                  className="h-12"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-[#334155]">{copy.email}</label>
                <Input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder={copy.email}
                  dir="ltr"
                  className="h-12"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.05 }}
              className="grid gap-5 sm:grid-cols-2"
            >
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                <label className="mb-2 block text-sm font-medium text-[#334155]">{copy.phone}</label>
                <Input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder={copy.phone}
                  dir="ltr"
                  className="h-12"
                />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.05 }}
              >
                <label className="mb-2 block text-sm font-medium text-[#334155]">
                  {copy.experience}
                </label>
                <Input
                  value={form.experienceYears}
                  onChange={(e) => updateField("experienceYears", e.target.value)}
                  placeholder={copy.experiencePlaceholder}
                  dir={dir}
                  className="h-12"
                />
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <label className="mb-2 block text-sm font-medium text-[#334155]">
                {copy.specialization}
              </label>
              <Input
                required
                value={form.specialization}
                onChange={(e) => updateField("specialization", e.target.value)}
                placeholder={copy.specializationPlaceholder}
                dir={dir}
                className="h-12"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.12 }}
            >
              <label className="mb-2 block text-sm font-medium text-[#334155]">{copy.portfolio}</label>
              <Input
                type="url"
                value={form.portfolioUrl}
                onChange={(e) => updateField("portfolioUrl", e.target.value)}
                placeholder="https://"
                dir="ltr"
                className="h-12"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.14 }}
            >
              <label className="mb-2 block text-sm font-medium text-[#334155]">{copy.message}</label>
              <Textarea
                required
                value={form.message}
                onChange={(e) => updateField("message", e.target.value)}
                placeholder={copy.messagePlaceholder}
                dir={dir}
                rows={5}
                className="resize-none"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.16 }}
            >
              <Button type="submit" size="lg" disabled={submitting} className="w-full gap-2 sm:w-auto">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {copy.sending}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {copy.submit}
                  </>
                )}
              </Button>
            </motion.div>

            {submitted && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
              >
                {copy.success}
              </motion.div>
            )}
          </motion.div>
        </form>
      </motion.div>
    </section>
  )
}
