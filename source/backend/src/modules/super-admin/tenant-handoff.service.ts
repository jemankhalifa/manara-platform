import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import os from 'os';
import AdmZip from 'adm-zip';
import prisma from '../../config/database';

const BASE_DOMAIN = process.env.BASE_DOMAIN || 'e.anmka.com';
const BASE_PROTOCOL = process.env.BASE_PROTOCOL || 'https';
const EXPORT_VERSION = '1.0.0';

const SOURCE_EXCLUDE_DIRS = new Set([
  'node_modules',
  '.next',
  'dist',
  '.git',
  'logs',
  '.cursor',
  'agent-transcripts',
  'uploads',
  'coverage',
  '.turbo',
  'tmp',
]);

const SOURCE_EXCLUDE_FILES = new Set([
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
]);

/** Skip crash dumps, archives, logs, and large media that blow up the handoff ZIP. */
const SOURCE_EXCLUDE_FILE_PATTERNS = [
  /\.zip$/i,
  /\.log$/i,
  /^e-anmka-source/i,
  /^core(\.\d+)?$/i,
  /\.(mp4|webm|mov|avi|mkv|m4v)$/i,
];

/** Individual source files larger than this are skipped (safety net against GB dumps). */
const MAX_SOURCE_FILE_BYTES = 25 * 1024 * 1024;
const DIRECT_TENANT_MODELS = [
  'user',
  'course',
  'category',
  'courseLevel',
  'content',
  'platformSetting',
  'contactMessage',
  'brochureLead',
  'instructorApplication',
  'consultationLead',
  'activityLog',
  'coupon',
  'certificate',
  'certificateTemplate',
  'globalPlan',
  'globalSubscription',
  'coursePlan',
  'courseSubscription',
  'demoClassSlot',
  'demoClassBooking',
  'freeWorkshopSlot',
  'freeWorkshopBooking',
  'paymentRequest',
  'studentProject',
  'file',
  'courseDiscussion',
  'inquirySubmission',
  'mathApexBook',
  'mathApexTest',
  'platformEvent',
  'platformEventRegistration',
  'userGamificationProfile',
  'gamificationBadge',
  'gamificationChallenge',
  'gamificationReward',
  'gamificationActivityLog',
  'accessLoginCode',
] as const;

function getProjectRoot(): string {
  const fromCwd = path.resolve(process.cwd(), '..');
  if (fs.existsSync(path.join(fromCwd, 'package.json')) && fs.existsSync(path.join(fromCwd, 'backend'))) {
    return fromCwd;
  }
  return path.resolve(__dirname, '../../../../..');
}

function shouldExcludeSourceEntry(
  relPath: string,
  isDir: boolean,
  tenantSlug?: string,
): boolean {
  const normalized = relPath.replace(/\\/g, '/');
  const segments = normalized.split('/').filter(Boolean);

  if (segments.some((seg) => SOURCE_EXCLUDE_DIRS.has(seg))) {
    return true;
  }

  // Only include this tenant's public/tenants/<slug> folder — skip other tenants.
  if (segments[0] === 'public' && segments[1] === 'tenants' && segments.length >= 3) {
    if (tenantSlug && segments[2] !== tenantSlug) return true;
  }

  if (!isDir) {
    const base = path.basename(normalized);
    if (SOURCE_EXCLUDE_FILES.has(base)) return true;
    if (normalized === 'backend/.env' || normalized.endsWith('/.env')) return true;
    if (SOURCE_EXCLUDE_FILE_PATTERNS.some((re) => re.test(base))) return true;
  }

  return false;
}

async function copySourceTree(
  srcRoot: string,
  destRoot: string,
  relative = '',
  tenantSlug?: string,
): Promise<void> {
  const current = relative ? path.join(srcRoot, relative) : srcRoot;
  const entries = await fsp.readdir(current, { withFileTypes: true });

  for (const entry of entries) {
    const rel = relative ? path.posix.join(relative.replace(/\\/g, '/'), entry.name) : entry.name;
    if (shouldExcludeSourceEntry(rel, entry.isDirectory(), tenantSlug)) continue;

    const srcPath = path.join(srcRoot, rel);
    const destPath = path.join(destRoot, rel);

    if (entry.isDirectory()) {
      await fsp.mkdir(destPath, { recursive: true });
      await copySourceTree(srcRoot, destRoot, rel, tenantSlug);
    } else if (entry.isFile()) {
      const stat = await fsp.stat(srcPath);
      if (stat.size > MAX_SOURCE_FILE_BYTES) continue;
      await fsp.mkdir(path.dirname(destPath), { recursive: true });
      await fsp.copyFile(srcPath, destPath);
    }
  }
}
function serializeRows(rows: unknown[]): string {
  return JSON.stringify(
    rows,
    (_key, value) => (typeof value === 'bigint' ? value.toString() : value),
    2,
  );
}

async function writeJson(filePath: string, data: unknown): Promise<void> {
  await fsp.mkdir(path.dirname(filePath), { recursive: true });
  const payload = Array.isArray(data) ? serializeRows(data) : JSON.stringify(data, null, 2);
  await fsp.writeFile(filePath, payload, 'utf8');
}

async function exportDirectTenantModels(tenantId: string, dbDir: string): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};

  for (const model of DIRECT_TENANT_MODELS) {
    const delegate = (prisma as Record<string, any>)[model];
    if (!delegate?.findMany) continue;
    const rows = await delegate.findMany({ where: { tenantId } });
    counts[model] = rows.length;
    await writeJson(path.join(dbDir, `${model}.json`), rows);
  }

  return counts;
}

async function exportRelatedModels(
  tenantId: string,
  dbDir: string,
): Promise<{ counts: Record<string, number>; userIds: string[]; courseIds: string[] }> {
  const users = await prisma.user.findMany({ where: { tenantId }, select: { id: true } });
  const courses = await prisma.course.findMany({ where: { tenantId }, select: { id: true } });
  const userIds = users.map((u) => u.id);
  const courseIds = courses.map((c) => c.id);

  const chapters =
    courseIds.length > 0
      ? await prisma.chapter.findMany({ where: { courseId: { in: courseIds } }, select: { id: true } })
      : [];
  const chapterIds = chapters.map((c) => c.id);

  const lessons =
    chapterIds.length > 0
      ? await prisma.lesson.findMany({ where: { chapterId: { in: chapterIds } }, select: { id: true } })
      : [];
  const lessonIds = lessons.map((l) => l.id);

  const userIn = userIds.length > 0 ? { in: userIds } : undefined;
  const courseIn = courseIds.length > 0 ? { in: courseIds } : undefined;
  const chapterIn = chapterIds.length > 0 ? { in: chapterIds } : undefined;
  const lessonIn = lessonIds.length > 0 ? { in: lessonIds } : undefined;

  const relatedQueries: Array<{ name: string; run: () => Promise<unknown[]> }> = [
    {
      name: 'review',
      run: () =>
        prisma.review.findMany({
          where: {
            OR: [
              { tenantId },
              ...(courseIn ? [{ courseId: courseIn }] : []),
            ],
          },
        }),
    },
    ...(userIn
      ? [
          { name: 'refreshToken', run: () => prisma.refreshToken.findMany({ where: { userId: userIn } }) },
          { name: 'instructorProfile', run: () => prisma.instructorProfile.findMany({ where: { userId: userIn } }) },
          { name: 'teacherProfile', run: () => prisma.teacherProfile.findMany({ where: { userId: userIn } }) },
          { name: 'studentProfile', run: () => prisma.studentProfile.findMany({ where: { userId: userIn } }) },
          { name: 'parentProfile', run: () => prisma.parentProfile.findMany({ where: { userId: userIn } }) },
          {
            name: 'parentChild',
            run: () =>
              prisma.parentChild.findMany({
                where: { OR: [{ parentId: userIn }, { childId: userIn }] },
              }),
          },
          { name: 'enrollment', run: () => prisma.enrollment.findMany({ where: { userId: userIn } }) },
          { name: 'cartItem', run: () => prisma.cartItem.findMany({ where: { userId: userIn } }) },
          { name: 'order', run: () => prisma.order.findMany({ where: { userId: userIn } }) },
          { name: 'wishlistItem', run: () => prisma.wishlistItem.findMany({ where: { userId: userIn } }) },
          { name: 'notification', run: () => prisma.notification.findMany({ where: { userId: userIn } }) },
          { name: 'notificationSetting', run: () => prisma.notificationSetting.findMany({ where: { userId: userIn } }) },
          { name: 'lessonProgress', run: () => prisma.lessonProgress.findMany({ where: { userId: userIn } }) },
          { name: 'lessonNote', run: () => prisma.lessonNote.findMany({ where: { userId: userIn } }) },
          { name: 'quizAttempt', run: () => prisma.quizAttempt.findMany({ where: { userId: userIn } }) },
          { name: 'examResult', run: () => prisma.examResult.findMany({ where: { studentId: userIn } }) },
          {
            name: 'comprehensiveExamResult',
            run: () => prisma.comprehensiveExamResult.findMany({ where: { studentId: userIn } }),
          },
          { name: 'classStudent', run: () => prisma.classStudent.findMany({ where: { studentId: userIn } }) },
          {
            name: 'assignmentSubmission',
            run: () => prisma.assignmentSubmission.findMany({ where: { studentId: userIn } }),
          },
          {
            name: 'attendanceRecord',
            run: () =>
              prisma.attendanceRecord.findMany({
                where: { classStudent: { studentId: userIn } },
              }),
          },
          { name: 'billingRecord', run: () => prisma.billingRecord.findMany({ where: { userId: userIn } }) },
          { name: 'payout', run: () => prisma.payout.findMany({ where: { userId: userIn } }) },
          { name: 'productOrder', run: () => prisma.productOrder.findMany({ where: { userId: userIn } }) },
          { name: 'userBadge', run: () => prisma.userBadge.findMany({ where: { userId: userIn } }) },
          {
            name: 'userChallengeProgress',
            run: () => prisma.userChallengeProgress.findMany({ where: { userId: userIn } }),
          },
          { name: 'userRewardClaim', run: () => prisma.userRewardClaim.findMany({ where: { userId: userIn } }) },
          {
            name: 'studentEvaluation',
            run: () =>
              prisma.studentEvaluation.findMany({
                where: {
                  OR: [{ studentId: userIn }, { educatorId: userIn }, ...(courseIn ? [{ courseId: courseIn }] : [])],
                },
              }),
          },
          {
            name: 'teacherStudentSnapshot',
            run: () =>
              prisma.teacherStudentSnapshot.findMany({
                where: { teacherProfile: { userId: userIn } },
              }),
          },
          { name: 'product', run: () => prisma.product.findMany({ where: { sellerId: userIn } }) },
        ]
      : []),
    ...(courseIn
      ? [
          { name: 'chapter', run: () => prisma.chapter.findMany({ where: { courseId: courseIn } }) },
          { name: 'chapterAccess', run: () => prisma.chapterAccess.findMany({ where: { chapter: { courseId: courseIn } } }) },
          { name: 'courseAssignment', run: () => prisma.courseAssignment.findMany({ where: { courseId: courseIn } }) },
          {
            name: 'courseAssignmentQuestion',
            run: () =>
              prisma.courseAssignmentQuestion.findMany({
                where: { assignment: { courseId: courseIn } },
              }),
          },
          {
            name: 'courseAssignmentAssignee',
            run: () =>
              prisma.courseAssignmentAssignee.findMany({
                where: { assignment: { courseId: courseIn } },
              }),
          },
          {
            name: 'courseAssignmentSubmission',
            run: () =>
              prisma.courseAssignmentSubmission.findMany({
                where: { assignment: { courseId: courseIn } },
              }),
          },
          {
            name: 'quiz',
            run: () =>
              prisma.quiz.findMany({
                where: {
                  OR: [
                    ...(lessonIn ? [{ lessonId: lessonIn }] : []),
                    ...(courseIn ? [{ exam: { courseId: courseIn } }] : []),
                  ],
                },
              }),
          },
          { name: 'exam', run: () => prisma.exam.findMany({ where: { courseId: courseIn } }) },
          { name: 'questionBankItem', run: () => prisma.questionBankItem.findMany({ where: { courseId: courseIn } }) },
          { name: 'contentBankItem', run: () => prisma.contentBankItem.findMany({ where: { courseId: courseIn } }) },
          { name: 'comprehensiveExam', run: () => prisma.comprehensiveExam.findMany({ where: { courseId: courseIn } }) },
          {
            name: 'comprehensiveExamAssignment',
            run: () =>
              prisma.comprehensiveExamAssignment.findMany({
                where: {
                  OR: [
                    { studentId: userIn },
                    ...(courseIn ? [{ comprehensiveExam: { courseId: courseIn } }] : []),
                  ],
                },
              }),
          },
          {
            name: 'comprehensiveExamQuestion',
            run: () =>
              prisma.comprehensiveExamQuestion.findMany({
                where: courseIn ? { comprehensiveExam: { courseId: courseIn } } : { id: '__none__' },
              }),
          },
          {
            name: 'bundle',
            run: async () => {
              if (!courseIn) return [];
              const links = await prisma.bundleCourse.findMany({ where: { courseId: courseIn } });
              const bundleIds = [...new Set(links.map((l) => l.bundleId))];
              if (!bundleIds.length) return [];
              return prisma.bundle.findMany({ where: { id: { in: bundleIds } } });
            },
          },
          { name: 'bundleCourse', run: () => prisma.bundleCourse.findMany({ where: { courseId: courseIn } }) },
          {
            name: 'lessonAccess',
            run: () =>
              prisma.lessonAccess.findMany({
                where: {
                  userId: userIn,
                  ...(lessonIn ? { lessonId: lessonIn } : {}),
                },
              }),
          },
          { name: 'class', run: () => prisma.class.findMany({ where: { teacherId: userIn } }) },
          {
            name: 'assignment',
            run: () =>
              prisma.assignment.findMany({
                where: {
                  OR: [{ creatorId: userIn }, { class: { teacherId: userIn } }],
                },
              }),
          },
          { name: 'schedule', run: () => prisma.schedule.findMany({ where: { teacherId: userIn } }) },
          { name: 'demoClassBooking', run: () => prisma.demoClassBooking.findMany({ where: { courseId: courseIn } }) },
        ]
      : []),
    ...(chapterIn
      ? [{ name: 'lesson', run: () => prisma.lesson.findMany({ where: { chapterId: chapterIn } }) }]
      : []),
    ...(lessonIn
      ? [
          { name: 'lessonAttachment', run: () => prisma.lessonAttachment.findMany({ where: { lessonId: lessonIn } }) },
        ]
      : []),
    ...(userIn
      ? [
          {
            name: 'orderItem',
            run: () => prisma.orderItem.findMany({ where: { order: { userId: userIn } } }),
          },
          {
            name: 'conversationMember',
            run: () => prisma.conversationMember.findMany({ where: { userId: userIn } }),
          },
          {
            name: 'message',
            run: () => prisma.message.findMany({ where: { senderId: userIn } }),
          },
          {
            name: 'communityPost',
            run: () => prisma.communityPost.findMany({ where: { authorId: userIn } }),
          },
          {
            name: 'communityComment',
            run: () => prisma.communityComment.findMany({ where: { authorId: userIn } }),
          },
          {
            name: 'communityLike',
            run: () => prisma.communityLike.findMany({ where: { userId: userIn } }),
          },
        ]
      : []),
    {
      name: 'couponCourse',
      run: async () => {
        const coupons = await prisma.coupon.findMany({ where: { tenantId }, select: { id: true } });
        const couponIds = coupons.map((c) => c.id);
        if (!couponIds.length) return [];
        return prisma.couponCourse.findMany({ where: { couponId: { in: couponIds } } });
      },
    },
    {
      name: 'mathApexTestQuestion',
      run: async () => {
        const tests = await prisma.mathApexTest.findMany({ where: { tenantId }, select: { id: true } });
        const testIds = tests.map((t) => t.id);
        if (!testIds.length) return [];
        return prisma.mathApexTestQuestion.findMany({ where: { mathApexTestId: { in: testIds } } });
      },
    },
  ];

  const counts: Record<string, number> = {};
  for (const { name, run } of relatedQueries) {
    const rows = await run();
    counts[name] = rows.length;
    await writeJson(path.join(dbDir, `${name}.json`), rows);
  }

  return { counts, userIds, courseIds };
}

async function getPaymentSettings(tenantId: string) {
  const settings = await prisma.platformSetting.findMany({
    where: {
      tenantId,
      key: { in: ['fawaterak_enabled', 'fawaterak_api_key', 'fawaterak_secret_key', 'fawaterak_merchant_code'] },
    },
  });
  const values = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  return {
    fawaterakEnabled: values.fawaterak_enabled === 'true',
    fawaterakApiKey: values.fawaterak_api_key || '',
    fawaterakSecretKey: values.fawaterak_secret_key || '',
    fawaterakMerchantCode: values.fawaterak_merchant_code || '',
  };
}

function collectUploadPaths(value: unknown, paths: Set<string>): void {
  if (typeof value === 'string') {
    const matches = value.match(/(?:^|["'(])\/uploads\/[^\s"'`)]+/g);
    if (matches) {
      for (const raw of matches) {
        const cleaned = raw.replace(/^["'(]+/, '').replace(/\\/g, '/');
        paths.add(cleaned.replace(/^\//, ''));
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectUploadPaths(item, paths));
    return;
  }
  if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => collectUploadPaths(item, paths));
  }
}

async function copyTenantUploads(
  projectRoot: string,
  tenantId: string,
  uploadsDest: string,
  exportedData: unknown[],
): Promise<number> {
  const uploadPaths = new Set<string>();
  for (const chunk of exportedData) {
    collectUploadPaths(chunk, uploadPaths);
  }

  const files = await prisma.file.findMany({ where: { tenantId }, select: { url: true } });
  for (const file of files) {
    collectUploadPaths(file.url, uploadPaths);
  }

  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (tenant?.logo) collectUploadPaths(tenant.logo, uploadPaths);

  const uploadsRoot = path.join(projectRoot, 'backend', 'uploads');
  let copied = 0;

  for (const rel of uploadPaths) {
    const normalized = rel.replace(/^uploads\//, '');
    const src = path.join(uploadsRoot, normalized);
    const dest = path.join(uploadsDest, normalized);
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) continue;
    await fsp.mkdir(path.dirname(dest), { recursive: true });
    await fsp.copyFile(src, dest);
    copied += 1;
  }

  return copied;
}

function buildReadme(tenant: {
  name: string;
  slug: string;
  subdomain: string;
  customDomain: string | null;
  contactEmail: string | null;
}): string {
  const publicHost = tenant.customDomain || `${tenant.subdomain}.${BASE_DOMAIN}`;
  const publicUrl = `${BASE_PROTOCOL}://${publicHost}`;

  return `# Client Handoff Package — ${tenant.name}

This archive contains the full LMS source code (sanitized) and a complete export of **${tenant.name}** platform data.

## Package contents

- \`source/\` — Next.js frontend + Express backend (no node_modules, no secrets)
- \`tenant-data/\` — Database export (JSON) + payment settings
- \`uploads/\` — Media files for this tenant only
- \`HANDOFF_README.md\` — This file

## Server requirements

- Node.js 20+
- MySQL 8+
- PM2 (recommended) or systemd
- Nginx (recommended for SSL + reverse proxy)

## Quick start

### 1. Install dependencies

\`\`\`bash
cd source
npm install
cd backend && npm install && cd ..
\`\`\`

### 2. Configure environment

\`\`\`bash
cp .env.example .env
cp backend/.env.example backend/.env
\`\`\`

Edit both files:
- Set \`DATABASE_URL\` to your MySQL database
- Generate new \`JWT_SECRET\` and \`JWT_REFRESH_SECRET\` (required — not included for security)
- Set \`BASE_DOMAIN\` and \`FRONTEND_URL\` to your domain: **${publicHost}**

Fawaterak payment keys are included in \`tenant-data/payment-settings.json\` and will be restored by the import script.

### 3. Database setup

\`\`\`bash
cd source/backend
npx prisma migrate deploy
npx tsx ../tenant-data/scripts/import-tenant-data.ts
\`\`\`

### 4. Build and run

\`\`\`bash
cd source
npm run build:backend
npm run build
# Production (example)
cd backend && npx tsx src/index.ts   # port 3121
cd .. && npm run start               # port 3120 (or use PM2)
\`\`\`

Point your domain **${publicHost}** to this server. Configure Nginx to proxy:
- \`/\` → frontend (:3120)
- \`/api\` and \`/uploads\` → backend (:3121)

### 5. Admin login

Use the existing admin credentials from the exported platform. Passwords are exported as secure bcrypt hashes — users keep their current passwords.

Default platform URL after setup: ${publicUrl}

## Support contact

Platform contact email on export: ${tenant.contactEmail || '(not set)'}

---
Exported: ${new Date().toISOString()}
Export version: ${EXPORT_VERSION}
Tenant slug: ${tenant.slug}
`;
}

function buildFrontendEnvExample(host: string): string {
  return `NEXT_PUBLIC_API_URL=${BASE_PROTOCOL}://${host}/api
NEXT_PUBLIC_BASE_DOMAIN=${host.includes('.') && !host.endsWith(BASE_DOMAIN) ? host : BASE_DOMAIN}
NEXT_PUBLIC_BASE_PROTOCOL=${BASE_PROTOCOL}
NEXT_PUBLIC_DESMOS_API_KEY=
`;
}

function buildBackendEnvExample(host: string, payment: Awaited<ReturnType<typeof getPaymentSettings>>): string {
  const baseDomain = host.includes('.') ? host.split('.').slice(-2).join('.') : BASE_DOMAIN;
  return `# Copy to backend/.env and fill in database + JWT secrets
NODE_ENV=production
PORT=3121
DATABASE_URL="mysql://user:password@localhost:3306/your_database"
JWT_SECRET="CHANGE_ME_generate_random_secret"
JWT_REFRESH_SECRET="CHANGE_ME_generate_random_refresh_secret"
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d
FRONTEND_URL="${BASE_PROTOCOL}://${host}"
UPLOAD_DIR="./uploads"
MAX_FILE_SIZE=104857600
BASE_DOMAIN=${baseDomain}
BASE_PROTOCOL=${BASE_PROTOCOL}
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
OPENAI_API_KEY=

# Fawaterak keys (also in tenant-data/payment-settings.json)
# Configure via Super Admin after import, or run import script.
# fawaterak_enabled=${payment.fawaterakEnabled}
`;
}

function buildImportScript(): string {
  return `/**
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
  const file = path.join(dataDir, \`\${name}.json\`);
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
  console.log(\`Imported \${rows.length} \${name} rows\`);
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
`;
}

async function zipDirectoryToFile(dir: string, zipPath: string): Promise<void> {
  const zip = new AdmZip();
  zip.addLocalFolder(dir);
  zip.writeZip(zipPath);
}

export type HandoffExportResult = {
  zipPath: string;
  filename: string;
  /** Call after the response finishes (or on error) to remove temp files. */
  cleanup: () => Promise<void>;
};

export const tenantHandoffService = {
  async exportHandoff(tenantId: string): Promise<HandoffExportResult> {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    const projectRoot = getProjectRoot();
    const tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'tenant-handoff-'));
    let finalized = false;

    const cleanup = async () => {
      await fsp.rm(tempRoot, { recursive: true, force: true }).catch(() => undefined);
    };

    try {
      const packageRoot = path.join(tempRoot, 'package');
      const sourceDest = path.join(packageRoot, 'source');
      const tenantDataDir = path.join(packageRoot, 'tenant-data');
      const dbDir = path.join(tenantDataDir, 'database');
      const uploadsDest = path.join(packageRoot, 'uploads');
      const scriptsDir = path.join(tenantDataDir, 'scripts');

      await fsp.mkdir(packageRoot, { recursive: true });
      await copySourceTree(projectRoot, sourceDest, '', tenant.slug);

      const paymentSettings = await getPaymentSettings(tenantId);
      const publicHost = tenant.customDomain || `${tenant.subdomain}.${BASE_DOMAIN}`;

      await writeJson(path.join(tenantDataDir, 'tenant.json'), tenant);
      await writeJson(path.join(dbDir, 'tenant.json'), [tenant]);
      await writeJson(path.join(tenantDataDir, 'payment-settings.json'), paymentSettings);

      const directCounts = await exportDirectTenantModels(tenantId, dbDir);
      const { counts: relatedCounts } = await exportRelatedModels(tenantId, dbDir);

      const manifest: Record<string, unknown> = {
        exportVersion: EXPORT_VERSION,
        exportedAt: new Date().toISOString(),
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        tenantName: tenant.name,
        subdomain: tenant.subdomain,
        customDomain: tenant.customDomain,
        publicHost,
        recordCounts: { ...directCounts, ...relatedCounts },
      };
      await writeJson(path.join(tenantDataDir, 'manifest.json'), manifest);

      const exportedChunks = [
        tenant,
        await fsp.readFile(path.join(dbDir, 'user.json'), 'utf8').then(JSON.parse).catch(() => []),
        await fsp.readFile(path.join(dbDir, 'course.json'), 'utf8').then(JSON.parse).catch(() => []),
        await fsp.readFile(path.join(dbDir, 'content.json'), 'utf8').then(JSON.parse).catch(() => []),
      ];
      const uploadsCopied = await copyTenantUploads(projectRoot, tenantId, uploadsDest, exportedChunks);

      await fsp.writeFile(path.join(packageRoot, 'HANDOFF_README.md'), buildReadme(tenant), 'utf8');
      await fsp.writeFile(path.join(sourceDest, '.env.example'), buildFrontendEnvExample(publicHost), 'utf8');
      await fsp.writeFile(
        path.join(sourceDest, 'backend', '.env.example'),
        buildBackendEnvExample(publicHost, paymentSettings),
        'utf8',
      );
      await fsp.mkdir(scriptsDir, { recursive: true });
      await fsp.writeFile(path.join(scriptsDir, 'import-tenant-data.ts'), buildImportScript(), 'utf8');

      (manifest.recordCounts as Record<string, number>).uploadsCopied = uploadsCopied;
      await writeJson(path.join(tenantDataDir, 'manifest.json'), manifest);

      const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const filename = `${tenant.slug}-handoff-${date}.zip`;
      const zipPath = path.join(tempRoot, filename);
      await zipDirectoryToFile(packageRoot, zipPath);

      finalized = true;
      return { zipPath, filename, cleanup };
    } catch (error) {
      if (!finalized) await cleanup();
      throw error;
    }
  },
};