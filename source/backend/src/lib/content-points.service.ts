import prisma from '../config/database';

export type ContentPointsAction =
  | 'CONTENT_LESSON_COMPLETE'
  | 'CONTENT_EXAM_PASS'
  | 'CONTENT_ASSIGNMENT_SUBMIT';

async function hasContentPointsAward(
  userId: string,
  tenantId: string,
  actionType: ContentPointsAction,
  referenceId: string,
) {
  const existing = await prisma.gamificationActivityLog.findFirst({
    where: { userId, tenantId, actionType, referenceId },
  });
  return !!existing;
}

async function getOrCreateProfile(userId: string, tenantId: string) {
  return prisma.userGamificationProfile.upsert({
    where: { userId_tenantId: { userId, tenantId } },
    create: { userId, tenantId, totalXp: 0, availablePoints: 0, level: 1 },
    update: {},
  });
}

export async function awardContentPoints(
  userId: string,
  tenantId: string | null | undefined,
  points: number,
  actionType: ContentPointsAction,
  referenceType: string,
  referenceId: string,
) {
  if (!tenantId || !referenceId || points <= 0) return null;

  const already = await hasContentPointsAward(userId, tenantId, actionType, referenceId);
  if (already) return null;

  const profile = await getOrCreateProfile(userId, tenantId);
  const newPoints = profile.availablePoints + points;

  await prisma.$transaction([
    prisma.userGamificationProfile.update({
      where: { id: profile.id },
      data: { availablePoints: newPoints },
    }),
    prisma.gamificationActivityLog.create({
      data: {
        userId,
        tenantId,
        actionType,
        xpDelta: 0,
        pointsDelta: points,
        referenceType,
        referenceId,
      },
    }),
  ]);

  return { availablePoints: newPoints, pointsAwarded: points };
}

export async function awardLessonPoints(userId: string, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      rewardPoints: true,
      chapter: { select: { course: { select: { tenantId: true } } } },
    },
  });
  if (!lesson || lesson.rewardPoints <= 0) return null;
  return awardContentPoints(
    userId,
    lesson.chapter.course.tenantId,
    lesson.rewardPoints,
    'CONTENT_LESSON_COMPLETE',
    'lesson',
    lessonId,
  );
}

export async function awardComprehensiveExamPoints(userId: string, examId: string) {
  const exam = await prisma.comprehensiveExam.findUnique({
    where: { id: examId },
    select: { rewardPoints: true, course: { select: { tenantId: true } } },
  });
  if (!exam || exam.rewardPoints <= 0) return null;
  return awardContentPoints(
    userId,
    exam.course.tenantId,
    exam.rewardPoints,
    'CONTENT_EXAM_PASS',
    'comprehensive_exam',
    examId,
  );
}

export async function awardCourseAssignmentPoints(userId: string, assignmentId: string) {
  const assignment = await prisma.courseAssignment.findUnique({
    where: { id: assignmentId },
    select: { rewardPoints: true, course: { select: { tenantId: true } } },
  });
  if (!assignment || assignment.rewardPoints <= 0) return null;
  return awardContentPoints(
    userId,
    assignment.course.tenantId,
    assignment.rewardPoints,
    'CONTENT_ASSIGNMENT_SUBMIT',
    'course_assignment',
    assignmentId,
  );
}
