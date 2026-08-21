"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi } from "@/hooks/use-api"
import api from "@/lib/api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  newInquiryFieldId,
  newInquiryFormId,
  type InquiryFormDefinition,
  type InquiryFormField,
  type InquiryFormFieldType,
} from "@/lib/inquiry-forms"

const FIELD_TYPES: InquiryFormFieldType[] = [
  "text",
  "email",
  "phone",
  "textarea",
  "select",
  "number",
]

const fadeUp = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } }

function emptyForm(): InquiryFormDefinition {
  return {
    id: newInquiryFormId(),
    title: "",
    titleAr: "",
    description: "",
    descriptionAr: "",
    enabled: true,
    sortOrder: 0,
    fields: [
      {
        id: newInquiryFieldId(),
        type: "text",
        label: "Name",
        labelAr: "الاسم",
        required: true,
      },
      {
        id: newInquiryFieldId(),
        type: "email",
        label: "Email",
        labelAr: "البريد الإلكتروني",
        required: true,
      },
      {
        id: newInquiryFieldId(),
        type: "textarea",
        label: "Message",
        labelAr: "الرسالة",
        required: true,
      },
    ],
  }
}

export default function AdminInquiryFormsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const enabled = themeCtx?.isFeatureEnabled("contact_inquiry_forms") === true

  const { data: forms, loading, refetch } = useApi<InquiryFormDefinition[]>(() =>
    api.getAdminInquiryForms()
  )

  const [items, setItems] = useState<InquiryFormDefinition[]>([])
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (!enabled && themeCtx) router.replace("/admin")
  }, [enabled, themeCtx, router])

  useEffect(() => {
    if (loading || hydrated) return
    setItems(Array.isArray(forms) ? forms : [])
    setExpandedId(Array.isArray(forms) && forms[0] ? forms[0].id : null)
    setHydrated(true)
  }, [loading, forms, hydrated])

  const updateForm = (id: string, patch: Partial<InquiryFormDefinition>) => {
    setItems((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
    setSaved(false)
  }

  const updateField = (formId: string, fieldId: string, patch: Partial<InquiryFormField>) => {
    setItems((prev) =>
      prev.map((f) =>
        f.id !== formId
          ? f
          : {
              ...f,
              fields: f.fields.map((field) =>
                field.id === fieldId ? { ...field, ...patch } : field
              ),
            }
      )
    )
    setSaved(false)
  }

  const addForm = () => {
    const form = emptyForm()
    setItems((prev) => [...prev, { ...form, sortOrder: prev.length }])
    setExpandedId(form.id)
    setSaved(false)
  }

  const removeForm = (id: string) => {
    setItems((prev) => prev.filter((f) => f.id !== id))
    setSaved(false)
  }

  const addField = (formId: string) => {
    setItems((prev) =>
      prev.map((f) =>
        f.id !== formId
          ? f
          : {
              ...f,
              fields: [
                ...f.fields,
                {
                  id: newInquiryFieldId(),
                  type: "text" as const,
                  label: "",
                  labelAr: "",
                  required: false,
                },
              ],
            }
      )
    )
    setSaved(false)
  }

  const removeField = (formId: string, fieldId: string) => {
    setItems((prev) =>
      prev.map((f) =>
        f.id !== formId ? f : { ...f, fields: f.fields.filter((field) => field.id !== fieldId) }
      )
    )
    setSaved(false)
  }

  const moveField = (formId: string, fieldId: string, dir: "up" | "down") => {
    setItems((prev) =>
      prev.map((f) => {
        if (f.id !== formId) return f
        const idx = f.fields.findIndex((field) => field.id === fieldId)
        if (idx < 0) return f
        const next = [...f.fields]
        const swap = dir === "up" ? idx - 1 : idx + 1
        if (swap < 0 || swap >= next.length) return f
        ;[next[idx], next[swap]] = [next[swap], next[idx]]
        return { ...f, fields: next }
      })
    )
    setSaved(false)
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const payload = items.map((f, i) => ({ ...f, sortOrder: i }))
      const res = await api.updateAdminInquiryForms(payload)
      if (!res.success) {
        setError(isAr ? "فشل الحفظ" : "Save failed")
        return
      }
      setSaved(true)
      await refetch()
      themeCtx?.refresh?.()
    } catch {
      setError(isAr ? "فشل الحفظ" : "Save failed")
    } finally {
      setSaving(false)
    }
  }

  if (!enabled && !themeCtx) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
      </div>
    )
  }
  if (!enabled) return null

  return (
    <motion.div initial="initial" animate="animate" className="max-w-5xl mx-auto space-y-6 p-1">
      <motion.div variants={fadeUp}>
        <p className="text-xs font-medium text-[#64748B] mb-1">
          <Link href="/admin/settings" className="hover:text-primary">
            {isAr ? "الإعدادات" : "Settings"}
          </Link>
          {" / "}
          {isAr ? "نماذج الاستفسار" : "Inquiry forms"}
        </p>
        <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
          <ClipboardList className="h-7 w-7 text-primary" />
          {isAr ? "منشئ نماذج الاستفسار" : "Inquiry form builder"}
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr
            ? "أنشئ نماذج متعددة تظهر في صفحة التواصل. يمكنك إدارة الاستفسارات من صندوق الوارد."
            : "Create multiple forms for the contact page. Manage submissions from the inbox."}
        </p>
      </motion.div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="outline" onClick={addForm} className="gap-2 rounded-xl">
          <Plus className="h-4 w-4" />
          {isAr ? "إضافة نموذج" : "Add form"}
        </Button>
        <Button type="button" variant="ghost" asChild>
          <Link href="/admin/inquiry-submissions">{isAr ? "صندوق الاستفسارات" : "Inquiry inbox"}</Link>
        </Button>
        <Button type="button" variant="ghost" asChild>
          <Link href="/contact" target="_blank">
            {isAr ? "معاينة صفحة التواصل" : "Preview contact page"}
          </Link>
        </Button>
      </div>

      {loading && !hydrated ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
        </div>
      ) : (
        <div className="space-y-4">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-[#64748B]">
              {isAr ? "لا توجد نماذج بعد. اضغط «إضافة نموذج»." : "No forms yet. Click Add form."}
            </div>
          ) : null}

          {items.map((form, formIdx) => {
            const open = expandedId === form.id
            return (
              <motion.div
                key={form.id}
                variants={fadeUp}
                className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  className="w-full flex items-center justify-between gap-3 p-5 text-start hover:bg-[#F8FAFC]/80"
                  onClick={() => setExpandedId(open ? null : form.id)}
                >
                  <div>
                    <p className="font-semibold text-[#0F172A]">
                      {form.title || (isAr ? `نموذج ${formIdx + 1}` : `Form ${formIdx + 1}`)}
                    </p>
                    <p className="text-xs text-[#94A3B8]">
                      {form.fields.length} {isAr ? "حقول" : "fields"} ·{" "}
                      {form.enabled !== false ? (isAr ? "مفعّل" : "Enabled") : (isAr ? "معطّل" : "Disabled")}
                    </p>
                  </div>
                  <ChevronDown className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} />
                </button>

                {open ? (
                  <div className="border-t border-[#E2E8F0]/60 p-5 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium block mb-1">{isAr ? "العنوان (EN)" : "Title (EN)"}</label>
                        <Input value={form.title} onChange={(e) => updateForm(form.id, { title: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-sm font-medium block mb-1">{isAr ? "العنوان (AR)" : "Title (AR)"}</label>
                        <Input value={form.titleAr ?? ""} onChange={(e) => updateForm(form.id, { titleAr: e.target.value })} />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-sm font-medium block mb-1">{isAr ? "الوصف (EN)" : "Description (EN)"}</label>
                        <Input value={form.description ?? ""} onChange={(e) => updateForm(form.id, { description: e.target.value })} />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-sm font-medium block mb-1">{isAr ? "الوصف (AR)" : "Description (AR)"}</label>
                        <Input value={form.descriptionAr ?? ""} onChange={(e) => updateForm(form.id, { descriptionAr: e.target.value })} />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={form.enabled !== false}
                        onChange={(e) => updateForm(form.id, { enabled: e.target.checked })}
                      />
                      {isAr ? "عرض النموذج في صفحة التواصل" : "Show on contact page"}
                    </label>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold">{isAr ? "الحقول" : "Fields"}</h4>
                        <Button type="button" size="sm" variant="outline" onClick={() => addField(form.id)} className="gap-1">
                          <Plus className="h-3.5 w-3.5" />
                          {isAr ? "حقل" : "Field"}
                        </Button>
                      </div>

                      {form.fields.map((field, fieldIdx) => (
                        <div key={field.id} className="rounded-xl border bg-[#F8FAFC]/60 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#64748B]">
                              {isAr ? `حقل ${fieldIdx + 1}` : `Field ${fieldIdx + 1}`}
                            </span>
                            <div className="flex items-center gap-1">
                              <button type="button" className="p-1" onClick={() => moveField(form.id, field.id, "up")} aria-label="Move up">
                                <ChevronUp className="h-4 w-4" />
                              </button>
                              <button type="button" className="p-1" onClick={() => moveField(form.id, field.id, "down")} aria-label="Move down">
                                <ChevronDown className="h-4 w-4" />
                              </button>
                              <button type="button" className="p-1 text-red-600" onClick={() => removeField(form.id, field.id)}>
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="text-xs block mb-1">{isAr ? "النوع" : "Type"}</label>
                              <select
                                value={field.type}
                                onChange={(e) =>
                                  updateField(form.id, field.id, {
                                    type: e.target.value as InquiryFormFieldType,
                                  })
                                }
                                className="h-10 w-full rounded-md border px-2 text-sm"
                              >
                                {FIELD_TYPES.map((t) => (
                                  <option key={t} value={t}>
                                    {t}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="text-xs block mb-1">{isAr ? "التسمية EN" : "Label EN"}</label>
                              <Input value={field.label} onChange={(e) => updateField(form.id, field.id, { label: e.target.value })} />
                            </div>
                            <div>
                              <label className="text-xs block mb-1">{isAr ? "التسمية AR" : "Label AR"}</label>
                              <Input value={field.labelAr ?? ""} onChange={(e) => updateField(form.id, field.id, { labelAr: e.target.value })} />
                            </div>
                          </div>

                          <label className="flex items-center gap-2 text-xs">
                            <input
                              type="checkbox"
                              checked={field.required === true}
                              onChange={(e) => updateField(form.id, field.id, { required: e.target.checked })}
                            />
                            {isAr ? "مطلوب" : "Required"}
                          </label>

                          {field.type === "select" ? (
                            <div>
                              <label className="text-xs block mb-1">
                                {isAr ? "الخيارات (value|label EN|label AR لكل سطر)" : "Options (value|label EN|label AR per line)"}
                              </label>
                              <textarea
                                className="w-full min-h-[80px] rounded-md border p-2 text-sm font-mono"
                                value={(field.options ?? [])
                                  .map((o) => `${o.value}|${o.label}|${o.labelAr ?? ""}`)
                                  .join("\n")}
                                onChange={(e) => {
                                  const options = e.target.value
                                    .split("\n")
                                    .map((line) => line.trim())
                                    .filter(Boolean)
                                    .map((line) => {
                                      const [value, label, labelAr] = line.split("|")
                                      return {
                                        value: (value ?? "").trim(),
                                        label: (label ?? value ?? "").trim(),
                                        labelAr: (labelAr ?? "").trim() || undefined,
                                      }
                                    })
                                    .filter((o) => o.value && o.label)
                                  updateField(form.id, field.id, { options })
                                }}
                              />
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end">
                      <Button type="button" variant="outline" className="text-red-600 gap-2" onClick={() => removeForm(form.id)}>
                        <Trash2 className="h-4 w-4" />
                        {isAr ? "حذف النموذج" : "Delete form"}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            )
          })}
        </div>
      )}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {saved ? <p className="text-sm text-emerald-600">{isAr ? "تم الحفظ." : "Saved."}</p> : null}

      <div className="flex justify-end pt-2">
        <Button onClick={handleSave} disabled={saving} className="gap-2 rounded-xl">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isAr ? "حفظ النماذج" : "Save forms"}
        </Button>
      </div>
    </motion.div>
  )
}
