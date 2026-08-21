import type { Prisma } from '@prisma/client';
import prisma from '../../config/database';
import { enrollUserInCurrentCategoryBundleCourses } from './category-bundle-enrollments';

type DbClient = Prisma.TransactionClient | typeof prisma;

/** Upsert ACTIVE enrollments for access-code source; bumps totalStudents only on first enrollment row. */
export async function upsertAccessCodeEnrollmentsForCourses(
  db: DbClient,
  userId: string,
  courseIds: string[]
): Promise<void> {
  for (const courseId of courseIds) {
    const existing = await db.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    await db.enrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      create: { userId, courseId, source: 'access_code' },
      update: { status: 'ACTIVE', source: 'access_code' },
    });
    if (!existing) {
      await db.course.update({
        where: { id: courseId },
        data: { totalStudents: { increment: 1 } },
      });
    }
  }
}

/** Enroll user in courses and category bundles linked to an access login code. */
export async function enrollUserFromAccessLoginCode(
  db: DbClient,
  userId: string,
  accessLoginCodeId: string
): Promise<void> {
  const row = await db.accessLoginCode.findUnique({
    where: { id: accessLoginCodeId },
    include: {
      courses: { select: { courseId: true } },
      categories: { select: { categoryId: true } },
    },
  });
  if (!row) return;

  const directCourseIds = row.courses.map((c) => c.courseId);
  if (directCourseIds.length) {
    await upsertAccessCodeEnrollmentsForCourses(db, userId, directCourseIds);
  }

  for (const { categoryId } of row.categories) {
    await enrollUserInCurrentCategoryBundleCourses(db, userId, categoryId);
  }
}
