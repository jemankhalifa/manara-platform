import { Router, Request, Response } from 'express';
import prisma from '../../config/database';
import { ApiResponse } from '../../utils/apiResponse';
import { getTenantId } from '../../config/tenant-context';
import { collectSubtreeSlugs } from './category-subtree';
import {
  buildMinCoursePriceBySlug,
  categoryHasChildCategories,
  mapCourseForCategoryListing,
  minCoursePriceInSubtree,
  publishedCourseStatusWhere,
} from './category-listing-enrichment';

const router = Router();

type PricedPick = {
  price: number;
  discountPrice: number | null;
  currency?: string | null;
};

function categoryBundleUnit(row: PricedPick): number {
  return Math.max(0, Number((row.discountPrice ?? row.price) ?? 0));
}

type CategoryListingExtras = {
  listingBundleUnit: number;
  listingCompareAtPrice: number | null;
  listingCurrency: string;
};

function enrichCategoryListingRow<
  T extends { price: number; discountPrice: number | null; currency?: string | null },
>(row: T): T & CategoryListingExtras {
  const own = categoryBundleUnit(row);
  const listPrice = Math.max(0, Number(row.price ?? 0));
  const compare =
    own > 0 && row.discountPrice != null && listPrice > own ? listPrice : null;
  return {
    ...row,
    listingBundleUnit: own,
    listingCompareAtPrice: compare,
    listingCurrency: (row.currency || '').trim() || 'USD',
  };
}

/**
 * Public endpoint - returns active root categories (with children) for the current tenant.
 * Optional query:
 * - service=platform|store (defaults to platform)
 */
router.get('/root', async (req: Request, res: Response) => {
  try {
    const service = (req.query.service as string | undefined) || 'platform';
    const tenantId = getTenantId();

    const where: Record<string, unknown> = {
      status: 'active',
      service,
      parentId: null,
      ...(tenantId ? { tenantId } : {}),
    };

    const categories = await prisma.category.findMany({
      where,
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      include: {
        children: {
          where: { status: 'active', service, ...(tenantId ? { tenantId } : {}) },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          select: {
            id: true,
            name: true,
            nameEn: true,
            slug: true,
            icon: true,
            position: true,
            parentId: true,
            price: true,
            discountPrice: true,
            currency: true,
          },
        },
      },
    });

    const [treeRows, countRows, publishedCoursePrices] = await Promise.all([
      prisma.category.findMany({
        where: { status: 'active', service, ...(tenantId ? { tenantId } : {}) },
        select: { id: true, parentId: true, slug: true },
      }),
      prisma.course.groupBy({
        by: ['category'],
        where: {
          ...publishedCourseStatusWhere,
          ...(tenantId ? { tenantId } : {}),
        },
        _count: { _all: true },
      }),
      prisma.course.findMany({
        where: {
          ...publishedCourseStatusWhere,
          ...(tenantId ? { tenantId } : {}),
        },
        select: { category: true, price: true, discountPrice: true },
      }),
    ]);
    const publishedCountBySlug = Object.fromEntries(
      countRows.map((r) => [r.category as string, r._count._all]),
    );
    const minCoursePriceBySlug = buildMinCoursePriceBySlug(publishedCoursePrices);

    const withCounts = categories.map((c) => {
      const subtree = collectSubtreeSlugs(treeRows, c.id);
      const publishedCoursesCount = subtree.reduce(
        (sum, slug) => sum + (publishedCountBySlug[slug] ?? 0),
        0
      );
      return { ...c, publishedCoursesCount };
    });

    const withListingPrices = withCounts.map((c) => {
      const { children, publishedCoursesCount, ...rest } = c;
      const hasSubcategories = categoryHasChildCategories(c.id, treeRows);
      const fromPrice = minCoursePriceInSubtree(c.id, treeRows, minCoursePriceBySlug);
      return {
        ...enrichCategoryListingRow(rest),
        publishedCoursesCount,
        hasSubcategories,
        listingFromPrice: fromPrice ?? 0,
        children: children.map((ch) => {
          const chHasKids = categoryHasChildCategories(ch.id, treeRows);
          const chFrom = minCoursePriceInSubtree(ch.id, treeRows, minCoursePriceBySlug);
          const chSubtree = collectSubtreeSlugs(treeRows, ch.id);
          const chPublishedCount = chSubtree.reduce(
            (sum, slug) => sum + (publishedCountBySlug[slug] ?? 0),
            0
          );
          return {
            ...enrichCategoryListingRow(ch),
            publishedCoursesCount: chPublishedCount,
            hasSubcategories: chHasKids,
            listingFromPrice: chFrom ?? 0,
          };
        }),
      };
    });

    res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
    return ApiResponse.success(res, withListingPrices);
  } catch (error) {
    console.error('Failed to get root categories:', error);
    return ApiResponse.error(res, 'Failed to get categories', 500);
  }
});

/**
 * Public endpoint - returns:
 * - selected category (by slug)
 * - its direct subcategories
 * - published courses whose course.category equals the selected category slug
 *
 * Optional query:
 * - service=platform|store (defaults to platform)
 */
router.get('/:slug', async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug || '').trim();
    if (!slug) return ApiResponse.badRequest(res, 'Category slug is required');

    const service = (req.query.service as string | undefined) || 'platform';
    const tenantId = getTenantId();

    const category = await prisma.category.findFirst({
      where: {
        slug,
        status: 'active',
        service,
        ...(tenantId ? { tenantId } : {}),
      },
      select: {
        id: true,
        name: true,
        nameEn: true,
        slug: true,
        icon: true,
        position: true,
        parentId: true,
        price: true,
        discountPrice: true,
        currency: true,
      },
    });

    if (!category) return ApiResponse.notFound(res, 'Category not found');

    const treeRows = await prisma.category.findMany({
      where: { status: 'active', service, ...(tenantId ? { tenantId } : {}) },
      select: { id: true, parentId: true, slug: true },
    });
    const subtreeSlugs = collectSubtreeSlugs(treeRows, category.id);

    const [subcategories, courses, countRows, publishedCoursePrices] = await Promise.all([
      prisma.category.findMany({
        where: {
          parentId: category.id,
          status: 'active',
          service,
          ...(tenantId ? { tenantId } : {}),
        },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          name: true,
          nameEn: true,
          slug: true,
          icon: true,
          position: true,
          parentId: true,
          price: true,
          discountPrice: true,
          currency: true,
        },
      }),
      subtreeSlugs.length === 0
        ? Promise.resolve([])
        : prisma.course.findMany({
            where: {
              ...publishedCourseStatusWhere,
              category: { in: subtreeSlugs },
              ...(tenantId ? { tenantId } : {}),
            },
            orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
            select: {
              id: true,
              title: true,
              titleAr: true,
              thumbnail: true,
              price: true,
              discountPrice: true,
              level: true,
              duration: true,
              averageRating: true,
              totalStudents: true,
              currency: true,
              instructor: { select: { name: true, avatar: true } },
              updatedAt: true,
            },
          }),
      prisma.course.groupBy({
        by: ['category'],
        where: {
          ...publishedCourseStatusWhere,
          ...(tenantId ? { tenantId } : {}),
        },
        _count: { _all: true },
      }),
      prisma.course.findMany({
        where: {
          ...publishedCourseStatusWhere,
          ...(tenantId ? { tenantId } : {}),
        },
        select: { category: true, price: true, discountPrice: true },
      }),
    ]);

    const publishedCountBySlug = Object.fromEntries(
      countRows.map((r) => [r.category as string, r._count._all]),
    );
    const minCoursePriceBySlug = buildMinCoursePriceBySlug(publishedCoursePrices);
    const publishedCoursesInSubtree = (rootCategoryId: string): number => {
      const slugs = collectSubtreeSlugs(treeRows, rootCategoryId);
      return slugs.reduce((sum, slug) => sum + (publishedCountBySlug[slug] ?? 0), 0);
    };

    const enrichedCategory = {
      ...enrichCategoryListingRow(category),
      publishedCoursesCount: publishedCoursesInSubtree(category.id),
      hasSubcategories: categoryHasChildCategories(category.id, treeRows),
      listingFromPrice:
        minCoursePriceInSubtree(category.id, treeRows, minCoursePriceBySlug) ?? 0,
    };
    const enrichedSubcategories = subcategories.map((s) => ({
      ...enrichCategoryListingRow(s),
      publishedCoursesCount: publishedCoursesInSubtree(s.id),
      hasSubcategories: categoryHasChildCategories(s.id, treeRows),
      listingFromPrice:
        minCoursePriceInSubtree(s.id, treeRows, minCoursePriceBySlug) ?? 0,
    }));

    const listingCourses = courses.map((c) => mapCourseForCategoryListing(c));

    res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
    return ApiResponse.success(res, {
      category: enrichedCategory,
      subcategories: enrichedSubcategories,
      courses: listingCourses,
    });
  } catch (error) {
    console.error('Failed to get category details:', error);
    return ApiResponse.error(res, 'Failed to get category', 500);
  }
});

export default router;

