"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateMathapexHeroSchema = exports.importExamQuestionsSchema = exports.createExamQuestionSchema = exports.reorderQuestionBankSchema = exports.reorderMathApexTestQuestionsSchema = exports.importMathApexTestQuestionsSchema = exports.updateMathApexTestSchema = exports.createMathApexTestQuestionSchema = exports.createMathApexTestSchema = exports.updateMathApexBookSchema = exports.createMathApexBookSchema = exports.sendNotificationSchema = exports.updateExamSchema = exports.createExamSchema = exports.importRecommendationsSchema = exports.updateContentSchema = exports.createContentSchema = exports.updateRolePermissionsSchema = exports.updateRoleSchema = exports.createRoleSchema = exports.settingsGroupSchema = exports.listEnrollmentsQuerySchema = exports.manualEnrollSchema = exports.updateCourseStatusSchema = exports.updateInstructorStatusSchema = exports.commissionConfigSchema = exports.revenueShareSchema = exports.listUsersQuerySchema = exports.updateUserStatusSchema = exports.resetPasswordSchema = exports.updateUserSchema = exports.createUserSchema = void 0;
const zod_1 = require("zod");
const userRoleEnum = zod_1.z.enum(['ADMIN', 'INSTRUCTOR', 'TEACHER', 'STUDENT', 'PARENT']);
const userRoleSchema = zod_1.z.preprocess((v) => (typeof v === 'string' ? v.toUpperCase() : v), userRoleEnum);
const userStatusEnum = zod_1.z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING']);
const userStatusSchema = zod_1.z.preprocess((v) => (typeof v === 'string' ? v.toUpperCase() : v), userStatusEnum);
const courseStatusEnum = zod_1.z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'HIDDEN', 'UPCOMING']);
const contentTypeEnum = zod_1.z.enum(['BANNER', 'PAGE', 'BLOG', 'FAQ', 'TRAINER', 'RECOMMENDATION']);
const notificationTargetEnum = zod_1.z.enum(['all', 'students', 'teachers', 'instructors', 'parents', 'admins', 'specific']);
exports.createUserSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Name is required').max(100),
    email: zod_1.z.string().email('Invalid email'),
    password: zod_1.z.string().min(8, 'Password must be at least 8 characters'),
    role: userRoleSchema,
    country: zod_1.z.string().max(100).optional(),
    /** Shown on instructor/teacher cards on the site */
    bio: zod_1.z.string().max(2000).optional(),
    /** School grade (1–12) — required for TMC Edu students */
    grade: zod_1.z.string().optional(),
    /** Parent phone number — used for Dr Mohamed Waleed students */
    parentPhone: zod_1.z.string().max(20).optional(),
});
exports.updateUserSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(100).optional(),
    email: zod_1.z.string().email().optional(),
    role: userRoleSchema.optional(),
    country: zod_1.z.string().max(100).optional(),
    phone: zod_1.z.string().max(50).optional(),
    bio: zod_1.z.union([zod_1.z.string().max(2000), zod_1.z.null()]).optional(),
    grade: zod_1.z.string().optional().nullable(),
    parentPhone: zod_1.z.string().max(20).optional().nullable(),
});
exports.resetPasswordSchema = zod_1.z.object({
    newPassword: zod_1.z.string().min(8, 'Password must be at least 8 characters'),
});
exports.updateUserStatusSchema = zod_1.z.object({
    status: userStatusSchema,
});
exports.listUsersQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().min(1).optional(),
    limit: zod_1.z.coerce.number().min(1).max(100).optional(),
    search: zod_1.z.string().optional(),
    role: zod_1.z.string().optional().transform((v) => (v ? v.toUpperCase() : undefined)),
    status: zod_1.z.string().optional().transform((v) => (v ? v.toUpperCase() : undefined)),
});
exports.revenueShareSchema = zod_1.z.object({
    revenueShare: zod_1.z.number().min(0).max(100),
});
const tierSchema = zod_1.z.object({
    from: zod_1.z.number().min(1),
    to: zod_1.z.number().nullable(),
    amount: zod_1.z.number().min(0),
});
exports.commissionConfigSchema = zod_1.z.object({
    type: zod_1.z.enum(['percentage', 'per_student', 'tiered']),
    percentage: zod_1.z.number().min(0).max(100).optional(),
    amountPerStudent: zod_1.z.number().min(0).optional(),
    tiers: zod_1.z.array(tierSchema).optional(),
});
exports.updateInstructorStatusSchema = zod_1.z.object({
    status: userStatusSchema,
});
exports.updateCourseStatusSchema = zod_1.z.object({
    status: courseStatusEnum,
});
exports.manualEnrollSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid('Invalid user ID'),
    courseId: zod_1.z.string().uuid('Invalid course ID'),
});
exports.listEnrollmentsQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().min(1).optional(),
    limit: zod_1.z.coerce.number().min(1).max(100).optional(),
    search: zod_1.z.string().optional(),
    status: zod_1.z.enum(['ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED']).optional(),
});
exports.settingsGroupSchema = zod_1.z.union([
    zod_1.z.object({ settings: zod_1.z.record(zod_1.z.union([zod_1.z.string(), zod_1.z.number(), zod_1.z.boolean()])) }),
    zod_1.z.record(zod_1.z.union([zod_1.z.string(), zod_1.z.number(), zod_1.z.boolean()])),
]).transform((data) => ({
    settings: data.settings ?? data,
}));
exports.createRoleSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Name is required').max(100),
    description: zod_1.z.string().max(500).optional(),
});
exports.updateRoleSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(100).optional(),
    description: zod_1.z.string().max(500).optional(),
});
exports.updateRolePermissionsSchema = zod_1.z.object({
    permissionIds: zod_1.z.array(zod_1.z.string().uuid()).optional(),
    permissions: zod_1.z.array(zod_1.z.string().min(1)).optional(),
    /** RBAC module access levels: { "rbac.Categories": "full", ... } */
    rbacAccess: zod_1.z.record(zod_1.z.enum(['full', 'view', 'own', 'none'])).optional(),
});
exports.createContentSchema = zod_1.z.object({
    type: contentTypeEnum,
    title: zod_1.z.string().min(1, 'Title is required').max(200),
    titleAr: zod_1.z.string().max(200).optional(),
    content: zod_1.z.string().optional(),
    contentAr: zod_1.z.string().optional(),
    slug: zod_1.z.string().max(200).optional(),
    image: zod_1.z.string().optional(),
    status: zod_1.z.string().optional(),
    position: zod_1.z.number().optional(),
    category: zod_1.z.string().optional(),
    author: zod_1.z.string().optional(),
    showInNavbar: zod_1.z.boolean().optional(),
    navLabel: zod_1.z.string().max(120).optional(),
    navLabelAr: zod_1.z.string().max(120).optional(),
    navParentId: zod_1.z.string().uuid().nullable().optional(),
    question: zod_1.z.string().optional(),
    questionAr: zod_1.z.string().optional(),
    answer: zod_1.z.string().optional(),
    answerAr: zod_1.z.string().optional(),
});
exports.updateContentSchema = exports.createContentSchema.partial();
exports.importRecommendationsSchema = zod_1.z.object({
    rows: zod_1.z.array(zod_1.z.record(zod_1.z.unknown())).optional(),
    csv: zod_1.z.string().optional(),
    publish: zod_1.z.boolean().optional(),
}).refine((d) => (d.rows && d.rows.length > 0) || (d.csv && d.csv.trim().length > 0), {
    message: 'Provide rows or csv',
});
exports.createExamSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required').max(200),
    titleAr: zod_1.z.string().max(200).optional(),
    courseId: zod_1.z.string().uuid().optional(),
    classId: zod_1.z.string().uuid().optional(),
    instructions: zod_1.z.string().optional(),
    duration: zod_1.z.number().min(1).optional(),
    maxAttempts: zod_1.z.number().min(0).optional(),
    passingScore: zod_1.z.number().min(0).max(100).optional(),
    status: zod_1.z.string().optional(),
    startDate: zod_1.z.coerce.date().optional(),
    endDate: zod_1.z.coerce.date().optional(),
    showCorrectAnswer: zod_1.z.boolean().optional(),
    randomizeQuestions: zod_1.z.boolean().optional(),
    randomizeOptions: zod_1.z.boolean().optional(),
});
exports.updateExamSchema = exports.createExamSchema.partial();
exports.sendNotificationSchema = zod_1.z.object({
    target: notificationTargetEnum,
    title: zod_1.z.string().min(1, 'Title is required').max(200),
    message: zod_1.z.string().min(1, 'Message is required'),
    type: zod_1.z.string().optional(),
    userIds: zod_1.z.array(zod_1.z.string().uuid()).optional(),
    targetEmail: zod_1.z.string().email().optional(),
});
exports.createMathApexBookSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required').max(200),
    titleAr: zod_1.z.string().max(200).optional().nullable(),
    coverUrl: zod_1.z.string().optional().nullable(),
    pdfUrl: zod_1.z.string().min(1, 'PDF URL is required'),
    position: zod_1.z.coerce.number().int().min(0).optional(),
    status: zod_1.z.enum(['active', 'inactive']).optional(),
});
exports.updateMathApexBookSchema = exports.createMathApexBookSchema.partial();
exports.createMathApexTestSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required').max(200),
    titleAr: zod_1.z.string().max(200).optional().nullable(),
    coverUrl: zod_1.z.string().optional().nullable(),
    pdfUrl: zod_1.z.string().optional().nullable(),
    examMonth: zod_1.z.coerce.number().int().min(1).max(12),
    examYear: zod_1.z.coerce.number().int().min(2000).max(2100),
    duration: zod_1.z.coerce.number().int().min(1).max(600).optional(),
    passingScore: zod_1.z.coerce.number().min(0).max(100).optional(),
    maxAttempts: zod_1.z.coerce.number().int().min(0).max(100).optional(),
    retakeUntilPass: zod_1.z.coerce.boolean().optional(),
    randomizeQuestions: zod_1.z.coerce.boolean().optional(),
    randomizeOptions: zod_1.z.coerce.boolean().optional(),
    category: zod_1.z.string().max(200).optional().nullable(),
    region: zod_1.z.string().max(120).optional().nullable(),
    /** When true (default), also create empty Module 1 + Module 2 child tests under this Past Trial. */
    createModules: zod_1.z.coerce.boolean().optional(),
    module1Title: zod_1.z.string().max(200).optional().nullable(),
    module2Title: zod_1.z.string().max(200).optional().nullable(),
    position: zod_1.z.coerce.number().int().min(0).optional(),
    status: zod_1.z.enum(['active', 'inactive']).optional(),
    questionBankItemIds: zod_1.z.array(zod_1.z.string().uuid()).optional(),
    /** Assign existing tests as modules instead of auto-creating (optional). */
    module1TestId: zod_1.z.string().uuid().optional().nullable(),
    module2TestId: zod_1.z.string().uuid().optional().nullable(),
    manualQuestions: zod_1.z
        .array(zod_1.z.object({
        question: zod_1.z.string().optional().nullable(),
        questionAr: zod_1.z.string().optional().nullable(),
        questionImageUrl: zod_1.z.string().optional().nullable(),
        type: zod_1.z.enum(['multiple_choice', 'true_false', 'short_answer', 'multiple_short_answer']).optional(),
        options: zod_1.z.string().min(1),
        correctAnswer: zod_1.z.string().optional().nullable(),
        points: zod_1.z.coerce.number().int().min(1).optional(),
    }))
        .optional(),
});
exports.createMathApexTestQuestionSchema = zod_1.z.object({
    question: zod_1.z.string().optional().nullable(),
    questionAr: zod_1.z.string().optional().nullable(),
    questionImageUrl: zod_1.z.string().optional().nullable(),
    type: zod_1.z.enum(['multiple_choice', 'true_false', 'short_answer', 'multiple_short_answer']).optional(),
    options: zod_1.z.string().min(1),
    correctAnswer: zod_1.z.string().optional().nullable(),
    points: zod_1.z.coerce.number().int().min(1).optional(),
    category: zod_1.z.string().optional().nullable(),
    difficulty: zod_1.z.enum(['easy', 'medium', 'hard']).optional().nullable(),
    answerExplanation: zod_1.z.string().optional().nullable(),
});
exports.updateMathApexTestSchema = exports.createMathApexTestSchema.partial();
exports.importMathApexTestQuestionsSchema = zod_1.z.object({
    questionBankItemIds: zod_1.z.array(zod_1.z.string().uuid()).min(1),
});
exports.reorderMathApexTestQuestionsSchema = zod_1.z.object({
    questionIds: zod_1.z.array(zod_1.z.string().uuid()).min(1),
});
exports.reorderQuestionBankSchema = zod_1.z.object({
    category: zod_1.z.string().nullable().optional(),
    folderId: zod_1.z.string().nullable().optional(),
    itemIds: zod_1.z.array(zod_1.z.string().uuid()).min(1),
});
exports.createExamQuestionSchema = zod_1.z.object({
    question: zod_1.z.string().optional().nullable(),
    questionAr: zod_1.z.string().optional().nullable(),
    questionImageUrl: zod_1.z.string().optional().nullable(),
    type: zod_1.z.enum(['multiple_choice', 'true_false', 'short_answer', 'multi_select', 'multiple_short_answer']).optional(),
    options: zod_1.z.string().min(1),
    correctAnswer: zod_1.z.string().optional().nullable(),
    points: zod_1.z.coerce.number().int().min(1).optional(),
    category: zod_1.z.string().optional().nullable(),
    difficulty: zod_1.z.enum(['easy', 'medium', 'hard']).optional().nullable(),
    answerExplanation: zod_1.z.string().optional().nullable(),
});
exports.importExamQuestionsSchema = zod_1.z.object({
    questionBankItemIds: zod_1.z.array(zod_1.z.string().uuid()).min(1),
});
exports.updateMathapexHeroSchema = zod_1.z.object({
    hero_badge: zod_1.z.string().max(500).optional(),
    hero_badge_en: zod_1.z.string().max(500).optional(),
    hero_title: zod_1.z.string().max(500).optional(),
    hero_title_en: zod_1.z.string().max(500).optional(),
    hero_subtitle: zod_1.z.string().max(4000).optional(),
    hero_subtitle_en: zod_1.z.string().max(4000).optional(),
    hero_image: zod_1.z.string().max(2000).optional(),
});
