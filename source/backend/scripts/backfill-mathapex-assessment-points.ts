import prisma from "../src/config/database";
import { recordAssessmentAttemptAndPoints } from "../src/lib/assessment-points.service";

async function main() {
  const execute = process.argv.includes("--execute");
  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [
        { subdomain: "mathapex-academy" },
        { customDomain: "mathapex-academy.e.anmka.com" },
      ],
    },
    select: { id: true },
  });
  if (!tenant) throw new Error("MathApex Academy tenant not found");

  const submissions = await prisma.courseAssignmentSubmission.findMany({
    where: {
      assignment: {
        kind: "exam",
        course: { tenantId: tenant.id },
      },
    },
    include: {
      assignment: {
        include: {
          questions: true,
        },
      },
    },
    orderBy: { submittedAt: "asc" },
  });

  let reconstructable = 0;
  let skippedExisting = 0;
  const unreconstructable: Array<{ submissionId: string; reason: string }> = [];

  for (const submission of submissions) {
    const existing = await prisma.assessmentAttempt.findFirst({
      where: {
        tenantId: tenant.id,
        studentId: submission.studentId,
        assessmentType: "EXAM",
        assessmentId: submission.assignmentId,
      },
      select: { id: true },
    });
    if (existing) {
      skippedExisting += 1;
      continue;
    }

    let content: {
      answers?: Record<string, unknown>;
      graded?: Record<string, { answer?: unknown; correct?: boolean }>;
    };
    try {
      content = JSON.parse(submission.content ?? "{}");
    } catch {
      unreconstructable.push({
        submissionId: submission.id,
        reason: "invalid submission JSON",
      });
      continue;
    }

    const graded = content.graded ?? {};
    const questions = submission.assignment.questions;
    if (
      questions.length === 0 ||
      questions.some((question) => typeof graded[question.id]?.correct !== "boolean")
    ) {
      unreconstructable.push({
        submissionId: submission.id,
        reason: "exact per-question correctness is unavailable",
      });
      continue;
    }

    const correctCount = questions.filter((question) => graded[question.id].correct).length;
    const wrongCount = questions.filter(
      (question) =>
        !graded[question.id].correct &&
        graded[question.id].answer !== null &&
        graded[question.id].answer !== undefined &&
        String(graded[question.id].answer).trim() !== "",
    ).length;
    const unansweredCount = questions.length - correctCount - wrongCount;
    const totalScore = questions.reduce(
      (sum, question) => sum + (Number(question.points) || 1),
      0,
    );
    const earnedScore = questions.reduce(
      (sum, question) =>
        sum + (graded[question.id].correct ? Number(question.points) || 1 : 0),
      0,
    );
    reconstructable += 1;

    if (execute) {
      await recordAssessmentAttemptAndPoints({
        tenantId: tenant.id,
        studentId: submission.studentId,
        assessmentType: "EXAM",
        assessmentId: submission.assignmentId,
        courseId: submission.assignment.courseId,
        title: submission.assignment.title,
        attemptNumber: 1,
        submittedAt: submission.submittedAt,
        scorePercent: totalScore > 0 ? (earnedScore / totalScore) * 100 : 0,
        earnedScore,
        totalScore,
        correctCount,
        wrongCount,
        unansweredCount,
        answers: content.answers ?? {},
      });
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: execute ? "executed" : "dry-run",
        totalSubmissions: submissions.length,
        reconstructable,
        skippedExisting,
        unreconstructable,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
