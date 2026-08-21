import prisma from '../config/database';
import {
  comprehensiveExamQuizAction,
  sessionQuizAction,
} from './xp-action-rules';
import { triggerGamificationAction } from '../modules/gamification/gamification-engine.service';

const HOURS_24_MS = 24 * 60 * 60 * 1000;

export async function awardComprehensiveExamQuizXp(
  userId: string,
  examId: string,
  courseId: string,
  scorePercent: number,
  attemptNumber: number,
) {
  if (attemptNumber !== 1) return;

  const exam = await prisma.comprehensiveExam.findUnique({
    where: { id: examId },
    select: { startDate: true, createdAt: true, course: { select: { tenantId: true } } },
  });
  if (!exam) return;

  const windowStart = exam.startDate ?? exam.createdAt;
  if (Date.now() - windowStart.getTime() > HOURS_24_MS) return;

  const actionKey = comprehensiveExamQuizAction(scorePercent);
  if (!actionKey) return;

  triggerGamificationAction(userId, actionKey, {
    tenantId: exam.course.tenantId,
    referenceId: examId,
    referenceType: 'comprehensive_exam',
    metadata: { scorePercent },
  });
}

export async function checkSessionQuizXpAfterAttempt(
  userId: string,
  lessonId: string,
  tenantId?: string | null,
) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      createdAt: true,
      chapter: { select: { course: { select: { tenantId: true } } } },
      quizzes: { select: { id: true } },
    },
  });
  if (!lesson || lesson.quizzes.length === 0) return;

  const tid = tenantId ?? lesson.chapter.course.tenantId;
  if (!tid) return;

  const quizIds = lesson.quizzes.map((q) => q.id);
  const attempts = await prisma.quizAttempt.findMany({
    where: { userId, quizId: { in: quizIds } },
    orderBy: { createdAt: 'asc' },
    select: { quizId: true, isCorrect: true, createdAt: true },
  });

  const attemptedQuizIds = new Set(attempts.map((a) => a.quizId));
  if (attemptedQuizIds.size < quizIds.length) return;

  const firstAttemptAt = attempts[0]?.createdAt ?? lesson.createdAt;
  if (Date.now() - firstAttemptAt.getTime() > HOURS_24_MS) return;

  const latestByQuiz = new Map<string, boolean>();
  for (const a of attempts) {
    latestByQuiz.set(a.quizId, a.isCorrect);
  }
  let correct = 0;
  for (const id of quizIds) {
    if (latestByQuiz.get(id)) correct += 1;
  }

  const actionKey = sessionQuizAction(correct, quizIds.length);
  if (!actionKey) return;

  triggerGamificationAction(userId, actionKey, {
    tenantId: tid,
    referenceId: lessonId,
    referenceType: 'lesson_quiz',
    metadata: { correct, total: quizIds.length },
  });
}
