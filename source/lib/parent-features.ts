import type { TenantFeatureKey } from "@/lib/tenant-theme"

/** Parent portal module keys — toggled by super admin per tenant. */
export type ParentFeatureKey =
  | "parent_dashboard"
  | "parent_progress"
  | "parent_attendance"
  | "parent_grades"
  | "parent_certificates"
  | "parent_payments"
  | "parent_upcoming_classes"
  | "parent_notifications"
  | "parent_whatsapp"
  | "parent_reports"
  | "parent_messages"

export const PARENT_FEATURE_KEYS: ParentFeatureKey[] = [
  "parent_dashboard",
  "parent_progress",
  "parent_attendance",
  "parent_grades",
  "parent_certificates",
  "parent_payments",
  "parent_upcoming_classes",
  "parent_notifications",
  "parent_whatsapp",
  "parent_reports",
  "parent_messages",
]

export const DEFAULT_PARENT_FEATURES: Record<ParentFeatureKey, boolean> = {
  parent_dashboard: true,
  parent_progress: true,
  parent_attendance: true,
  parent_grades: true,
  parent_certificates: true,
  parent_payments: true,
  parent_upcoming_classes: true,
  parent_notifications: true,
  parent_whatsapp: true,
  parent_reports: true,
  parent_messages: true,
}

export type ParentNavItem = {
  key: string
  labelEn: string
  labelAr: string
  path: string
  feature: ParentFeatureKey
}

export const PARENT_NAV_ITEMS: ParentNavItem[] = [
  { key: "dashboard", labelEn: "Dashboard", labelAr: "لوحة التحكم", path: "/parent-dashboard", feature: "parent_dashboard" },
  { key: "children", labelEn: "My Children", labelAr: "أبنائي", path: "/parent-dashboard/children", feature: "parent_dashboard" },
  { key: "progress", labelEn: "Progress", labelAr: "التقدم", path: "/parent-dashboard/progress", feature: "parent_progress" },
  { key: "grades", labelEn: "Grades", labelAr: "الدرجات", path: "/parent-dashboard/grades", feature: "parent_grades" },
  { key: "attendance", labelEn: "Attendance", labelAr: "الحضور", path: "/parent-dashboard/attendance", feature: "parent_attendance" },
  { key: "certificates", labelEn: "Certificates", labelAr: "الشهادات", path: "/parent-dashboard/certificates", feature: "parent_certificates" },
  { key: "payments", labelEn: "Payments", labelAr: "المدفوعات", path: "/parent-dashboard/payments", feature: "parent_payments" },
  { key: "classes", labelEn: "Upcoming Classes", labelAr: "الحصص القادمة", path: "/parent-dashboard/classes", feature: "parent_upcoming_classes" },
  { key: "reports", labelEn: "Reports", labelAr: "التقارير", path: "/parent-dashboard/reports", feature: "parent_reports" },
  { key: "messages", labelEn: "Messages", labelAr: "الرسائل", path: "/parent-dashboard/messages", feature: "parent_messages" },
  { key: "support", labelEn: "WhatsApp Support", labelAr: "دعم واتساب", path: "/parent-dashboard/support", feature: "parent_whatsapp" },
  { key: "settings", labelEn: "Settings", labelAr: "الإعدادات", path: "/parent-dashboard/settings", feature: "parent_dashboard" },
]

export function isParentFeatureEnabled(
  features: Partial<Record<TenantFeatureKey, boolean>> | undefined,
  key: ParentFeatureKey,
): boolean {
  const merged = { ...DEFAULT_PARENT_FEATURES, ...(features ?? {}) }
  if (merged.parent_dashboard === false) return false
  return merged[key] !== false
}

export function filterParentNav(
  features: Partial<Record<TenantFeatureKey, boolean>> | undefined,
): ParentNavItem[] {
  return PARENT_NAV_ITEMS.filter((item) => isParentFeatureEnabled(features, item.feature))
}

/** Map parent API routes to required feature keys. */
export const PARENT_ROUTE_FEATURES: Record<string, ParentFeatureKey> = {
  progress: "parent_progress",
  grades: "parent_grades",
  attendance: "parent_attendance",
  achievements: "parent_certificates",
  payments: "parent_payments",
  conversations: "parent_messages",
  "notification-settings": "parent_notifications",
  "classes/upcoming": "parent_upcoming_classes",
  "support/whatsapp": "parent_whatsapp",
  reports: "parent_reports",
}
