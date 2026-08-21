/**
 * Temporary integration test for comprehensive exam retakes.
 * Run: node scripts/test-exam-retake.mjs
 */
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, '../.env');
const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')];
    }),
);

const prisma = new PrismaClient();
const JWT_SECRET = env.JWT_SECRET;
const API = `http://127.0.0.1:${env.PORT || 3121}`;
const TEST_TAG = 'retake-test-' + Date.now();

function assert(cond, msg) {
  if (!cond) throw new Error('FAIL: ' + msg);
  console.log('PASS:', msg);
}

function canRetake(maxAttempts, existingResult) {
  const attemptsUsed = existingResult?.attempts ?? 0;
  return !existingResult || (maxAttempts ?? 2) > attemptsUsed;
}

async function api(path, { method = 'GET', token, body, host = 'e.anmka.com' } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Tenant-Host': host,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function main() {
  console.log('\n=== Exam retake integration test ===\n');

  // 1. Logic unit checks (frontend rule)
  assert(canRetake(3, null) === true, 'first attempt allowed');
  assert(canRetake(3, { attempts: 1 }) === true, 'retake allowed when 1/3 used');
  assert(canRetake(3, { attempts: 3 }) === false, 'blocked when 3/3 used');
  assert(canRetake(2, { attempts: 2 }) === false, 'blocked when 2/2 used');
  assert(canRetake(5, { attempts: 1 }) === true, 'retake allowed when 1/5 used');

  // 2. Seed DB
  const enrollment = await prisma.enrollment.findFirst({
    where: { status: 'ACTIVE' },
    include: { user: true, course: true },
  });
  assert(!!enrollment, 'found active enrollment for seeding');

  const studentId = enrollment.userId;
  const courseId = enrollment.courseId;
  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { sessionVersion: true, email: true, tenantId: true },
  });
  const tenant = student?.tenantId
    ? await prisma.tenant.findUnique({
        where: { id: student.tenantId },
        select: { subdomain: true, customDomain: true },
      })
    : null;
  const apiHost =
    tenant?.customDomain ||
    (tenant?.subdomain ? `${tenant.subdomain}.e.anmka.com` : 'e.anmka.com');
  const token = jwt.sign(
    { userId: studentId, role: 'STUDENT', sv: student?.sessionVersion ?? 0 },
    JWT_SECRET,
    { expiresIn: '1h' },
  );

  const exam = await prisma.comprehensiveExam.create({
    data: {
      courseId,
      title: `${TEST_TAG} exam`,
      titleAr: 'اختبار إعادة المحاولة',
      maxAttempts: 3,
      status: 'active',
      questions: {
        create: [
          {
            question: '2+2=?',
            type: 'multiple_choice',
            options: JSON.stringify([
              { id: 'a', text: '3', isCorrect: false },
              { id: 'b', text: '4', isCorrect: true },
            ]),
            correctAnswer: 'b',
            points: 10,
            order: 0,
          },
        ],
      },
    },
    include: { questions: true },
  });

  await prisma.comprehensiveExamResult.create({
    data: {
      comprehensiveExamId: exam.id,
      studentId,
      score: 0,
      passed: false,
      attempts: 1,
    },
  });

  console.log('Seeded exam:', exam.id, 'student:', enrollment.user.email, 'host:', apiHost);

  try {
    // 3. GET exam — should return existing result but still allow retake
    const getRes = await api(`/api/users/comprehensive-exams/${exam.id}`, { token, host: apiHost });
    assert(getRes.status === 200, `GET exam returns 200 (got ${getRes.status})`);
    const examData = getRes.json?.data ?? getRes.json;
    assert(!!examData?.existingResult, 'GET returns existingResult');
    assert(examData.existingResult.attempts === 1, 'existingResult.attempts is 1');
    assert(examData.maxAttempts === 3, 'maxAttempts is 3');
    assert(
      canRetake(examData.maxAttempts, examData.existingResult),
      'canRetake true for student with 1/3 attempts',
    );

    // 4. POST complete — retake should succeed
    const qId = exam.questions[0].id;
    const completeRes = await api(`/api/users/comprehensive-exams/${exam.id}/complete`, {
      method: 'POST',
      token,
      host: apiHost,
      body: { answers: [{ questionId: qId, answer: 'b' }] },
    });
    assert(completeRes.status === 200, `retake submit returns 200 (got ${completeRes.status})`);
    if (completeRes.json?.error) throw new Error(completeRes.json.error);

    const updated = await prisma.comprehensiveExamResult.findUnique({
      where: {
        comprehensiveExamId_studentId: { comprehensiveExamId: exam.id, studentId },
      },
    });
    assert(updated?.attempts === 2, `attempts incremented to 2 (got ${updated?.attempts})`);
    assert((updated?.score ?? 0) > 0, 'score updated on retake');

    // 5. Third attempt should still work
    const thirdRes = await api(`/api/users/comprehensive-exams/${exam.id}/complete`, {
      method: 'POST',
      token,
      host: apiHost,
      body: { answers: [{ questionId: qId, answer: 'b' }] },
    });
    assert(thirdRes.status === 200, `third attempt returns 200 (got ${thirdRes.status})`);

    const afterThird = await prisma.comprehensiveExamResult.findUnique({
      where: {
        comprehensiveExamId_studentId: { comprehensiveExamId: exam.id, studentId },
      },
    });
    assert(afterThird?.attempts === 3, `attempts is 3 after third try (got ${afterThird?.attempts})`);

    // 6. Fourth attempt should be blocked
    const fourthRes = await api(`/api/users/comprehensive-exams/${exam.id}/complete`, {
      method: 'POST',
      token,
      host: apiHost,
      body: { answers: [{ questionId: qId, answer: 'b' }] },
    });
    assert(fourthRes.status === 400, `fourth attempt blocked with 400 (got ${fourthRes.status})`);

    // 7. Built frontend contains fixed retake logic
    const { readFileSync: read } = await import('fs');
    const builtChunk = read(
      resolve(__dirname, '../../.next/static/chunks/app/dashboard/comprehensive-exams/[id]/page-54ac52d6313dbae2.js'),
      'utf8',
    );
    assert(
      builtChunk.includes('maxAttempts') && builtChunk.includes('existingResult?.attempts'),
      'production build includes retake logic',
    );
    assert(!builtChunk.includes('Previous result'), 'production build no longer blocks with "Previous result"');

    console.log('\n=== All tests passed ===\n');
  } finally {
    await prisma.comprehensiveExamResult.deleteMany({ where: { comprehensiveExamId: exam.id } });
    await prisma.comprehensiveExamQuestion.deleteMany({ where: { comprehensiveExamId: exam.id } });
    await prisma.comprehensiveExam.delete({ where: { id: exam.id } });
    console.log('Cleaned up test data.');
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error('\n' + e.message + '\n');
  prisma.$disconnect().finally(() => process.exit(1));
});
