"use client"

import React, { useMemo } from "react"

export type CourseCategoryTreeItem = {
  id: string
  name: string
  nameEn?: string | null
  slug: string
  children?: CourseCategoryTreeItem[]
}

export function fallbackToCategoryTree(fallback: { slug: string; name: string }[]): CourseCategoryTreeItem[] {
  return fallback.map((c) => ({ id: c.slug, name: c.name, slug: c.slug }))
}

export function normalizeCategoryApiResponse(items: unknown): CourseCategoryTreeItem[] | null {
  if (!Array.isArray(items) || items.length === 0) return null
  function norm(n: Record<string, unknown>): CourseCategoryTreeItem {
    const raw = n.children
    const childrenArr = Array.isArray(raw)
      ? (raw as Record<string, unknown>[]).map(norm).filter((c) => c.slug)
      : []
    return {
      id: String(n.id ?? n.slug ?? ""),
      name: String(n.name ?? ""),
      nameEn: (n.nameEn as string | null | undefined) ?? null,
      slug: String(n.slug ?? ""),
      children: childrenArr.length > 0 ? childrenArr : undefined,
    }
  }
  return (items as Record<string, unknown>[]).map(norm).filter((c) => c.slug)
}

function slugInSubtree(node: CourseCategoryTreeItem, slug: string): boolean {
  const s = (slug || "").trim()
  if (!s) return false
  if (node.slug === s) return true
  return node.children?.some((c) => slugInSubtree(c, s)) ?? false
}

/** Path from root to the category with this slug (inclusive). */
function pathToSlug(
  slug: string,
  nodes: CourseCategoryTreeItem[],
  prefix: CourseCategoryTreeItem[] = [],
): CourseCategoryTreeItem[] | null {
  const s = (slug || "").trim()
  if (!s) return null
  for (const n of nodes) {
    if (n.slug === s) return [...prefix, n]
    if (n.children?.length) {
      const hit = pathToSlug(s, n.children, [...prefix, n])
      if (hit) return hit
    }
  }
  return null
}

function slugInTree(slug: string, categories: CourseCategoryTreeItem[]): boolean {
  return pathToSlug(slug, categories) != null
}

type Accent = "blue" | "violet"

const ACCENTS: Record<Accent, { active: string; inactive: string }> = {
  blue: {
    active: "border-blue-500 bg-blue-50 text-blue-700",
    inactive: "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
  },
  violet: {
    active: "border-[#8B5CF6] bg-[#8B5CF6]/10 text-[#8B5CF6]",
    inactive: "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
  },
}

type Props = {
  categories: CourseCategoryTreeItem[]
  value: string
  onChange: (slug: string) => void
  error?: string
  accent?: Accent
  /** Shown when tenant has no platform categories */
  emptyMessage?: string
  emptyMessageEn?: string
  locale?: "ar" | "en"
  categoriesAdminHref?: string
}

/**
 * Platform categories from GET /settings/categories?service=platform (nested tree).
 * Any depth; saving sets course.category to the chosen node's slug.
 */
export function CourseCategoryPicker({
  categories,
  value,
  onChange,
  error,
  accent = "blue",
  emptyMessage,
  emptyMessageEn,
  locale = "ar",
  categoriesAdminHref = "/admin/categories",
}: Props) {
  const styles = ACCENTS[accent]
  const isAr = locale === "ar"
  const label = (cat: CourseCategoryTreeItem) =>
    !isAr && cat.nameEn?.trim() ? cat.nameEn.trim() : cat.name
  const path = useMemo(
    () => ((value || "").trim() ? pathToSlug(value, categories) : null),
    [categories, value],
  )
  const orphan = Boolean((value || "").trim()) && categories.length > 0 && !slugInTree(value, categories)

  if (categories.length === 0) {
    const msg =
      (isAr ? emptyMessage : emptyMessageEn) ||
      (isAr
        ? "لا توجد تصنيفات على المنصة. أنشئ تصنيفات من لوحة التحكم أولاً."
        : "No categories on this platform. Create categories in the admin panel first.")
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <p>{msg}</p>
        <a href={categoriesAdminHref} className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
          {isAr ? "إدارة التصنيفات" : "Manage categories"}
        </a>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {categories.map((cat) => {
          const isSelected = slugInSubtree(cat, value)
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onChange(cat.slug)}
              className={`px-3 py-2.5 rounded-xl text-sm font-medium border-2 transition-all ${
                isSelected ? styles.active : styles.inactive
              }`}
            >
              {label(cat)}
            </button>
          )
        })}
      </div>

      {path &&
        path.map((nodeAtDepth) => {
          const kids = nodeAtDepth.children
          if (!kids?.length) return null
          return (
            <div key={nodeAtDepth.id} className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
              <p className="text-xs font-semibold text-slate-600">
                {isAr ? `التصنيفات تحت «${label(nodeAtDepth)}»` : `Subcategories under «${label(nodeAtDepth)}»`}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onChange(nodeAtDepth.slug)}
                  className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border-2 transition-all ${
                    value === nodeAtDepth.slug ? styles.active : styles.inactive
                  }`}
                >
                  {isAr ? `ضمن «${label(nodeAtDepth)}» فقط` : `«${label(nodeAtDepth)}» only`}
                </button>
                {kids.map((child) => {
                  const childActive =
                    value === child.slug || slugInSubtree(child, value)
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => onChange(child.slug)}
                      className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border-2 transition-all ${
                        childActive ? styles.active : styles.inactive
                      }`}
                    >
                      {label(child)}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}

      {orphan && (
        <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2 border border-amber-200/80">
          تصنيف الدورة الحالي غير موجود في القائمة:{" "}
          <span className="font-mono" dir="ltr">
            {value}
          </span>
          . اختر تصنيفاً من الأعلى لتحديثه.
        </p>
      )}

      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}
