import type { CategoryParentRow, CategoryTreeRow } from './category-subtree';
import { collectSubtreeSlugs } from './category-subtree';
import type { Prisma } from '@prisma/client';
import {
  resolveListingThumbnail,
  sanitizeListingThumbnail,
} from '../../lib/course-thumbnail';

export { sanitizeListingThumbnail } from '../../lib/course-thumbnail';

/** Match published courses regardless of legacy status casing. */
export const publishedCourseStatusWhere: Prisma.CourseWhereInput = {
  OR: [{ status: 'PUBLISHED' }, { status: 'published' }],
};

export function mapCourseForCategoryListing<
  T extends { id: string; thumbnail?: string | null; instructor?: { avatar?: string | null } | null },
>(course: T): T {
  return {
    ...course,
    thumbnail: resolveListingThumbnail(course.id, course.thumbnail),
    instructor: course.instructor
      ? {
          ...course.instructor,
          avatar: sanitizeListingThumbnail(course.instructor.avatar),
        }
      : course.instructor,
  };
}

export function courseListingUnit(c: { price: number; discountPrice: number | null }): number {
  return Math.max(0, Number((c.discountPrice ?? c.price) ?? 0));
}

/** Lowest published course price per category slug (multiple courses → min). */
export function buildMinCoursePriceBySlug(
  courses: Array<{ category: string | null; price: number; discountPrice: number | null }>
): Map<string, number> {
  const map = new Map<string, number>();
  for (const c of courses) {
    const slug = (c.category || '').trim();
    if (!slug) continue;
    const unit = courseListingUnit(c);
    const prev = map.get(slug);
    if (prev === undefined || unit < prev) map.set(slug, unit);
  }
  return map;
}

export function minCoursePriceInSubtree(
  rootCategoryId: string,
  treeRows: CategoryTreeRow[],
  minPriceBySlug: Map<string, number>
): number | null {
  const slugs = collectSubtreeSlugs(treeRows, rootCategoryId);
  let min: number | null = null;
  for (const slug of slugs) {
    const p = minPriceBySlug.get(slug);
    if (p === undefined) continue;
    if (min === null || p < min) min = p;
  }
  return min;
}

export function categoryHasChildCategories(
  categoryId: string,
  rows: CategoryParentRow[]
): boolean {
  return rows.some((r) => r.parentId === categoryId);
}
