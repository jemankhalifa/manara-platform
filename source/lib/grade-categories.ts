export type GradeCategoryOption = {
  id: string
  label: string
  slug: string
}

type RawCategory = {
  id: string
  name: string
  nameEn?: string | null
  slug: string
  children?: Array<{ id: string; name: string; nameEn?: string | null; slug: string }>
}

export function flattenGradeCategories(categories: RawCategory[], locale: string): GradeCategoryOption[] {
  const isAr = locale === "ar"
  return categories.flatMap((category) => {
    const options: GradeCategoryOption[] = [
      {
        id: category.id,
        label: isAr ? category.name : (category.nameEn || category.name),
        slug: category.slug,
      },
    ]
    for (const child of category.children || []) {
      options.push({
        id: child.id,
        label: isAr ? child.name : (child.nameEn || child.name),
        slug: child.slug,
      })
    }
    return options
  })
}

export function getStudentGradeLabel(
  studentProfile:
    | {
        grade?: string | null
        category?: { name?: string; nameEn?: string | null } | null
      }
    | null
    | undefined,
  locale: string
) {
  if (!studentProfile) return "—"
  const isAr = locale === "ar"
  if (studentProfile.category) {
    return isAr
      ? studentProfile.category.name || studentProfile.grade || "—"
      : studentProfile.category.nameEn || studentProfile.category.name || studentProfile.grade || "—"
  }
  return studentProfile.grade || "—"
}
