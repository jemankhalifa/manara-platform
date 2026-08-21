import type { TenantEnabledFeatures, TenantFeatureKey } from "./tenant-theme"
import { DEFAULT_TENANT_FEATURES } from "./tenant-theme"

export const UNLIMITED = -1

export interface PackageFeatureLimits {
  maxUsers: number
  maxCourses: number
  maxInstructors: number
  maxStudents: number
  maxStorageGB: number
  maxLiveSessions: number
  maxExams: number
  maxAssignments: number
  maxCertificates: number
  maxStoreProducts: number
  maxCommunityPosts: number
  maxMessagesPerMonth: number
}

export type PackageFeatureLimitKey = keyof PackageFeatureLimits

export interface SaasPackageRecord {
  id: string
  slug: string
  name: string
  nameEn: string | null
  description: string | null
  descriptionEn: string | null
  maxUsers: number
  features: TenantEnabledFeatures
  featureLimits: PackageFeatureLimits
  price: number
  currency: string
  billingPeriod: string
  isActive: boolean
  isPopular: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  _count?: { tenants: number }
}

export const DEFAULT_PACKAGE_LIMITS: PackageFeatureLimits = {
  maxUsers: 100,
  maxCourses: 10,
  maxInstructors: 5,
  maxStudents: 100,
  maxStorageGB: 5,
  maxLiveSessions: 10,
  maxExams: 20,
  maxAssignments: 50,
  maxCertificates: 100,
  maxStoreProducts: 20,
  maxCommunityPosts: 100,
  maxMessagesPerMonth: 1000,
}

export const FEATURE_META: {
  key: TenantFeatureKey
  limitKey: PackageFeatureLimitKey
  labelAr: string
  labelEn: string
}[] = [
  { key: "courses", limitKey: "maxCourses", labelAr: "الدورات", labelEn: "Courses" },
  { key: "store", limitKey: "maxStoreProducts", labelAr: "المتجر", labelEn: "Store" },
  { key: "community", limitKey: "maxCommunityPosts", labelAr: "المجتمع", labelEn: "Community" },
  { key: "instructors", limitKey: "maxInstructors", labelAr: "المدربون", labelEn: "Instructors" },
  { key: "exams", limitKey: "maxExams", labelAr: "الامتحانات", labelEn: "Exams" },
  { key: "certificates", limitKey: "maxCertificates", labelAr: "الشهادات", labelEn: "Certificates" },
  { key: "assignments", limitKey: "maxAssignments", labelAr: "الواجبات", labelEn: "Assignments" },
  { key: "live_sessions", limitKey: "maxLiveSessions", labelAr: "الجلسات المباشرة", labelEn: "Live Sessions" },
  { key: "messages", limitKey: "maxMessagesPerMonth", labelAr: "الرسائل", labelEn: "Messages" },
]

export const GLOBAL_LIMIT_META: {
  key: PackageFeatureLimitKey
  labelAr: string
  labelEn: string
}[] = [
  { key: "maxStudents", labelAr: "الحد الأقصى للطلاب", labelEn: "Max Students" },
  { key: "maxStorageGB", labelAr: "مساحة التخزين (GB)", labelEn: "Storage (GB)" },
]

export function formatLimit(value: number, locale: "ar" | "en" = "ar"): string {
  if (value === UNLIMITED) return locale === "ar" ? "غير محدود" : "Unlimited"
  return value.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")
}

export function parsePackageFeatures(raw: string | Record<string, boolean> | null | undefined): TenantEnabledFeatures {
  if (!raw) return { ...DEFAULT_TENANT_FEATURES }
  if (typeof raw === "object") return { ...DEFAULT_TENANT_FEATURES, ...raw }
  try {
    return { ...DEFAULT_TENANT_FEATURES, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_TENANT_FEATURES }
  }
}

export function parsePackageLimits(raw: string | PackageFeatureLimits | null | undefined): PackageFeatureLimits {
  if (!raw) return { ...DEFAULT_PACKAGE_LIMITS }
  if (typeof raw === "object") return { ...DEFAULT_PACKAGE_LIMITS, ...raw }
  try {
    return { ...DEFAULT_PACKAGE_LIMITS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_PACKAGE_LIMITS }
  }
}

export const DEFAULT_PACKAGES_PRESETS = [
  {
    slug: "basic",
    name: "أساسي",
    nameEn: "Basic",
    description: "باقة مناسبة للسناتر الصغيرة والبداية",
    descriptionEn: "Ideal for small centers getting started",
    maxUsers: 50,
    price: 499,
    sortOrder: 1,
    features: {
      courses: true,
      store: false,
      community: false,
      instructors: true,
      exams: true,
      certificates: true,
      assignments: true,
      live_sessions: false,
      messages: true,
    } satisfies TenantEnabledFeatures,
    featureLimits: {
      maxUsers: 50,
      maxCourses: 5,
      maxInstructors: 2,
      maxStudents: 50,
      maxStorageGB: 2,
      maxLiveSessions: 0,
      maxExams: 10,
      maxAssignments: 20,
      maxCertificates: 50,
      maxStoreProducts: 0,
      maxCommunityPosts: 0,
      maxMessagesPerMonth: 500,
    } satisfies PackageFeatureLimits,
  },
  {
    slug: "pro",
    name: "احترافي",
    nameEn: "Pro",
    description: "باقة متكاملة للسناتر المتوسطة",
    descriptionEn: "Full-featured plan for growing centers",
    maxUsers: 200,
    price: 1499,
    isPopular: true,
    sortOrder: 2,
    features: {
      courses: true,
      store: true,
      community: true,
      instructors: true,
      exams: true,
      certificates: true,
      assignments: true,
      live_sessions: true,
      messages: true,
    } satisfies TenantEnabledFeatures,
    featureLimits: {
      maxUsers: 200,
      maxCourses: 30,
      maxInstructors: 10,
      maxStudents: 200,
      maxStorageGB: 20,
      maxLiveSessions: 30,
      maxExams: 50,
      maxAssignments: 100,
      maxCertificates: 500,
      maxStoreProducts: 50,
      maxCommunityPosts: 500,
      maxMessagesPerMonth: 5000,
    } satisfies PackageFeatureLimits,
  },
  {
    slug: "enterprise",
    name: "مؤسسات",
    nameEn: "Enterprise",
    description: "باقة بدون حدود للمؤسسات الكبيرة",
    descriptionEn: "Unlimited plan for large organizations",
    maxUsers: UNLIMITED,
    price: 3999,
    sortOrder: 3,
    features: { ...DEFAULT_TENANT_FEATURES },
    featureLimits: {
      maxUsers: UNLIMITED,
      maxCourses: UNLIMITED,
      maxInstructors: UNLIMITED,
      maxStudents: UNLIMITED,
      maxStorageGB: UNLIMITED,
      maxLiveSessions: UNLIMITED,
      maxExams: UNLIMITED,
      maxAssignments: UNLIMITED,
      maxCertificates: UNLIMITED,
      maxStoreProducts: UNLIMITED,
      maxCommunityPosts: UNLIMITED,
      maxMessagesPerMonth: UNLIMITED,
    } satisfies PackageFeatureLimits,
  },
]
