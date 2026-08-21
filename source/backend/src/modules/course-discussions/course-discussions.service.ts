import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { isCourseDiscussionsEnabledForTenant } from '../../lib/course-discussions-feature';
import { subscriptionAccessService } from '../subscriptions/subscription-access.service';

const STAFF_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'INSTRUCTOR', 'TEACHER']);

function isStaff(role?: string | null): boolean {
  return !!role && STAFF_ROLES.has(role);
}

const authorSelect = {
  id: true,
  name: true,
  avatar: true,
  role: true,
} as const;

function mapAuthor(author: { id: string; name: string; avatar: string | null; role: string }) {
  return {
    id: author.id,
    name: author.name,
    avatar: author.avatar,
    role: author.role,
    isStaff: isStaff(author.role),
  };
}

async function resolveCourse(courseId: string) {
  const tenantId = getTenantId();
  const course = await prisma.course.findFirst({
    where: tenantId ? { id: courseId, tenantId } : { id: courseId, tenantId: null },
    select: { id: true, tenantId: true, title: true, titleAr: true, instructorId: true, status: true },
  });
  return course;
}

async function userHasCourseAccess(
  userId: string,
  courseId: string,
  role?: string | null,
  instructorId?: string
): Promise<boolean> {
  if (isStaff(role)) return true;
  if (role === 'INSTRUCTOR' || role === 'TEACHER') {
    if (instructorId === userId) return true;
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId }, status: 'ACTIVE' },
    select: { id: true },
  });
  if (enrollment) return true;

  const subscriptionsOn = await subscriptionAccessService.isSubscriptionsFeatureEnabled();
  if (subscriptionsOn) {
    return subscriptionAccessService.hasAccessToCourse(userId, courseId);
  }
  return false;
}

function mapThread(question: any) {
  const replies = (question.replies || []).map((r: any) => ({
    id: r.id,
    content: r.content,
    createdAt: r.createdAt,
    author: mapAuthor(r.author),
  }));
  const hasStaffReply = replies.some((r: { author: { isStaff: boolean } }) => r.author.isStaff);
  return {
    id: question.id,
    content: question.content,
    createdAt: question.createdAt,
    author: mapAuthor(question.author),
    replies,
    repliesCount: replies.length,
    hasStaffReply,
    unanswered: !hasStaffReply,
  };
}

export const courseDiscussionsService = {
  async assertFeatureEnabled(courseTenantId?: string | null) {
    const enabled = await isCourseDiscussionsEnabledForTenant(courseTenantId ?? undefined);
    if (!enabled) throw Object.assign(new Error('Course discussions are disabled for this platform'), { statusCode: 403 });
  },

  async listForCourse(courseId: string, userId?: string, userRole?: string) {
    const course = await resolveCourse(courseId);
    if (!course) return null;
    await this.assertFeatureEnabled(course.tenantId);

    const canView =
      !userId ||
      isStaff(userRole) ||
      (await userHasCourseAccess(userId, courseId, userRole, course.instructorId));

    if (!canView && userId) {
      throw Object.assign(new Error('Enroll in this course to view discussions'), { statusCode: 403 });
    }

    const questions = await prisma.courseDiscussion.findMany({
      where: { courseId, parentId: null },
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: authorSelect },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: authorSelect } },
        },
      },
    });

    const canPost = userId
      ? await userHasCourseAccess(userId, courseId, userRole, course.instructorId)
      : false;

    return {
      threads: questions.map(mapThread),
      canPost: !!userId && (canPost || isStaff(userRole)),
    };
  },

  async createEntry(
    courseId: string,
    authorId: string,
    authorRole: string,
    content: string,
    parentId?: string
  ) {
    const course = await resolveCourse(courseId);
    if (!course) return null;
    await this.assertFeatureEnabled(course.tenantId);

    const trimmed = content.trim();
    if (!trimmed) throw Object.assign(new Error('Content is required'), { statusCode: 400 });

    if (parentId) {
      const parent = await prisma.courseDiscussion.findFirst({
        where: { id: parentId, courseId, parentId: null },
      });
      if (!parent) throw Object.assign(new Error('Question not found'), { statusCode: 404 });

      const canReply =
        isStaff(authorRole) ||
        (await userHasCourseAccess(authorId, courseId, authorRole, course.instructorId));
      if (!canReply) {
        throw Object.assign(new Error('You do not have access to reply on this course'), { statusCode: 403 });
      }
    } else {
      if (isStaff(authorRole)) {
        throw Object.assign(new Error('Staff should reply to student questions, not create top-level posts'), {
          statusCode: 400,
        });
      }
      const canAsk = await userHasCourseAccess(authorId, courseId, authorRole, course.instructorId);
      if (!canAsk) {
        throw Object.assign(new Error('Enroll in this course to ask questions'), { statusCode: 403 });
      }
    }

    const row = await prisma.courseDiscussion.create({
      data: {
        courseId,
        authorId,
        parentId: parentId || null,
        content: trimmed,
        tenantId: course.tenantId,
      },
      include: { author: { select: authorSelect } },
    });

    return {
      id: row.id,
      content: row.content,
      createdAt: row.createdAt,
      parentId: row.parentId,
      author: mapAuthor(row.author),
    };
  },

  async deleteEntry(id: string, userId: string, userRole: string) {
    const row = await prisma.courseDiscussion.findUnique({
      where: { id },
      include: { course: { select: { tenantId: true, instructorId: true } } },
    });
    if (!row) return null;
    await this.assertFeatureEnabled(row.course.tenantId);

    const tenantId = getTenantId();
    if (tenantId && row.tenantId && row.tenantId !== tenantId) {
      throw Object.assign(new Error('Not found'), { statusCode: 404 });
    }

    const isOwner = row.authorId === userId;
    const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';
    if (!isOwner && !isAdmin) {
      throw Object.assign(new Error('Not authorized'), { statusCode: 403 });
    }

    await prisma.courseDiscussion.delete({ where: { id } });
    return { deleted: true };
  },

  async listForAdmin(query: Record<string, unknown>) {
    await this.assertFeatureEnabled(getTenantId());

    const page = Math.max(1, parseInt(String(query.page || 1), 10));
    const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || 20), 10)));
    const skip = (page - 1) * limit;
    const courseId = query.courseId as string | undefined;
    const unansweredOnly = query.unanswered === 'true';
    const search = (query.search as string | undefined)?.trim();

    const tenantId = getTenantId();
    const courseWhere = tenantId ? { tenantId } : { tenantId: null };

    const where: any = {
      parentId: null,
      course: courseWhere,
    };
    if (courseId) where.courseId = courseId;
    if (search) {
      where.OR = [
        { content: { contains: search } },
        { author: { name: { contains: search } } },
        { course: { title: { contains: search } } },
        { course: { titleAr: { contains: search } } },
      ];
    }

    const questions = await prisma.courseDiscussion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: authorSelect },
        course: { select: { id: true, title: true, titleAr: true } },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: authorSelect } },
        },
      },
    });

    let threads = questions.map((q) => ({
      ...mapThread(q),
      course: {
        id: q.course.id,
        title: q.course.title,
        titleAr: q.course.titleAr,
      },
    }));

    if (unansweredOnly) {
      threads = threads.filter((t) => t.unanswered);
    }

    const total = threads.length;
    const paged = threads.slice(skip, skip + limit);

    const stats = {
      total: questions.length,
      unanswered: questions.filter((q) => !mapThread(q).hasStaffReply).length,
    };

    return { threads: paged, total, page, limit, stats };
  },

  async adminReplyToQuestion(questionId: string, authorId: string, authorRole: string, content: string) {
    const question = await prisma.courseDiscussion.findFirst({
      where: { id: questionId, parentId: null },
      select: { courseId: true },
    });
    if (!question) return null;
    if (!isStaff(authorRole)) {
      throw Object.assign(new Error('Admin access required'), { statusCode: 403 });
    }
    return this.createEntry(question.courseId, authorId, authorRole, content, questionId);
  },
};
