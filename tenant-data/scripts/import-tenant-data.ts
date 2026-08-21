/**
 * Import tenant data from tenant-data/ into a fresh database.
 * Run from project root: npx tsx tenant-data/scripts/import-tenant-data.ts
 *
 * Prerequisites: prisma migrate deploy, backend/.env configured
 */
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const dataDir = path.resolve(__dirname, '../database');

const IMPORT_ORDER = [
  'tenant',
  'user',
  'category',
  'courseLevel',
  'course',
  'chapter',
  'lesson',
  'lessonAttachment',
  'platformSetting',
  'content',
  'enrollment',
  'file',
  'coupon',
  'couponCourse',
  'certificateTemplate',
  'certificate',
  'paymentRequest',
  'order',
  'orderItem',
  'globalPlan',
  'globalSubscription',
  'coursePlan',
  'courseSubscription',
  'demoClassSlot',
  'demoClassBooking',
  'freeWorkshopSlot',
  'freeWorkshopBooking',
  'contactMessage',
  'brochureLead',
  'instructorApplication',
  'consultationLead',
  'activityLog',
  'review',
  'courseDiscussion',
  'inquirySubmission',
  'mathApexBook',
  'mathApexTest',
  'mathApexTestQuestion',
  'platformEvent',
  'platformEventRegistration',
  'userGamificationProfile',
  'gamificationBadge',
  'gamificationChallenge',
  'gamificationReward',
  'gamificationActivityLog',
  'accessLoginCode',
  'refreshToken',
  'instructorProfile',
  'teacherProfile',
  'studentProfile',
  'parentProfile',
  'parentChild',
  'cartItem',
  'wishlistItem',
  'notification',
  'notificationSetting',
  'lessonProgress',
  'lessonNote',
  'quiz',
  'quizAttempt',
  'exam',
  'examResult',
  'questionBankItem',
  'contentBankItem',
  'comprehensiveExam',
  'comprehensiveExamAssignment',
  'comprehensiveExamQuestion',
  'comprehensiveExamResult',
  'courseAssignment',
  'courseAssignmentQuestion',
  'courseAssignmentAssignee',
  'courseAssignmentSubmission',
  'chapterAccess',
  'lessonAccess',
  'bundle',
  'bundleCourse',
  'class',
  'classStudent',
  'assignment',
  'assignmentSubmission',
  'schedule',
  'attendanceRecord',
  'billingRecord',
  'payout',
  'product',
  'productOrder',
  'studentProject',
  'studentEvaluation',
  'teacherStudentSnapshot',
  'conversationMember',
  'message',
  'communityPost',
  'communityComment',
  'communityLike',
  'userBadge',
  'userChallengeProgress',
  'userRewardClaim',
];

function readJson(name: string): any[] {
  const file = path.join(dataDir, `${name}.json`);
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

async function importModel(name: string) {
  const delegate = (prisma as any)[name];
  if (!delegate?.createMany) return;
  const rows = readJson(name);
  if (!rows.length) return;
  const batchSize = 200;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    await delegate.createMany({ data: batch, skipDuplicates: true });
  }
  console.log(`Imported ${rows.length} ${name} rows`);
}

async function main() {
  const tenantRows = readJson('tenant');
  if (!tenantRows.length) throw new Error('tenant.json missing');
  await prisma.tenant.create({ data: tenantRows[0] });
  console.log('Imported tenant');

  for (const name of IMPORT_ORDER) {
    if (name === 'tenant') continue;
    await importModel(name);
  }

  const paymentPath = path.resolve(__dirname, '../payment-settings.json');
  if (fs.existsSync(paymentPath)) {
    const payment = JSON.parse(fs.readFileSync(paymentPath, 'utf8'));
    const tenantId = tenantRows[0].id;
    const entries = [
      ['fawaterak_enabled', String(payment.fawaterakEnabled === true)],
      ['fawaterak_api_key', payment.fawaterakApiKey || ''],
      ['fawaterak_secret_key', payment.fawaterakSecretKey || ''],
      ['fawaterak_merchant_code', payment.fawaterakMerchantCode || ''],
    ];
    for (const [key, value] of entries) {
      await prisma.platformSetting.upsert({
        where: { key_tenantId: { key, tenantId } },
        update: { value, group: 'payment' },
        create: { key, value, group: 'payment', tenantId },
      });
    }
    console.log('Restored Fawaterak payment settings');
  }

  console.log('Import complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
