export const TMCEDU_WORKSHOP_DRAFT_KEY = "tmcedu_workshop_draft_v1"
export const TMCEDU_WORKSHOP_CONFIRM_KEY = "tmcedu_workshop_confirm_v1"

export type WorkshopStudentDraft = {
  name: string
  age: number
  email: string
  phone: string
}

export type WorkshopConfirmedBooking = {
  name: string
  age: number
  email: string
  phone: string
  timezone: string
  slotId: string
  startsAt: string
  endsAt: string
  meetingUrl?: string | null
}

export type FreeWorkshopSlot = {
  id: string
  startsAt: string
  endsAt: string
  capacity: number
  bookedCount: number
  meetingUrl?: string | null
  spotsLeft: number
}

export const TMCEDU_WORKSHOP_AGES = Array.from({ length: 13 }, (_, i) => i + 6)

export function ageLabel(age: number, isAr: boolean): string {
  return isAr ? `${age} سنة` : `${age} years`
}

export function saveWorkshopDraft(draft: WorkshopStudentDraft): void {
  if (typeof window === "undefined") return
  sessionStorage.setItem(TMCEDU_WORKSHOP_DRAFT_KEY, JSON.stringify(draft))
}

export function readWorkshopDraft(): WorkshopStudentDraft | null {
  if (typeof window === "undefined") return null
  try {
    const raw = sessionStorage.getItem(TMCEDU_WORKSHOP_DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as WorkshopStudentDraft
    if (!parsed?.name || !parsed?.email || !parsed?.phone || !parsed?.age) return null
    return parsed
  } catch {
    return null
  }
}

export function clearWorkshopDraft(): void {
  if (typeof window === "undefined") return
  sessionStorage.removeItem(TMCEDU_WORKSHOP_DRAFT_KEY)
}

export function saveWorkshopConfirmation(booking: WorkshopConfirmedBooking): void {
  if (typeof window === "undefined") return
  sessionStorage.setItem(TMCEDU_WORKSHOP_CONFIRM_KEY, JSON.stringify(booking))
  sessionStorage.removeItem(TMCEDU_WORKSHOP_DRAFT_KEY)
}

export function readWorkshopConfirmation(): WorkshopConfirmedBooking | null {
  if (typeof window === "undefined") return null
  try {
    const raw = sessionStorage.getItem(TMCEDU_WORKSHOP_CONFIRM_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as WorkshopConfirmedBooking
    if (!parsed?.startsAt || !parsed?.name) return null
    return parsed
  } catch {
    return null
  }
}

export function clearWorkshopConfirmation(): void {
  if (typeof window === "undefined") return
  sessionStorage.removeItem(TMCEDU_WORKSHOP_CONFIRM_KEY)
}

export function formatWorkshopDateTime(
  iso: string,
  locale: "ar" | "en",
  timezone?: string
): string {
  const date = new Date(iso)
  const loc = locale === "ar" ? "ar-EG" : "en-US"
  const opts: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    ...(timezone ? { timeZone: timezone } : {}),
  }
  return new Intl.DateTimeFormat(loc, opts).format(date)
}

export type DayGroup = {
  dayKey: string
  date: Date
  slots: FreeWorkshopSlot[]
}

export function groupSlotsByDay(slots: FreeWorkshopSlot[]): DayGroup[] {
  const map = new Map<string, DayGroup>()
  for (const slot of slots) {
    const date = new Date(slot.startsAt)
    const dayKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    const existing = map.get(dayKey)
    if (existing) {
      existing.slots.push(slot)
    } else {
      map.set(dayKey, { dayKey, date, slots: [slot] })
    }
  }
  return Array.from(map.values()).sort((a, b) => a.date.getTime() - b.date.getTime())
}

export function dayCardParts(date: Date, locale: "ar" | "en") {
  const loc = locale === "ar" ? "ar-EG" : "en-US"
  return {
    weekday: new Intl.DateTimeFormat(loc, { weekday: "long" }).format(date),
    day: new Intl.DateTimeFormat(loc, { day: "numeric" }).format(date),
    month: new Intl.DateTimeFormat(loc, { month: "long" }).format(date),
  }
}

export function formatSlotTime(iso: string, locale: "ar" | "en", timezone?: string): string {
  const date = new Date(iso)
  const loc = locale === "ar" ? "ar-EG" : "en-US"
  return new Intl.DateTimeFormat(loc, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    ...(timezone ? { timeZone: timezone } : {}),
  }).format(date)
}
