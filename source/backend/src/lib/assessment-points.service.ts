import prisma from "../config/database";
import {
  calculateBestAttemptPoints,
  getExamPointsPerCorrectAnswer,
} from "./assessment-points";
import { hasMathapexStudentExperience } from "./mathapex-student-experience";

export type RecordAssessmentAttemptInput = {
  tenantId: string;
  studentId: string;
  assessmentType: "QUIZ" | "EXAM";
  assessmentId: string;
  courseId?: string | null;
  title: string;
  attemptNumber: number;
  startedAt?: Date | string | null;
  submittedAt?: Date;
  scorePercent: number;
  earnedScore: number;
  totalScore: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  answers: unknown;
};

export async function recordAssessmentAttemptAndPoints(
  input: RecordAssessmentAttemptInput,
) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: input.tenantId },
    select: {
      id: true,
      subdomain: true,
      customDomain: true,
      name: true,
      features: true,
    },
  });
  if (!tenant || !hasMathapexStudentExperience(tenant)) return null;

  const pointsPerCorrectAnswer = getExamPointsPerCorrectAnswer(tenant.features);
  const submittedAt = input.submittedAt ?? new Date();
  let startedAt: Date | null = null;
  if (input.startedAt) {
    const parsed = input.startedAt instanceof Date ? input.startedAt : new Date(input.startedAt);
    if (!Number.isNaN(parsed.getTime())) startedAt = parsed;
  }

  return prisma.$transaction(async (tx) => {
    const previousBest = await tx.assessmentAttempt.findFirst({
      where: {
        tenantId: input.tenantId,
        studentId: input.studentId,
        assessmentType: input.assessmentType,
        assessmentId: input.assessmentId,
        isBest: true,
      },
      orderBy: { correctCount: "desc" },
      select: { correctCount: true },
    });
    const points = calculateBestAttemptPoints(
      previousBest?.correctCount ?? 0,
      input.correctCount,
      pointsPerCorrectAnswer,
    );

    if (points.improved) {
      await tx.assessmentAttempt.updateMany({
        where: {
          tenantId: input.tenantId,
          studentId: input.studentId,
          assessmentType: input.assessmentType,
          assessmentId: input.assessmentId,
          isBest: true,
        },
        data: { isBest: false },
      });
    }

    const attempt = await tx.assessmentAttempt.create({
      data: {
        tenantId: input.tenantId,
        studentId: input.studentId,
        assessmentType: input.assessmentType,
        assessmentId: input.assessmentId,
        courseId: input.courseId,
        attemptNumber: input.attemptNumber,
        titleSnapshot: input.title,
        startedAt,
        submittedAt,
        scorePercent: input.scorePercent,
        earnedScore: input.earnedScore,
        totalScore: input.totalScore,
        correctCount: input.correctCount,
        wrongCount: input.wrongCount,
        unansweredCount: input.unansweredCount,
        answersJson: JSON.stringify(input.answers),
        isBest: points.improved || previousBest === null,
      },
    });

    // Must include studentId — keys without it collide across students on the same quiz
    // and roll back the whole AssessmentAttempt transaction (unique constraint).
    const sourcePrefix = `${input.studentId}:${input.assessmentType.toLowerCase()}:${input.assessmentId}:attempt:${input.attemptNumber}`;
    await tx.studentActivityEvent.createMany({
      data: [
        {
          tenantId: input.tenantId,
          studentId: input.studentId,
          eventType: input.assessmentType === "QUIZ" ? "QUIZ_TAKEN" : "EXAM_TAKEN",
          sourceType: "ASSESSMENT_ATTEMPT",
          sourceId: attempt.id,
          sourceKey: `${sourcePrefix}:taken`,
          occurredAt: submittedAt,
        },
        {
          tenantId: input.tenantId,
          studentId: input.studentId,
          eventType: "GRADE_ACHIEVED",
          sourceType: "ASSESSMENT_ATTEMPT",
          sourceId: attempt.id,
          sourceKey: `${sourcePrefix}:grade`,
          numericValue: input.scorePercent,
          occurredAt: submittedAt,
        },
      ],
      skipDuplicates: true,
    });

    if (points.pointsDelta > 0) {
      await tx.userGamificationProfile.upsert({
        where: {
          userId_tenantId: {
            userId: input.studentId,
            tenantId: input.tenantId,
          },
        },
        create: {
          userId: input.studentId,
          tenantId: input.tenantId,
          lifetimePoints: points.pointsDelta,
          availablePoints: points.pointsDelta,
        },
        update: {
          lifetimePoints: { increment: points.pointsDelta },
          availablePoints: { increment: points.pointsDelta },
        },
      });
      try {
        await tx.gamificationActivityLog.create({
          data: {
            userId: input.studentId,
            tenantId: input.tenantId,
            actionType: "ASSESSMENT_BEST_SCORE",
            pointsDelta: points.pointsDelta,
            referenceType: input.assessmentType,
            referenceId: input.assessmentId,
            reason: `${points.bestCorrectCount} correct answer(s) × ${pointsPerCorrectAnswer}`,
            idempotencyKey: `${sourcePrefix}:points`,
            metadata: JSON.stringify({
              attemptId: attempt.id,
              correctCount: input.correctCount,
              bestCorrectCount: points.bestCorrectCount,
              pointsPerCorrectAnswer,
            }),
          },
        });
      } catch (err: unknown) {
        // Never roll back the quiz/exam attempt if an old global key already exists.
        const code =
          err && typeof err === "object" && "code" in err
            ? String((err as { code?: string }).code)
            : "";
        if (code !== "P2002") throw err;
      }
    }

    return { attempt, points };
  });
}
