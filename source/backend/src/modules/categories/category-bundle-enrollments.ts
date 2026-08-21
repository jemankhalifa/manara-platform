import type { Prisma } from '@prisma/client';
import prisma from '../../config/database';
import { getPublishedCoursesForCategoryBundle } from './category-bundle-courses';
import { parsePaymentRequestNotesMeta } from './payment-request-notes';

type DbClient = Prisma.TransactionClient | typeof prisma;

/** Skip repeated bundle sync on list/dashboard endpoints (per process). */
const listModeThrottleUntil = new Map<string, number>();

const BUNDLE_NOTE_FILTER = { contains: 'category_bundle' } as const;

/** Upsert ACTIVE enrollments for category-bundle source; bumps totalStudents only on first enrollment row. */
export async function upsertCategoryBundleEnrollmentsForCourses(
  db: DbClient,
  userId: string,
  courseIds: string[],
  expiresAt?: Date | null
): Promise<void> {
  for (const courseId of courseIds) {
    const existing = await db.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    await db.enrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      create: {
        userId,
        courseId,
        source: 'category_bundle',
        ...(expiresAt !== undefined ? { expiresAt } : {}),
      },
      update: {
        status: 'ACTIVE',
        source: 'category_bundle',
        ...(expiresAt !== undefined ? { expiresAt } : {}),
      },
    });
    if (!existing) {
      await db.course.update({
        where: { id: courseId },
        data: { totalStudents: { increment: 1 } },
      });
    }
  }
}

/** Enroll user in all courses currently included in the category bundle (published subtree). */
export async function enrollUserInCurrentCategoryBundleCourses(
  db: DbClient,
  userId: string,
  categoryId: string,
  expiresAt?: Date | null
): Promise<void> {
  const cat = await db.category.findUnique({ where: { id: categoryId } });
  if (!cat) return;
  const courses = await getPublishedCoursesForCategoryBundle(cat);
  await upsertCategoryBundleEnrollmentsForCourses(
    db,
    userId,
    courses.map((c) => c.id),
    expiresAt
  );
}

export type SyncCategoryBundleOptions = {
  /**
   * When true, skips work if called again within `listThrottleMs` for the same user (dashboard / enrollment list).
   * Course curriculum calls should omit this so access stays up to date when opening a course.
   */
  listMode?: boolean;
  /** Default 45s when listMode is set. */
  listThrottleMs?: number;
};

/**
 * Keeps enrollments in sync for every category the user bought via an APPROVED category_bundle payment request.
 * Call from student-facing endpoints so new courses added to the bundle unlock without a new request.
 */
export async function syncCategoryBundleEnrollmentsForUser(
  userId: string,
  options?: SyncCategoryBundleOptions
): Promise<void> {
  const listMode = options?.listMode === true;
  const listThrottleMs = options?.listThrottleMs ?? 45_000;

  if (listMode) {
    const until = listModeThrottleUntil.get(userId) ?? 0;
    if (Date.now() < until) return;
  }

  try {
    const quick = await prisma.paymentRequest.findFirst({
      where: {
        userId,
        status: 'APPROVED',
        notes: BUNDLE_NOTE_FILTER,
      },
      select: { id: true },
    });
    if (!quick) return;

    const rows = await prisma.paymentRequest.findMany({
      where: {
        userId,
        status: 'APPROVED',
        notes: BUNDLE_NOTE_FILTER,
      },
      select: { notes: true },
    });
    const categoryIds = new Set<string>();
    for (const r of rows) {
      const meta = parsePaymentRequestNotesMeta(r.notes);
      if (meta?.kind === 'category_bundle' && meta.categoryId) {
        categoryIds.add(meta.categoryId);
      }
    }
    if (categoryIds.size === 0) return;

    await prisma.$transaction(async (tx) => {
      for (const categoryId of categoryIds) {
        await enrollUserInCurrentCategoryBundleCourses(tx, userId, categoryId);
      }
    });
  } finally {
    if (listMode) {
      listModeThrottleUntil.set(userId, Date.now() + listThrottleMs);
    }
  }
}
