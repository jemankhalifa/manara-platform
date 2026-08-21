/** Public category detail API shape (shared server + client). */
export type DbCategoryPublic = {
  id: string
  name: string
  nameEn?: string | null
  slug: string
  icon?: string | null
  parentId?: string | null
  price?: number | null
  discountPrice?: number | null
  currency?: string | null
  /** Own bundle unit for cards (0 = do not display price or bundle CTA on this category). */
  listingBundleUnit?: number
  listingCompareAtPrice?: number | null
  listingCurrency?: string
  /** Lowest published course price in this category subtree (for browse cards). */
  listingFromPrice?: number
  /** True when this category has active child categories (hub, not a course leaf). */
  hasSubcategories?: boolean
  /** Published courses in this category subtree (for bundle eligibility). */
  publishedCoursesCount?: number
}

export type CategoryCoursePublic = {
  id: string
  title: string
  titleAr?: string | null
  thumbnail?: string | null
  price: number
  discountPrice?: number | null
  level?: string | null
  duration?: number | null
  averageRating?: number | null
  totalStudents?: number | null
  currency?: string | null
  instructor?: { name?: string | null; avatar?: string | null } | null
}

export type CategoryDetailsResponse = {
  category: DbCategoryPublic
  subcategories: DbCategoryPublic[]
  courses: CategoryCoursePublic[]
}

export type CategoryDetailsSSR =
  | { kind: "data"; payload: CategoryDetailsResponse }
  | { kind: "not-found" }
  /** Transient SSR failure — client should fetch. */
  | { kind: "client-fetch" }
