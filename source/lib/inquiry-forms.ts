export type InquiryFormFieldType =
  | "text"
  | "email"
  | "phone"
  | "textarea"
  | "select"
  | "number"

export type InquiryFormSelectOption = {
  value: string
  label: string
  labelAr?: string
}

export type InquiryFormField = {
  id: string
  type: InquiryFormFieldType
  label: string
  labelAr?: string
  placeholder?: string
  placeholderAr?: string
  required?: boolean
  options?: InquiryFormSelectOption[]
}

export type InquiryFormDefinition = {
  id: string
  title: string
  titleAr?: string
  description?: string
  descriptionAr?: string
  enabled?: boolean
  sortOrder?: number
  fields: InquiryFormField[]
}

const FIELD_TYPES = new Set<InquiryFormFieldType>([
  "text",
  "email",
  "phone",
  "textarea",
  "select",
  "number",
])

function parseField(raw: unknown): InquiryFormField | null {
  if (!raw || typeof raw !== "object") return null
  const o = raw as Record<string, unknown>
  const type = String(o.type ?? "") as InquiryFormFieldType
  if (!FIELD_TYPES.has(type)) return null
  const id = String(o.id ?? "").trim()
  const label = String(o.label ?? "").trim()
  if (!id || !label) return null
  const options = Array.isArray(o.options)
    ? o.options
        .map((opt) => {
          if (!opt || typeof opt !== "object") return null
          const oo = opt as Record<string, unknown>
          const value = String(oo.value ?? "").trim()
          const optLabel = String(oo.label ?? "").trim()
          if (!value || !optLabel) return null
          return {
            value,
            label: optLabel,
            ...(String(oo.labelAr ?? "").trim()
              ? { labelAr: String(oo.labelAr ?? "").trim() }
              : {}),
          } satisfies InquiryFormSelectOption
        })
        .filter((x): x is InquiryFormSelectOption => x !== null)
    : undefined
  return {
    id,
    type,
    label,
    labelAr: String(o.labelAr ?? "").trim() || undefined,
    placeholder: String(o.placeholder ?? "").trim() || undefined,
    placeholderAr: String(o.placeholderAr ?? "").trim() || undefined,
    required: o.required === true,
    options: type === "select" ? options : undefined,
  }
}

function parseForm(raw: unknown): InquiryFormDefinition | null {
  if (!raw || typeof raw !== "object") return null
  const o = raw as Record<string, unknown>
  const id = String(o.id ?? "").trim()
  const title = String(o.title ?? "").trim()
  if (!id || !title) return null
  const fields = Array.isArray(o.fields)
    ? o.fields.map(parseField).filter((f): f is InquiryFormField => f !== null)
    : []
  return {
    id,
    title,
    titleAr: String(o.titleAr ?? "").trim() || undefined,
    description: String(o.description ?? "").trim() || undefined,
    descriptionAr: String(o.descriptionAr ?? "").trim() || undefined,
    enabled: o.enabled !== false,
    sortOrder: Number.isFinite(Number(o.sortOrder)) ? Number(o.sortOrder) : 0,
    fields,
  }
}

export function parseInquiryFormsJson(raw: unknown): InquiryFormDefinition[] {
  if (!raw) return []
  let parsed: unknown = raw
  if (typeof raw === "string") {
    const t = raw.trim()
    if (!t) return []
    try {
      parsed = JSON.parse(t)
    } catch {
      return []
    }
  }
  if (!Array.isArray(parsed)) return []
  return parsed
    .map(parseForm)
    .filter((f): f is InquiryFormDefinition => f !== null)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
}

export function serializeInquiryForms(forms: InquiryFormDefinition[]): string {
  return JSON.stringify(forms)
}

export function getPublicInquiryForms(forms: InquiryFormDefinition[]): InquiryFormDefinition[] {
  return forms.filter((f) => f.enabled !== false && f.fields.length > 0)
}

export function displayInquiryLabel(
  en: string | undefined,
  ar: string | undefined,
  locale: "ar" | "en",
  fallback = ""
): string {
  if (locale === "ar") return (ar || en || fallback).trim()
  return (en || ar || fallback).trim()
}

export function validateInquiryPayload(
  form: InquiryFormDefinition,
  payload: Record<string, unknown>
): { ok: true; data: Record<string, string> } | { ok: false; errors: Record<string, string> } {
  const data: Record<string, string> = {}
  const errors: Record<string, string> = {}

  for (const field of form.fields) {
    const raw = payload[field.id]
    const value = raw == null ? "" : String(raw).trim()

    if (field.required && !value) {
      errors[field.id] = "Required"
      continue
    }
    if (!value) {
      data[field.id] = ""
      continue
    }

    if (field.type === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errors[field.id] = "Invalid email"
        continue
      }
    }

    if (field.type === "select") {
      const allowed = new Set((field.options ?? []).map((o) => o.value))
      if (!allowed.has(value)) {
        errors[field.id] = "Invalid option"
        continue
      }
    }

    if (field.type === "number" && Number.isNaN(Number(value))) {
      errors[field.id] = "Invalid number"
      continue
    }

    data[field.id] = value
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, data }
}

export function extractInquirySummary(payload: Record<string, string>): {
  name?: string
  email?: string
  phone?: string
} {
  const lowerKeys = Object.fromEntries(
    Object.entries(payload).map(([k, v]) => [k.toLowerCase(), v])
  )
  const findByType = (form: InquiryFormDefinition | undefined, type: InquiryFormFieldType) => {
    const field = form?.fields.find((f) => f.type === type)
    return field ? payload[field.id] : undefined
  }
  return {
    name: lowerKeys.name || lowerKeys.fullname || lowerKeys.full_name,
    email: lowerKeys.email,
    phone: lowerKeys.phone || lowerKeys.mobile || lowerKeys.whatsapp,
  }
}

export function newInquiryFormId(): string {
  return `form_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function newInquiryFieldId(): string {
  return `field_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}
