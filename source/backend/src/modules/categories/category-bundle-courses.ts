import prisma from '../../config/database';
import { getCategorySubtreeSlugs } from './category-subtree';

/** Published courses included when a student buys a category bundle (root + subtree slugs). */
export async function getPublishedCoursesForCategoryBundle(category: {
  id: string;
  slug: string;
  tenantId: string | null;
  service?: string | null;
}) {
  const service = category.service || 'platform';
  const subtreeSlugs = await getCategorySubtreeSlugs({
    rootCategoryId: category.id,
    tenantId: category.tenantId,
    service,
  });
  if (subtreeSlugs.length === 0) {
    return prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        category: category.slug,
        ...(category.tenantId != null ? { tenantId: category.tenantId } : {}),
      },
      select: { id: true, title: true, titleAr: true },
    });
  }
  return prisma.course.findMany({
    where: {
      status: 'PUBLISHED',
      category: { in: subtreeSlugs },
      ...(category.tenantId != null ? { tenantId: category.tenantId } : {}),
    },
    select: { id: true, title: true, titleAr: true },
  });
}
