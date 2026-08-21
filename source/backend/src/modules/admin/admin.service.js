"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = __importStar(require("../../config/database"));
const helpers_1 = require("../../utils/helpers");
const env_1 = require("../../config/env");
const zoom_service_1 = require("../../services/zoom.service");
const tenant_context_1 = require("../../config/tenant-context");
const video_transcode_service_1 = require("../../services/video-transcode.service");
const access_codes_feature_1 = require("../../lib/access-codes-feature");
const assessment_results_enrichment_1 = require("../../lib/assessment-results-enrichment");
const category_bundle_enrollments_1 = require("../categories/category-bundle-enrollments");
const student_access_policy_1 = require("../../lib/student-access-policy");
const localized_plan_text_1 = require("../../lib/localized-plan-text");
const payment_request_notes_1 = require("../categories/payment-request-notes");
const tmcedu_1 = require("../../lib/tmcedu");
const lesson_homework_submissions_1 = require("../../lib/lesson-homework-submissions");
const tenant_branding_contact_1 = require("../../lib/tenant-branding-contact");
const student_grade_1 = require("../../lib/student-grade");
const drmohamed_waleed_1 = require("../../lib/drmohamed-waleed");
const goals_targets_1 = require("../../lib/goals-targets");
const goals_targets_trial_service_1 = require("../../services/goals-targets-trial.service");
const goals_targets_notifications_service_1 = require("../../services/goals-targets-notifications.service");
const tenant_contact_settings_1 = require("../../lib/tenant-contact-settings");
const platform_purchase_policy_1 = require("../../lib/platform-purchase-policy");
const question_bank_bulk_import_1 = require("../../lib/question-bank-bulk-import");
function formatTimeAgo(date) {
    const sec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (sec < 60)
        return `${sec} sec ago`;
    if (sec < 3600)
        return `${Math.floor(sec / 60)} min ago`;
    if (sec < 86400)
        return `${Math.floor(sec / 3600)} hour${sec >= 7200 ? 's' : ''} ago`;
    if (sec < 2592000)
        return `${Math.floor(sec / 86400)} day${sec >= 172800 ? 's' : ''} ago`;
    return `${Math.floor(sec / 2592000)} month${sec >= 5184000 ? 's' : ''} ago`;
}
function formatTimeAgoAr(date) {
    const sec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (sec < 60)
        return `منذ ${sec} ثانية`;
    if (sec < 3600)
        return `منذ ${Math.floor(sec / 60)} دقيقة`;
    if (sec < 86400)
        return `منذ ${Math.floor(sec / 3600)} ساعة`;
    if (sec < 2592000)
        return `منذ ${Math.floor(sec / 86400)} يوم`;
    return `منذ ${Math.floor(sec / 2592000)} شهر`;
}
function normalizePageSlug(value) {
    if (!value || typeof value !== 'string')
        return undefined;
    const slug = value
        .trim()
        .toLowerCase()
        .replace(/['"]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return slug || undefined;
}
function normalizeContentStatus(value) {
    const s = String(value || 'active').trim().toLowerCase();
    if (['published', 'draft', 'inactive', 'active'].includes(s))
        return s;
    return 'active';
}
async function resolveNavParentId(navParentId, opts) {
    const normalizedType = String(opts.type || '').toUpperCase();
    if (normalizedType !== 'PAGE' || !opts.showInNavbar)
        return null;
    if (!navParentId)
        return null;
    if (opts.contentId && navParentId === opts.contentId) {
        throw new Error('A page cannot be its own nav parent');
    }
    const tenantId = (0, tenant_context_1.getTenantId)();
    const parent = await database_1.default.content.findFirst({
        where: {
            id: navParentId,
            type: 'PAGE',
            showInNavbar: true,
            navParentId: null,
            ...(tenantId ? { tenantId } : { tenantId: null }),
        },
        select: { id: true },
    });
    if (!parent) {
        throw new Error('Nav parent must be a top-level navbar page in the same tenant');
    }
    if (opts.contentId) {
        const childCount = await database_1.default.content.count({
            where: {
                navParentId: opts.contentId,
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
        });
        if (childCount > 0) {
            throw new Error('Pages with navbar sub-links cannot be placed under another nav item');
        }
    }
    return navParentId;
}
function tenantCourseWhere() {
    const tenantId = (0, tenant_context_1.getTenantId)();
    return tenantId ? { tenantId } : { tenantId: null };
}
function tenantUserWhere() {
    const tenantId = (0, tenant_context_1.getTenantId)();
    return tenantId ? { tenantId } : { tenantId: null };
}
/** Attach linked registration/access code (if feature enabled) for admin list UIs. */
async function attachAccessCodesToUsers(users) {
    if (!users.length)
        return users;
    const tenantId = (0, tenant_context_1.getTenantId)();
    if (!tenantId || !(await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
        return users.map((u) => ({ ...u, accessCode: null }));
    }
    const ids = users.map((u) => u.id).filter(Boolean);
    if (!ids.length)
        return users.map((u) => ({ ...u, accessCode: null }));
    const codes = await database_1.default.accessLoginCode.findMany({
        where: { tenantId, userId: { in: ids } },
        select: { userId: true, code: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
    });
    const byUser = new Map();
    for (const row of codes) {
        if (row.userId && !byUser.has(row.userId))
            byUser.set(row.userId, row.code);
    }
    return users.map((u) => ({ ...u, accessCode: byUser.get(u.id) || null }));
}
function tenantActivityLogWhere() {
    const tenantId = (0, tenant_context_1.getTenantId)();
    return tenantId ? { tenantId } : { tenantId: null };
}
function tenantFileWhere() {
    const tenantId = (0, tenant_context_1.getTenantId)();
    return tenantId ? { tenantId } : { tenantId: null };
}
function tenantEnrollmentWhere(extra = {}) {
    return { ...extra, course: tenantCourseWhere() };
}
function tenantOrderWhere(extra = {}) {
    const tenantId = (0, tenant_context_1.getTenantId)();
    return {
        ...extra,
        ...(tenantId
            ? { items: { some: { course: { tenantId } } } }
            : { items: { some: { course: { tenantId: null } } } }),
    };
}
function tenantCertificateWhere(extra = {}) {
    const tenantId = (0, tenant_context_1.getTenantId)();
    const courseWhere = tenantCourseWhere();
    return {
        ...extra,
        ...(tenantId
            ? { OR: [{ tenantId }, { course: courseWhere }] }
            : { OR: [{ tenantId: null }, { course: courseWhere }] }),
    };
}
const bankItemInclude = {
    course: { select: { id: true, title: true, titleAr: true } },
    lesson: { select: { id: true, title: true, titleAr: true } },
    folder: { select: { id: true, name: true, parentId: true } },
};
const LEGACY_QUESTION_BANK_CATEGORIES = ['SAT', 'EST1', 'EST2', 'ACT1', 'ACT2'];
async function resolveQuestionBankFolderPath(folderId) {
    if (!folderId)
        return null;
    const parts = [];
    let currentId = folderId;
    const seen = new Set();
    while (currentId) {
        if (seen.has(currentId))
            break;
        seen.add(currentId);
        const folder = await database_1.default.questionBankFolder.findUnique({
            where: { id: currentId },
            select: { id: true, name: true, parentId: true },
        });
        if (!folder)
            break;
        parts.unshift(folder.name);
        currentId = folder.parentId;
    }
    return parts.length ? parts.join(' / ') : null;
}
async function syncQuestionBankFolderTreeCategories(folderId) {
    const categoryPath = await resolveQuestionBankFolderPath(folderId);
    await database_1.default.questionBankItem.updateMany({
        where: { folderId },
        data: { category: categoryPath },
    });
    const children = await database_1.default.questionBankFolder.findMany({
        where: { parentId: folderId },
        select: { id: true },
    });
    for (const child of children) {
        await syncQuestionBankFolderTreeCategories(child.id);
    }
}
async function assertQuestionBankFolderInTenant(folderId, tenantId) {
    if (!folderId)
        return null;
    const folder = await database_1.default.questionBankFolder.findFirst({
        where: { id: folderId, tenantId },
        select: { id: true, name: true, parentId: true },
    });
    if (!folder)
        throw new Error('Folder not found');
    return folder;
}
async function resolveCourseLessonAssignment(courseId, lessonId) {
    const cId = courseId?.trim() || null;
    const lId = lessonId?.trim() || null;
    if (!cId && !lId)
        return { courseId: null, lessonId: null };
    const tenantId = (0, tenant_context_1.getTenantId)();
    if (lId) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lId },
            include: { chapter: { include: { course: { select: { id: true, tenantId: true } } } } },
        });
        if (!lesson)
            throw new Error('Lesson not found');
        const course = lesson.chapter.course;
        if (tenantId) {
            if (course.tenantId !== tenantId)
                throw new Error('Lesson not found');
        }
        else if (course.tenantId !== null) {
            throw new Error('Lesson not found');
        }
        if (cId && cId !== lesson.chapter.courseId) {
            throw new Error('Lesson does not belong to the selected course');
        }
        return { courseId: lesson.chapter.courseId, lessonId: lId };
    }
    const course = await database_1.default.course.findFirst({
        where: tenantId ? { id: cId, tenantId } : { id: cId, tenantId: null },
        select: { id: true },
    });
    if (!course)
        throw new Error('Course not found');
    return { courseId: cId, lessonId: null };
}
async function syncFileToLessonAttachment(file) {
    if (!file.lessonId)
        return;
    const url = file.url.startsWith('/') ? file.url : `/${file.url}`;
    const attType = file.type || 'OTHER';
    const existing = await database_1.default.lessonAttachment.findFirst({
        where: { lessonId: file.lessonId, url },
    });
    if (existing) {
        await database_1.default.lessonAttachment.update({
            where: { id: existing.id },
            data: { name: file.name, type: attType },
        });
    }
    else {
        await database_1.default.lessonAttachment.create({
            data: { lessonId: file.lessonId, name: file.name, url, type: attType, size: 0 },
        });
    }
}
const CURRENCY_SYMBOLS = {
    USD: { symbol: '$', position: 'before' },
    SAR: { symbol: '﷼', position: 'after' },
    AED: { symbol: 'د.إ', position: 'before' },
    EGP: { symbol: 'ج.م', position: 'after' },
    SDG: { symbol: 'ج.س', position: 'after' },
    EUR: { symbol: '€', position: 'before' },
    GBP: { symbol: '£', position: 'before' },
};
const SALT_ROUNDS = 10;
const SETTING_GROUPS = ['general', 'email', 'payment', 'appearance', 'branding', 'store', 'features', 'course_controls', 'zoom', 'teams', 'ai', 'gamification'];
const MASKED_SECRET_VALUE = '********';
function parseTenantGeneralSettingsJson(val) {
    if (!val?.trim())
        return {};
    try {
        const parsed = JSON.parse(val);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed;
        }
        return {};
    }
    catch {
        return {};
    }
}
/** Shallow-merge `patch` into existing tenant.generalSettings JSON without dropping other keys (e.g. chapter/category purchase). */
function mergeTenantGeneralSettingsPatch(existingRaw, patch) {
    const prev = parseTenantGeneralSettingsJson(existingRaw);
    return JSON.stringify({ ...prev, ...patch });
}
const SETTING_KEYS = {
    general: [
        'platform_name',
        'site_url',
        'default_language',
        'currency',
        'timezone',
        'support_email',
    ],
    store: [
        'store_enabled',
    ],
    features: [
        'instructors_enabled',
        'video_watermark_enabled',
        'chat_enabled',
    ],
    course_controls: [
        'course_age',
        'course_level',
        'course_details',
        'course_learning_outcomes',
        'course_duration',
        'demo_class_booking',
    ],
    gamification: [
        'leaderboard_enabled',
        'challenges_enabled',
        'rewards_enabled',
        'xp_lesson_complete',
        'xp_course_complete',
        'xp_exam_pass',
        'xp_daily_login',
        'xp_certificate',
        'xp_view_recap_video',
        'xp_finish_profile',
        'xp_upload_social_profiles',
        'xp_completed_level',
        'xp_completed_grade',
        'xp_upload_photo',
        'xp_upload_password',
        'xp_submit_project',
        'xp_upload_project_presentation',
        'xp_session_join_on_time',
        'xp_community_announcement',
        'xp_subscription_renewal_3m',
        'xp_subscription_renewal_6m',
        'xp_subscription_renewal_12m',
        'xp_quiz_24h_score_5_6',
        'xp_quiz_24h_score_7_9',
        'xp_session_quiz_24h_1_3',
        'xp_session_quiz_24h_2_3',
    ],
    zoom: [
        'zoom_client_id',
        'zoom_client_secret',
        'zoom_account_id',
    ],
    teams: [
        'teams_enabled',
        'teams_client_id',
        'teams_client_secret',
        'teams_azure_tenant_id',
    ],
    ai: [
        'ai_enabled',
        'ai_provider',
        'ai_api_key',
        'ai_model',
        'ai_system_prompt',
        'ai_temperature',
    ],
    payment: [
        'stripe_enabled',
        'paypal_enabled',
        'tap_enabled',
        'fawaterak_enabled',
        'admin_approval_enabled',
        'coupon_enabled',
        'fawaterak_api_key',
        'fawaterak_secret_key',
        'fawaterak_merchant_code',
        'platform_commission_rate',
        'tax_rate',
        'video_storage_rate_per_gb',
        'stripePublicKey',
        'stripeSecretKey',
        'manual_payment_config',
        'student_access_mode',
        'student_access_duration_days',
        'subscription_expiry_alert_days',
    ],
    email: [
        'provider',
        'from_email',
        'smtp_host',
        'smtp_port',
        'smtp_username',
        'smtp_password',
    ],
    appearance: [
        'primary_color',
        'secondary_color',
        'font',
        'button_style',
        'custom_css',
    ],
    branding: [
        'platformName',
        'logo',
        'headerColor',
        'footerColor',
        'contactPhone',
        'contactEmail',
        'contactAddress',
        'whatsapp',
        'socialTwitter',
        'socialLinkedin',
        'socialYoutube',
        'socialFacebook',
        'socialInstagram',
        'contact_addresses_json',
    ],
};
function applyContactMapFromSiteContent(sc, target) {
    delete target.contact_map_lat;
    delete target.contact_map_lng;
    delete target.contact_map_zoom;
    if (sc?.contact_map_lat != null && String(sc.contact_map_lat).trim()) {
        target.contact_map_lat = String(sc.contact_map_lat);
    }
    if (sc?.contact_map_lng != null && String(sc.contact_map_lng).trim()) {
        target.contact_map_lng = String(sc.contact_map_lng);
    }
    if (sc?.contact_map_zoom != null && String(sc.contact_map_zoom).trim()) {
        target.contact_map_zoom = String(sc.contact_map_zoom);
    }
}
exports.adminService = {
    // Keep VARCHAR-like fields safe for utf8mb4 byte-limited columns.
    _truncateUtf8(input, maxBytes = 120) {
        if (typeof input !== 'string')
            return input;
        const raw = input.trim();
        if (!raw)
            return '';
        if (Buffer.byteLength(raw, 'utf8') <= maxBytes)
            return raw;
        let out = '';
        for (const ch of raw) {
            const next = out + ch;
            if (Buffer.byteLength(next, 'utf8') > maxBytes)
                break;
            out = next;
        }
        return out;
    },
    // ==================== DASHBOARD ====================
    async getDashboardStats() {
        const now = new Date();
        const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        const userWhere = tenantUserWhere();
        const courseWhere = tenantCourseWhere();
        const activeEnrollmentWhere = tenantEnrollmentWhere({ status: 'ACTIVE' });
        const completedOrderWhere = tenantOrderWhere({ status: 'COMPLETED' });
        const certificateWhere = tenantCertificateWhere();
        const [totalUsers, totalCourses, totalStudents, totalInstructors, totalEnrollments, totalCertificates, revenueResult, usersThisMonth, usersLastMonth, enrollmentsThisMonth, enrollmentsLastMonth, revenueThisMonth, revenueLastMonth, certificatesThisMonth, certificatesLastMonth,] = await Promise.all([
            database_1.default.user.count({ where: userWhere }),
            database_1.default.course.count({ where: { ...courseWhere, status: 'PUBLISHED' } }),
            database_1.default.user.count({ where: { ...userWhere, role: 'STUDENT' } }),
            database_1.default.user.count({ where: { ...userWhere, role: 'INSTRUCTOR' } }),
            database_1.default.enrollment.count({ where: activeEnrollmentWhere }),
            database_1.default.certificate.count({ where: certificateWhere }),
            database_1.default.order.aggregate({ where: completedOrderWhere, _sum: { total: true } }),
            database_1.default.user.count({ where: { ...userWhere, createdAt: { gte: thisMonthStart } } }),
            database_1.default.user.count({ where: { ...userWhere, createdAt: { gte: lastMonthStart, lte: lastMonthEnd } } }),
            database_1.default.enrollment.count({ where: tenantEnrollmentWhere({ status: 'ACTIVE', createdAt: { gte: thisMonthStart } }) }),
            database_1.default.enrollment.count({ where: tenantEnrollmentWhere({ status: 'ACTIVE', createdAt: { gte: lastMonthStart, lte: lastMonthEnd } }) }),
            database_1.default.order.aggregate({ where: tenantOrderWhere({ status: 'COMPLETED', createdAt: { gte: thisMonthStart } }), _sum: { total: true } }),
            database_1.default.order.aggregate({ where: tenantOrderWhere({ status: 'COMPLETED', createdAt: { gte: lastMonthStart, lte: lastMonthEnd } }), _sum: { total: true } }),
            database_1.default.certificate.count({ where: tenantCertificateWhere({ issuedAt: { gte: thisMonthStart } }) }),
            database_1.default.certificate.count({ where: tenantCertificateWhere({ issuedAt: { gte: lastMonthStart, lte: lastMonthEnd } }) }),
        ]);
        const calcChange = (curr, prev) => (prev === 0 ? (curr > 0 ? 100 : 0) : Math.round(((curr - prev) / prev) * 1000) / 10);
        let accessEndingSoon = 0;
        try {
            const ending = await this.listAccessEndingSoon({ limit: 1, page: 1 });
            accessEndingSoon = ending?.total ?? 0;
        }
        catch {
            accessEndingSoon = 0;
        }
        return {
            users: totalUsers,
            courses: totalCourses,
            students: totalStudents,
            instructors: totalInstructors,
            revenue: revenueResult._sum.total ?? 0,
            enrollments: totalEnrollments,
            certificates: totalCertificates,
            usersChange: calcChange(usersThisMonth, usersLastMonth),
            enrollmentsChange: calcChange(enrollmentsThisMonth, enrollmentsLastMonth),
            revenueChange: calcChange(revenueThisMonth._sum.total ?? 0, revenueLastMonth._sum.total ?? 0),
            certificatesChange: calcChange(certificatesThisMonth, certificatesLastMonth),
            accessEndingSoon,
            lastUpdated: now.toISOString(),
        };
    },
    /**
     * Students whose timed access (enrollment / global / course subscription) ends within alert window.
     */
    async listAccessEndingSoon(query = {}) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const page = Math.max(1, query.page ?? 1);
        const limit = Math.min(100, Math.max(1, query.limit ?? 20));
        const policy = await (0, student_access_policy_1.getStudentAccessPolicy)(tenantId);
        if (policy.mode !== 'monthly') {
            return { data: [], total: 0, page, limit, alertDays: policy.alertDays, mode: policy.mode };
        }
        const now = new Date();
        const soon = new Date(now);
        soon.setDate(soon.getDate() + policy.alertDays);
        const tenantFilter = tenantId
            ? { tenantId }
            : { tenantId: null };
        const [globalSubs, courseSubs, enrollments] = await Promise.all([
            database_1.default.globalSubscription.findMany({
                where: {
                    ...tenantFilter,
                    status: 'ACTIVE',
                    endDate: { gte: now, lte: soon },
                },
                include: {
                    student: { select: { id: true, name: true, email: true } },
                    plan: { select: { id: true, name: true } },
                },
                orderBy: { endDate: 'asc' },
            }),
            database_1.default.courseSubscription.findMany({
                where: {
                    ...tenantFilter,
                    status: 'ACTIVE',
                    endDate: { gte: now, lte: soon },
                },
                include: {
                    student: { select: { id: true, name: true, email: true } },
                    plan: { select: { id: true, name: true } },
                    course: { select: { id: true, title: true, titleAr: true } },
                },
                orderBy: { endDate: 'asc' },
            }),
            database_1.default.enrollment.findMany({
                where: {
                    status: 'ACTIVE',
                    expiresAt: { gte: now, lte: soon },
                    ...(tenantId
                        ? { course: { tenantId } }
                        : { course: { tenantId: null } }),
                },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    course: { select: { id: true, title: true, titleAr: true } },
                },
                orderBy: { expiresAt: 'asc' },
            }),
        ]);
        const rows = [
            ...globalSubs.map((s) => {
                const planName = (0, localized_plan_text_1.pickLocalizedPlanText)(s.plan?.name, 'en');
                return {
                    kind: 'global_subscription',
                    id: s.id,
                    studentId: s.studentId,
                    studentName: s.student?.name ?? null,
                    studentEmail: s.student?.email ?? null,
                    label: planName ? `Subscription: ${planName}` : 'Global subscription',
                    endsAt: s.endDate,
                };
            }),
            ...courseSubs.map((s) => {
                const planName = (0, localized_plan_text_1.pickLocalizedPlanText)(s.plan?.name, 'en');
                return {
                    kind: 'course_subscription',
                    id: s.id,
                    studentId: s.studentId,
                    studentName: s.student?.name ?? null,
                    studentEmail: s.student?.email ?? null,
                    label: s.course?.title
                        ? `Course plan: ${s.course.title}${planName ? ` (${planName})` : ''}`
                        : 'Course subscription',
                    endsAt: s.endDate,
                };
            }),
            ...enrollments.map((e) => ({
                kind: 'enrollment',
                id: e.id,
                studentId: e.userId,
                studentName: e.user?.name ?? null,
                studentEmail: e.user?.email ?? null,
                label: e.course?.title ? `Course: ${e.course.title}` : 'Course enrollment',
                endsAt: e.expiresAt,
            })),
        ].sort((a, b) => new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime());
        const total = rows.length;
        const skip = (page - 1) * limit;
        return {
            data: rows.slice(skip, skip + limit),
            total,
            page,
            limit,
            alertDays: policy.alertDays,
            mode: policy.mode,
        };
    },
    /** Goals Targets tenant only — operational dashboard metrics. */
    async getGoalsTargetsDashboardStats() {
        const tenant = await (0, goals_targets_1.getCurrentGoalsTargetsTenant)();
        if (!tenant)
            return null;
        const tenantId = tenant.id;
        const now = new Date();
        const soonCutoff = new Date(now.getTime() + goals_targets_1.GOALS_TARGETS_TRIAL_EXPIRY_WARNING_HOURS * 60 * 60 * 1000);
        const trialPolicy = (0, goals_targets_1.getGoalsTargetsTrialPolicy)(tenant.features);
        const [pendingPaymentRequests, activeSubscribers, students, activeSubs] = await Promise.all([
            database_1.default.paymentRequest.count({ where: { tenantId, status: 'PENDING' } }),
            database_1.default.globalSubscription.count({
                where: { tenantId, status: 'ACTIVE', endDate: { gte: now } },
            }),
            database_1.default.user.findMany({
                where: { tenantId, role: 'STUDENT' },
                select: {
                    id: true,
                    createdAt: true,
                    recommendationTrialStartedAt: true,
                    lastLoginAt: true,
                },
            }),
            database_1.default.globalSubscription.findMany({
                where: { tenantId, status: 'ACTIVE', endDate: { gte: now } },
                select: { studentId: true },
            }),
        ]);
        const subscribedIds = new Set(activeSubs.map((s) => s.studentId));
        let trialUsers = 0;
        let expiredTrialUsers = 0;
        let trialsExpiringSoon = 0;
        for (const u of students) {
            if (subscribedIds.has(u.id))
                continue;
            const trialStart = (0, goals_targets_trial_service_1.resolveTrialStartDate)(u, trialPolicy);
            if (!trialStart)
                continue;
            const trialEndsAt = (0, goals_targets_trial_service_1.computeTrialEndFromStart)(trialStart);
            if (trialEndsAt >= now) {
                trialUsers += 1;
                if (trialEndsAt <= soonCutoff)
                    trialsExpiringSoon += 1;
            }
            else {
                expiredTrialUsers += 1;
            }
        }
        return {
            pendingPaymentRequests,
            trialsExpiringSoon,
            activeSubscribers,
            trialUsers,
            expiredTrialUsers,
            totalStudents: students.length,
            trialPolicy,
            lastUpdated: now.toISOString(),
        };
    },
    async getMonthlyRevenue(months = 12) {
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - months);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        const orders = await database_1.default.order.findMany({
            where: tenantOrderWhere({
                status: 'COMPLETED',
                createdAt: { gte: startDate },
            }),
            select: { total: true, createdAt: true },
        });
        const byMonth = new Map();
        for (let i = 0; i < months; i++) {
            const d = new Date(startDate);
            d.setMonth(d.getMonth() + i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            byMonth.set(key, 0);
        }
        for (const order of orders) {
            const key = `${order.createdAt.getFullYear()}-${String(order.createdAt.getMonth() + 1).padStart(2, '0')}`;
            byMonth.set(key, (byMonth.get(key) ?? 0) + order.total);
        }
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return Array.from(byMonth.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([key, revenue]) => {
            const [y, m] = key.split('-');
            const shortMonth = monthNames[parseInt(m, 10) - 1] || m;
            return { month: shortMonth, monthKey: key, value: Math.round(revenue * 100) / 100, revenue: Math.round(revenue * 100) / 100 };
        });
    },
    async getUserGrowth(months = 12) {
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - months);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        const users = await database_1.default.user.findMany({
            where: { ...tenantUserWhere(), createdAt: { gte: startDate } },
            select: { createdAt: true },
        });
        const byMonth = new Map();
        for (let i = 0; i < months; i++) {
            const d = new Date(startDate);
            d.setMonth(d.getMonth() + i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            byMonth.set(key, 0);
        }
        for (const user of users) {
            const key = `${user.createdAt.getFullYear()}-${String(user.createdAt.getMonth() + 1).padStart(2, '0')}`;
            byMonth.set(key, (byMonth.get(key) ?? 0) + 1);
        }
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return Array.from(byMonth.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([key, count]) => {
            const [, m] = key.split('-');
            const shortMonth = monthNames[parseInt(m, 10) - 1] || m;
            return { month: shortMonth, monthKey: key, value: count, count };
        });
    },
    async getEnrollmentsByCourse(limit = 6) {
        const enrollments = await database_1.default.enrollment.groupBy({
            by: ['courseId'],
            where: tenantEnrollmentWhere({ status: 'ACTIVE' }),
            _count: { id: true },
        });
        const sorted = enrollments.sort((a, b) => b._count.id - a._count.id).slice(0, limit);
        const courseIds = sorted.map((e) => e.courseId).filter(Boolean);
        const courses = await database_1.default.course.findMany({
            where: { id: { in: courseIds }, ...tenantCourseWhere() },
            select: { id: true, title: true, titleAr: true },
        });
        const courseMap = new Map(courses.map((c) => [c.id, c.title || c.titleAr]));
        return sorted.map((e) => ({
            name: courseMap.get(e.courseId) || 'Unknown',
            value: e._count.id,
            courseId: e.courseId,
        }));
    },
    async getEnrollmentsByCategory(limit = 6) {
        const enrollments = await database_1.default.enrollment.findMany({
            where: tenantEnrollmentWhere({ status: 'ACTIVE' }),
            include: { course: { select: { category: true } } },
        });
        const byCategory = new Map();
        for (const e of enrollments) {
            const cat = e.course?.category || 'غير مصنف';
            byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1);
        }
        return Array.from(byCategory.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(([name, value]) => ({ name, value }));
    },
    async getTopCourses(limit = 10, sortBy = 'students') {
        const courseWhere = tenantCourseWhere();
        const orderItems = await database_1.default.orderItem.findMany({
            where: {
                courseId: { not: null },
                course: courseWhere,
                order: { status: 'COMPLETED' },
            },
            select: { courseId: true, price: true, quantity: true },
        });
        const revenueByCourse = new Map();
        for (const item of orderItems) {
            if (item.courseId) {
                const rev = item.price * (item.quantity ?? 1);
                revenueByCourse.set(item.courseId, (revenueByCourse.get(item.courseId) ?? 0) + rev);
            }
        }
        const courses = await database_1.default.course.findMany({
            where: { ...courseWhere, status: 'PUBLISHED' },
            orderBy: { totalStudents: 'desc' },
            take: limit * 2,
            select: {
                id: true,
                title: true,
                titleAr: true,
                slug: true,
                thumbnail: true,
                totalStudents: true,
                averageRating: true,
                price: true,
                instructor: { select: { id: true, name: true } },
            },
        });
        const withRevenue = courses.map((c) => ({
            ...c,
            students: c.totalStudents,
            revenue: revenueByCourse.get(c.id) ?? 0,
            rating: c.averageRating,
            instructor: c.instructor?.name ?? '',
        }));
        if (sortBy === 'revenue') {
            return withRevenue.sort((a, b) => b.revenue - a.revenue).slice(0, limit);
        }
        return withRevenue.slice(0, limit);
    },
    async getRecentActivity(limit = 20) {
        const courseWhere = tenantCourseWhere();
        const activityLogs = await database_1.default.activityLog.findMany({
            where: tenantActivityLogWhere(),
            orderBy: { createdAt: 'desc' },
            take: limit,
        });
        if (activityLogs.length > 0) {
            const userIds = [...new Set(activityLogs.map((a) => a.userId).filter(Boolean))];
            const users = userIds.length > 0 ? await database_1.default.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } }) : [];
            const userMap = new Map(users.map((u) => [u.id, u.name]));
            return activityLogs.map((a) => ({
                id: a.id,
                user: (a.userId && userMap.get(a.userId)) || 'System',
                action: a.details || a.action,
                actionAr: a.details || a.action,
                time: formatTimeAgo(a.createdAt),
                timeAr: formatTimeAgoAr(a.createdAt),
                createdAt: a.createdAt,
            }));
        }
        const tenantId = (0, tenant_context_1.getTenantId)();
        const [recentEnrollments, recentOrders, recentCerts, recentReviews, currencySetting] = await Promise.all([
            database_1.default.enrollment.findMany({
                where: { course: courseWhere },
                orderBy: { createdAt: 'desc' },
                take: Math.ceil(limit / 4),
                include: { user: { select: { name: true } }, course: { select: { title: true, titleAr: true } } },
            }),
            database_1.default.order.findMany({
                where: {
                    status: 'COMPLETED',
                    ...(tenantId
                        ? { items: { some: { course: { tenantId } } } }
                        : { items: { some: { course: { tenantId: null } } } }),
                },
                orderBy: { createdAt: 'desc' },
                take: Math.ceil(limit / 4),
                include: { user: { select: { name: true } } },
            }),
            database_1.default.certificate.findMany({
                where: tenantId ? { OR: [{ tenantId }, { course: courseWhere }] } : { OR: [{ tenantId: null }, { course: courseWhere }] },
                orderBy: { issuedAt: 'desc' },
                take: Math.ceil(limit / 4),
                include: { user: { select: { name: true } }, course: { select: { title: true, titleAr: true } } },
            }),
            database_1.default.review.findMany({
                where: { course: courseWhere },
                orderBy: { createdAt: 'desc' },
                take: Math.ceil(limit / 4),
                include: { user: { select: { name: true } }, course: { select: { title: true, titleAr: true } } },
            }),
            database_1.default.platformSetting.findFirst({
                where: tenantId
                    ? { group: 'general', key: 'currency', tenantId }
                    : { group: 'general', key: 'currency', tenantId: null },
            }),
        ]);
        const items = [];
        for (const e of recentEnrollments) {
            items.push({
                id: e.id,
                user: e.user?.name ?? '',
                action: `enrolled in ${e.course?.title ?? 'course'}`,
                actionAr: `سجل في ${e.course?.titleAr ?? e.course?.title ?? 'دورة'}`,
                time: formatTimeAgo(e.createdAt),
                timeAr: formatTimeAgoAr(e.createdAt),
                createdAt: e.createdAt,
            });
        }
        const currencyCode = (currencySetting?.value || 'USD').toUpperCase();
        const currConfig = CURRENCY_SYMBOLS[currencyCode] || CURRENCY_SYMBOLS.USD;
        for (const o of recentOrders) {
            const amt = Number(o.total).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
            const amtStr = currConfig.position === 'before' ? `${currConfig.symbol}${amt}` : `${amt} ${currConfig.symbol}`;
            items.push({
                id: o.id,
                user: o.user?.name ?? '',
                action: `completed payment of ${amtStr}`,
                actionAr: `أكمل دفع ${amtStr}`,
                time: formatTimeAgo(o.createdAt),
                timeAr: formatTimeAgoAr(o.createdAt),
                createdAt: o.createdAt,
            });
        }
        for (const c of recentCerts) {
            const d = c.issuedAt;
            items.push({
                id: c.id,
                user: c.user?.name ?? '',
                action: `earned certificate in ${c.course?.title ?? 'course'}`,
                actionAr: `حصل على شهادة في ${c.course?.titleAr ?? c.course?.title ?? 'دورة'}`,
                time: formatTimeAgo(d),
                timeAr: formatTimeAgoAr(d),
                createdAt: d,
            });
        }
        for (const r of recentReviews) {
            items.push({
                id: r.id,
                user: r.user?.name ?? '',
                action: `left ${r.rating}-star review on ${r.course?.title ?? 'course'}`,
                actionAr: `ترك تقييم ${r.rating} نجوم على ${r.course?.titleAr ?? r.course?.title ?? 'دورة'}`,
                time: formatTimeAgo(r.createdAt),
                timeAr: formatTimeAgoAr(r.createdAt),
                createdAt: r.createdAt,
            });
        }
        items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        return items.slice(0, limit);
    },
    // ==================== USERS ====================
    async listUsers(query, filters) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const { search, role, status } = filters;
        const where = {};
        if (role)
            where.role = role;
        if (status)
            where.status = status;
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
            ];
            const tenantId = (0, tenant_context_1.getTenantId)();
            if (tenantId && (await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
                const codeMatches = await database_1.default.accessLoginCode.findMany({
                    where: {
                        tenantId,
                        code: { contains: search.trim().toUpperCase() },
                        userId: { not: null },
                    },
                    select: { userId: true },
                    take: 100,
                });
                const codeUserIds = codeMatches.map((c) => c.userId).filter(Boolean);
                if (codeUserIds.length) {
                    where.OR.push({ id: { in: codeUserIds } });
                }
            }
        }
        const [users, total] = await Promise.all([
            database_1.default.user.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatar: true,
                    role: true,
                    status: true,
                    country: true,
                    bio: true,
                    createdAt: true,
                    lastLoginAt: true,
                },
            }),
            database_1.default.user.count({ where }),
        ]);
        const data = await attachAccessCodesToUsers(users);
        return { data, total, page, limit };
    },
    async getUsersStats() {
        const [student, instructor, teacher, parent, admin] = await Promise.all([
            database_1.default.user.count({ where: { role: 'STUDENT' } }),
            database_1.default.user.count({ where: { role: 'INSTRUCTOR' } }),
            database_1.default.user.count({ where: { role: 'TEACHER' } }),
            database_1.default.user.count({ where: { role: 'PARENT' } }),
            database_1.default.user.count({ where: { role: 'ADMIN' } }),
        ]);
        return { student, instructor, teacher, parent, admin, all: student + instructor + teacher + parent + admin };
    },
    async getUserDetail(id) {
        const user = await database_1.default.user.findUnique({
            where: { id },
            include: {
                studentProfile: true,
                instructorProfile: true,
                teacherProfile: true,
                parentProfile: true,
                enrollments: {
                    include: {
                        course: { select: { id: true, title: true, titleAr: true, slug: true, thumbnail: true, totalStudents: true } },
                    },
                },
                orders: {
                    where: { status: 'COMPLETED' },
                    select: { id: true, total: true, createdAt: true, items: { select: { title: true, price: true, quantity: true } } },
                },
                paymentRequests: {
                    where: { status: 'APPROVED' },
                    select: { id: true, amount: true, createdAt: true, course: { select: { title: true, titleAr: true } } },
                },
                childParents: { include: { parent: { select: { id: true, name: true, email: true, phone: true } } } },
                parentChildren: { include: { child: { select: { id: true, name: true, email: true } } } },
                courses: {
                    select: {
                        id: true,
                        title: true,
                        titleAr: true,
                        slug: true,
                        thumbnail: true,
                        totalStudents: true,
                        price: true,
                        status: true,
                    },
                },
                certificates: {
                    include: {
                        course: { select: { id: true, title: true, titleAr: true } },
                    },
                },
                _count: { select: { certificates: true, enrollments: true, orders: true, courses: true } },
            },
        });
        if (!user)
            return null;
        const { password: _, ...safe } = user;
        // Compute totals for students (orders + approved payment requests)
        let totalPaid = 0;
        if (user.orders) {
            totalPaid += user.orders.reduce((sum, o) => sum + Number(o.total), 0);
        }
        const paymentRequests = user.paymentRequests;
        if (paymentRequests?.length) {
            totalPaid += paymentRequests.reduce((sum, p) => sum + Number(p.amount), 0);
        }
        // Compute instructor/teacher stats
        let instructorStats = null;
        if (user.role === 'INSTRUCTOR' && user.instructorProfile) {
            const revShare = (user.instructorProfile.revenueShare ?? 70) / 100;
            const totalRev = Number(user.instructorProfile.totalRevenue ?? 0);
            instructorStats = {
                totalSales: totalRev,
                totalEarnings: totalRev * revShare,
                platformEarnings: totalRev * (1 - revShare),
                studentCount: user.instructorProfile.totalStudents ?? 0,
            };
        }
        if (user.role === 'TEACHER' && user.teacherProfile) {
            const revShare = (user.teacherProfile.revenueShare ?? 70) / 100;
            const enrollCount = user._count?.enrollments ?? 0;
            instructorStats = {
                totalSales: 0,
                totalEarnings: 0,
                platformEarnings: 0,
                studentCount: enrollCount,
            };
        }
        // For students: fetch comprehensive exam results
        let comprehensiveExamResults = [];
        if (user.role === 'STUDENT') {
            const results = await database_1.default.comprehensiveExamResult.findMany({
                where: { studentId: id },
                include: {
                    comprehensiveExam: { select: { id: true, title: true, titleAr: true } },
                },
            });
            comprehensiveExamResults = results.map((r) => ({
                id: r.id,
                score: Number(r.score),
                passed: r.passed,
                attempts: r.attempts,
                comprehensiveExam: r.comprehensiveExam,
            }));
        }
        return {
            ...safe,
            totalPaid,
            instructorStats,
            parent: user.childParents?.[0]?.parent ?? null,
            children: user.parentChildren?.map((pc) => pc.child) ?? [],
            comprehensiveExamResults: user.role === 'STUDENT' ? comprehensiveExamResults : undefined,
        };
    },
    async createUser(input) {
        const existing = await database_1.default.user.findFirst({
            where: { email: input.email.toLowerCase() },
        });
        if (existing)
            return null;
        const tmceduTenant = await (0, tmcedu_1.getCurrentTmceduTenant)();
        let studentGrade;
        if (input.role === 'STUDENT' && tmceduTenant) {
            const normalized = (0, student_grade_1.normalizeStudentGradeInput)(input.grade);
            if (!normalized) {
                throw Object.assign(new Error('School grade is required for students'), { statusCode: 400 });
            }
            studentGrade = normalized;
        }
        const studentParentPhone = input.role === 'STUDENT'
            ? (0, drmohamed_waleed_1.normalizeParentPhoneInput)(input.parentPhone)
            : null;
        const hashedPassword = await bcryptjs_1.default.hash(input.password, SALT_ROUNDS);
        const user = await database_1.default.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                    email: input.email.toLowerCase(),
                    password: hashedPassword,
                    name: input.name,
                    role: input.role,
                    country: input.country,
                    ...(input.bio !== undefined && input.bio !== '' && { bio: input.bio }),
                },
            });
            switch (input.role) {
                case 'INSTRUCTOR':
                    await tx.instructorProfile.create({ data: { userId: newUser.id } });
                    break;
                case 'TEACHER':
                    await tx.teacherProfile.create({ data: { userId: newUser.id } });
                    break;
                case 'STUDENT':
                    await tx.studentProfile.create({
                        data: {
                            userId: newUser.id,
                            ...(studentGrade ? { grade: studentGrade } : {}),
                            ...(studentParentPhone ? { parentPhone: studentParentPhone } : {}),
                        },
                    });
                    break;
                case 'PARENT':
                    await tx.parentProfile.create({ data: { userId: newUser.id } });
                    break;
            }
            return newUser;
        });
        const { password: _, ...safe } = user;
        return safe;
    },
    async updateUser(id, input) {
        const user = await database_1.default.user.findUnique({ where: { id } });
        if (!user)
            return null;
        if (input.email && input.email !== user.email) {
            const existing = await database_1.default.user.findFirst({
                where: { email: input.email.toLowerCase() },
            });
            if (existing)
                return null;
        }
        const tmceduTenant = await (0, tmcedu_1.getCurrentTmceduTenant)();
        const effectiveRole = input.role ?? user.role;
        let studentGrade;
        if (input.grade !== undefined && tmceduTenant && effectiveRole === 'STUDENT') {
            if (input.grade === null || input.grade === '') {
                studentGrade = null;
            }
            else {
                const normalized = (0, student_grade_1.normalizeStudentGradeInput)(input.grade);
                if (!normalized) {
                    throw Object.assign(new Error('Invalid school grade'), { statusCode: 400 });
                }
                studentGrade = normalized;
            }
        }
        const updated = await database_1.default.user.update({
            where: { id },
            data: {
                ...(input.name !== undefined && { name: input.name }),
                ...(input.email !== undefined && { email: input.email.toLowerCase() }),
                ...(input.role !== undefined && { role: input.role }),
                ...(input.country !== undefined && { country: input.country }),
                ...(input.phone !== undefined && { phone: input.phone }),
                ...(input.bio !== undefined && { bio: input.bio }),
            },
        });
        if (studentGrade !== undefined && effectiveRole === 'STUDENT') {
            await database_1.default.studentProfile.upsert({
                where: { userId: id },
                create: { userId: id, grade: studentGrade },
                update: { grade: studentGrade },
            });
            Promise.resolve().then(() => __importStar(require('../../lib/student-profile-xp'))).then(({ checkStudentProfileXp }) => {
                checkStudentProfileXp(id).catch(() => { });
            }).catch(() => { });
        }
        if (input.parentPhone !== undefined && effectiveRole === 'STUDENT') {
            const normalizedParentPhone = (0, drmohamed_waleed_1.normalizeParentPhoneInput)(input.parentPhone);
            await database_1.default.studentProfile.upsert({
                where: { userId: id },
                create: { userId: id, parentPhone: normalizedParentPhone },
                update: { parentPhone: normalizedParentPhone },
            });
        }
        const { password: _, ...safe } = updated;
        return safe;
    },
    async uploadUserAvatar(id, filename) {
        const user = await database_1.default.user.findUnique({ where: { id } });
        if (!user)
            return null;
        const avatarPath = `uploads/${filename}`;
        const updated = await database_1.default.user.update({
            where: { id },
            data: { avatar: avatarPath },
        });
        const { password: _, ...safe } = updated;
        return safe;
    },
    async deleteUser(id) {
        const user = await database_1.default.user.findUnique({ where: { id } });
        if (!user)
            return null;
        if (user.role === 'ADMIN')
            return null;
        await database_1.default.user.delete({ where: { id } });
        return { deleted: true };
    },
    async resetUserPassword(id, newPassword) {
        const user = await database_1.default.user.findUnique({ where: { id } });
        if (!user)
            return null;
        const hashedPassword = await bcryptjs_1.default.hash(newPassword, SALT_ROUNDS);
        await database_1.default.user.update({
            where: { id },
            data: { password: hashedPassword },
        });
        return { success: true };
    },
    async updateUserStatus(id, status) {
        const user = await database_1.default.user.findUnique({ where: { id } });
        if (!user)
            return null;
        if (user.role === 'ADMIN')
            return null;
        return database_1.default.user.update({
            where: { id },
            data: { status },
            select: { id: true, status: true },
        });
    },
    async generateImpersonationToken(adminId, targetUserId) {
        const target = await database_1.default.user.findUnique({ where: { id: targetUserId } });
        if (!target)
            return null;
        const token = jsonwebtoken_1.default.sign({ userId: targetUserId, impersonatedBy: adminId }, env_1.env.jwtSecret, { expiresIn: '1h' });
        return { token, expiresIn: '1h' };
    },
    // ==================== STUDENTS ====================
    async listStudents(query) {
        // Manual enrollment UI requests up to 500 students; default cap is 100.
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query, { maxLimit: 500 });
        const search = query.search;
        const where = { role: 'STUDENT', ...tenantUserWhere() };
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
            ];
            const tenantId = (0, tenant_context_1.getTenantId)();
            if (tenantId && (await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
                const codeMatches = await database_1.default.accessLoginCode.findMany({
                    where: {
                        tenantId,
                        code: { contains: search.trim().toUpperCase() },
                        userId: { not: null },
                    },
                    select: { userId: true },
                    take: 100,
                });
                const codeUserIds = codeMatches.map((c) => c.userId).filter(Boolean);
                if (codeUserIds.length) {
                    where.OR.push({ id: { in: codeUserIds } });
                }
            }
        }
        const [students, total] = await Promise.all([
            database_1.default.user.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatar: true,
                    status: true,
                    createdAt: true,
                    studentProfile: true,
                    _count: {
                        select: { enrollments: true },
                    },
                },
            }),
            database_1.default.user.count({ where }),
        ]);
        const data = await attachAccessCodesToUsers(students.map((s) => ({
            id: s.id,
            name: s.name,
            email: s.email,
            avatar: s.avatar,
            status: s.status,
            createdAt: s.createdAt,
            studentProfile: s.studentProfile,
            enrollmentCount: s._count?.enrollments ?? 0,
        })));
        return { data, total, page, limit };
    },
    async listStudentsProgress(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const search = query.search;
        const where = { role: 'STUDENT', ...tenantUserWhere() };
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
            ];
        }
        const [students, total] = await Promise.all([
            database_1.default.user.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatar: true,
                    status: true,
                    createdAt: true,
                },
            }),
            database_1.default.user.count({ where }),
        ]);
        const ids = students.map((s) => s.id);
        if (ids.length === 0) {
            return { data: [], total, page, limit };
        }
        const [enrollments, examResults, courseSubs, teacherSubs, certificates] = await Promise.all([
            database_1.default.enrollment.findMany({
                where: { userId: { in: ids } },
                select: { userId: true, progress: true, status: true, completedAt: true },
            }),
            database_1.default.comprehensiveExamResult.findMany({
                where: { studentId: { in: ids } },
                select: { studentId: true, passed: true },
            }),
            database_1.default.courseAssignmentSubmission.findMany({
                where: { studentId: { in: ids } },
                select: {
                    studentId: true,
                    grade: true,
                    assignment: { select: { kind: true, totalPoints: true, passingScore: true } },
                },
            }),
            database_1.default.assignmentSubmission.findMany({
                where: { studentId: { in: ids } },
                select: { studentId: true, grade: true },
            }),
            database_1.default.certificate.findMany({
                where: { userId: { in: ids } },
                select: { userId: true },
            }),
        ]);
        const enrollmentMap = new Map();
        for (const e of enrollments) {
            const cur = enrollmentMap.get(e.userId) ?? { active: 0, completed: 0, progressSum: 0, progressCount: 0 };
            if (e.status === 'ACTIVE') {
                cur.active += 1;
                cur.progressSum += Number(e.progress ?? 0);
                cur.progressCount += 1;
            }
            if (e.status === 'COMPLETED' || e.completedAt)
                cur.completed += 1;
            enrollmentMap.set(e.userId, cur);
        }
        const examMap = new Map();
        for (const r of examResults) {
            const cur = examMap.get(r.studentId) ?? { taken: 0, passed: 0 };
            cur.taken += 1;
            if (r.passed)
                cur.passed += 1;
            examMap.set(r.studentId, cur);
        }
        const assignmentMap = new Map();
        for (const s of courseSubs) {
            const kind = String(s.assignment?.kind || 'assignment');
            if (kind === 'exam') {
                const cur = examMap.get(s.studentId) ?? { taken: 0, passed: 0 };
                cur.taken += 1;
                const total = Number(s.assignment?.totalPoints ?? 100) || 100;
                const passAt = s.assignment?.passingScore != null
                    ? Number(s.assignment.passingScore)
                    : 50;
                const pct = s.grade != null ? (Number(s.grade) / total) * 100 : null;
                if (pct != null && pct >= passAt)
                    cur.passed += 1;
                examMap.set(s.studentId, cur);
            }
            else {
                const cur = assignmentMap.get(s.studentId) ?? { submitted: 0, graded: 0 };
                cur.submitted += 1;
                if (s.grade != null)
                    cur.graded += 1;
                assignmentMap.set(s.studentId, cur);
            }
        }
        for (const s of teacherSubs) {
            const cur = assignmentMap.get(s.studentId) ?? { submitted: 0, graded: 0 };
            cur.submitted += 1;
            if (s.grade != null)
                cur.graded += 1;
            assignmentMap.set(s.studentId, cur);
        }
        const certMap = new Map();
        for (const c of certificates) {
            certMap.set(c.userId, (certMap.get(c.userId) ?? 0) + 1);
        }
        const data = students.map((s) => {
            const en = enrollmentMap.get(s.id);
            const ex = examMap.get(s.id);
            const asg = assignmentMap.get(s.id);
            const avgProgress = en && en.progressCount > 0 ? Math.round((en.progressSum / en.progressCount) * 10) / 10 : 0;
            return {
                ...s,
                activeCourses: en?.active ?? 0,
                completedCourses: en?.completed ?? 0,
                avgProgress,
                examsTaken: ex?.taken ?? 0,
                examsPassed: ex?.passed ?? 0,
                assignmentsSubmitted: asg?.submitted ?? 0,
                assignmentsGraded: asg?.graded ?? 0,
                certificatesCount: certMap.get(s.id) ?? 0,
            };
        });
        return { data, total, page, limit };
    },
    async listPointsLeaderboard(query) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const search = query.search;
        const studentWhere = { role: 'STUDENT', ...tenantUserWhere() };
        if (search) {
            studentWhere.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
            ];
        }
        const [students, profiles] = await Promise.all([
            database_1.default.user.findMany({
                where: studentWhere,
                select: { id: true, name: true, email: true, avatar: true },
            }),
            database_1.default.userGamificationProfile.findMany({
                where: tenantId ? { tenantId } : {},
                select: { userId: true, lifetimePoints: true },
            }),
        ]);
        const pointsMap = new Map(profiles.map((profile) => [profile.userId, profile.lifetimePoints ?? 0]));
        const ranked = students
            .map((s) => ({
            userId: s.id,
            name: s.name,
            email: s.email,
            avatar: s.avatar,
            totalPoints: pointsMap.get(s.id) ?? 0,
        }))
            .sort((a, b) => b.totalPoints - a.totalPoints || a.name.localeCompare(b.name))
            .map((row, idx) => ({ rank: idx + 1, ...row }));
        const total = ranked.length;
        const data = ranked.slice(skip, skip + limit);
        return { data, total, page, limit };
    },
    async getStudentProgressDetail(id) {
        const student = await database_1.default.user.findFirst({
            where: { id, role: 'STUDENT', ...tenantUserWhere() },
            select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
                status: true,
                createdAt: true,
                lastLoginAt: true,
                studentProfile: true,
            },
        });
        if (!student)
            return null;
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        thirtyDaysAgo.setHours(0, 0, 0, 0);
        const [
            enrollments,
            comprehensiveResults,
            courseAssignmentSubmissions,
            teacherAssignmentSubmissions,
            quizAttempts,
            legacyExamResults,
            assessmentAttempts,
            certificates,
            lessonProgressRows,
            loginLogs,
        ] = await Promise.all([
            database_1.default.enrollment.findMany({
                where: { userId: id },
                orderBy: { updatedAt: 'desc' },
                include: {
                    course: { select: { id: true, title: true, titleAr: true, slug: true } },
                },
            }),
            database_1.default.comprehensiveExamResult.findMany({
                where: { studentId: id },
                orderBy: { createdAt: 'desc' },
                include: {
                    comprehensiveExam: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            passingScore: true,
                            course: { select: { title: true, titleAr: true } },
                        },
                    },
                },
            }),
            database_1.default.courseAssignmentSubmission.findMany({
                where: { studentId: id },
                orderBy: { submittedAt: 'desc' },
                include: {
                    assignment: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            kind: true,
                            totalPoints: true,
                            passingScore: true,
                            dueDate: true,
                            course: { select: { title: true, titleAr: true } },
                        },
                    },
                },
            }),
            database_1.default.assignmentSubmission.findMany({
                where: { studentId: id },
                orderBy: { submittedAt: 'desc' },
                include: {
                    assignment: {
                        select: {
                            id: true,
                            title: true,
                            totalPoints: true,
                            dueDate: true,
                            class: { select: { name: true, nameAr: true } },
                        },
                    },
                },
            }),
            database_1.default.quizAttempt.findMany({
                where: { userId: id },
                orderBy: { createdAt: 'desc' },
                take: 500,
                include: {
                    quiz: {
                        select: {
                            id: true,
                            lessonId: true,
                            lesson: {
                                select: {
                                    id: true,
                                    title: true,
                                    titleAr: true,
                                    chapter: {
                                        select: {
                                            course: { select: { id: true, title: true, titleAr: true } },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            }),
            database_1.default.examResult.findMany({
                where: { studentId: id },
                orderBy: { createdAt: 'desc' },
                include: {
                    exam: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            passingScore: true,
                            course: { select: { title: true, titleAr: true } },
                        },
                    },
                },
            }),
            database_1.default.assessmentAttempt.findMany({
                where: {
                    studentId: id,
                    ...( (0, tenant_context_1.getTenantId)() ? { tenantId: (0, tenant_context_1.getTenantId)() } : {}),
                },
                orderBy: { submittedAt: 'desc' },
                take: 200,
            }),
            database_1.default.certificate.findMany({
                where: { userId: id },
                orderBy: { issuedAt: 'desc' },
                include: {
                    course: { select: { title: true, titleAr: true } },
                },
            }),
            database_1.default.lessonProgress.findMany({
                where: { userId: id },
                select: {
                    lessonId: true,
                    completed: true,
                    completedAt: true,
                    watchTime: true,
                    progressData: true,
                    updatedAt: true,
                    lesson: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            chapter: {
                                select: {
                                    course: { select: { id: true, title: true, titleAr: true } },
                                },
                            },
                        },
                    },
                },
            }),
            database_1.default.activityLog.findMany({
                where: {
                    userId: id,
                    action: 'LOGIN',
                    createdAt: { gte: thirtyDaysAgo },
                },
                orderBy: { createdAt: 'desc' },
                select: { id: true, createdAt: true },
            }),
        ]);
        const courseIds = [...new Set(enrollments.map((e) => e.courseId))];
        const [chapters, lessons] = await Promise.all([
            courseIds.length
                ? database_1.default.chapter.findMany({
                    where: { courseId: { in: courseIds } },
                    select: { id: true, courseId: true, title: true, titleAr: true, order: true },
                    orderBy: { order: 'asc' },
                })
                : Promise.resolve([]),
            courseIds.length
                ? database_1.default.lesson.findMany({
                    where: { chapter: { courseId: { in: courseIds } } },
                    select: {
                        id: true,
                        title: true,
                        titleAr: true,
                        type: true,
                        duration: true,
                        chapterId: true,
                        order: true,
                    },
                    orderBy: { order: 'asc' },
                })
                : Promise.resolve([]),
        ]);
        const chapterMap = new Map(chapters.map((c) => [c.id, c]));
        const progMap = new Map(lessonProgressRows.map((p) => [p.lessonId, p]));
        const totalLessonsByCourse = new Map();
        const completedByCourse = new Map();
        const coursesById = new Map();
        for (const e of enrollments) {
            coursesById.set(e.courseId, {
                enrollmentId: e.id,
                courseId: e.courseId,
                title: e.course.titleAr || e.course.title,
                slug: e.course.slug,
                status: e.status,
                progress: Number(e.progress ?? 0),
                completedLessons: 0,
                totalLessons: 0,
                videosWatched: 0,
                videosTotal: 0,
                enrolledAt: e.createdAt,
                completedAt: e.completedAt,
                lessons: [],
            });
        }
        for (const lesson of lessons) {
            const chapter = chapterMap.get(lesson.chapterId);
            if (!chapter)
                continue;
            const course = coursesById.get(chapter.courseId);
            if (!course)
                continue;
            const prog = progMap.get(lesson.id);
            const completed = Boolean(prog?.completed);
            const watchTime = Number(prog?.watchTime ?? 0);
            const typeUpper = String(lesson.type || 'VIDEO').toUpperCase();
            const isVideo = typeUpper === 'VIDEO';
            course.totalLessons += 1;
            totalLessonsByCourse.set(chapter.courseId, (totalLessonsByCourse.get(chapter.courseId) ?? 0) + 1);
            if (completed) {
                course.completedLessons += 1;
                completedByCourse.set(chapter.courseId, (completedByCourse.get(chapter.courseId) ?? 0) + 1);
            }
            if (isVideo) {
                course.videosTotal += 1;
            }
            course.lessons.push({
                id: lesson.id,
                title: lesson.titleAr || lesson.title,
                type: typeUpper,
                duration: Number(lesson.duration ?? 0),
                chapterTitle: chapter.titleAr || chapter.title,
                completed,
                watchTime,
                completedAt: prog?.completedAt ?? null,
                started: watchTime > 0 || completed,
            });
        }
        // Recalculate video / lesson totals cleanly
        for (const course of coursesById.values()) {
            let watched = 0;
            let total = 0;
            for (const l of course.lessons) {
                if (l.type !== 'VIDEO')
                    continue;
                total += 1;
                if (l.completed)
                    watched += 1;
            }
            course.videosWatched = watched;
            course.videosTotal = total;
            course.completedLessons = course.lessons.filter((l) => l.completed).length;
            course.totalLessons = course.lessons.length;
        }
        const courses = [...coursesById.values()];
        const examRows = [];
        for (const r of comprehensiveResults) {
            examRows.push({
                id: r.id,
                subtype: 'comprehensive',
                title: r.comprehensiveExam.titleAr || r.comprehensiveExam.title,
                course: r.comprehensiveExam.course?.titleAr || r.comprehensiveExam.course?.title || '',
                score: Number(r.score),
                maxScore: 100,
                percentage: Number(r.score),
                passingScore: Number(r.comprehensiveExam.passingScore ?? 60),
                passed: Boolean(r.passed),
                attempts: r.attempts,
                takenAt: r.createdAt,
            });
        }
        for (const s of courseAssignmentSubmissions) {
            if (String(s.assignment?.kind || '') !== 'exam')
                continue;
            const total = Number(s.assignment.totalPoints ?? 100) || 100;
            const grade = s.grade != null ? Number(s.grade) : null;
            const pct = grade != null ? Math.round((grade / total) * 1000) / 10 : 0;
            const passingScore = s.assignment.passingScore != null ? Number(s.assignment.passingScore) : 50;
            examRows.push({
                id: s.id,
                subtype: 'course-exam',
                title: s.assignment.titleAr || s.assignment.title,
                course: s.assignment.course?.titleAr || s.assignment.course?.title || '',
                score: grade ?? 0,
                maxScore: total,
                percentage: pct,
                passingScore,
                passed: grade != null ? pct >= passingScore : false,
                attempts: 1,
                takenAt: s.submittedAt,
            });
        }
        for (const r of legacyExamResults) {
            examRows.push({
                id: r.id,
                subtype: 'legacy-exam',
                title: r.exam?.titleAr || r.exam?.title || '',
                course: r.exam?.course?.titleAr || r.exam?.course?.title || '',
                score: Number(r.score),
                maxScore: 100,
                percentage: Number(r.score),
                passingScore: Number(r.exam?.passingScore ?? 60),
                passed: Boolean(r.passed),
                attempts: r.attempts ?? 1,
                takenAt: r.createdAt,
            });
        }
        for (const a of assessmentAttempts) {
            if (String(a.assessmentType).toUpperCase() !== 'EXAM')
                continue;
            const percentage = Number(a.scorePercent);
            examRows.push({
                id: a.id,
                subtype: 'assessment-attempt',
                title: a.titleSnapshot || '',
                course: '',
                score: Number(a.earnedScore),
                maxScore: Number(a.totalScore),
                percentage,
                passingScore: 50,
                passed: percentage >= 50,
                attempts: Number(a.attemptNumber),
                takenAt: a.submittedAt,
            });
        }
        examRows.sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());
        const assignmentRows = [
            ...courseAssignmentSubmissions
                .filter((s) => String(s.assignment?.kind || 'assignment') !== 'exam')
                .map((s) => ({
                id: s.id,
                type: 'course',
                title: s.assignment.titleAr || s.assignment.title,
                context: s.assignment.course?.titleAr || s.assignment.course?.title || '',
                grade: s.grade,
                totalPoints: s.assignment.totalPoints,
                submittedAt: s.submittedAt,
                dueDate: s.assignment.dueDate,
            })),
            ...teacherAssignmentSubmissions.map((s) => ({
                id: s.id,
                type: 'class',
                title: s.assignment.title,
                context: s.assignment.class?.nameAr || s.assignment.class?.name || '',
                grade: s.grade,
                totalPoints: s.assignment.totalPoints,
                submittedAt: s.submittedAt,
                dueDate: s.assignment.dueDate,
            })),
        ].sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
        // Group quiz attempts by lesson (one row per lesson quiz attempt session)
        const quizGroups = new Map();
        for (const q of quizAttempts) {
            const lessonRef = q.quiz?.lesson?.id || q.quiz?.lessonId || q.quizId;
            const key = String(lessonRef);
            let group = quizGroups.get(key);
            if (!group) {
                group = {
                    id: key,
                    lesson: q.quiz?.lesson?.titleAr || q.quiz?.lesson?.title || '',
                    course: q.quiz?.lesson?.chapter?.course?.titleAr ||
                        q.quiz?.lesson?.chapter?.course?.title ||
                        '',
                    byQuizId: new Map(),
                    takenAt: q.createdAt,
                    lessonId: key,
                };
                quizGroups.set(key, group);
            }
            const prev = group.byQuizId.get(q.quizId);
            if (!prev || new Date(q.createdAt).getTime() > new Date(prev.createdAt).getTime()) {
                group.byQuizId.set(q.quizId, q);
            }
            if (new Date(q.createdAt).getTime() > new Date(group.takenAt).getTime()) {
                group.takenAt = q.createdAt;
            }
        }
        const lessonIdsForQuiz = [...quizGroups.keys()].filter(Boolean);
        const lessonQuizCounts = new Map();
        if (lessonIdsForQuiz.length) {
            const quizCountRows = await database_1.default.quiz.groupBy({
                by: ['lessonId'],
                where: { lessonId: { in: lessonIdsForQuiz } },
                _count: { _all: true },
            });
            for (const row of quizCountRows) {
                if (row.lessonId)
                    lessonQuizCounts.set(row.lessonId, row._count._all);
            }
        }
        const quizRows = [];
        for (const g of quizGroups.values()) {
            const unique = [...g.byQuizId.values()];
            const correctCount = unique.filter((a) => a.isCorrect).length;
            const totalQuestions = lessonQuizCounts.get(g.lessonId) ?? unique.length;
            const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;
            quizRows.push({
                id: g.id,
                lesson: g.lesson,
                course: g.course,
                score: correctCount,
                maxScore: totalQuestions,
                percentage,
                isCorrect: percentage >= 50,
                takenAt: g.takenAt,
            });
        }
        for (const a of assessmentAttempts) {
            if (String(a.assessmentType).toUpperCase() !== 'QUIZ')
                continue;
            const percentage = Number(a.scorePercent);
            quizRows.push({
                id: a.id,
                lesson: a.titleSnapshot || '',
                course: '',
                score: Number(a.correctCount),
                maxScore: Number(a.correctCount) + Number(a.wrongCount) + Number(a.unansweredCount),
                percentage,
                isCorrect: percentage >= 50,
                takenAt: a.submittedAt,
            });
        }
        // Merge lessonProgress.quiz finishes that never produced QuizAttempt / AssessmentAttempt rows.
        const coveredLessonIds = new Set();
        const assessmentLessonIds = new Set(
            assessmentAttempts
                .filter((a) => String(a.assessmentType).toUpperCase() === 'QUIZ')
                .map((a) => a.assessmentId),
        );
        for (const g of quizGroups.values()) {
            if (g.lessonId) coveredLessonIds.add(g.lessonId);
        }
        for (const lessonId of assessmentLessonIds) coveredLessonIds.add(lessonId);
        for (const row of lessonProgressRows) {
            if (!row?.progressData || coveredLessonIds.has(row.lessonId))
                continue;
            let parsed = null;
            try {
                parsed = JSON.parse(row.progressData);
            }
            catch {
                continue;
            }
            const quiz = parsed?.quiz;
            if (!quiz || typeof quiz !== 'object')
                continue;
            const attempts = Number(quiz.attempts) || 0;
            if (attempts <= 0 && quiz.lastScore == null && quiz.bestScore == null)
                continue;
            const percentage = Number(quiz.bestScore ?? quiz.lastScore ?? 0);
            const history = Array.isArray(quiz.history) ? quiz.history : [];
            const lastAt = history.length
                ? history[history.length - 1]?.at
                : null;
            quizRows.push({
                id: `progress-quiz-${row.lessonId}`,
                lesson: row.lesson?.titleAr || row.lesson?.title || '',
                course: row.lesson?.chapter?.course?.titleAr || row.lesson?.chapter?.course?.title || '',
                score: percentage,
                maxScore: 100,
                percentage,
                isCorrect: percentage >= 50,
                takenAt: lastAt || row.completedAt || row.updatedAt,
            });
            coveredLessonIds.add(row.lessonId);
        }
        quizRows.sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());
        // Daily login counts (last 30 days)
        const dayKey = (d) => {
            const x = new Date(d);
            return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
        };
        const loginByDay = new Map();
        for (const log of loginLogs) {
            const key = dayKey(log.createdAt);
            loginByDay.set(key, (loginByDay.get(key) ?? 0) + 1);
        }
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() - i);
            const key = dayKey(d);
            last7Days.push({ date: key, count: loginByDay.get(key) ?? 0 });
        }
        const todayKey = dayKey(new Date());
        return {
            student,
            summary: {
                activeCourses: courses.filter((c) => c.status === 'ACTIVE').length,
                avgProgress: courses.length > 0
                    ? Math.round((courses.reduce((s, c) => s + c.progress, 0) / courses.length) * 10) / 10
                    : 0,
                examsTaken: examRows.length,
                examsPassed: examRows.filter((r) => r.passed).length,
                assignmentsSubmitted: assignmentRows.length,
                assignmentsGraded: assignmentRows.filter((s) => s.grade != null).length,
                certificatesCount: certificates.length,
                quizzesTaken: quizRows.length,
                loginsToday: loginByDay.get(todayKey) ?? 0,
                loginsLast7Days: last7Days.reduce((s, d) => s + d.count, 0),
                loginsLast30Days: loginLogs.length,
            },
            courses,
            exams: examRows,
            assignments: assignmentRows,
            quizzes: quizRows,
            certificates: certificates.map((c) => ({
                id: c.id,
                course: c.course?.titleAr || c.course?.title || '',
                certNo: c.certificateNo,
                issuedAt: c.issuedAt,
            })),
            loginStats: {
                lastLoginAt: student.lastLoginAt,
                todayCount: loginByDay.get(todayKey) ?? 0,
                last7Days,
                last30DaysTotal: loginLogs.length,
                byDay: [...loginByDay.entries()]
                    .map(([date, count]) => ({ date, count }))
                    .sort((a, b) => b.date.localeCompare(a.date)),
            },
        };
    },
    async getStudentDetails(id) {
        const student = await database_1.default.user.findUnique({
            where: { id, role: 'STUDENT' },
            include: {
                studentProfile: true,
                enrollments: {
                    include: {
                        course: { select: { id: true, title: true, slug: true } },
                    },
                },
                _count: { select: { certificates: true } },
            },
        });
        return student;
    },
    // ==================== INSTRUCTORS ====================
    async listInstructors(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const search = query.search;
        const where = { role: 'INSTRUCTOR' };
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
            ];
        }
        const [instructors, total] = await Promise.all([
            database_1.default.user.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    instructorProfile: true,
                    _count: { select: { courses: true } },
                },
            }),
            database_1.default.user.count({ where }),
        ]);
        const data = instructors.map((i) => {
            const { _count, ...user } = i;
            return { ...user, courseCount: _count?.courses ?? 0 };
        });
        return { data, total, page, limit };
    },
    async getPendingInstructors() {
        return database_1.default.user.findMany({
            where: {
                role: 'INSTRUCTOR',
                instructorProfile: { verified: false },
            },
            include: { instructorProfile: true },
        });
    },
    async approveInstructor(id) {
        const profile = await database_1.default.instructorProfile.findUnique({
            where: { userId: id },
        });
        if (!profile)
            return null;
        await database_1.default.$transaction([
            database_1.default.instructorProfile.update({
                where: { userId: id },
                data: { verified: true },
            }),
            database_1.default.user.update({
                where: { id },
                data: { status: 'ACTIVE' },
            }),
        ]);
        Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyInstructorApproved }) => notifyInstructorApproved(id, 'ar').catch(() => { }));
        return database_1.default.user.findUnique({
            where: { id },
            include: { instructorProfile: true },
        });
    },
    async rejectInstructor(id) {
        const user = await database_1.default.user.findUnique({
            where: { id, role: 'INSTRUCTOR' },
        });
        if (!user)
            return null;
        await database_1.default.user.update({
            where: { id },
            data: { status: 'INACTIVE' },
        });
        return { rejected: true };
    },
    async getPendingTeachers() {
        return database_1.default.user.findMany({
            where: {
                role: 'TEACHER',
                teacherProfile: { verified: false },
            },
            include: { teacherProfile: true },
        });
    },
    async approveTeacher(id) {
        const profile = await database_1.default.teacherProfile.findUnique({
            where: { userId: id },
        });
        if (!profile)
            return null;
        await database_1.default.$transaction([
            database_1.default.teacherProfile.update({
                where: { userId: id },
                data: { verified: true },
            }),
            database_1.default.user.update({
                where: { id },
                data: { status: 'ACTIVE' },
            }),
        ]);
        Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyTeacherApproved }) => notifyTeacherApproved(id, 'ar').catch(() => { }));
        return database_1.default.user.findUnique({
            where: { id },
            include: { teacherProfile: true },
        });
    },
    async rejectTeacher(id) {
        const user = await database_1.default.user.findUnique({
            where: { id, role: 'TEACHER' },
        });
        if (!user)
            return null;
        await database_1.default.user.update({
            where: { id },
            data: { status: 'INACTIVE' },
        });
        return { rejected: true };
    },
    async setInstructorRevenueShare(id, revenueShare) {
        const user = await database_1.default.user.findUnique({ where: { id }, include: { instructorProfile: true, teacherProfile: true } });
        if (!user)
            return null;
        if (user.instructorProfile) {
            return database_1.default.instructorProfile.update({
                where: { userId: id },
                data: { revenueShare },
            });
        }
        if (user.teacherProfile) {
            return database_1.default.teacherProfile.update({
                where: { userId: id },
                data: { revenueShare },
            });
        }
        return null;
    },
    async setUserCommissionConfig(userId, config) {
        const user = await database_1.default.user.findUnique({ where: { id: userId }, include: { instructorProfile: true, teacherProfile: true } });
        if (!user)
            return null;
        const validTypes = ['percentage', 'per_student', 'tiered'];
        if (!validTypes.includes(config.type))
            throw new Error('Invalid commission type');
        const data = {
            type: config.type,
            percentage: Math.max(0, Math.min(100, config.percentage ?? 30)),
            amountPerStudent: Math.max(0, config.amountPerStudent ?? 0),
            tiers: (config.tiers ?? []).map((t) => ({
                from: Math.max(1, t.from),
                to: t.to != null ? Math.max(t.from, t.to) : null,
                amount: Math.max(0, t.amount),
            })),
        };
        const json = JSON.stringify(data);
        if (user.instructorProfile) {
            return database_1.default.instructorProfile.update({
                where: { userId },
                data: { commissionConfig: json },
            });
        }
        if (user.teacherProfile) {
            return database_1.default.teacherProfile.update({
                where: { userId },
                data: { commissionConfig: json },
            });
        }
        return null;
    },
    async setInstructorStatus(id, status) {
        const user = await database_1.default.user.findUnique({
            where: { id, role: 'INSTRUCTOR' },
        });
        if (!user)
            return null;
        return database_1.default.user.update({
            where: { id },
            data: { status },
        });
    },
    // ==================== PARENTS ====================
    async listParents(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const search = query.search;
        const where = { role: 'PARENT' };
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
            ];
        }
        const [parents, total] = await Promise.all([
            database_1.default.user.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    parentProfile: true,
                    _count: { select: { parentChildren: true } },
                },
            }),
            database_1.default.user.count({ where }),
        ]);
        const data = parents.map((p) => {
            const { _count, ...user } = p;
            return { ...user, childrenCount: _count?.parentChildren ?? 0 };
        });
        return { data, total, page, limit };
    },
    async linkParentToStudent(parentId, studentId) {
        const [parent, student] = await Promise.all([
            database_1.default.user.findUnique({ where: { id: parentId, role: 'PARENT' } }),
            database_1.default.user.findUnique({ where: { id: studentId, role: 'STUDENT' } }),
        ]);
        if (!parent || !student)
            return null;
        const existing = await database_1.default.parentChild.findUnique({
            where: { parentId_childId: { parentId, childId: studentId } },
        });
        if (existing)
            return existing;
        return database_1.default.parentChild.create({
            data: { parentId, childId: studentId },
            include: {
                parent: { select: { id: true, name: true, email: true } },
                child: { select: { id: true, name: true, email: true } },
            },
        });
    },
    // ==================== COURSES ====================
    async listCourses(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        let status = query.status;
        const search = query.search;
        const tenantId = (0, tenant_context_1.getTenantId)();
        // Normalize status: frontend sends "review"/"pending" (lowercase), DB uses "REVIEW"/"PENDING_REVIEW" (uppercase)
        if (status) {
            const s = status.toLowerCase();
            if (s === 'review' || s === 'pending')
                status = 'REVIEW';
            else
                status = status.toUpperCase();
        }
        const where = {};
        if (tenantId)
            where.tenantId = tenantId;
        else
            where.tenantId = null;
        if (status)
            where.status = status;
        if (search) {
            where.OR = [
                { title: { contains: search } },
                { slug: { contains: search } },
            ];
        }
        const [courses, total, ordersWithItems, paymentRequests] = await Promise.all([
            database_1.default.course.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    instructor: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            instructorProfile: { select: { revenueShare: true } },
                            teacherProfile: { select: { revenueShare: true } },
                        },
                    },
                    chapters: { select: { _count: { select: { lessons: true } } } },
                },
            }),
            database_1.default.course.count({ where }),
            database_1.default.order.findMany({
                where: {
                    status: 'COMPLETED',
                    ...(tenantId ? { items: { some: { course: { tenantId } } } } : { items: { some: { course: { tenantId: null } } } }),
                },
                include: {
                    items: { select: { courseId: true, price: true, quantity: true } },
                },
            }),
            database_1.default.paymentRequest.findMany({
                where: {
                    status: 'APPROVED',
                    courseId: { not: null },
                    ...(tenantId ? { tenantId } : { tenantId: null }),
                },
                select: { courseId: true, amount: true },
            }),
            Promise.resolve([]),
        ]);
        const courseIds = courses.map((c) => c.id);
        // Compute real revenue per course (Orders + PaymentRequests)
        const totalRevenueByCourse = new Map();
        const revenueByPaymentMethod = new Map();
        for (const order of ordersWithItems) {
            const totalItemsValue = order.items.reduce((s, i) => s + i.price * (i.quantity ?? 1), 0);
            if (totalItemsValue <= 0)
                continue;
            const paymentMethod = order.paymentMethod || 'other';
            for (const item of order.items) {
                if (!item.courseId || !courseIds.includes(item.courseId))
                    continue;
                const itemValue = item.price * (item.quantity ?? 1);
                const share = Number(order.total) * (itemValue / totalItemsValue);
                totalRevenueByCourse.set(item.courseId, (totalRevenueByCourse.get(item.courseId) ?? 0) + share);
                const byMethod = revenueByPaymentMethod.get(item.courseId) ?? {};
                byMethod[paymentMethod] = (byMethod[paymentMethod] ?? 0) + share;
                revenueByPaymentMethod.set(item.courseId, byMethod);
            }
        }
        for (const pr of paymentRequests) {
            if (!pr.courseId || !courseIds.includes(pr.courseId))
                continue;
            const amount = Number(pr.amount);
            totalRevenueByCourse.set(pr.courseId, (totalRevenueByCourse.get(pr.courseId) ?? 0) + amount);
            const byMethod = revenueByPaymentMethod.get(pr.courseId) ?? {};
            byMethod['payment_request'] = (byMethod['payment_request'] ?? 0) + amount;
            revenueByPaymentMethod.set(pr.courseId, byMethod);
        }
        const data = courses.map((c) => {
            const totalRev = totalRevenueByCourse.get(c.id) ?? 0;
            const inst = c.instructor;
            const revenueSharePct = inst?.instructorProfile?.revenueShare ?? inst?.teacherProfile?.revenueShare ?? 70;
            const instructorShare = revenueSharePct / 100;
            const platformShare = 1 - instructorShare;
            const platformRevenue = totalRev * platformShare;
            const lessonsCount = (c.chapters ?? []).reduce((s, ch) => s + (ch._count?.lessons ?? 0), 0);
            const { chapters, ...rest } = c;
            return {
                ...rest,
                students: c.totalStudents ?? 0,
                rating: c.averageRating ?? 0,
                lessonsCount,
                revenue: Math.round(platformRevenue * 100) / 100,
                totalRevenue: Math.round(totalRev * 100) / 100,
                revenueByPaymentMethod: revenueByPaymentMethod.get(c.id) ?? {},
            };
        });
        return { data, total, page, limit };
    },
    async updateCourseStatus(id, status) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const existing = await database_1.default.course.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
            select: { id: true },
        });
        if (!existing)
            throw new Error('Course not found');
        return database_1.default.course.update({
            where: { id: existing.id },
            data: { status },
        });
    },
    async getCourseAnalytics(courseId) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const course = await database_1.default.course.findFirst({
            where: {
                OR: [{ id: courseId }, { slug: courseId }],
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
            include: { instructor: { select: { id: true, name: true } } },
        });
        if (!course)
            return null;
        const lessonsCount = await database_1.default.lesson.count({
            where: { chapter: { courseId: course.id } },
        });
        const now = new Date();
        const monthNamesAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
        const monthNamesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        // Last 6 months
        const monthlyData = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
            monthlyData.push({
                month: monthNamesEn[d.getMonth()],
                monthAr: monthNamesAr[d.getMonth()],
                revenue: 0,
                students: 0,
            });
            const enrollmentsThisMonth = await database_1.default.enrollment.count({
                where: { courseId: course.id, createdAt: { gte: d, lte: nextMonth } },
            });
            monthlyData[monthlyData.length - 1].students = enrollmentsThisMonth;
            const ordersThisMonth = await database_1.default.order.findMany({
                where: {
                    status: 'COMPLETED',
                    createdAt: { gte: d, lte: nextMonth },
                    items: { some: { courseId: course.id } },
                },
                include: { items: { select: { courseId: true, price: true, quantity: true } } },
            });
            const orderRevenueSum = ordersThisMonth.reduce((sum, order) => {
                const totalItemsValue = order.items.reduce((s, i) => s + i.price * (i.quantity ?? 1), 0);
                const courseItemsValue = order.items
                    .filter((i) => i.courseId === course.id)
                    .reduce((s, i) => s + i.price * (i.quantity ?? 1), 0);
                return sum + (totalItemsValue > 0 ? order.total * (courseItemsValue / totalItemsValue) : 0);
            }, 0);
            const paymentRequestRevenue = await database_1.default.paymentRequest.aggregate({
                where: {
                    courseId: course.id,
                    status: 'APPROVED',
                    reviewedAt: { gte: d, lte: nextMonth },
                },
                _sum: { amount: true },
            });
            monthlyData[monthlyData.length - 1].revenue = orderRevenueSum + (paymentRequestRevenue._sum.amount ?? 0);
        }
        const [enrollmentsCount, ordersWithCourse, totalPaymentRequestRevenue, enrollments, reviewAgg] = await Promise.all([
            database_1.default.enrollment.count({ where: { courseId: course.id, status: 'ACTIVE' } }),
            database_1.default.order.findMany({
                where: {
                    status: 'COMPLETED',
                    items: { some: { courseId: course.id } },
                },
                include: { items: { select: { courseId: true, price: true, quantity: true } } },
            }),
            database_1.default.paymentRequest.aggregate({
                where: { courseId: course.id, status: 'APPROVED' },
                _sum: { amount: true },
            }),
            database_1.default.enrollment.findMany({
                where: { courseId: course.id },
                include: { user: { select: { id: true, name: true, email: true } } },
                orderBy: { createdAt: 'desc' },
            }),
            database_1.default.review.aggregate({
                where: { courseId: course.id },
                _avg: { rating: true },
                _count: true,
            }),
        ]);
        const totalOrderRevenue = ordersWithCourse.reduce((sum, order) => {
            const totalItemsValue = order.items.reduce((s, i) => s + i.price * (i.quantity ?? 1), 0);
            const courseItemsValue = order.items
                .filter((i) => i.courseId === course.id)
                .reduce((s, i) => s + i.price * (i.quantity ?? 1), 0);
            return sum + (totalItemsValue > 0 ? order.total * (courseItemsValue / totalItemsValue) : 0);
        }, 0);
        const totalRevenue = totalOrderRevenue + (totalPaymentRequestRevenue._sum.amount ?? 0);
        const completedCount = enrollments.filter((e) => e.progress >= 100).length;
        const completionRate = enrollmentsCount > 0 ? Math.round((completedCount / enrollmentsCount) * 100) : 0;
        const students = enrollments.map((e) => ({
            id: e.userId,
            name: e.user?.name ?? '',
            email: e.user?.email ?? '',
            progress: Math.round(e.progress ?? 0),
            date: e.createdAt?.toISOString?.()?.slice(0, 10) ?? '',
        }));
        const courseWithInstructor = course;
        return {
            course: {
                id: course.id,
                title: course.title,
                titleAr: course.titleAr,
                thumbnail: course.thumbnail,
                category: course.category,
                instructor: courseWithInstructor.instructor?.name ?? '',
                hours: course.duration ?? 0,
            },
            stats: {
                revenue: totalRevenue,
                students: enrollmentsCount,
                completionRate,
                lessonsCount,
                quizzesCount: 0,
                rating: reviewAgg._avg.rating ?? 0,
                reviewsCount: reviewAgg._count,
            },
            monthlyData,
            students,
        };
    },
    // ==================== ENROLLMENTS ====================
    async listEnrollments(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const status = query.status;
        const search = query.search;
        const courseId = query.courseId;
        const where = { course: tenantCourseWhere() };
        if (status)
            where.status = status;
        if (courseId)
            where.courseId = courseId;
        if (search) {
            where.OR = [
                { user: { name: { contains: search } } },
                { user: { email: { contains: search } } },
                { course: { title: { contains: search } } },
            ];
        }
        const [enrollments, total] = await Promise.all([
            database_1.default.enrollment.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    course: { select: { id: true, title: true, slug: true } },
                },
            }),
            database_1.default.enrollment.count({ where }),
        ]);
        return { data: enrollments, total, page, limit };
    },
    async listCourseEnrolledStudents(courseId) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const course = await database_1.default.course.findFirst({
            where: { id: courseId, ...tenantCourseWhere() },
            select: { id: true },
        });
        if (!course)
            return null;
        const enrollments = await database_1.default.enrollment.findMany({
            where: { courseId, status: 'ACTIVE', user: tenantUserWhere() },
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { id: true, name: true, email: true } },
            },
        });
        return enrollments.map((e) => ({
            studentId: e.user.id,
            fullName: e.user.name,
            email: e.user.email,
        }));
    },
    async manualEnroll(userId, courseId, adminId) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const [user, course] = await Promise.all([
            database_1.default.user.findUnique({ where: { id: userId } }),
            database_1.default.course.findUnique({ where: { id: courseId } }),
        ]);
        if (!user || !course || user.role !== 'STUDENT')
            return null;
        if (tenantId) {
            if (user.tenantId !== tenantId || course.tenantId !== tenantId)
                return null;
        }
        else if (user.tenantId !== null || course.tenantId !== null) {
            return null;
        }
        const existing = await database_1.default.enrollment.findUnique({
            where: { userId_courseId: { userId, courseId } },
        });
        if (existing && existing.status === 'ACTIVE')
            return null;
        return database_1.default.$transaction(async (tx) => {
            let enrollment;
            if (existing && existing.status === 'CANCELLED') {
                enrollment = await tx.enrollment.update({
                    where: { id: existing.id },
                    data: { status: 'ACTIVE', source: 'admin', assignedBy: adminId },
                    include: {
                        user: { select: { id: true, name: true, email: true } },
                        course: { select: { id: true, title: true } },
                    },
                });
            }
            else {
                enrollment = await tx.enrollment.create({
                    data: {
                        userId,
                        courseId,
                        source: 'admin',
                        assignedBy: adminId,
                    },
                    include: {
                        user: { select: { id: true, name: true, email: true } },
                        course: { select: { id: true, title: true } },
                    },
                });
                await tx.course.update({
                    where: { id: courseId },
                    data: { totalStudents: { increment: 1 } },
                });
            }
            return enrollment;
        });
    },
    async cancelEnrollment(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const enrollment = await database_1.default.enrollment.findUnique({
            where: { id },
            include: { course: { select: { tenantId: true } } },
        });
        if (!enrollment)
            return null;
        if (tenantId) {
            if (enrollment.course.tenantId !== tenantId)
                return null;
        }
        else if (enrollment.course.tenantId !== null) {
            return null;
        }
        return database_1.default.enrollment.update({
            where: { id },
            data: { status: 'CANCELLED' },
        });
    },
    // ==================== SETTINGS ====================
    /** PlatformSetting is scoped by tenantId (null = platform defaults). Merge: tenant rows override global. */
    async getAllSettings() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const grouped = {};
        if (!tenantId) {
            const settings = await database_1.default.platformSetting.findMany({ where: { tenantId: null } });
            for (const s of settings) {
                if (!grouped[s.group])
                    grouped[s.group] = {};
                grouped[s.group][s.key] = s.value;
            }
            return grouped;
        }
        const [globalRows, tenantRows] = await Promise.all([
            database_1.default.platformSetting.findMany({ where: { tenantId: null } }),
            database_1.default.platformSetting.findMany({ where: { tenantId } }),
        ]);
        for (const s of globalRows) {
            if (!grouped[s.group])
                grouped[s.group] = {};
            grouped[s.group][s.key] = s.value;
        }
        for (const s of tenantRows) {
            if (!grouped[s.group])
                grouped[s.group] = {};
            grouped[s.group][s.key] = s.value;
        }
        const tenant = await database_1.default.tenant.findUnique({
            where: { id: tenantId },
            select: { generalSettings: true, whatsapp: true, siteContent: true },
        });
        const gs = parseTenantGeneralSettingsJson(tenant?.generalSettings);
        if (!grouped.payment)
            grouped.payment = {};
        grouped.payment.lesson_purchase_enabled = gs.lesson_purchase_enabled === true ? 'true' : 'false';
        if (!grouped.branding)
            grouped.branding = {};
        if (tenant?.whatsapp != null && String(tenant.whatsapp).trim()) {
            grouped.branding.whatsapp = String(tenant.whatsapp).trim();
        }
        grouped.branding.sticky_whatsapp_enabled = gs.sticky_whatsapp_enabled === true ? 'true' : 'false';
        grouped.branding.footer_email_visible = gs.footer_email_visible === false ? 'false' : 'true';
        try {
            const sc = tenant?.siteContent && String(tenant.siteContent).trim()
                ? JSON.parse(String(tenant.siteContent))
                : {};
            if (sc?.contact_addresses_json) {
                grouped.branding.contact_addresses_json = String(sc.contact_addresses_json);
            }
            applyContactMapFromSiteContent(sc, grouped.branding);
        }
        catch {
            /* ignore */
        }
        if (grouped.ai?.ai_api_key?.trim()) {
            grouped.ai.ai_api_key = MASKED_SECRET_VALUE;
        }
        if (grouped.teams) {
            const { isTeamsIntegrationAllowedForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/teams-integration-feature')));
            if (!(await isTeamsIntegrationAllowedForTenant())) {
                delete grouped.teams;
            }
            else {
                const { getTeamsSettingsForAdmin } = await Promise.resolve().then(() => __importStar(require('../../services/teams.service')));
                grouped.teams = await getTeamsSettingsForAdmin();
            }
        }
        return grouped;
    },
    async getSettingsByGroup(group) {
        if (!SETTING_GROUPS.includes(group))
            return null;
        const tenantId = (0, tenant_context_1.getTenantId)();
        const globalRows = await database_1.default.platformSetting.findMany({
            where: { group, tenantId: null },
        });
        const tenantRows = tenantId
            ? await database_1.default.platformSetting.findMany({ where: { group, tenantId } })
            : [];
        const result = {};
        for (const s of globalRows) {
            result[s.key] = s.value;
        }
        for (const s of tenantRows) {
            result[s.key] = s.value;
        }
        if (group === 'payment' && tenantId) {
            const tenant = await database_1.default.tenant.findUnique({
                where: { id: tenantId },
                select: { generalSettings: true },
            });
            const gs = parseTenantGeneralSettingsJson(tenant?.generalSettings);
            result.lesson_purchase_enabled = gs.lesson_purchase_enabled === true ? 'true' : 'false';
        }
        if (group === 'branding' && tenantId) {
            const tenant = await database_1.default.tenant.findUnique({
                where: { id: tenantId },
                select: {
                    generalSettings: true,
                    whatsapp: true,
                    siteContent: true,
                    contactPhone: true,
                    contactEmail: true,
                    address: true,
                },
            });
            const gs = parseTenantGeneralSettingsJson(tenant?.generalSettings);
            if (tenant?.whatsapp != null && String(tenant.whatsapp).trim()) {
                result.whatsapp = String(tenant.whatsapp).trim();
            }
            const ownedBrandingContact = await (0, tenant_branding_contact_1.getTenantOwnedBrandingContactFields)(tenantId);
            result.contactPhone =
                String(tenant?.contactPhone ?? '').trim() ||
                ownedBrandingContact.contactPhone ||
                '';
            result.contactEmail =
                String(tenant?.contactEmail ?? '').trim() ||
                ownedBrandingContact.contactEmail ||
                '';
            if (tenant?.address != null && String(tenant.address).trim()) {
                result.contactAddress = String(tenant.address).trim();
            }
            result.sticky_whatsapp_enabled = gs.sticky_whatsapp_enabled === true ? 'true' : 'false';
            result.footer_email_visible = gs.footer_email_visible === false ? 'false' : 'true';
            try {
                const sc = tenant?.siteContent && String(tenant.siteContent).trim()
                    ? JSON.parse(String(tenant.siteContent))
                    : {};
                if (sc?.contact_addresses_json) {
                    result.contact_addresses_json = String(sc.contact_addresses_json);
                }
                applyContactMapFromSiteContent(sc, result);
            }
            catch {
                /* ignore */
            }
        }
        if (group === 'ai' && result.ai_api_key?.trim()) {
            result.ai_api_key = MASKED_SECRET_VALUE;
        }
        if (group === 'teams') {
            const { getTeamsSettingsForAdmin } = await Promise.resolve().then(() => __importStar(require('../../services/teams.service')));
            const { isTeamsIntegrationAllowedForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/teams-integration-feature')));
            if (!(await isTeamsIntegrationAllowedForTenant())) {
                return null;
            }
            return getTeamsSettingsForAdmin();
        }
        return result;
    },
    async updateSettingsGroup(group, input) {
        if (!SETTING_KEYS[group])
            return null;
        if (group === 'teams') {
            const { isTeamsIntegrationAllowedForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/teams-integration-feature')));
            if (!(await isTeamsIntegrationAllowedForTenant())) {
                throw new Error('Microsoft Teams integration is disabled for this tenant. Enable it in Super Admin.');
            }
        }
        const keys = SETTING_KEYS[group];
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (tenantId && group === 'payment' && Object.prototype.hasOwnProperty.call(input, 'lesson_purchase_enabled')) {
            const enabled = String(input.lesson_purchase_enabled).toLowerCase() === 'true';
            const tenant = await database_1.default.tenant.findUnique({
                where: { id: tenantId },
                select: { generalSettings: true },
            });
            await database_1.default.tenant.update({
                where: { id: tenantId },
                data: {
                    generalSettings: mergeTenantGeneralSettingsPatch(tenant?.generalSettings, {
                        lesson_purchase_enabled: enabled,
                    }),
                },
            });
        }
        if (tenantId && group === 'branding' && Object.prototype.hasOwnProperty.call(input, 'sticky_whatsapp_enabled')) {
            const stickyOn = String(input.sticky_whatsapp_enabled).toLowerCase() === 'true';
            const tenant = await database_1.default.tenant.findUnique({
                where: { id: tenantId },
                select: { generalSettings: true },
            });
            await database_1.default.tenant.update({
                where: { id: tenantId },
                data: {
                    generalSettings: mergeTenantGeneralSettingsPatch(tenant?.generalSettings, {
                        sticky_whatsapp_enabled: stickyOn,
                    }),
                },
            });
        }
        if (tenantId && group === 'branding' && Object.prototype.hasOwnProperty.call(input, 'footer_email_visible')) {
            const emailVisible = String(input.footer_email_visible).toLowerCase() !== 'false';
            const tenant = await database_1.default.tenant.findUnique({
                where: { id: tenantId },
                select: { generalSettings: true },
            });
            await database_1.default.tenant.update({
                where: { id: tenantId },
                data: {
                    generalSettings: mergeTenantGeneralSettingsPatch(tenant?.generalSettings, {
                        footer_email_visible: emailVisible,
                    }),
                },
            });
        }
        for (const [key, value] of Object.entries(input)) {
            if (key === 'lesson_purchase_enabled' && group === 'payment')
                continue;
            if (key === 'sticky_whatsapp_enabled' && group === 'branding')
                continue;
            if (key === 'footer_email_visible' && group === 'branding')
                continue;
            if (group === 'branding' &&
                (key === 'contact_map_lat' || key === 'contact_map_lng' || key === 'contact_map_zoom' || key === 'clear_contact_map')) {
                continue;
            }
            if (!keys.includes(key))
                continue;
            if (group === 'ai' && key === 'ai_api_key' && String(value) === MASKED_SECRET_VALUE) {
                continue;
            }
            if (group === 'teams' && key === 'teams_client_secret' && String(value) === MASKED_SECRET_VALUE) {
                continue;
            }
            let storedValue = String(value);
            if (group === 'ai' && key === 'ai_api_key') {
                const { sanitizeApiKey } = await Promise.resolve().then(() => __importStar(require('../../lib/sanitize-api-key')));
                storedValue = sanitizeApiKey(storedValue);
            }
            const existing = await database_1.default.platformSetting.findFirst({
                where: { key, tenantId: tenantId ?? null },
            });
            if (existing) {
                await database_1.default.platformSetting.update({
                    where: { id: existing.id },
                    data: { value: storedValue },
                });
            }
            else {
                await database_1.default.platformSetting.create({
                    data: { key, value: storedValue, group, tenantId: tenantId ?? null },
                });
            }
        }
        if (tenantId && group === 'branding') {
            const tenantUpdate = {};
            if (Object.prototype.hasOwnProperty.call(input, 'contactPhone')) {
                tenantUpdate.contactPhone = String(input.contactPhone ?? '').trim() || null;
                const tenantRow = await database_1.default.tenant.findUnique({
                    where: { id: tenantId },
                    select: { siteContent: true },
                });
                let sc = {};
                try {
                    sc =
                        tenantRow?.siteContent && String(tenantRow.siteContent).trim()
                            ? JSON.parse(String(tenantRow.siteContent))
                            : {};
                }
                catch {
                    sc = {};
                }
                if (tenantUpdate.contactPhone) {
                    delete sc.footer_phones_json;
                    tenantUpdate.siteContent = JSON.stringify(sc);
                }
            }
            if (Object.prototype.hasOwnProperty.call(input, 'contactEmail')) {
                tenantUpdate.contactEmail = String(input.contactEmail ?? '').trim() || null;
            }
            if (Object.prototype.hasOwnProperty.call(input, 'contactAddress')) {
                tenantUpdate.address = String(input.contactAddress ?? '').trim() || null;
            }
            if (Object.prototype.hasOwnProperty.call(input, 'whatsapp')) {
                tenantUpdate.whatsapp = String(input.whatsapp ?? '').trim() || null;
            }
            const hasSocialKeys = tenant_contact_settings_1.SOCIAL_BRANDING_SETTING_KEYS.some((k) => Object.prototype.hasOwnProperty.call(input, k));
            if (hasSocialKeys) {
                tenantUpdate.socialMedia = JSON.stringify((0, tenant_contact_settings_1.buildSocialMediaFromBrandingInput)(input));
            }
            if (Object.prototype.hasOwnProperty.call(input, 'contact_addresses_json')) {
                const tenant = await database_1.default.tenant.findUnique({
                    where: { id: tenantId },
                    select: { siteContent: true },
                });
                let sc = {};
                try {
                    sc =
                        tenant?.siteContent && String(tenant.siteContent).trim()
                            ? JSON.parse(String(tenant.siteContent))
                            : {};
                }
                catch {
                    sc = {};
                }
                const addresses = (0, tenant_contact_settings_1.parseContactAddressesJson)(input.contact_addresses_json);
                sc.contact_addresses_json = (0, tenant_contact_settings_1.serializeContactAddresses)(addresses);
                tenantUpdate.siteContent = JSON.stringify(sc);
                if (addresses.length > 0 && !Object.prototype.hasOwnProperty.call(input, 'contactAddress')) {
                    tenantUpdate.address = addresses[0].address.trim() || null;
                }
            }
            const hasContactMapKeys = input.clear_contact_map === true ||
                String(input.clear_contact_map ?? '').toLowerCase() === 'true' ||
                ['contact_map_lat', 'contact_map_lng', 'contact_map_zoom'].some((k) => Object.prototype.hasOwnProperty.call(input, k));
            if (hasContactMapKeys) {
                const tenant = await database_1.default.tenant.findUnique({
                    where: { id: tenantId },
                    select: { siteContent: true },
                });
                let sc = {};
                try {
                    sc =
                        tenant?.siteContent && String(tenant.siteContent).trim()
                            ? JSON.parse(String(tenant.siteContent))
                            : {};
                }
                catch {
                    sc = {};
                }
                const clearingMap = input.clear_contact_map === true ||
                    String(input.clear_contact_map ?? '').toLowerCase() === 'true';
                const latStr = String(input.contact_map_lat ?? '').trim();
                const lngStr = String(input.contact_map_lng ?? '').trim();
                const lat = Number.parseFloat(latStr);
                const lng = Number.parseFloat(lngStr);
                if (!clearingMap &&
                    latStr &&
                    lngStr &&
                    Number.isFinite(lat) &&
                    Number.isFinite(lng)) {
                    sc.contact_map_lat = String(lat);
                    sc.contact_map_lng = String(lng);
                    const zoomRaw = Number.parseInt(String(input.contact_map_zoom ?? '15'), 10);
                    sc.contact_map_zoom = String(Number.isFinite(zoomRaw) ? Math.min(20, Math.max(1, zoomRaw)) : 15);
                }
                else {
                    delete sc.contact_map_lat;
                    delete sc.contact_map_lng;
                    delete sc.contact_map_zoom;
                }
                tenantUpdate.siteContent = JSON.stringify(sc);
                await database_1.default.platformSetting.deleteMany({
                    where: {
                        tenantId,
                        group: 'branding',
                        key: { in: ['contact_map_lat', 'contact_map_lng', 'contact_map_zoom'] },
                    },
                });
            }
            if (Object.keys(tenantUpdate).length > 0) {
                await database_1.default.tenant.update({ where: { id: tenantId }, data: tenantUpdate });
            }
            if (Object.prototype.hasOwnProperty.call(input, 'contactPhone')) {
                await (0, tenant_branding_contact_1.upsertTenantBrandingContactPhone)(tenantId, String(input.contactPhone ?? '').trim() || null);
            }
            if (Object.prototype.hasOwnProperty.call(input, 'contactEmail')) {
                await (0, tenant_branding_contact_1.upsertTenantBrandingContactEmail)(tenantId, String(input.contactEmail ?? '').trim() || null);
            }
        }
        // Sync appearance primary_color into tenant.theme so ThemeConfigProvider picks it up
        if (tenantId && group === 'appearance' && Object.prototype.hasOwnProperty.call(input, 'primary_color')) {
            const newPrimary = String(input.primary_color || '').trim();
            if (newPrimary) {
                const tenant = await database_1.default.tenant.findUnique({ where: { id: tenantId }, select: { theme: true } });
                const currentTheme = (() => {
                    try {
                        return JSON.parse(String(tenant?.theme ?? '{}'));
                    }
                    catch {
                        return {};
                    }
                })();
                const updatedTheme = {
                    ...currentTheme,
                    primary_color: newPrimary,
                    accent_color: currentTheme.accent_color || newPrimary,
                    button_bg: currentTheme.button_bg || newPrimary,
                    link_color: currentTheme.link_color || newPrimary,
                };
                await database_1.default.tenant.update({ where: { id: tenantId }, data: { theme: JSON.stringify(updatedTheme) } });
            }
        }
        return this.getSettingsByGroup(group);
    },
    // ==================== HOMEPAGE (TENANT) ====================
    async getHomeSuccessStoriesConfig() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const tenant = await database_1.default.tenant.findUnique({
            where: { id: tenantId },
            select: { siteContent: true },
        });
        if (!tenant)
            throw new Error('Tenant not found');
        const raw = tenant.siteContent && String(tenant.siteContent).trim()
            ? JSON.parse(String(tenant.siteContent))
            : {};
        const pageBuilderConfig = raw?.pageBuilderConfig ?? { version: 1, pages: {} };
        const blocks = pageBuilderConfig?.pages?.home?.blocks;
        const arr = Array.isArray(blocks) ? blocks : [];
        const block = arr.find((b) => b && b.type === 'successStories') ?? null;
        return {
            pageKey: 'home',
            blockType: 'successStories',
            block,
        };
    },
    async updateHomeSuccessStoriesConfig(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const tenant = await database_1.default.tenant.findUnique({
            where: { id: tenantId },
            select: { siteContent: true },
        });
        if (!tenant)
            throw new Error('Tenant not found');
        const raw = tenant.siteContent && String(tenant.siteContent).trim()
            ? JSON.parse(String(tenant.siteContent))
            : {};
        const current = raw?.pageBuilderConfig ?? { version: 1, pages: {} };
        const pages = current.pages && typeof current.pages === 'object' ? current.pages : {};
        const home = pages.home && typeof pages.home === 'object' ? pages.home : {};
        const blocks = Array.isArray(home.blocks) ? home.blocks : [];
        const safe = input && typeof input === 'object' ? input : {};
        const nextBlock = {
            id: String(safe.id || 'success-stories'),
            type: 'successStories',
            enabled: safe.enabled !== false,
            data: safe.data && typeof safe.data === 'object' ? safe.data : {},
        };
        const idx = blocks.findIndex((b) => b && b.type === 'successStories');
        const nextBlocks = [...blocks];
        if (idx >= 0)
            nextBlocks[idx] = { ...nextBlocks[idx], ...nextBlock };
        else
            nextBlocks.push(nextBlock);
        const next = {
            ...current,
            version: Number(current.version || 1) || 1,
            pages: {
                ...pages,
                home: {
                    ...home,
                    blocks: nextBlocks,
                },
            },
        };
        await database_1.default.tenant.update({
            where: { id: tenantId },
            data: {
                siteContent: JSON.stringify({
                    ...(raw || {}),
                    pageBuilderConfig: next,
                }),
            },
        });
        return this.getHomeSuccessStoriesConfig();
    },
    async getHomeHeroSliderConfig() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const tenant = await database_1.default.tenant.findUnique({
            where: { id: tenantId },
            select: { siteContent: true },
        });
        if (!tenant)
            throw new Error('Tenant not found');
        const raw = tenant.siteContent && String(tenant.siteContent).trim()
            ? JSON.parse(String(tenant.siteContent))
            : {};
        const heroImagesRaw = typeof raw?.hero_images_json === 'string' ? raw.hero_images_json : '';
        const heroImagePosition = typeof raw?.hero_image_position === 'string' ? raw.hero_image_position : '';
        const heroImageSize = typeof raw?.hero_image_size === 'string' ? raw.hero_image_size : '';
        const heroImageRadius = typeof raw?.hero_image_radius === 'string' ? raw.hero_image_radius : '';
        const coursesBrochurePdfUrl = typeof raw?.courses_brochure_pdf_url === 'string' ? raw.courses_brochure_pdf_url : '';
        const companyProfilePdfUrl = typeof raw?.company_profile_pdf_url === 'string' ? raw.company_profile_pdf_url : '';
        const drSeraLearningTitle = typeof raw?.dr_sera_learning_title_en === 'string' ? raw.dr_sera_learning_title_en : '';
        const drSeraLearningIntro = typeof raw?.dr_sera_learning_intro_en === 'string' ? raw.dr_sera_learning_intro_en : '';
        const drSeraLearningContent = typeof raw?.dr_sera_learning_content_en === 'string' ? raw.dr_sera_learning_content_en : '';
        const drSeraLearningUniquePoints = typeof raw?.dr_sera_learning_unique_points_en === 'string' ? raw.dr_sera_learning_unique_points_en : '';
        const drSeraBrandStoryTeaser = typeof raw?.dr_sera_brand_story_teaser_en === 'string' ? raw.dr_sera_brand_story_teaser_en : '';
        const drSeraBrandStoryButton = typeof raw?.dr_sera_brand_story_button_en === 'string' ? raw.dr_sera_brand_story_button_en : '';
        const brandStoryPageTitle = typeof raw?.brand_story_page_title_en === 'string' ? raw.brand_story_page_title_en : '';
        const brandStoryPageSubtitle = typeof raw?.brand_story_page_subtitle_en === 'string' ? raw.brand_story_page_subtitle_en : '';
        const brandStoryPageBody = typeof raw?.brand_story_page_body_en === 'string' ? raw.brand_story_page_body_en : '';
        const brandStoryVideoUploadUrl = typeof raw?.brand_story_video_upload_url === 'string' ? raw.brand_story_video_upload_url : '';
        const brandStoryVideoUrl = typeof raw?.brand_story_video_url === 'string' ? raw.brand_story_video_url : '';
        const brandStoryVideoPosterUrl = typeof raw?.brand_story_video_poster_url === 'string' ? raw.brand_story_video_poster_url : '';
        const gtHeroCardImageUrl = typeof raw?.gt_hero_card_image_url === 'string' ? raw.gt_hero_card_image_url : '';
        const catalogEnabled = raw?.catalog_enabled === 'true' || raw?.catalog_enabled === true;
        const aboutCtaHighlightAr = typeof raw?.about_cta_highlight_ar === 'string' ? raw.about_cta_highlight_ar : '';
        const aboutCtaHighlightEn = typeof raw?.about_cta_highlight_en === 'string' ? raw.about_cta_highlight_en : '';
        return {
            hero_images_json: heroImagesRaw,
            hero_image_position: heroImagePosition,
            hero_image_size: heroImageSize,
            hero_image_radius: heroImageRadius,
            courses_brochure_pdf_url: coursesBrochurePdfUrl,
            company_profile_pdf_url: companyProfilePdfUrl,
            dr_sera_learning_title_en: drSeraLearningTitle,
            dr_sera_learning_intro_en: drSeraLearningIntro,
            dr_sera_learning_content_en: drSeraLearningContent,
            dr_sera_learning_unique_points_en: drSeraLearningUniquePoints,
            dr_sera_brand_story_teaser_en: drSeraBrandStoryTeaser,
            dr_sera_brand_story_button_en: drSeraBrandStoryButton,
            brand_story_page_title_en: brandStoryPageTitle,
            brand_story_page_subtitle_en: brandStoryPageSubtitle,
            brand_story_page_body_en: brandStoryPageBody,
            brand_story_video_upload_url: brandStoryVideoUploadUrl,
            brand_story_video_url: brandStoryVideoUrl,
            brand_story_video_poster_url: brandStoryVideoPosterUrl,
            gt_hero_card_image_url: gtHeroCardImageUrl,
            catalog_enabled: catalogEnabled ? 'true' : 'false',
            about_cta_highlight_ar: aboutCtaHighlightAr,
            about_cta_highlight_en: aboutCtaHighlightEn,
            cta_whatsapp_number: typeof raw?.cta_whatsapp_number === 'string' ? raw.cta_whatsapp_number : '',
        };
    },
    async updateHomeHeroSliderConfig(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const tenant = await database_1.default.tenant.findUnique({
            where: { id: tenantId },
            select: { siteContent: true },
        });
        if (!tenant)
            throw new Error('Tenant not found');
        const raw = tenant.siteContent && String(tenant.siteContent).trim()
            ? JSON.parse(String(tenant.siteContent))
            : {};
        const safe = input && typeof input === 'object' ? input : {};
        const heroImagesJson = typeof safe.hero_images_json === 'string' ? safe.hero_images_json : undefined;
        const heroImagePosition = typeof safe.hero_image_position === 'string' ? safe.hero_image_position : undefined;
        const heroImageSize = typeof safe.hero_image_size === 'string' ? safe.hero_image_size : undefined;
        const heroImageRadius = typeof safe.hero_image_radius === 'string' ? safe.hero_image_radius : undefined;
        const coursesBrochurePdfUrl = typeof safe.courses_brochure_pdf_url === 'string' ? safe.courses_brochure_pdf_url : undefined;
        const companyProfilePdfUrl = typeof safe.company_profile_pdf_url === 'string' ? safe.company_profile_pdf_url : undefined;
        const drSeraLearningTitle = typeof safe.dr_sera_learning_title_en === 'string' ? safe.dr_sera_learning_title_en : undefined;
        const drSeraLearningIntro = typeof safe.dr_sera_learning_intro_en === 'string' ? safe.dr_sera_learning_intro_en : undefined;
        const drSeraLearningContent = typeof safe.dr_sera_learning_content_en === 'string' ? safe.dr_sera_learning_content_en : undefined;
        const drSeraLearningUniquePoints = typeof safe.dr_sera_learning_unique_points_en === 'string' ? safe.dr_sera_learning_unique_points_en : undefined;
        const drSeraBrandStoryTeaser = typeof safe.dr_sera_brand_story_teaser_en === 'string' ? safe.dr_sera_brand_story_teaser_en : undefined;
        const drSeraBrandStoryButton = typeof safe.dr_sera_brand_story_button_en === 'string' ? safe.dr_sera_brand_story_button_en : undefined;
        const brandStoryPageTitle = typeof safe.brand_story_page_title_en === 'string' ? safe.brand_story_page_title_en : undefined;
        const brandStoryPageSubtitle = typeof safe.brand_story_page_subtitle_en === 'string' ? safe.brand_story_page_subtitle_en : undefined;
        const brandStoryPageBody = typeof safe.brand_story_page_body_en === 'string' ? safe.brand_story_page_body_en : undefined;
        const brandStoryVideoUploadUrl = typeof safe.brand_story_video_upload_url === 'string' ? safe.brand_story_video_upload_url : undefined;
        const brandStoryVideoUrl = typeof safe.brand_story_video_url === 'string' ? safe.brand_story_video_url : undefined;
        const brandStoryVideoPosterUrl = typeof safe.brand_story_video_poster_url === 'string' ? safe.brand_story_video_poster_url : undefined;
        const gtHeroCardImageUrl = typeof safe.gt_hero_card_image_url === 'string' ? safe.gt_hero_card_image_url : undefined;
        const catalogEnabled = safe.catalog_enabled === true ||
            safe.catalog_enabled === 'true' ||
            safe.catalog_enabled === false ||
            safe.catalog_enabled === 'false'
            ? String(safe.catalog_enabled) === 'true' || safe.catalog_enabled === true
            : undefined;
        const aboutCtaHighlightAr = typeof safe.about_cta_highlight_ar === 'string' ? safe.about_cta_highlight_ar : undefined;
        const aboutCtaHighlightEn = typeof safe.about_cta_highlight_en === 'string' ? safe.about_cta_highlight_en : undefined;
        const ctaWhatsappNumber = typeof safe.cta_whatsapp_number === 'string' ? safe.cta_whatsapp_number : undefined;
        await database_1.default.tenant.update({
            where: { id: tenantId },
            data: {
                siteContent: JSON.stringify({
                    ...(raw || {}),
                    ...(heroImagesJson !== undefined ? { hero_images_json: heroImagesJson } : {}),
                    ...(heroImagePosition !== undefined ? { hero_image_position: heroImagePosition } : {}),
                    ...(heroImageSize !== undefined ? { hero_image_size: heroImageSize } : {}),
                    ...(heroImageRadius !== undefined ? { hero_image_radius: heroImageRadius } : {}),
                    ...(coursesBrochurePdfUrl !== undefined
                        ? { courses_brochure_pdf_url: coursesBrochurePdfUrl }
                        : {}),
                    ...(companyProfilePdfUrl !== undefined
                        ? { company_profile_pdf_url: companyProfilePdfUrl }
                        : {}),
                    ...(drSeraLearningTitle !== undefined ? { dr_sera_learning_title_en: drSeraLearningTitle } : {}),
                    ...(drSeraLearningIntro !== undefined ? { dr_sera_learning_intro_en: drSeraLearningIntro } : {}),
                    ...(drSeraLearningContent !== undefined ? { dr_sera_learning_content_en: drSeraLearningContent } : {}),
                    ...(drSeraLearningUniquePoints !== undefined
                        ? { dr_sera_learning_unique_points_en: drSeraLearningUniquePoints }
                        : {}),
                    ...(drSeraBrandStoryTeaser !== undefined
                        ? { dr_sera_brand_story_teaser_en: drSeraBrandStoryTeaser }
                        : {}),
                    ...(drSeraBrandStoryButton !== undefined
                        ? { dr_sera_brand_story_button_en: drSeraBrandStoryButton }
                        : {}),
                    ...(brandStoryPageTitle !== undefined ? { brand_story_page_title_en: brandStoryPageTitle } : {}),
                    ...(brandStoryPageSubtitle !== undefined
                        ? { brand_story_page_subtitle_en: brandStoryPageSubtitle }
                        : {}),
                    ...(brandStoryPageBody !== undefined ? { brand_story_page_body_en: brandStoryPageBody } : {}),
                    ...(brandStoryVideoUploadUrl !== undefined
                        ? { brand_story_video_upload_url: brandStoryVideoUploadUrl }
                        : {}),
                    ...(brandStoryVideoUrl !== undefined ? { brand_story_video_url: brandStoryVideoUrl } : {}),
                    ...(brandStoryVideoPosterUrl !== undefined
                        ? { brand_story_video_poster_url: brandStoryVideoPosterUrl }
                        : {}),
                    ...(gtHeroCardImageUrl !== undefined ? { gt_hero_card_image_url: gtHeroCardImageUrl } : {}),
                    ...(catalogEnabled !== undefined ? { catalog_enabled: catalogEnabled ? 'true' : 'false' } : {}),
                    ...(aboutCtaHighlightAr !== undefined ? { about_cta_highlight_ar: aboutCtaHighlightAr } : {}),
                    ...(aboutCtaHighlightEn !== undefined ? { about_cta_highlight_en: aboutCtaHighlightEn } : {}),
                    ...(ctaWhatsappNumber !== undefined ? { cta_whatsapp_number: ctaWhatsappNumber } : {}),
                }),
            },
        });
        return this.getHomeHeroSliderConfig();
    },
    async getHomeServicesStepsConfig() {
        const raw = await this.getTenantSiteContentRaw();
        let steps = [];
        try {
            const parsed = JSON.parse(String(raw.services_steps_json || '{"steps":[]}'));
            steps = Array.isArray(parsed?.steps) ? parsed.steps : [];
        }
        catch {
            steps = [];
        }
        return {
            title_ar: String(raw.services_title || ''),
            title_en: String(raw.services_title_en || ''),
            subtitle_ar: String(raw.services_subtitle || ''),
            subtitle_en: String(raw.services_subtitle_en || ''),
            steps,
        };
    },
    async updateHomeServicesStepsConfig(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const raw = await this.getTenantSiteContentRaw();
        const safe = input && typeof input === 'object' ? input : {};
        const steps = Array.isArray(safe.steps) ? safe.steps : [];
        const patch = {
            services_steps_json: JSON.stringify({ steps }),
        };
        if (typeof safe.title_ar === 'string')
            patch.services_title = safe.title_ar;
        if (typeof safe.title_en === 'string')
            patch.services_title_en = safe.title_en;
        if (typeof safe.subtitle_ar === 'string')
            patch.services_subtitle = safe.subtitle_ar;
        if (typeof safe.subtitle_en === 'string')
            patch.services_subtitle_en = safe.subtitle_en;
        await this.mergeTenantSiteContent(tenantId, raw, patch);
        return this.getHomeServicesStepsConfig();
    },
    async getHomeHeroFeaturesConfig() {
        const raw = await this.getTenantSiteContentRaw();
        let cards = [];
        try {
            const parsed = JSON.parse(String(raw.hero_features_json || '{"cards":[]}'));
            cards = Array.isArray(parsed?.cards) ? parsed.cards : [];
        }
        catch {
            cards = [];
        }
        return { cards };
    },
    async updateHomeHeroFeaturesConfig(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const raw = await this.getTenantSiteContentRaw();
        const safe = input && typeof input === 'object' ? input : {};
        const cards = Array.isArray(safe.cards) ? safe.cards : [];
        const patch = {
            hero_features_json: JSON.stringify({ cards }),
        };
        await this.mergeTenantSiteContent(tenantId, raw, patch);
        return this.getHomeHeroFeaturesConfig();
    },
    async getHomePersonalPartnersConfig() {
        const raw = await this.getTenantSiteContentRaw();
        let partners = [];
        try {
            const parsed = JSON.parse(String(raw.personal_partners_grid_json || '{"partners":[]}'));
            partners = Array.isArray(parsed?.partners) ? parsed.partners : [];
        }
        catch {
            partners = [];
        }
        return {
            title_ar: String(raw.personal_partners_title || ''),
            title_en: String(raw.personal_partners_title_en || ''),
            subtitle_ar: String(raw.personal_partners_subtitle || ''),
            subtitle_en: String(raw.personal_partners_subtitle_en || ''),
            partners,
        };
    },
    async updateHomePersonalPartnersConfig(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const raw = await this.getTenantSiteContentRaw();
        const safe = input && typeof input === 'object' ? input : {};
        const partners = Array.isArray(safe.partners) ? safe.partners : [];
        const patch = {
            personal_partners_grid_json: JSON.stringify({ partners }),
        };
        if (typeof safe.title_ar === 'string')
            patch.personal_partners_title = safe.title_ar;
        if (typeof safe.title_en === 'string')
            patch.personal_partners_title_en = safe.title_en;
        if (typeof safe.subtitle_ar === 'string')
            patch.personal_partners_subtitle = safe.subtitle_ar;
        if (typeof safe.subtitle_en === 'string')
            patch.personal_partners_subtitle_en = safe.subtitle_en;
        await this.mergeTenantSiteContent(tenantId, raw, patch);
        return this.getHomePersonalPartnersConfig();
    },
    async getHomeSpeakoraConfig() {
        const raw = await this.getTenantSiteContentRaw();
        const parseArr = (key) => {
            try {
                const parsed = JSON.parse(String(raw[key] || '[]'));
                if (Array.isArray(parsed))
                    return parsed;
                if (parsed && typeof parsed === 'object' && Array.isArray(parsed.cards)) {
                    return parsed.cards;
                }
            }
            catch {
                // ignore
            }
            return [];
        };
        const parseObj = (key) => {
            try {
                return JSON.parse(String(raw[key] || '{}'));
            }
            catch {
                return {};
            }
        };
        const parseOrder = () => {
            try {
                const parsed = JSON.parse(String(raw.speakora_home_course_order_json || '{"order":[]}'));
                if (Array.isArray(parsed))
                    return parsed.map(String).filter(Boolean);
                if (parsed && typeof parsed === 'object' && Array.isArray(parsed.order)) {
                    return parsed.order.map(String).filter(Boolean);
                }
            }
            catch {
                // ignore
            }
            return [];
        };
        return {
            value_props: parseArr('speakora_value_props_json'),
            why_icons: parseArr('speakora_why_icons_json'),
            course_cards: parseArr('speakora_home_course_cards_json'),
            homepage_course_order: parseOrder(),
            credentials: parseArr('speakora_credentials_json'),
            social_proof: parseObj('speakora_social_proof_json'),
            speakora_cambridge_logo_url: String(raw.speakora_cambridge_logo_url || ''),
            speakora_about_image_url: String(raw.speakora_about_image_url || ''),
            speakora_cta_image_url: String(raw.speakora_cta_image_url || ''),
            hero_image: String(raw.hero_image || ''),
            about_cta_highlight_ar: String(raw.about_cta_highlight_ar || ''),
            about_cta_highlight_en: String(raw.about_cta_highlight_en || ''),
            speakora_about_cta_ar: String(raw.speakora_about_cta_ar || ''),
            speakora_about_cta_en: String(raw.speakora_about_cta_en || ''),
            cta_whatsapp_number: String(raw.cta_whatsapp_number || ''),
        };
    },
    async updateHomeSpeakoraConfig(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const raw = await this.getTenantSiteContentRaw();
        const safe = input && typeof input === 'object' ? input : {};
        const patch = {};
        if (Array.isArray(safe.value_props)) {
            patch.speakora_value_props_json = JSON.stringify(safe.value_props);
        }
        if (Array.isArray(safe.why_icons)) {
            patch.speakora_why_icons_json = JSON.stringify(safe.why_icons);
        }
        if (Array.isArray(safe.course_cards)) {
            patch.speakora_home_course_cards_json = JSON.stringify({ cards: safe.course_cards });
        }
        if (Array.isArray(safe.homepage_course_order)) {
            patch.speakora_home_course_order_json = JSON.stringify({
                order: safe.homepage_course_order.map(String).filter(Boolean),
            });
        }
        if (Array.isArray(safe.credentials)) {
            patch.speakora_credentials_json = JSON.stringify(safe.credentials);
        }
        if (safe.social_proof && typeof safe.social_proof === 'object') {
            patch.speakora_social_proof_json = JSON.stringify(safe.social_proof);
        }
        if (typeof safe.speakora_cambridge_logo_url === 'string') {
            patch.speakora_cambridge_logo_url = safe.speakora_cambridge_logo_url;
        }
        if (typeof safe.speakora_about_image_url === 'string') {
            patch.speakora_about_image_url = safe.speakora_about_image_url;
        }
        if (typeof safe.speakora_cta_image_url === 'string') {
            patch.speakora_cta_image_url = safe.speakora_cta_image_url;
        }
        if (typeof safe.hero_image === 'string') {
            patch.hero_image = safe.hero_image;
        }
        if (typeof safe.about_cta_highlight_ar === 'string') {
            patch.about_cta_highlight_ar = safe.about_cta_highlight_ar;
        }
        if (typeof safe.about_cta_highlight_en === 'string') {
            patch.about_cta_highlight_en = safe.about_cta_highlight_en;
        }
        if (typeof safe.speakora_about_cta_ar === 'string') {
            patch.speakora_about_cta_ar = safe.speakora_about_cta_ar;
        }
        if (typeof safe.speakora_about_cta_en === 'string') {
            patch.speakora_about_cta_en = safe.speakora_about_cta_en;
        }
        if (typeof safe.cta_whatsapp_number === 'string') {
            patch.cta_whatsapp_number = safe.cta_whatsapp_number;
        }
        await this.mergeTenantSiteContent(tenantId, raw, patch);
        return this.getHomeSpeakoraConfig();
    },
    async getHomeCorporatePartnersConfig() {
        const raw = await this.getTenantSiteContentRaw();
        let partners = [];
        try {
            const parsed = JSON.parse(String(raw.corporate_partners_grid_json || '{"partners":[]}'));
            partners = Array.isArray(parsed?.partners) ? parsed.partners : [];
        }
        catch {
            partners = [];
        }
        return {
            title_ar: String(raw.corporate_partners_title || ''),
            title_en: String(raw.corporate_partners_title_en || ''),
            subtitle_ar: String(raw.corporate_partners_subtitle || ''),
            subtitle_en: String(raw.corporate_partners_subtitle_en || ''),
            partners,
        };
    },
    async updateHomeCorporatePartnersConfig(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const raw = await this.getTenantSiteContentRaw();
        const safe = input && typeof input === 'object' ? input : {};
        const partners = Array.isArray(safe.partners) ? safe.partners : [];
        const patch = {
            corporate_partners_grid_json: JSON.stringify({ partners }),
        };
        if (typeof safe.title_ar === 'string')
            patch.corporate_partners_title = safe.title_ar;
        if (typeof safe.title_en === 'string')
            patch.corporate_partners_title_en = safe.title_en;
        if (typeof safe.subtitle_ar === 'string')
            patch.corporate_partners_subtitle = safe.subtitle_ar;
        if (typeof safe.subtitle_en === 'string')
            patch.corporate_partners_subtitle_en = safe.subtitle_en;
        await this.mergeTenantSiteContent(tenantId, raw, patch);
        return this.getHomeCorporatePartnersConfig();
    },
    async getTenantSiteContentRaw() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant not resolved');
        const tenant = await database_1.default.tenant.findUnique({
            where: { id: tenantId },
            select: { siteContent: true },
        });
        if (!tenant)
            throw new Error('Tenant not found');
        if (!tenant.siteContent || !String(tenant.siteContent).trim())
            return {};
        try {
            const parsed = JSON.parse(String(tenant.siteContent));
            return parsed && typeof parsed === 'object' ? parsed : {};
        }
        catch {
            return {};
        }
    },
    async mergeTenantSiteContent(tenantId, raw, patch) {
        await database_1.default.tenant.update({
            where: { id: tenantId },
            data: {
                siteContent: JSON.stringify({ ...(raw || {}), ...patch }),
            },
        });
    },
    async getSiteLogosConfig() {
        const tenant = await (0, tmcedu_1.getCurrentTmceduTenant)();
        if (!tenant)
            throw new Error('Site logo settings are only available for TMC Edu');
        const tenantRow = await database_1.default.tenant.findUnique({
            where: { id: tenant.id },
            select: { logo: true },
        });
        const raw = await this.getTenantSiteContentRaw();
        return {
            navbar_logo_url: String(raw.navbar_logo_url || raw.navbar_logo || tenantRow?.logo || '').trim(),
            navbar_logo_url_en: String(raw.navbar_logo_url_en || '').trim(),
            footer_logo_url: String(raw.footer_logo_url || raw.footer_logo || '').trim(),
            footer_logo_url_en: String(raw.footer_logo_url_en || '').trim(),
            navbar_logo_size: String(raw.navbar_logo_size || '44').trim(),
            footer_logo_size: String(raw.footer_logo_size || '44').trim(),
        };
    },
    async updateSiteLogosConfig(input) {
        const tenant = await (0, tmcedu_1.getCurrentTmceduTenant)();
        if (!tenant)
            throw new Error('Site logo settings are only available for TMC Edu');
        const raw = await this.getTenantSiteContentRaw();
        const safe = input && typeof input === 'object' ? input : {};
        const patch = {};
        const stringKeys = [
            'navbar_logo_url',
            'navbar_logo_url_en',
            'footer_logo_url',
            'footer_logo_url_en',
        ];
        for (const key of stringKeys) {
            if (Object.prototype.hasOwnProperty.call(safe, key)) {
                patch[key] = String(safe[key] ?? '').trim();
            }
        }
        if (Object.prototype.hasOwnProperty.call(safe, 'navbar_logo_size')) {
            const size = Number.parseInt(String(safe.navbar_logo_size ?? ''), 10);
            patch.navbar_logo_size = String(Number.isFinite(size) ? Math.min(120, Math.max(24, size)) : 44);
        }
        if (Object.prototype.hasOwnProperty.call(safe, 'footer_logo_size')) {
            const size = Number.parseInt(String(safe.footer_logo_size ?? ''), 10);
            patch.footer_logo_size = String(Number.isFinite(size) ? Math.min(120, Math.max(24, size)) : 44);
        }
        if (patch.navbar_logo_url !== undefined) {
            patch.navbar_logo = patch.navbar_logo_url;
        }
        if (patch.footer_logo_url !== undefined) {
            patch.footer_logo = patch.footer_logo_url;
        }
        await this.mergeTenantSiteContent(tenant.id, raw, patch);
        if (patch.navbar_logo_url) {
            await database_1.default.tenant.update({
                where: { id: tenant.id },
                data: { logo: patch.navbar_logo_url },
            });
            const existingLogoSetting = await database_1.default.platformSetting.findFirst({
                where: { tenantId: tenant.id, group: 'branding', key: 'logo' },
            });
            if (existingLogoSetting) {
                await database_1.default.platformSetting.update({
                    where: { id: existingLogoSetting.id },
                    data: { value: patch.navbar_logo_url },
                });
            }
            else {
                await database_1.default.platformSetting.create({
                    data: {
                        tenantId: tenant.id,
                        group: 'branding',
                        key: 'logo',
                        value: patch.navbar_logo_url,
                    },
                });
            }
        }
        return this.getSiteLogosConfig();
    },
    async sendTestEmail(toEmail) {
        const { sendTenantEmail, sendEmail, clearEmailCache } = await Promise.resolve().then(() => __importStar(require('../../services/email.service')));
        clearEmailCache();
        const to = toEmail?.trim();
        if (!to)
            return { sent: false, message: 'No recipient email' };
        const mail = {
            to,
            subject: 'Test Email - Platform SMTP',
            text: 'This is a test email from your platform. SMTP is configured correctly.',
            html: '<p>This is a test email from your platform.</p><p><strong>SMTP is configured correctly.</strong></p>',
        };
        const tenantId = (0, tenant_context_1.getTenantId)();
        const result = tenantId ? await sendTenantEmail(tenantId, mail) : await sendEmail(mail);
        return result.sent
            ? { sent: true, message: 'Test email sent successfully' }
            : { sent: false, message: result.error || 'Failed to send' };
    },
    // ==================== ROLES & PERMISSIONS ====================
    async listRoles() {
        return database_1.default.role.findMany({
            include: {
                permissions: {
                    include: { permission: true },
                },
            },
        });
    },
    async createRole(name, description) {
        return database_1.default.role.create({
            data: { name, description },
        });
    },
    async updateRole(id, name, description) {
        return database_1.default.role.update({
            where: { id },
            data: { ...(name !== undefined && { name }), ...(description !== undefined && { description }) },
        });
    },
    async deleteRole(id) {
        const role = await database_1.default.role.findUnique({ where: { id } });
        if (!role)
            return null;
        if (role.isSystem)
            return null;
        await database_1.default.role.delete({ where: { id } });
        return { deleted: true };
    },
    async updateRolePermissions(id, permissionIds, permissionNames, rbacAccess) {
        const role = await database_1.default.role.findUnique({ where: { id } });
        if (!role)
            return null;
        if (rbacAccess && Object.keys(rbacAccess).length > 0) {
            const { sanitizeRolePermissionUpdate } = await Promise.resolve().then(() => __importStar(require('../../middleware/permission-guard')));
            const { LOCKED_NONE_MODULES, permissionModuleKey } = await Promise.resolve().then(() => __importStar(require('../../lib/permissions/default-permissions')));
            for (const [permKey, rawLevel] of Object.entries(rbacAccess)) {
                const level = String(rawLevel);
                const permission = await database_1.default.permission.findUnique({ where: { name: permKey } });
                if (!permission || permission.module !== 'rbac')
                    continue;
                const moduleName = permission.action;
                const safeLevel = sanitizeRolePermissionUpdate(role.name, moduleName, level);
                const finalLevel = LOCKED_NONE_MODULES.includes(moduleName) && role.name !== 'Super Admin'
                    ? 'none'
                    : safeLevel;
                await database_1.default.rolePermission.upsert({
                    where: { roleId_permissionId: { roleId: id, permissionId: permission.id } },
                    create: { roleId: id, permissionId: permission.id, accessLevel: finalLevel },
                    update: { accessLevel: finalLevel },
                });
            }
        }
        else {
            let ids = permissionIds ?? [];
            if (permissionNames && permissionNames.length > 0) {
                const byName = await database_1.default.permission.findMany({
                    where: { name: { in: permissionNames } },
                    select: { id: true },
                });
                ids = byName.map((p) => p.id);
            }
            await database_1.default.rolePermission.deleteMany({ where: { roleId: id } });
            if (ids.length > 0) {
                await database_1.default.rolePermission.createMany({
                    data: ids.map((permissionId) => ({ roleId: id, permissionId, accessLevel: 'full' })),
                });
            }
        }
        return database_1.default.role.findUnique({
            where: { id },
            include: { permissions: { include: { permission: true } } },
        });
    },
    async listPermissions(module) {
        const where = module ? { module } : {};
        return database_1.default.permission.findMany({
            where,
            orderBy: [{ module: 'asc' }, { name: 'asc' }],
        });
    },
    // ==================== CONTENT ====================
    async listContent(type, query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query ?? {});
        const normalizedType = type ? String(type).toUpperCase() : '';
        if ((normalizedType === 'FAQ' || normalizedType === 'RECOMMENDATION') &&
            !(await (0, goals_targets_1.getCurrentGoalsTargetsTenant)())) {
            return { data: [], total: 0, page, limit };
        }
        const tenantId = (0, tenant_context_1.getTenantId)();
        const where = {};
        if (type)
            where.type = type;
        if (tenantId)
            where.tenantId = tenantId;
        else
            where.tenantId = null;
        const [content, total] = await Promise.all([
            database_1.default.content.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
            }),
            database_1.default.content.count({ where }),
        ]);
        return { data: content, total, page, limit };
    },
    async listPublicFaqContent() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        return database_1.default.content.findMany({
            where: {
                type: 'faq',
                status: { in: ['active', 'published'] },
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
            orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
        });
    },
    async listPublicTrainerContent() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        return database_1.default.content.findMany({
            where: {
                type: 'TRAINER',
                status: { in: ['active', 'published'] },
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
            orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
            select: {
                id: true,
                title: true,
                titleAr: true,
                slug: true,
                image: true,
                category: true,
                author: true,
                content: true,
                contentAr: true,
            },
        });
    },
    async getPublicTrainerBySlug(slug) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        return database_1.default.content.findFirst({
            where: {
                type: 'TRAINER',
                slug,
                status: { in: ['active', 'published'] },
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
            select: {
                id: true,
                title: true,
                titleAr: true,
                slug: true,
                image: true,
                category: true,
                author: true,
                content: true,
                contentAr: true,
            },
        });
    },
    async listPublicBlogContent(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query ?? {});
        const tenantId = (0, tenant_context_1.getTenantId)();
        const where = {
            type: 'BLOG',
            status: { in: ['active', 'published'] },
            ...(tenantId ? { tenantId } : { tenantId: null }),
        };
        const [items, total] = await Promise.all([
            database_1.default.content.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    slug: true,
                    image: true,
                    category: true,
                    author: true,
                    content: true,
                    contentAr: true,
                    views: true,
                    createdAt: true,
                    updatedAt: true,
                },
            }),
            database_1.default.content.count({ where }),
        ]);
        return { data: items, total, page, limit };
    },
    async getPublicBlogBySlug(slug) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const post = await database_1.default.content.findFirst({
            where: {
                type: 'BLOG',
                slug,
                status: { in: ['active', 'published'] },
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
        });
        if (!post)
            return null;
        await database_1.default.content.update({ where: { id: post.id }, data: { views: { increment: 1 } } });
        return { ...post, views: post.views + 1 };
    },
    async getPublicPageBySlug(slug) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const normalized = normalizePageSlug(slug) || slug.trim().toLowerCase();
        if (!normalized)
            return null;
        const page = await database_1.default.content.findFirst({
            where: {
                type: 'PAGE',
                slug: normalized,
                status: { in: ['active', 'published'] },
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
        });
        if (!page)
            return null;
        await database_1.default.content.update({ where: { id: page.id }, data: { views: { increment: 1 } } });
        return { ...page, views: page.views + 1 };
    },
    async listPublicNavPages() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const pages = await database_1.default.content.findMany({
            where: {
                type: 'PAGE',
                showInNavbar: true,
                status: { in: ['active', 'published'] },
                slug: { not: null },
                navParentId: null,
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
            orderBy: [{ position: 'asc' }, { title: 'asc' }],
            select: {
                id: true,
                slug: true,
                title: true,
                titleAr: true,
                navLabel: true,
                navLabelAr: true,
                position: true,
                navChildren: {
                    where: {
                        type: 'PAGE',
                        showInNavbar: true,
                        status: { in: ['active', 'published'] },
                        slug: { not: null },
                    },
                    orderBy: [{ position: 'asc' }, { title: 'asc' }],
                    select: {
                        id: true,
                        slug: true,
                        title: true,
                        titleAr: true,
                        navLabel: true,
                        navLabelAr: true,
                        position: true,
                    },
                },
            },
        });
        return pages
            .filter((p) => Boolean(p.slug?.trim()))
            .map(({ navChildren, ...page }) => ({
            ...page,
            children: navChildren.filter((child) => Boolean(child.slug?.trim())),
        }));
    },
    async getRecommendationAccess(userId, role) {
        if (!userId) {
            return { hasAccess: false, accessType: 'guest', trialEndsAt: null };
        }
        if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
            return { hasAccess: true, accessType: 'admin', trialEndsAt: null };
        }
        const tenantId = (0, tenant_context_1.getTenantId)();
        const now = new Date();
        const gtTenant = await (0, goals_targets_1.getCurrentGoalsTargetsTenant)();
        const [user, activeSubscription] = await Promise.all([
            database_1.default.user.findFirst({
                where: tenantId ? { id: userId, tenantId } : { id: userId, tenantId: null },
                select: {
                    createdAt: true,
                    recommendationTrialStartedAt: true,
                    lastLoginAt: true,
                },
            }),
            database_1.default.globalSubscription.findFirst({
                where: {
                    studentId: userId,
                    status: 'ACTIVE',
                    endDate: { gte: now },
                    ...(tenantId ? { tenantId } : { tenantId: null }),
                },
                select: { id: true, endDate: true },
            }),
        ]);
        if (activeSubscription) {
            return { hasAccess: true, accessType: 'subscription', trialEndsAt: null };
        }
        if (!user) {
            return { hasAccess: false, accessType: 'guest', trialEndsAt: null };
        }
        if (gtTenant) {
            const trialPolicy = (0, goals_targets_1.getGoalsTargetsTrialPolicy)(gtTenant.features);
            const trialStart = (0, goals_targets_trial_service_1.resolveTrialStartDate)(user, trialPolicy);
            if (!trialStart) {
                return {
                    hasAccess: false,
                    accessType: trialPolicy === 'explicit_opt_in' ? 'guest' : 'expired_trial',
                    trialEndsAt: null,
                    trialPolicy,
                    trialNotStarted: trialPolicy === 'explicit_opt_in',
                };
            }
            const trialEndsAt = (0, goals_targets_trial_service_1.computeTrialEndFromStart)(trialStart);
            const trialActive = trialEndsAt >= now;
            return {
                hasAccess: trialActive,
                accessType: trialActive ? 'trial' : 'expired_trial',
                trialEndsAt,
                trialPolicy,
            };
        }
        const trialEndsAt = (0, goals_targets_trial_service_1.computeTrialEndFromStart)(user.createdAt);
        const trialActive = trialEndsAt >= now;
        return {
            hasAccess: trialActive,
            accessType: trialActive ? 'trial' : 'expired_trial',
            trialEndsAt,
        };
    },
    async listPublicRecommendations(userId, role, query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query ?? {});
        const tenantId = (0, tenant_context_1.getTenantId)();
        const access = await this.getRecommendationAccess(userId, role);
        const where = {
            type: 'RECOMMENDATION',
            status: { in: ['active', 'published'] },
            ...(tenantId ? { tenantId } : { tenantId: null }),
        };
        const [items, total] = await Promise.all([
            database_1.default.content.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
            }),
            database_1.default.content.count({ where }),
        ]);
        return {
            ...access,
            data: items.map((item) => ({
                ...item,
                content: access.hasAccess ? item.content : null,
                contentAr: access.hasAccess ? item.contentAr : null,
                locked: !access.hasAccess,
            })),
            total,
            page,
            limit,
        };
    },
    async createContent(input) {
        const contentType = String(input.type || '').toUpperCase();
        if ((contentType === 'FAQ' || contentType === 'RECOMMENDATION') &&
            !(await (0, goals_targets_1.getCurrentGoalsTargetsTenant)())) {
            throw new Error('FAQ and recommendations are only available for Goals Targets');
        }
        const tenantId = (0, tenant_context_1.getTenantId)();
        const catLimit = input.type === 'TRAINER' || input.type === 'RECOMMENDATION' ? 8192 : 191;
        const authLimit = input.type === 'TRAINER' || input.type === 'RECOMMENDATION' ? 2048 : 120;
        const safeCategory = this._truncateUtf8(input.category, catLimit);
        const safeAuthor = this._truncateUtf8(input.author, authLimit);
        const isPage = contentType === 'PAGE';
        const pageSlug = isPage ? normalizePageSlug(input.slug) ?? normalizePageSlug(input.title) : input.slug;
        const showInNavbar = isPage ? Boolean(input.showInNavbar) : false;
        const navParentId = isPage
            ? await resolveNavParentId(input.navParentId ?? null, {
                type: contentType,
                showInNavbar,
            })
            : null;
        const created = await database_1.default.content.create({
            data: {
                type: input.type,
                title: input.title,
                titleAr: input.titleAr ?? input.questionAr,
                content: input.content ?? input.answer,
                contentAr: input.contentAr ?? input.answerAr,
                slug: pageSlug,
                image: input.image,
                status: normalizeContentStatus(input.status ?? 'active'),
                position: input.position ?? 0,
                category: safeCategory,
                author: safeAuthor,
                showInNavbar,
                navLabel: isPage ? input.navLabel ?? null : null,
                navLabelAr: isPage ? input.navLabelAr ?? null : null,
                navParentId,
                tenantId,
            },
        });
        if (input.type === 'RECOMMENDATION' && (await (0, goals_targets_1.getCurrentGoalsTargetsTenant)())) {
            const publish = ['active', 'published'].includes(String(input.status || 'active').toLowerCase());
            if (publish) {
                (0, goals_targets_notifications_service_1.notifyGoalsTargetsNewRecommendation)(input.title, input.titleAr ?? null, input.slug ?? null).catch(() => { });
            }
        }
        return created;
    },
    /** Goals Targets only — bulk import recommendations from JSON rows or parsed CSV records. */
    async importRecommendations(rows, options) {
        const tenant = await (0, goals_targets_1.getCurrentGoalsTargetsTenant)();
        if (!tenant)
            throw new Error('Recommendation import is only available for Goals Targets');
        const tenantId = tenant.id;
        const publish = options?.publish !== false;
        const created = [];
        const errors = [];
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            try {
                const symbol = String(row.symbol || '').trim();
                const market = String(row.market || row.category || '').trim();
                const direction = String(row.direction || row.author || '').trim();
                if (!symbol) {
                    errors.push({ index: i, message: 'symbol is required' });
                    continue;
                }
                const targetsRaw = row.targets;
                let targets = [];
                if (Array.isArray(targetsRaw)) {
                    targets = targetsRaw.map((t) => String(t || '').trim()).filter(Boolean);
                }
                else if (typeof targetsRaw === 'string') {
                    targets = targetsRaw.includes('|')
                        ? targetsRaw.split('|').map((t) => t.trim()).filter(Boolean)
                        : targetsRaw.split(/[,;]/).map((t) => t.trim()).filter(Boolean);
                }
                const payload = {
                    symbol,
                    market,
                    direction,
                    entry: String(row.entry || '').trim(),
                    targets,
                    stopLoss: String(row.stopLoss || row.stop_loss || '').trim(),
                    status: String(row.status || 'published').trim() || 'published',
                    notes: String(row.notes || row.notes_en || '').trim(),
                    notesAr: String(row.notesAr || row.notes_ar || '').trim(),
                    attachmentUrl: String(row.attachmentUrl || row.attachment_url || '').trim(),
                };
                const title = String(row.title || '').trim() ||
                    `${symbol} ${direction ? `(${direction})` : ''}`.trim();
                const titleAr = String(row.titleAr || row.title_ar || title).trim();
                const slugBase = String(row.slug || '')
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '');
                const slug = slugBase || `${symbol}-${Date.now()}-${i}`.toLowerCase();
                const item = await database_1.default.content.create({
                    data: {
                        type: 'RECOMMENDATION',
                        title,
                        titleAr,
                        content: JSON.stringify(payload),
                        contentAr: payload.notesAr ? JSON.stringify({ ...payload, notes: payload.notesAr }) : null,
                        slug,
                        status: publish ? 'published' : 'draft',
                        category: market,
                        author: direction,
                        tenantId,
                        position: Number(row.position) || 0,
                    },
                });
                created.push({ id: item.id, title: item.title, slug: item.slug });
                if (publish) {
                    (0, goals_targets_notifications_service_1.notifyGoalsTargetsNewRecommendation)(title, titleAr, slug).catch(() => { });
                }
            }
            catch (err) {
                errors.push({
                    index: i,
                    message: err instanceof Error ? err.message : 'Import failed',
                });
            }
        }
        return { created, errors, imported: created.length, failed: errors.length };
    },
    async updateContent(id, input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const existing = await database_1.default.content.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
            select: { id: true, type: true, showInNavbar: true },
        });
        if (!existing)
            throw new Error('Content not found');
        const mergedType = input.type ?? existing.type ?? '';
        const mergedTypeUpper = String(mergedType).toUpperCase();
        if ((mergedTypeUpper === 'FAQ' || mergedTypeUpper === 'RECOMMENDATION') &&
            !(await (0, goals_targets_1.getCurrentGoalsTargetsTenant)())) {
            throw new Error('FAQ and recommendations are only available for Goals Targets');
        }
        const catLimit = mergedType === 'TRAINER' || mergedType === 'RECOMMENDATION' ? 8192 : 191;
        const authLimit = mergedType === 'TRAINER' || mergedType === 'RECOMMENDATION' ? 2048 : 120;
        const safeCategory = this._truncateUtf8(input.category, catLimit);
        const safeAuthor = this._truncateUtf8(input.author, authLimit);
        const isPage = mergedTypeUpper === 'PAGE';
        const pageSlug = isPage && input.slug !== undefined
            ? normalizePageSlug(input.slug)
            : input.slug;
        const nextShowInNavbar = input.showInNavbar !== undefined ? Boolean(input.showInNavbar) : existing.showInNavbar;
        let navParentId = undefined;
        if (isPage) {
            if (input.showInNavbar === false) {
                navParentId = null;
            }
            else if (input.navParentId !== undefined) {
                navParentId = await resolveNavParentId(input.navParentId, {
                    contentId: existing.id,
                    type: mergedTypeUpper,
                    showInNavbar: nextShowInNavbar,
                });
            }
        }
        return database_1.default.content.update({
            where: { id: existing.id },
            data: {
                type: input.type,
                title: input.title,
                titleAr: input.titleAr ?? input.questionAr,
                content: input.content ?? input.answer,
                contentAr: input.contentAr ?? input.answerAr,
                slug: pageSlug,
                image: input.image,
                status: input.status !== undefined ? normalizeContentStatus(input.status) : undefined,
                position: input.position,
                category: safeCategory,
                author: safeAuthor,
                showInNavbar: input.showInNavbar,
                navLabel: input.navLabel,
                navLabelAr: input.navLabelAr,
                navParentId,
            },
        });
    },
    async deleteContent(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const existing = await database_1.default.content.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
            select: { id: true },
        });
        if (!existing)
            throw new Error('Content not found');
        await database_1.default.content.delete({ where: { id: existing.id } });
        return { deleted: true };
    },
    // ==================== FILES ====================
    async uploadFile(userId, file, assignmentInput) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const uploader = await database_1.default.user.findFirst({
            where: { id: userId, ...database_1.BYPASS_TENANT },
            select: { id: true },
        });
        if (!uploader)
            return null;
        const filename = file.filename || file.filename || '';
        const relativePath = `uploads/${filename}`;
        const sizeMb = file.size ? file.size / (1024 * 1024) : 0;
        const mime = (file.mimetype || '').toLowerCase();
        let type = 'OTHER';
        if (mime.startsWith('video/'))
            type = 'VIDEO';
        else if (mime === 'application/pdf')
            type = 'PDF';
        else if (mime.startsWith('image/'))
            type = 'IMAGE';
        else if (mime.includes('word') || mime.includes('excel') || mime.includes('document'))
            type = 'DOCUMENT';
        let assignment = { courseId: null, lessonId: null };
        if (assignmentInput?.courseId || assignmentInput?.lessonId) {
            assignment = await resolveCourseLessonAssignment(assignmentInput.courseId, assignmentInput.lessonId);
        }
        const fileRecord = await database_1.default.file.create({
            data: {
                name: file.originalname || filename || 'file',
                type,
                size: sizeMb,
                url: relativePath,
                uploadedBy: userId,
                tenantId: tenantId ?? null,
                courseId: assignment.courseId,
                lessonId: assignment.lessonId,
            },
        });
        await syncFileToLessonAttachment({
            name: fileRecord.name,
            url: relativePath,
            type,
            lessonId: fileRecord.lessonId,
        });
        return {
            id: fileRecord.id,
            name: fileRecord.name,
            url: `/${relativePath}`,
            type: type.toLowerCase(),
            courseId: fileRecord.courseId,
            lessonId: fileRecord.lessonId,
        };
    },
    async listFiles(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const type = query.type;
        const search = query.search;
        const courseId = query.courseId;
        const lessonId = query.lessonId;
        const where = { ...tenantFileWhere() };
        if (type)
            where.type = type.toUpperCase();
        if (search) {
            where.name = { contains: search };
        }
        if (lessonId) {
            where.lessonId = lessonId;
        }
        else if (courseId) {
            where.courseId = courseId;
        }
        const [files, total] = await Promise.all([
            database_1.default.file.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    uploader: { select: { id: true, name: true, email: true } },
                    ...bankItemInclude,
                },
            }),
            database_1.default.file.count({ where }),
        ]);
        return { data: files, total, page, limit };
    },
    async updateFile(id, data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const existing = await database_1.default.file.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!existing)
            return null;
        const assignment = data.courseId !== undefined || data.lessonId !== undefined
            ? await resolveCourseLessonAssignment(data.courseId !== undefined ? data.courseId : existing.courseId, data.lessonId !== undefined ? data.lessonId : existing.lessonId)
            : { courseId: existing.courseId, lessonId: existing.lessonId };
        const updated = await database_1.default.file.update({
            where: { id: existing.id },
            data: {
                ...(data.name !== undefined ? { name: data.name } : {}),
                courseId: assignment.courseId,
                lessonId: assignment.lessonId,
            },
            include: bankItemInclude,
        });
        await syncFileToLessonAttachment({
            name: updated.name,
            url: updated.url,
            type: updated.type,
            lessonId: updated.lessonId,
        });
        return updated;
    },
    async getStorageStats() {
        const fileWhere = tenantFileWhere();
        const [totalFiles, totalSize, byType] = await Promise.all([
            database_1.default.file.count({ where: fileWhere }),
            database_1.default.file.aggregate({ where: fileWhere, _sum: { size: true } }),
            database_1.default.file.groupBy({
                where: fileWhere,
                by: ['type'],
                _sum: { size: true },
                _count: true,
            }),
        ]);
        return {
            totalFiles,
            totalSizeMB: totalSize._sum.size ?? 0,
            byType: byType.map((t) => ({
                type: t.type,
                count: t._count,
                sizeMB: t._sum.size ?? 0,
            })),
        };
    },
    async deleteFile(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const file = await database_1.default.file.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!file)
            return null;
        await database_1.default.file.delete({ where: { id: file.id } });
        return { deleted: true };
    },
    // ==================== EXAMS ====================
    async listExams(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const [exams, total] = await Promise.all([
            database_1.default.exam.findMany({
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    creator: { select: { id: true, name: true } },
                    class: { select: { id: true, name: true } },
                    course: { select: { id: true, title: true, titleAr: true } },
                    _count: { select: { questions: true, results: true } },
                },
            }),
            database_1.default.exam.count(),
        ]);
        const data = exams.map((e) => {
            const { _count, course, ...rest } = e;
            return {
                ...rest,
                courseId: e.courseId ?? '',
                course: course?.titleAr ?? course?.title ?? '',
                questions: _count.questions,
                participants: _count.results,
            };
        });
        return { data, total, page, limit };
    },
    async getExamResults(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const examId = query.examId;
        const where = {};
        if (examId)
            where.examId = examId;
        const [results, total] = await Promise.all([
            database_1.default.examResult.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    exam: { select: { id: true, title: true } },
                },
            }),
            database_1.default.examResult.count({ where }),
        ]);
        return { data: results, total, page, limit };
    },
    async createExam(input) {
        return database_1.default.exam.create({
            data: {
                title: input.title,
                titleAr: input.titleAr,
                courseId: input.courseId ?? null,
                classId: input.classId,
                creatorId: input.creatorId,
                instructions: input.instructions,
                duration: input.duration ?? 60,
                maxAttempts: input.maxAttempts ?? 1,
                passingScore: input.passingScore ?? 60,
                status: input.status ?? 'draft',
                startDate: input.startDate,
                endDate: input.endDate,
                showCorrectAnswer: input.showCorrectAnswer ?? true,
                randomizeQuestions: input.randomizeQuestions ?? false,
                randomizeOptions: input.randomizeOptions ?? false,
            },
        });
    },
    async updateExam(id, input) {
        return database_1.default.exam.update({
            where: { id },
            data: {
                ...(input.title != null && { title: input.title }),
                ...(input.titleAr != null && { titleAr: input.titleAr }),
                ...(input.courseId != null && { courseId: input.courseId || null }),
                ...(input.classId != null && { classId: input.classId }),
                ...(input.instructions != null && { instructions: input.instructions }),
                ...(input.duration != null && { duration: input.duration }),
                ...(input.maxAttempts != null && { maxAttempts: input.maxAttempts }),
                ...(input.passingScore != null && { passingScore: input.passingScore }),
                ...(input.status != null && { status: input.status }),
                ...(input.startDate != null && { startDate: input.startDate }),
                ...(input.endDate != null && { endDate: input.endDate }),
                ...(input.showCorrectAnswer != null && { showCorrectAnswer: input.showCorrectAnswer }),
                ...(input.randomizeQuestions != null && { randomizeQuestions: input.randomizeQuestions }),
                ...(input.randomizeOptions != null && { randomizeOptions: input.randomizeOptions }),
            },
        });
    },
    async deleteExam(id) {
        await database_1.default.exam.delete({ where: { id } });
        return { deleted: true };
    },
    async getExamById(id) {
        return database_1.default.exam.findUnique({
            where: { id },
            include: {
                course: { select: { id: true, title: true, titleAr: true } },
                questions: { orderBy: { order: 'asc' } },
            },
        });
    },
    async addExamQuestion(examId, data) {
        const questionText = data.question?.trim() || '';
        const imageUrl = data.questionImageUrl?.trim() || null;
        if (!questionText && !imageUrl) {
            throw new Error('QUESTION_CONTENT_REQUIRED');
        }
        const maxOrder = await database_1.default.quiz
            .findFirst({ where: { examId }, orderBy: { order: 'desc' }, select: { order: true } })
            .then((r) => (r?.order ?? -1) + 1);
        return database_1.default.quiz.create({
            data: {
                examId,
                lessonId: null,
                question: questionText || (imageUrl ? '[image]' : ''),
                questionAr: data.questionAr?.trim() || null,
                questionImageUrl: imageUrl,
                type: data.type ?? 'multiple_choice',
                options: data.options,
                correctAnswer: data.correctAnswer ?? null,
                points: data.points ?? 1,
                category: data.category?.trim() || null,
                difficulty: data.difficulty?.trim() || null,
                answerExplanation: data.answerExplanation?.trim() || null,
                order: data.order ?? maxOrder,
            },
        });
    },
    async _copyQuestionBankItemsToExam(examId, questionBankItemIds) {
        const uniqueIds = [...new Set(questionBankItemIds.filter(Boolean))];
        if (uniqueIds.length === 0)
            return 0;
        const items = await database_1.default.questionBankItem.findMany({
            where: { id: { in: uniqueIds } },
        });
        if (items.length === 0)
            return 0;
        const maxOrder = await database_1.default.quiz
            .findFirst({ where: { examId }, orderBy: { order: 'desc' }, select: { order: true } })
            .then((r) => (r?.order ?? -1) + 1);
        await database_1.default.quiz.createMany({
            data: items.map((item, idx) => ({
                examId,
                lessonId: null,
                question: item.question,
                questionAr: item.questionAr,
                questionImageUrl: item.questionImageUrl,
                type: item.type,
                options: item.options,
                correctAnswer: item.correctAnswer,
                points: item.points,
                category: item.category,
                difficulty: item.difficulty,
                answerExplanation: item.answerExplanation,
                order: maxOrder + idx,
            })),
        });
        return items.length;
    },
    async importExamQuestionsFromBank(examId, questionBankItemIds) {
        const exam = await database_1.default.exam.findUnique({ where: { id: examId } });
        if (!exam)
            return null;
        await this._copyQuestionBankItemsToExam(examId, questionBankItemIds);
        return this.getExamById(examId);
    },
    async reorderExamQuestions(examId, questionIds) {
        const exam = await database_1.default.exam.findUnique({ where: { id: examId }, select: { id: true } });
        if (!exam)
            return null;
        const uniqueIds = [...new Set(questionIds.filter(Boolean))];
        if (uniqueIds.length === 0)
            throw new Error('No question ids provided');
        const existing = await database_1.default.quiz.findMany({
            where: { examId },
            select: { id: true },
        });
        if (existing.length !== uniqueIds.length) {
            throw new Error('Reorder list must include every question in the exam');
        }
        const existingSet = new Set(existing.map((q) => q.id));
        for (const id of uniqueIds) {
            if (!existingSet.has(id)) {
                throw new Error('One or more questions do not belong to this exam');
            }
        }
        await database_1.default.$transaction(uniqueIds.map((id, index) => database_1.default.quiz.update({
            where: { id },
            data: { order: index },
        })));
        return this.getExamById(examId);
    },
    async updateExamQuestion(examId, questionId, data) {
        return database_1.default.quiz.update({
            where: { id: questionId, examId },
            data: {
                ...(data.question != null && { question: data.question }),
                ...(data.questionAr != null && { questionAr: data.questionAr }),
                ...(data.questionImageUrl != null && { questionImageUrl: data.questionImageUrl }),
                ...(data.type != null && { type: data.type }),
                ...(data.options != null && { options: data.options }),
                ...(data.correctAnswer != null && { correctAnswer: data.correctAnswer }),
                ...(data.points != null && { points: data.points }),
                ...(data.order != null && { order: data.order }),
                ...(data.category != null && { category: data.category }),
                ...(data.difficulty != null && { difficulty: data.difficulty }),
                ...(data.answerExplanation != null && { answerExplanation: data.answerExplanation }),
            },
        });
    },
    async deleteExamQuestion(examId, questionId) {
        await database_1.default.quiz.delete({ where: { id: questionId, examId } });
        return { deleted: true };
    },
    // ==================== QUESTION BANK ====================
    async ensureQuestionBankFoldersMigrated() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            return { migrated: false };
        const mathapex = await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')));
        const tenant = await mathapex.getCurrentMathapexTenant();
        if (!tenant)
            return { migrated: false };
        let created = 0;
        let linked = 0;
        const resolveOrCreateFolderPath = async (categoryPath) => {
            const parts = String(categoryPath || '').trim().split(/\s*\/\s*/).filter(Boolean);
            if (!parts.length)
                return null;
            if (!LEGACY_QUESTION_BANK_CATEGORIES.includes(parts[0]))
                return null;
            let parentId = null;
            let folderId = null;
            for (let i = 0; i < parts.length; i++) {
                const part = parts[i];
                let folder = await database_1.default.questionBankFolder.findFirst({
                    where: { tenantId, parentId, name: part },
                    select: { id: true },
                });
                // For the root segment, reuse an existing folder with this name even if nested
                // (so dragging SAT/EST into another folder doesn't get undone by migration).
                if (!folder && parentId === null && i === 0) {
                    folder = await database_1.default.questionBankFolder.findFirst({
                        where: { tenantId, name: part },
                        select: { id: true },
                        orderBy: [{ parentId: 'asc' }, { order: 'asc' }],
                    });
                }
                if (!folder) {
                    const maxOrder = await database_1.default.questionBankFolder
                        .findFirst({
                        where: { tenantId, parentId },
                        orderBy: { order: 'desc' },
                        select: { order: true },
                    })
                        .then((r) => (r?.order ?? -1) + 1);
                    folder = await database_1.default.questionBankFolder.create({
                        data: { tenantId, name: part, parentId, order: maxOrder },
                        select: { id: true },
                    });
                    created += 1;
                }
                folderId = folder.id;
                parentId = folder.id;
            }
            return folderId;
        };
        for (const name of LEGACY_QUESTION_BANK_CATEGORIES) {
            // Prefer a root folder, otherwise any existing folder with this name (even nested).
            // Never recreate a root twin after the folder was nested via drag-and-drop.
            let folder = await database_1.default.questionBankFolder.findFirst({
                where: { tenantId, parentId: null, name },
                select: { id: true },
            });
            if (!folder) {
                folder = await database_1.default.questionBankFolder.findFirst({
                    where: { tenantId, name },
                    select: { id: true },
                    orderBy: [{ order: 'asc' }],
                });
            }
            if (!folder) {
                const maxOrder = await database_1.default.questionBankFolder
                    .findFirst({
                    where: { tenantId, parentId: null },
                    orderBy: { order: 'desc' },
                    select: { order: true },
                })
                    .then((r) => (r?.order ?? -1) + 1);
                folder = await database_1.default.questionBankFolder.create({
                    data: { tenantId, name, parentId: null, order: maxOrder },
                    select: { id: true },
                });
                created += 1;
            }
            const result = await database_1.default.questionBankItem.updateMany({
                where: { category: name, folderId: null },
                data: { folderId: folder.id },
            });
            linked += result.count;
        }
        const unlinked = await database_1.default.questionBankItem.findMany({
            where: { folderId: null, category: { not: null } },
            select: { id: true, category: true },
        });
        for (const item of unlinked) {
            const cat = String(item.category || '').trim();
            if (!cat)
                continue;
            const folderId = await resolveOrCreateFolderPath(cat);
            if (!folderId)
                continue;
            await database_1.default.questionBankItem.update({
                where: { id: item.id },
                data: { folderId, category: cat },
            });
            linked += 1;
        }
        return { migrated: true, created, linked };
    },
    async listQuestionBankFolders() {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant required');
        await this.ensureQuestionBankFoldersMigrated();
        const folders = await database_1.default.questionBankFolder.findMany({
            where: { tenantId },
            orderBy: [{ order: 'asc' }, { name: 'asc' }],
            include: {
                _count: { select: { items: true, children: true } },
            },
        });
        return folders;
    },
    async createQuestionBankFolder({ name, parentId }) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant required');
        const trimmed = String(name || '').trim();
        if (!trimmed)
            throw new Error('Folder name is required');
        let resolvedParentId = null;
        if (parentId) {
            await assertQuestionBankFolderInTenant(parentId, tenantId);
            resolvedParentId = parentId;
        }
        const maxOrder = await database_1.default.questionBankFolder
            .findFirst({
            where: { tenantId, parentId: resolvedParentId },
            orderBy: { order: 'desc' },
            select: { order: true },
        })
            .then((r) => (r?.order ?? -1) + 1);
        return database_1.default.questionBankFolder.create({
            data: {
                tenantId,
                name: trimmed,
                parentId: resolvedParentId,
                order: maxOrder,
            },
            include: {
                _count: { select: { items: true, children: true } },
            },
        });
    },
    async updateQuestionBankFolder(id, data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant required');
        const existing = await assertQuestionBankFolderInTenant(id, tenantId);
        const update = {};
        if (data.name !== undefined) {
            const trimmed = String(data.name || '').trim();
            if (!trimmed)
                throw new Error('Folder name is required');
            update.name = trimmed;
        }
        if (data.order !== undefined && typeof data.order === 'number') {
            update.order = data.order;
        }
        if (data.parentId !== undefined) {
            const nextParentId = data.parentId || null;
            if (nextParentId === id)
                throw new Error('Folder cannot be its own parent');
            if (nextParentId) {
                await assertQuestionBankFolderInTenant(nextParentId, tenantId);
                let walk = nextParentId;
                const seen = new Set([id]);
                while (walk) {
                    if (seen.has(walk))
                        throw new Error('Cannot move folder under its descendant');
                    seen.add(walk);
                    const parent = await database_1.default.questionBankFolder.findUnique({
                        where: { id: walk },
                        select: { parentId: true },
                    });
                    walk = parent?.parentId ?? null;
                }
            }
            update.parentId = nextParentId;
        }
        const updated = await database_1.default.questionBankFolder.update({
            where: { id: existing.id },
            data: update,
            include: {
                _count: { select: { items: true, children: true } },
            },
        });
        if (data.parentId !== undefined) {
            await syncQuestionBankFolderTreeCategories(existing.id);
        }
        return updated;
    },
    async deleteQuestionBankFolder(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant required');
        const existing = await database_1.default.questionBankFolder.findFirst({
            where: { id, tenantId },
            select: { id: true, parentId: true },
        });
        if (!existing)
            throw new Error('Folder not found');
        const reparentTo = existing.parentId;
        await database_1.default.$transaction([
            database_1.default.questionBankFolder.updateMany({
                where: { tenantId, parentId: id },
                data: { parentId: reparentTo },
            }),
            database_1.default.questionBankItem.updateMany({
                where: { folderId: id },
                data: { folderId: reparentTo },
            }),
            database_1.default.questionBankFolder.delete({ where: { id } }),
        ]);
        return { deleted: true };
    },
    async moveQuestionsToFolder({ folderId, questionIds }) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            throw new Error('Tenant required');
        const uniqueIds = [...new Set((questionIds || []).filter(Boolean))];
        if (uniqueIds.length === 0)
            throw new Error('No question ids provided');
        let resolvedFolderId = null;
        let categoryPath = null;
        if (folderId) {
            await assertQuestionBankFolderInTenant(folderId, tenantId);
            resolvedFolderId = folderId;
            categoryPath = await resolveQuestionBankFolderPath(folderId);
        }
        await database_1.default.questionBankItem.updateMany({
            where: { id: { in: uniqueIds } },
            data: {
                folderId: resolvedFolderId,
                ...(categoryPath != null ? { category: categoryPath } : { category: null }),
            },
        });
        return { moved: uniqueIds.length, folderId: resolvedFolderId };
    },
    async listQuestionBank(query) {
        await this.ensureQuestionBankFoldersMigrated();
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query, { maxLimit: 10000 });
        const courseId = query.courseId;
        const lessonId = query.lessonId;
        const folderId = query.folderId;
        const where = {};
        if (lessonId) {
            where.lessonId = lessonId;
        }
        else if (courseId) {
            where.courseId = courseId;
            where.course = tenantCourseWhere();
        }
        else {
            where.OR = [{ courseId: null }, { course: tenantCourseWhere() }];
        }
        if (folderId === 'null' || folderId === '__uncategorized__') {
            where.folderId = null;
        }
        else if (folderId) {
            where.folderId = folderId;
        }
        const [items, total] = await Promise.all([
            database_1.default.questionBankItem.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
                include: bankItemInclude,
            }),
            database_1.default.questionBankItem.count({ where }),
        ]);
        return { data: items, total, page, limit };
    },
    async createQuestionBankItem(data) {
        const assignment = await resolveCourseLessonAssignment(data.courseId, data.lessonId);
        const questionText = data.question?.trim() || data.questionAr?.trim() || (data.questionImageUrl ? 'Question' : '');
        if (!questionText)
            throw new Error('Question text or image is required');
        const tenantId = (0, tenant_context_1.getTenantId)();
        let folderId = data.folderId ?? null;
        let category = data.category ?? null;
        if (folderId) {
            if (!tenantId)
                throw new Error('Tenant required');
            await assertQuestionBankFolderInTenant(folderId, tenantId);
            category = (await resolveQuestionBankFolderPath(folderId)) || category;
        }
        const orderWhere = folderId
            ? { folderId }
            : category == null
                ? { category: null, folderId: null }
                : { category, folderId: null };
        const maxOrder = await database_1.default.questionBankItem
            .findFirst({
            where: orderWhere,
            orderBy: { order: 'desc' },
            select: { order: true },
        })
            .then((r) => (r?.order ?? -1) + 1);
        return database_1.default.questionBankItem.create({
            data: {
                question: questionText,
                questionAr: data.questionAr?.trim() || null,
                questionImageUrl: data.questionImageUrl ?? null,
                type: data.type ?? 'multiple_choice',
                options: data.options ?? '[]',
                correctAnswer: data.correctAnswer ?? null,
                points: data.points ?? 1,
                category,
                folderId,
                difficulty: data.difficulty ?? null,
                answerExplanation: data.answerExplanation ?? null,
                courseId: assignment.courseId,
                lessonId: assignment.lessonId,
                order: typeof data.order === 'number' ? data.order : maxOrder,
            },
            include: bankItemInclude,
        });
    },
    async reorderQuestionBankItems(category, itemIds, folderId) {
        const uniqueIds = [...new Set(itemIds.filter(Boolean))];
        if (uniqueIds.length === 0)
            throw new Error('No question ids provided');
        const knownCategories = LEGACY_QUESTION_BANK_CATEGORIES;
        let folderFilter;
        if (folderId !== undefined && folderId !== null && folderId !== '') {
            const isUncategorizedFolder = folderId === '__uncategorized__' || folderId === 'null';
            folderFilter = isUncategorizedFolder ? { folderId: null } : { folderId };
        }
        else {
            const isUncategorized = category == null || category === '' || category === '__uncategorized__';
            folderFilter = isUncategorized
                ? {
                    OR: [
                        { category: null },
                        { category: '' },
                        { category: { notIn: knownCategories } },
                    ],
                }
                : { category };
        }
        const existing = await database_1.default.questionBankItem.findMany({
            where: { id: { in: uniqueIds }, ...folderFilter },
            select: { id: true },
        });
        if (existing.length !== uniqueIds.length) {
            throw new Error('One or more questions do not belong to this folder');
        }
        const allInFolder = await database_1.default.questionBankItem.findMany({
            where: folderFilter,
            select: { id: true },
        });
        if (allInFolder.length !== uniqueIds.length) {
            throw new Error('Reorder list must include every question in the folder');
        }
        await database_1.default.$transaction(uniqueIds.map((id, index) => database_1.default.questionBankItem.update({
            where: { id },
            data: { order: index },
        })));
        return { reordered: uniqueIds.length };
    },
    async updateQuestionBankItem(id, data) {
        const existing = await database_1.default.questionBankItem.findUnique({ where: { id } });
        if (!existing)
            throw new Error('Question not found');
        const assignment = data.courseId !== undefined || data.lessonId !== undefined
            ? await resolveCourseLessonAssignment(data.courseId !== undefined ? data.courseId : existing.courseId, data.lessonId !== undefined ? data.lessonId : existing.lessonId)
            : { courseId: existing.courseId, lessonId: existing.lessonId };
        const { courseId: _c, lessonId: _l, folderId: incomingFolderId, ...rest } = data;
        const updateData = {
            ...rest,
            courseId: assignment.courseId,
            lessonId: assignment.lessonId,
        };
        if (incomingFolderId !== undefined) {
            const tenantId = (0, tenant_context_1.getTenantId)();
            if (incomingFolderId) {
                if (!tenantId)
                    throw new Error('Tenant required');
                await assertQuestionBankFolderInTenant(incomingFolderId, tenantId);
                updateData.folderId = incomingFolderId;
                updateData.category = (await resolveQuestionBankFolderPath(incomingFolderId)) || updateData.category || null;
            }
            else {
                updateData.folderId = null;
            }
        }
        return database_1.default.questionBankItem.update({
            where: { id },
            data: updateData,
            include: bankItemInclude,
        });
    },
    async deleteQuestionBankItem(id) {
        await database_1.default.questionBankItem.delete({ where: { id } });
        return { deleted: true };
    },
    async bulkImportQuestionBankFromZip(userId, zipBuffer, options = {}) {
        const defaultCategory = options.defaultCategory ?? options.category ?? undefined;
        return (0, question_bank_bulk_import_1.bulkImportQuestionBankFromZip)(userId, zipBuffer, {
            defaultCategory,
            registerUpload: (uid, file) => this.uploadFile(uid, file),
            createQuestionBankItem: (data) => this.createQuestionBankItem({
                ...data,
                folderId: options.folderId ?? data.folderId,
            }),
        });
    },
    // ==================== CONTENT BANK ====================
    async listContentBank(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const courseId = query.courseId;
        const lessonId = query.lessonId;
        const where = {};
        if (lessonId) {
            where.lessonId = lessonId;
        }
        else if (courseId) {
            where.courseId = courseId;
            where.course = tenantCourseWhere();
        }
        else {
            where.OR = [{ courseId: null }, { course: tenantCourseWhere() }];
        }
        const [items, total] = await Promise.all([
            database_1.default.contentBankItem.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: bankItemInclude,
            }),
            database_1.default.contentBankItem.count({ where }),
        ]);
        return { data: items, total, page, limit };
    },
    async createContentBankItem(data) {
        const itemType = (data.type ?? 'VIDEO').toUpperCase();
        const { isInteractiveLessonType, isInteractiveLessonsEnabledForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/interactive-lessons-feature')));
        if (isInteractiveLessonType(itemType)) {
            const enabled = await isInteractiveLessonsEnabledForTenant();
            if (!enabled) {
                throw new Error('Interactive lesson types are disabled for this tenant. Enable "Interactive lessons" in Super Admin.');
            }
        }
        const assignment = await resolveCourseLessonAssignment(data.courseId, data.lessonId);
        return database_1.default.contentBankItem.create({
            data: {
                title: data.title,
                titleAr: data.titleAr ?? null,
                type: data.type ?? 'VIDEO',
                content: data.content ?? null,
                videoUrl: data.videoUrl ?? null,
                pdfUrl: data.pdfUrl ?? null,
                duration: data.duration ?? 0,
                courseId: assignment.courseId,
                lessonId: assignment.lessonId,
            },
            include: bankItemInclude,
        });
    },
    async updateContentBankItem(id, data) {
        if (data.type) {
            const itemType = data.type.toUpperCase();
            const { isInteractiveLessonType, isInteractiveLessonsEnabledForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/interactive-lessons-feature')));
            if (isInteractiveLessonType(itemType)) {
                const enabled = await isInteractiveLessonsEnabledForTenant();
                if (!enabled) {
                    throw new Error('Interactive lesson types are disabled for this tenant. Enable "Interactive lessons" in Super Admin.');
                }
            }
        }
        const existing = await database_1.default.contentBankItem.findUnique({ where: { id } });
        if (!existing)
            throw new Error('Content item not found');
        const assignment = data.courseId !== undefined || data.lessonId !== undefined
            ? await resolveCourseLessonAssignment(data.courseId !== undefined ? data.courseId : existing.courseId, data.lessonId !== undefined ? data.lessonId : existing.lessonId)
            : { courseId: existing.courseId, lessonId: existing.lessonId };
        const { courseId: _c, lessonId: _l, ...rest } = data;
        return database_1.default.contentBankItem.update({
            where: { id },
            data: {
                ...rest,
                courseId: assignment.courseId,
                lessonId: assignment.lessonId,
            },
            include: bankItemInclude,
        });
    },
    async deleteContentBankItem(id) {
        await database_1.default.contentBankItem.delete({ where: { id } });
        return { deleted: true };
    },
    // ==================== COMPREHENSIVE EXAMS ====================
    async listComprehensiveExams(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const [exams, total] = await Promise.all([
            database_1.default.comprehensiveExam.findMany({
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    course: { select: { id: true, title: true, titleAr: true } },
                    _count: { select: { questions: true, results: true, assignments: true } },
                },
            }),
            database_1.default.comprehensiveExam.count(),
        ]);
        const data = exams.map((e) => {
            const { _count, ...rest } = e;
            return {
                ...rest,
                questions: _count.questions,
                participants: _count.results,
                assignedCount: _count.assignments,
            };
        });
        return { data, total, page, limit };
    },
    async createComprehensiveExam(data) {
        const payload = { ...data };
        if (typeof payload.startDate === 'string')
            payload.startDate = new Date(payload.startDate);
        if (typeof payload.endDate === 'string')
            payload.endDate = new Date(payload.endDate);
        if (payload.retakeUntilPass !== undefined) {
            payload.retakeUntilPass = Boolean(payload.retakeUntilPass);
        }
        if (payload.maxAttempts != null) {
            payload.maxAttempts = payload.retakeUntilPass
                ? 0
                : Math.max(0, Math.floor(Number(payload.maxAttempts) || 0));
        }
        return database_1.default.comprehensiveExam.create({ data: payload });
    },
    async getComprehensiveExam(id) {
        return database_1.default.comprehensiveExam.findUnique({
            where: { id },
            include: {
                course: { select: { id: true, title: true, titleAr: true } },
                questions: { orderBy: { order: 'asc' } },
            },
        });
    },
    async updateComprehensiveExam(id, data) {
        const payload = { ...data };
        if (typeof payload.startDate === 'string')
            payload.startDate = new Date(payload.startDate);
        if (typeof payload.endDate === 'string')
            payload.endDate = new Date(payload.endDate);
        if (payload.retakeUntilPass !== undefined) {
            payload.retakeUntilPass = Boolean(payload.retakeUntilPass);
        }
        if (payload.maxAttempts != null || payload.retakeUntilPass) {
            const retakeUntilPass = payload.retakeUntilPass !== undefined
                ? Boolean(payload.retakeUntilPass)
                : undefined;
            if (retakeUntilPass === true) {
                payload.maxAttempts = 0;
            }
            else if (payload.maxAttempts != null) {
                payload.maxAttempts = Math.max(0, Math.floor(Number(payload.maxAttempts) || 0));
            }
        }
        return database_1.default.comprehensiveExam.update({ where: { id }, data: payload });
    },
    async deleteComprehensiveExam(id) {
        await database_1.default.comprehensiveExam.delete({ where: { id } });
        return { deleted: true };
    },
    async addComprehensiveExamQuestion(examId, data) {
        const maxOrder = await database_1.default.comprehensiveExamQuestion
            .findFirst({ where: { comprehensiveExamId: examId }, orderBy: { order: 'desc' }, select: { order: true } })
            .then((r) => (r?.order ?? -1) + 1);
        const questionText = data.question?.trim() || '';
        const imageUrl = data.questionImageUrl?.trim() || null;
        if (!questionText && !imageUrl)
            return null;
        return database_1.default.comprehensiveExamQuestion.create({
            data: {
                comprehensiveExamId: examId,
                question: questionText || (imageUrl ? '[image]' : ''),
                questionAr: data.questionAr?.trim() || null,
                questionImageUrl: imageUrl,
                type: data.type ?? 'multiple_choice',
                options: data.options,
                correctAnswer: data.correctAnswer ?? null,
                points: data.points ?? 1,
                category: data.category?.trim() || null,
                difficulty: data.difficulty?.trim() || null,
                answerExplanation: data.answerExplanation?.trim() || null,
                order: data.order ?? maxOrder,
            },
        });
    },
    async updateComprehensiveExamQuestion(examId, questionId, data) {
        const existing = await database_1.default.comprehensiveExamQuestion.findFirst({
            where: { id: questionId, comprehensiveExamId: examId },
        });
        if (!existing)
            return null;
        const questionText = data.question != null ? String(data.question).trim() : existing.question;
        const imageUrl = data.questionImageUrl !== undefined
            ? (data.questionImageUrl?.trim() || null)
            : existing.questionImageUrl;
        if (!questionText && !imageUrl)
            return null;
        return database_1.default.comprehensiveExamQuestion.update({
            where: { id: questionId },
            data: {
                question: questionText || (imageUrl ? '[image]' : existing.question),
                ...(data.questionAr !== undefined && { questionAr: data.questionAr?.trim() || null }),
                ...(data.questionImageUrl !== undefined && { questionImageUrl: imageUrl }),
                ...(data.type != null && { type: data.type }),
                ...(data.options != null && { options: data.options }),
                ...(data.correctAnswer !== undefined && { correctAnswer: data.correctAnswer ?? null }),
                ...(data.points != null && { points: data.points }),
                ...(data.category !== undefined && { category: data.category?.trim() || null }),
                ...(data.difficulty !== undefined && { difficulty: data.difficulty?.trim() || null }),
                ...(data.answerExplanation !== undefined && {
                    answerExplanation: data.answerExplanation?.trim() || null,
                }),
                ...(data.order != null && { order: data.order }),
            },
        });
    },
    async _copyQuestionBankItemsToComprehensiveExam(examId, questionBankItemIds) {
        const uniqueIds = [...new Set(questionBankItemIds.filter(Boolean))];
        if (uniqueIds.length === 0)
            return 0;
        const items = await database_1.default.questionBankItem.findMany({
            where: { id: { in: uniqueIds } },
        });
        if (items.length === 0)
            return 0;
        const byId = new Map(items.map((item) => [item.id, item]));
        const ordered = uniqueIds
            .map((id) => byId.get(id))
            .filter(Boolean)
            .sort((a, b) => {
            const ac = a.category || '';
            const bc = b.category || '';
            if (ac !== bc)
                return ac.localeCompare(bc);
            const ao = typeof a.order === 'number' ? a.order : 0;
            const bo = typeof b.order === 'number' ? b.order : 0;
            if (ao !== bo)
                return ao - bo;
            return String(a.id).localeCompare(String(b.id));
        });
        const maxOrder = await database_1.default.comprehensiveExamQuestion
            .findFirst({ where: { comprehensiveExamId: examId }, orderBy: { order: 'desc' }, select: { order: true } })
            .then((r) => (r?.order ?? -1) + 1);
        await database_1.default.comprehensiveExamQuestion.createMany({
            data: ordered.map((item, idx) => ({
                comprehensiveExamId: examId,
                question: item.question,
                questionAr: item.questionAr,
                questionImageUrl: item.questionImageUrl,
                type: item.type,
                options: item.options,
                correctAnswer: item.correctAnswer,
                points: item.points,
                category: item.category,
                difficulty: item.difficulty,
                answerExplanation: item.answerExplanation,
                order: maxOrder + idx,
            })),
        });
        return ordered.length;
    },
    async importComprehensiveExamQuestionsFromBank(examId, questionBankItemIds) {
        const exam = await database_1.default.comprehensiveExam.findUnique({ where: { id: examId } });
        if (!exam)
            return null;
        await this._copyQuestionBankItemsToComprehensiveExam(examId, questionBankItemIds);
        return this.getComprehensiveExam(examId);
    },
    async deleteComprehensiveExamQuestion(examId, questionId) {
        await database_1.default.comprehensiveExamQuestion.delete({ where: { id: questionId, comprehensiveExamId: examId } });
        return { deleted: true };
    },
    async reorderComprehensiveExamQuestions(examId, questionIds) {
        const exam = await database_1.default.comprehensiveExam.findUnique({ where: { id: examId }, select: { id: true } });
        if (!exam)
            return null;
        const uniqueIds = [...new Set(questionIds.filter(Boolean))];
        if (uniqueIds.length === 0)
            throw new Error('No question ids provided');
        const existing = await database_1.default.comprehensiveExamQuestion.findMany({
            where: { comprehensiveExamId: examId },
            select: { id: true },
        });
        if (existing.length !== uniqueIds.length) {
            throw new Error('Reorder list must include every question in the exam');
        }
        const existingSet = new Set(existing.map((q) => q.id));
        for (const id of uniqueIds) {
            if (!existingSet.has(id)) {
                throw new Error('One or more questions do not belong to this exam');
            }
        }
        await database_1.default.$transaction(uniqueIds.map((id, index) => database_1.default.comprehensiveExamQuestion.update({
            where: { id },
            data: { order: index },
        })));
        return this.getComprehensiveExam(examId);
    },
    async getComprehensiveExamResults(examId) {
        const where = examId ? { comprehensiveExamId: examId } : {};
        const results = await database_1.default.comprehensiveExamResult.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: {
                comprehensiveExam: { select: { id: true, title: true, titleAr: true, courseId: true } },
            },
        });
        const userIds = [...new Set(results.map((r) => r.studentId))];
        const users = await database_1.default.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true, phone: true } });
        const userMap = new Map(users.map((u) => [u.id, u]));
        return results.map((r) => ({
            ...r,
            student: userMap.get(r.studentId)?.name ?? 'Unknown',
            studentEmail: userMap.get(r.studentId)?.email ?? '',
        }));
    },
    async listAssessmentResults(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const type = typeof query.type === 'string' ? query.type : 'all';
        const studentId = typeof query.studentId === 'string' ? query.studentId : undefined;
        const courseId = typeof query.courseId === 'string' ? query.courseId : undefined;
        const search = typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';
        const includeAnswers = (0, assessment_results_enrichment_1.parseIncludeAnswers)(query);
        const wantExam = type === 'all' || type === 'exam';
        const wantAssignment = type === 'all' || type === 'assignment';
        const wantQuiz = type === 'all' || type === 'quiz';
        const rows = [];
        const loadStudents = async (ids) => {
            const unique = [...new Set(ids.filter(Boolean))];
            if (!unique.length)
                return new Map();
            const users = await database_1.default.user.findMany({
                where: { id: { in: unique }, ...tenantUserWhere() },
                select: { id: true, name: true, email: true },
            });
            return new Map(users.map((u) => [u.id, u]));
        };
        const matchesSearch = (studentName, studentEmail, title, context) => {
            if (!search)
                return true;
            const hay = `${studentName ?? ''} ${studentEmail ?? ''} ${title ?? ''} ${context ?? ''}`.toLowerCase();
            return hay.includes(search);
        };
        if (wantExam) {
            const compWhere = {};
            if (studentId)
                compWhere.studentId = studentId;
            if (courseId)
                compWhere.comprehensiveExam = { courseId };
            const compResults = await database_1.default.comprehensiveExamResult.findMany({
                where: compWhere,
                orderBy: { createdAt: 'desc' },
                take: 500,
                include: {
                    comprehensiveExam: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            passingScore: true,
                            course: { select: { id: true, title: true, titleAr: true } },
                            _count: { select: { questions: true } },
                        },
                    },
                },
            });
            const compStudentMap = await loadStudents(compResults.map((r) => r.studentId));
            const compExamIds = [...new Set(compResults.map((r) => r.comprehensiveExamId).filter(Boolean))];
            const compQuestionMap = includeAnswers
                ? await (0, assessment_results_enrichment_1.loadQuestionsByComprehensiveExamIds)(database_1.default, compExamIds)
                : new Map();
            for (const r of compResults) {
                const student = compStudentMap.get(r.studentId);
                const title = r.comprehensiveExam?.titleAr || r.comprehensiveExam?.title || '';
                const context = r.comprehensiveExam?.course?.titleAr || r.comprehensiveExam?.course?.title || '';
                if (!matchesSearch(student?.name, student?.email, title, context))
                    continue;
                const endedAt = r.createdAt;
                let startedAt = r.startedAt || r.createdAt;
                if (!r.startedAt && r.timeTaken != null && Number(r.timeTaken) > 0) {
                    startedAt = new Date(new Date(r.createdAt).getTime() - Number(r.timeTaken) * 1000);
                }
                const pct = Number(r.score);
                const totalQuestions = r.comprehensiveExam?._count?.questions
                    ?? (r.answeredCount != null ? Number(r.answeredCount) : null);
                const row = {
                    id: r.id,
                    type: 'exam',
                    subtype: 'comprehensive',
                    studentId: r.studentId,
                    studentName: student?.name ?? 'Unknown',
                    studentEmail: student?.email ?? '',
                    title,
                    context,
                    score: r.correctCount != null ? Number(r.correctCount) : pct,
                    maxScore: totalQuestions ?? 100,
                    percentage: pct,
                    answeredCount: r.answeredCount != null ? Number(r.answeredCount) : null,
                    correctCount: r.correctCount != null ? Number(r.correctCount) : null,
                    wrongCount: r.wrongCount != null ? Number(r.wrongCount) : null,
                    passed: r.passed,
                    attempts: r.attempts,
                    startedAt,
                    endedAt,
                    submittedAt: endedAt,
                    timeTaken: r.timeTaken != null ? Number(r.timeTaken) : null,
                    referenceId: r.comprehensiveExamId,
                    referenceType: 'comprehensive-exam',
                };
                if (includeAnswers && r.answersJson) {
                    const qMap = compQuestionMap.get(r.comprehensiveExamId);
                    const detail = (0, assessment_results_enrichment_1.buildAnswerDetailFromAnswersJson)(r.answersJson, qMap);
                    if (detail)
                        row.answerDetail = detail;
                }
                rows.push(row);
            }
            const courseExamWhere = { assignment: { kind: 'exam', course: tenantCourseWhere() } };
            if (studentId)
                courseExamWhere.studentId = studentId;
            if (courseId)
                courseExamWhere.assignment = { kind: 'exam', courseId, course: tenantCourseWhere() };
            const courseExamSubs = await database_1.default.courseAssignmentSubmission.findMany({
                where: courseExamWhere,
                orderBy: { submittedAt: 'desc' },
                take: 500,
                include: {
                    assignment: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            kind: true,
                            totalPoints: true,
                            passingScore: true,
                            course: { select: { id: true, title: true, titleAr: true } },
                        },
                    },
                },
            });
            const courseExamQuestionMap = includeAnswers
                ? await (0, assessment_results_enrichment_1.loadQuestionsByAssignmentIds)(database_1.default, courseExamSubs.map((s) => s.assignmentId))
                : new Map();
            const courseExamStudentMap = await loadStudents(courseExamSubs.map((s) => s.studentId));
            for (const s of courseExamSubs) {
                const student = courseExamStudentMap.get(s.studentId);
                const title = s.assignment?.titleAr || s.assignment?.title || '';
                const context = s.assignment?.course?.titleAr || s.assignment?.course?.title || '';
                if (!matchesSearch(student?.name, student?.email, title, context))
                    continue;
                const maxScore = Number(s.assignment?.totalPoints ?? 100);
                const score = s.grade != null ? Number(s.grade) : null;
                const percentage = score != null && maxScore > 0 ? (score / maxScore) * 100 : null;
                const meta = (0, assessment_results_enrichment_1.parseExamContentMeta)(s.content, {
                    includeAnswers,
                    questionsById: courseExamQuestionMap.get(s.assignmentId),
                });
                const startedAt = meta.startedAt || s.submittedAt;
                const endedAt = s.submittedAt;
                const row = {
                    id: s.id,
                    type: 'exam',
                    subtype: 'course',
                    studentId: s.studentId,
                    studentName: student?.name ?? 'Unknown',
                    studentEmail: student?.email ?? '',
                    title,
                    context,
                    score,
                    maxScore,
                    percentage,
                    answeredCount: meta.answeredCount,
                    correctCount: meta.correctCount,
                    wrongCount: meta.wrongCount,
                    passed: s.grade != null && s.assignment?.passingScore != null
                        ? Number(s.grade) >= Number(s.assignment.passingScore)
                        : null,
                    attempts: meta.attempts ?? 1,
                    startedAt,
                    endedAt,
                    submittedAt: s.submittedAt,
                    referenceId: s.assignmentId,
                    referenceType: 'course-assignment',
                };
                if (includeAnswers && meta.answerDetail)
                    row.answerDetail = meta.answerDetail;
                rows.push(row);
            }
        }
        if (wantAssignment) {
            const courseAssignWhere = { assignment: { kind: { not: 'exam' }, course: tenantCourseWhere() } };
            if (studentId)
                courseAssignWhere.studentId = studentId;
            if (courseId)
                courseAssignWhere.assignment = { kind: { not: 'exam' }, courseId, course: tenantCourseWhere() };
            const courseSubs = await database_1.default.courseAssignmentSubmission.findMany({
                where: courseAssignWhere,
                orderBy: { submittedAt: 'desc' },
                take: 500,
                include: {
                    assignment: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            totalPoints: true,
                            course: { select: { id: true, title: true, titleAr: true } },
                        },
                    },
                },
            });
            const courseStudentMap = await loadStudents(courseSubs.map((s) => s.studentId));
            for (const s of courseSubs) {
                const student = courseStudentMap.get(s.studentId);
                const title = s.assignment?.titleAr || s.assignment?.title || '';
                const context = s.assignment?.course?.titleAr || s.assignment?.course?.title || '';
                if (!matchesSearch(student?.name, student?.email, title, context))
                    continue;
                rows.push({
                    id: s.id,
                    type: 'assignment',
                    subtype: 'course',
                    studentId: s.studentId,
                    studentName: student?.name ?? 'Unknown',
                    studentEmail: student?.email ?? '',
                    title,
                    context,
                    score: s.grade != null ? Number(s.grade) : null,
                    maxScore: Number(s.assignment?.totalPoints ?? 100),
                    passed: null,
                    attempts: 1,
                    submittedAt: s.submittedAt,
                    referenceId: s.assignmentId,
                    referenceType: 'course-assignment',
                    graded: s.grade != null,
                });
            }
            const classAssignWhere = {};
            if (studentId)
                classAssignWhere.studentId = studentId;
            const classSubs = await database_1.default.assignmentSubmission.findMany({
                where: classAssignWhere,
                orderBy: { submittedAt: 'desc' },
                take: 500,
                include: {
                    assignment: {
                        select: {
                            id: true,
                            title: true,
                            totalPoints: true,
                            class: { select: { id: true, name: true, nameAr: true } },
                        },
                    },
                },
            });
            const classStudentMap = await loadStudents(classSubs.map((s) => s.studentId));
            for (const s of classSubs) {
                const student = classStudentMap.get(s.studentId);
                const title = s.assignment?.title || '';
                const context = s.assignment?.class?.nameAr || s.assignment?.class?.name || '';
                if (!matchesSearch(student?.name, student?.email, title, context))
                    continue;
                rows.push({
                    id: s.id,
                    type: 'assignment',
                    subtype: 'class',
                    studentId: s.studentId,
                    studentName: student?.name ?? 'Unknown',
                    studentEmail: student?.email ?? '',
                    title,
                    context,
                    score: s.grade != null ? Number(s.grade) : null,
                    maxScore: Number(s.assignment?.totalPoints ?? 100),
                    passed: null,
                    attempts: 1,
                    submittedAt: s.submittedAt,
                    referenceId: s.assignmentId,
                    referenceType: 'class-assignment',
                    graded: s.grade != null,
                });
            }
        }
        if (wantQuiz) {
            const quizWhere = {};
            if (studentId)
                quizWhere.userId = studentId;
            if (courseId)
                quizWhere.quiz = { lesson: { chapter: { courseId } } };
            const quizAttempts = await database_1.default.quizAttempt.findMany({
                where: quizWhere,
                orderBy: { createdAt: 'desc' },
                take: 500,
                include: {
                    quiz: {
                        select: {
                            id: true,
                            question: true,
                            questionAr: true,
                            correctAnswer: true,
                            lesson: {
                                select: {
                                    id: true,
                                    title: true,
                                    titleAr: true,
                                    chapter: {
                                        select: {
                                            course: { select: { id: true, title: true, titleAr: true } },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            });
            const quizStudentMap = await loadStudents(quizAttempts.map((q) => q.userId));
            const quizGroups = new Map();
            for (const q of quizAttempts) {
                const student = quizStudentMap.get(q.userId);
                const lessonTitle = q.quiz?.lesson?.titleAr || q.quiz?.lesson?.title || '';
                const context = q.quiz?.lesson?.chapter?.course?.titleAr || q.quiz?.lesson?.chapter?.course?.title || '';
                if (!matchesSearch(student?.name, student?.email, lessonTitle, context))
                    continue;
                const lessonRef = q.quiz?.lesson?.id ?? q.quizId;
                const key = `${q.userId}::${lessonRef}`;
                let group = quizGroups.get(key);
                if (!group) {
                    group = {
                        id: key,
                        studentId: q.userId,
                        studentName: student?.name ?? 'Unknown',
                        studentEmail: student?.email ?? '',
                        title: lessonTitle,
                        context,
                        byQuizId: new Map(),
                        startedAt: q.createdAt,
                        submittedAt: q.createdAt,
                        referenceId: lessonRef,
                        attemptCount: 0,
                    };
                    quizGroups.set(key, group);
                }
                group.attemptCount += 1;
                const prev = group.byQuizId.get(q.quizId);
                if (!prev || new Date(q.createdAt).getTime() > new Date(prev.createdAt).getTime()) {
                    group.byQuizId.set(q.quizId, q);
                }
                if (new Date(q.createdAt).getTime() < new Date(group.startedAt).getTime())
                    group.startedAt = q.createdAt;
                if (new Date(q.createdAt).getTime() > new Date(group.submittedAt).getTime())
                    group.submittedAt = q.createdAt;
            }
            const lessonIds = [...new Set([...quizGroups.values()].map((g) => g.referenceId).filter(Boolean))];
            const lessonQuizCounts = new Map();
            if (lessonIds.length) {
                const quizCountRows = await database_1.default.quiz.groupBy({
                    by: ['lessonId'],
                    where: { lessonId: { in: lessonIds } },
                    _count: { _all: true },
                });
                for (const row of quizCountRows) {
                    if (row.lessonId)
                        lessonQuizCounts.set(row.lessonId, row._count._all);
                }
            }
            for (const g of quizGroups.values()) {
                const unique = [...g.byQuizId.values()];
                const correctCount = unique.filter((a) => a.isCorrect).length;
                const wrongCount = unique.length - correctCount;
                const answeredCount = unique.length;
                const totalQuestions = lessonQuizCounts.get(g.referenceId) ?? answeredCount;
                const pct = totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;
                const startMs = new Date(g.startedAt).getTime();
                const endMs = new Date(g.submittedAt).getTime();
                rows.push({
                    id: g.id,
                    type: 'quiz',
                    subtype: 'lesson',
                    studentId: g.studentId,
                    studentName: g.studentName,
                    studentEmail: g.studentEmail,
                    title: g.title,
                    context: g.context,
                    score: correctCount,
                    maxScore: totalQuestions,
                    percentage: Math.round(pct * 100) / 100,
                    answeredCount,
                    correctCount,
                    wrongCount,
                    passed: pct >= 50,
                    attempts: g.attemptCount,
                    startedAt: g.startedAt,
                    endedAt: g.submittedAt,
                    submittedAt: g.submittedAt,
                    timeTaken: Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs
                        ? Math.round((endMs - startMs) / 1000)
                        : null,
                    referenceId: g.referenceId,
                    referenceType: 'lesson-quiz',
                    ...(includeAnswers
                        ? {
                            answerDetail: (0, assessment_results_enrichment_1.buildAnswerDetailFromQuizAttempts)(unique, null),
                        }
                        : {}),
                });
            }
        }
        // MathApex AssessmentAttempt rows (scoped by tenant)
        if (wantExam || wantQuiz) {
            const tenantId = (0, tenant_context_1.getTenantId)();
            if (tenantId) {
                const attemptTypes = [];
                if (wantExam)
                    attemptTypes.push('EXAM');
                if (wantQuiz)
                    attemptTypes.push('QUIZ');
                const attemptWhere = {
                    tenantId,
                    assessmentType: { in: attemptTypes },
                };
                if (studentId)
                    attemptWhere.studentId = studentId;
                if (courseId)
                    attemptWhere.courseId = courseId;
                const attempts = await database_1.default.assessmentAttempt.findMany({
                    where: attemptWhere,
                    orderBy: { submittedAt: 'desc' },
                    take: 500,
                    include: {
                        student: { select: { id: true, name: true, email: true } },
                    },
                });
                const examAttemptIds = attempts
                    .filter((a) => a.assessmentType === 'EXAM')
                    .map((a) => a.assessmentId);
                const quizLessonIds = attempts
                    .filter((a) => a.assessmentType === 'QUIZ')
                    .map((a) => a.assessmentId);
                const [attemptQuestionMap, lessonQuestionMap, comprehensiveQuestionMap] = includeAnswers
                    ? await Promise.all([
                        (0, assessment_results_enrichment_1.loadQuestionsByAssignmentIds)(database_1.default, examAttemptIds),
                        (0, assessment_results_enrichment_1.loadQuestionsByLessonIds)(database_1.default, quizLessonIds),
                        (0, assessment_results_enrichment_1.loadQuestionsByComprehensiveExamIds)(database_1.default, examAttemptIds),
                    ])
                    : [new Map(), new Map(), new Map()];
                const quizAttemptFallback = new Map();
                if (includeAnswers && quizLessonIds.length) {
                    const quizStudents = [...new Set(attempts.filter((a) => a.assessmentType === 'QUIZ').map((a) => a.studentId))];
                    if (quizStudents.length) {
                        const fallbackAttempts = await database_1.default.quizAttempt.findMany({
                            where: {
                                userId: { in: quizStudents },
                                quiz: { lessonId: { in: [...new Set(quizLessonIds)] } },
                            },
                            orderBy: { createdAt: 'desc' },
                            include: {
                                quiz: {
                                    select: {
                                        id: true,
                                        lessonId: true,
                                        question: true,
                                        questionAr: true,
                                        correctAnswer: true,
                                    },
                                },
                            },
                        });
                        for (const fa of fallbackAttempts) {
                            const lessonId = fa.quiz?.lessonId;
                            if (!lessonId) continue;
                            const key = `${fa.userId}::${lessonId}`;
                            let list = quizAttemptFallback.get(key);
                            if (!list) {
                                list = [];
                                quizAttemptFallback.set(key, list);
                            }
                            // Keep latest attempt per quiz question
                            if (!list.some((x) => x.quizId === fa.quizId)) {
                                list.push(fa);
                            }
                        }
                    }
                }
                const courseIdsForCtx = [...new Set(attempts.map((a) => a.courseId).filter(Boolean))];
                const courseCtxMap = new Map();
                if (courseIdsForCtx.length) {
                    const courses = await database_1.default.course.findMany({
                        where: { id: { in: courseIdsForCtx }, ...tenantCourseWhere() },
                        select: { id: true, title: true, titleAr: true },
                    });
                    for (const c of courses)
                        courseCtxMap.set(c.id, c);
                }
                for (const a of attempts) {
                    const title = a.titleSnapshot || '';
                    const course = a.courseId ? courseCtxMap.get(a.courseId) : null;
                    const context = course?.titleAr || course?.title || '';
                    if (!matchesSearch(a.student?.name, a.student?.email, title, context))
                        continue;
                    const rowType = a.assessmentType === 'QUIZ' ? 'quiz' : 'exam';
                    const timing = (0, assessment_results_enrichment_1.recoverAttemptTiming)(a.answersJson, a.startedAt, a.submittedAt);
                    const answeredCount = Number(a.correctCount ?? 0) + Number(a.wrongCount ?? 0) + Number(a.unansweredCount ?? 0);
                    const percentage = Number(a.scorePercent);
                    const row = {
                        id: a.id,
                        type: rowType,
                        subtype: 'assessment-attempt',
                        studentId: a.studentId,
                        studentName: a.student?.name ?? 'Unknown',
                        studentEmail: a.student?.email ?? '',
                        title,
                        context,
                        score: Number(a.earnedScore),
                        maxScore: Number(a.totalScore),
                        percentage,
                        answeredCount,
                        correctCount: Number(a.correctCount),
                        wrongCount: Number(a.wrongCount),
                        passed: percentage >= 50,
                        attempts: Number(a.attemptNumber),
                        startedAt: timing.startedAt || null,
                        endedAt: timing.endedAt || a.submittedAt,
                        submittedAt: a.submittedAt,
                        timeTaken: timing.timeTaken,
                        referenceId: a.assessmentId,
                        referenceType: a.assessmentType === 'QUIZ' ? 'lesson-quiz' : 'course-assignment',
                    };
                    if (includeAnswers) {
                        let qMap =
                            a.assessmentType === 'QUIZ'
                                ? lessonQuestionMap.get(a.assessmentId)
                                : attemptQuestionMap.get(a.assessmentId);
                        if (!qMap || !qMap.size) {
                            qMap = comprehensiveQuestionMap.get(a.assessmentId);
                        }
                        let detail = (0, assessment_results_enrichment_1.buildAnswerDetailFromAnswersJson)(a.answersJson, qMap);
                        if ((!detail || !detail.length) && a.assessmentType === 'QUIZ') {
                            const fallback = quizAttemptFallback.get(`${a.studentId}::${a.assessmentId}`);
                            if (fallback?.length) {
                                detail = (0, assessment_results_enrichment_1.buildAnswerDetailFromQuizAttempts)(fallback, qMap);
                            }
                        }
                        if (detail?.length) {
                            row.answerDetail = detail;
                            // When stored counts came from percent-derivation, prefer reconstructed detail.
                            if ((0, assessment_results_enrichment_1.answersJsonLooksScoreOnly)(a.answersJson)) {
                                const correctCount = detail.filter((d) => d.correct === true).length;
                                const wrongCount = detail.filter((d) => d.correct === false).length;
                                const qTotal = Math.max(
                                    Number(a.totalScore) || 0,
                                    qMap?.size || 0,
                                    detail.length,
                                );
                                row.correctCount = correctCount;
                                row.wrongCount = wrongCount;
                                row.score = correctCount;
                                row.maxScore = qTotal || detail.length;
                                row.answeredCount = correctCount + wrongCount;
                                if (row.maxScore > 0) {
                                    row.percentage = Math.round((correctCount / row.maxScore) * 10000) / 100;
                                }
                            }
                        } else if (
                            a.assessmentType === 'QUIZ' &&
                            (0, assessment_results_enrichment_1.answersJsonLooksScoreOnly)(a.answersJson)
                        ) {
                            const qTotal = Math.max(Number(a.totalScore) || 0, qMap?.size || 0);
                            if (qTotal > 0 && qTotal !== Number(a.totalScore)) {
                                const { deriveQuizAttemptCounts } = require('../../lib/quiz-attempt-counts');
                                const derived = deriveQuizAttemptCounts(percentage, qTotal);
                                row.correctCount = derived.correctCount;
                                row.wrongCount = derived.wrongCount;
                                row.score = derived.earnedScore;
                                row.maxScore = derived.totalScore;
                                row.answeredCount = derived.correctCount + derived.wrongCount;
                                row.percentage = derived.scorePercent;
                            }
                        }
                    }
                    rows.push(row);
                }
            }
        }
        rows.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
        // Prefer AssessmentAttempt rows over legacy QuizAttempt groups for the same student+lesson.
        const deduped = [];
        const quizKeyIndex = new Map();
        for (const row of rows) {
            if (row.type === 'quiz' && row.referenceType === 'lesson-quiz' && row.studentId && row.referenceId) {
                const key = `${row.studentId}::${row.referenceId}`;
                const existingIdx = quizKeyIndex.get(key);
                if (existingIdx != null) {
                    const existing = deduped[existingIdx];
                    const preferNew =
                        row.subtype === 'assessment-attempt' ||
                            (row.answerDetail?.length && !existing.answerDetail?.length) ||
                            (Number(row.maxScore) || 0) > (Number(existing.maxScore) || 0);
                    if (preferNew)
                        deduped[existingIdx] = row;
                    continue;
                }
                quizKeyIndex.set(key, deduped.length);
            }
            deduped.push(row);
        }
        const total = deduped.length;
        const data = deduped.slice(skip, skip + limit);
        return { data, total, page, limit };
    },
    async getAssessmentQuestionAnalysis(query) {
        const referenceType = typeof query.referenceType === 'string' ? query.referenceType.trim() : '';
        const referenceId = typeof query.referenceId === 'string' ? query.referenceId.trim() : '';
        if (!referenceType || !referenceId) {
            throw new Error('referenceType and referenceId are required');
        }

        let title = '';
        let context = '';
        let questionsById = new Map();
        const attempts = [];

        if (referenceType === 'comprehensive-exam') {
            const exam = await database_1.default.comprehensiveExam.findUnique({
                where: { id: referenceId },
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    course: { select: { title: true, titleAr: true } },
                },
            });
            if (!exam) return null;
            title = exam.titleAr || exam.title;
            context = exam.course?.titleAr || exam.course?.title || '';
            const qMap = await (0, assessment_results_enrichment_1.loadQuestionsByComprehensiveExamIds)(database_1.default, [referenceId]);
            questionsById = qMap.get(referenceId) || new Map();
            const results = await database_1.default.comprehensiveExamResult.findMany({
                where: { comprehensiveExamId: referenceId },
                select: { answersJson: true, studentId: true },
            });
            for (const r of results) attempts.push({ answersJson: r.answersJson });
        } else if (referenceType === 'course-assignment') {
            const assignment = await database_1.default.courseAssignment.findUnique({
                where: { id: referenceId },
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    kind: true,
                    course: { select: { title: true, titleAr: true } },
                },
            });
            if (!assignment) return null;
            title = assignment.titleAr || assignment.title;
            context = assignment.course?.titleAr || assignment.course?.title || '';
            const qMap = await (0, assessment_results_enrichment_1.loadQuestionsByAssignmentIds)(database_1.default, [referenceId]);
            questionsById = qMap.get(referenceId) || new Map();
            const submissions = await database_1.default.courseAssignmentSubmission.findMany({
                where: { assignmentId: referenceId },
                select: { content: true },
            });
            for (const s of submissions) attempts.push({ answersJson: s.content });
        } else if (referenceType === 'lesson-quiz') {
            const lesson = await database_1.default.lesson.findUnique({
                where: { id: referenceId },
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    chapter: { select: { course: { select: { title: true, titleAr: true } } } },
                },
            });
            if (!lesson) return null;
            title = lesson.titleAr || lesson.title;
            context = lesson.chapter?.course?.titleAr || lesson.chapter?.course?.title || '';
            const qMap = await (0, assessment_results_enrichment_1.loadQuestionsByLessonIds)(database_1.default, [referenceId]);
            questionsById = qMap.get(referenceId) || new Map();
            const assessmentAttempts = await database_1.default.assessmentAttempt.findMany({
                where: { assessmentId: referenceId },
                select: { answersJson: true },
            });
            for (const a of assessmentAttempts) attempts.push({ answersJson: a.answersJson });
        } else if (referenceType === 'mathapex-test') {
            // MathApex tests / past tests stored as AssessmentAttempt
            const test = await database_1.default.mathApexTest.findUnique({
                where: { id: referenceId },
                select: { id: true, title: true, titleAr: true, category: true },
            });
            if (test) {
                title = test.titleAr || test.title;
                context = test.category || '';
                const questions = await database_1.default.mathApexTestQuestion.findMany({
                    where: { mathApexTestId: referenceId },
                    orderBy: { order: 'asc' },
                    select: {
                        id: true,
                        question: true,
                        questionAr: true,
                        correctAnswer: true,
                        options: true,
                        type: true,
                        order: true,
                    },
                });
                questionsById = new Map(questions.map((q) => [q.id, q]));
                const assessmentAttempts = await database_1.default.assessmentAttempt.findMany({
                    where: { assessmentId: referenceId },
                    select: { answersJson: true },
                });
                for (const a of assessmentAttempts) attempts.push({ answersJson: a.answersJson });
            } else {
                return null;
            }
        } else {
            throw new Error('Unsupported referenceType');
        }

        const questions = (0, assessment_results_enrichment_1.aggregateQuestionAnalysis)(attempts, questionsById);
        const studentCount = attempts.length;
        return {
            referenceType,
            referenceId,
            title,
            context,
            studentCount,
            questionCount: questions.length,
            questions,
        };
    },
    async listAssessmentAnalysisCatalog(query) {
        const search = typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';
        const items = [];

        const [compExams, courseAssignments, lessons, tests] = await Promise.all([
            database_1.default.comprehensiveExam.findMany({
                take: 200,
                orderBy: { updatedAt: 'desc' },
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    course: { select: { title: true, titleAr: true } },
                    _count: { select: { results: true, questions: true } },
                },
            }),
            database_1.default.courseAssignment.findMany({
                take: 200,
                orderBy: { updatedAt: 'desc' },
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    kind: true,
                    course: { select: { title: true, titleAr: true } },
                    _count: { select: { submissions: true, questions: true } },
                },
            }),
            database_1.default.lesson.findMany({
                where: { OR: [{ type: 'QUIZ' }, { attachedQuiz: { not: null } }] },
                take: 200,
                orderBy: { updatedAt: 'desc' },
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    type: true,
                    chapter: { select: { course: { select: { title: true, titleAr: true } } } },
                },
            }),
            database_1.default.mathApexTest.findMany({
                take: 200,
                orderBy: { updatedAt: 'desc' },
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    category: true,
                    _count: { select: { questions: true } },
                },
            }).catch(() => []),
        ]);

        const lessonIds = lessons.map((l) => l.id);
        const testIds = tests.map((t) => t.id);
        const lessonAttemptMap = new Map();
        const testAttemptMap = new Map();
        const lessonQuestionMap = new Map();
        if (lessonIds.length) {
            const [lessonAttemptGroups, lessonQMap] = await Promise.all([
                database_1.default.assessmentAttempt.groupBy({
                    by: ['assessmentId'],
                    where: { assessmentId: { in: lessonIds } },
                    _count: { _all: true },
                }),
                (0, assessment_results_enrichment_1.loadQuestionsByLessonIds)(database_1.default, lessonIds),
            ]);
            for (const g of lessonAttemptGroups) {
                lessonAttemptMap.set(g.assessmentId, g._count._all);
            }
            for (const [lid, qById] of lessonQMap.entries()) {
                lessonQuestionMap.set(lid, qById.size);
            }
        }
        if (testIds.length) {
            const testAttemptGroups = await database_1.default.assessmentAttempt.groupBy({
                by: ['assessmentId'],
                where: { assessmentId: { in: testIds } },
                _count: { _all: true },
            });
            for (const g of testAttemptGroups) {
                testAttemptMap.set(g.assessmentId, g._count._all);
            }
        }

        for (const e of compExams) {
            const title = e.titleAr || e.title;
            const context = e.course?.titleAr || e.course?.title || '';
            if (search && !`${title} ${context}`.toLowerCase().includes(search)) continue;
            items.push({
                referenceType: 'comprehensive-exam',
                referenceId: e.id,
                kind: 'exam',
                title,
                context,
                questionCount: e._count?.questions ?? 0,
                attemptCount: e._count?.results ?? 0,
            });
        }
        for (const a of courseAssignments) {
            const title = a.titleAr || a.title;
            const context = a.course?.titleAr || a.course?.title || '';
            if (search && !`${title} ${context}`.toLowerCase().includes(search)) continue;
            items.push({
                referenceType: 'course-assignment',
                referenceId: a.id,
                kind: a.kind === 'exam' ? 'exam' : 'assignment',
                title,
                context,
                questionCount: a._count?.questions ?? 0,
                attemptCount: a._count?.submissions ?? 0,
            });
        }
        for (const l of lessons) {
            const title = l.titleAr || l.title;
            const context = l.chapter?.course?.titleAr || l.chapter?.course?.title || '';
            if (search && !`${title} ${context}`.toLowerCase().includes(search)) continue;
            items.push({
                referenceType: 'lesson-quiz',
                referenceId: l.id,
                kind: 'quiz',
                title,
                context,
                questionCount: lessonQuestionMap.get(l.id) ?? 0,
                attemptCount: lessonAttemptMap.get(l.id) ?? 0,
            });
        }
        for (const t of tests) {
            const title = t.titleAr || t.title;
            const context = t.category || '';
            if (search && !`${title} ${context}`.toLowerCase().includes(search)) continue;
            items.push({
                referenceType: 'mathapex-test',
                referenceId: t.id,
                kind: 'exam',
                title,
                context,
                questionCount: t._count?.questions ?? 0,
                attemptCount: testAttemptMap.get(t.id) ?? 0,
            });
        }
        return items;
    },
    async listComprehensiveExamAssignments(examId) {
        const exam = await database_1.default.comprehensiveExam.findUnique({
            where: { id: examId },
            select: { id: true, assignedOnly: true, courseId: true },
        });
        if (!exam)
            return null;
        const assignments = await database_1.default.comprehensiveExamAssignment.findMany({
            where: { comprehensiveExamId: examId },
            orderBy: { createdAt: 'desc' },
            include: {
                student: { select: { id: true, name: true, email: true } },
            },
        });
        return {
            examId: exam.id,
            assignedOnly: exam.assignedOnly,
            courseId: exam.courseId,
            assignments: assignments.map((a) => ({
                id: a.id,
                studentId: a.studentId,
                student: a.student,
                createdAt: a.createdAt,
            })),
        };
    },
    async setComprehensiveExamAssignments(examId, studentIds, assignedOnly, adminId) {
        const exam = await database_1.default.comprehensiveExam.findUnique({
            where: { id: examId },
            select: { id: true, courseId: true },
        });
        if (!exam)
            return null;
        const uniqueIds = [...new Set(studentIds.filter(Boolean))];
        if (assignedOnly && uniqueIds.length === 0) {
            throw new Error('At least one student is required when assigned-only mode is enabled');
        }
        if (uniqueIds.length > 0) {
            const enrollments = await database_1.default.enrollment.findMany({
                where: {
                    courseId: exam.courseId,
                    userId: { in: uniqueIds },
                    status: 'ACTIVE',
                },
                select: { userId: true },
            });
            const enrolledSet = new Set(enrollments.map((e) => e.userId));
            const invalid = uniqueIds.filter((id) => !enrolledSet.has(id));
            if (invalid.length > 0) {
                throw new Error('Some students are not enrolled in this course');
            }
        }
        await database_1.default.$transaction([
            database_1.default.comprehensiveExam.update({
                where: { id: examId },
                data: { assignedOnly },
            }),
            database_1.default.comprehensiveExamAssignment.deleteMany({
                where: { comprehensiveExamId: examId },
            }),
            ...(uniqueIds.length > 0
                ? [
                    database_1.default.comprehensiveExamAssignment.createMany({
                        data: uniqueIds.map((studentId) => ({
                            comprehensiveExamId: examId,
                            studentId,
                            assignedBy: adminId,
                        })),
                        skipDuplicates: true,
                    }),
                ]
                : []),
        ]);
        return this.listComprehensiveExamAssignments(examId);
    },
    // ==================== REVIEWS ====================
    async listReviews(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const status = query.status || undefined;
        const tenantId = (0, tenant_context_1.getTenantId)();
        const where = {};
        if (status)
            where.status = status;
        if (tenantId) {
            where.OR = [{ tenantId }, { course: { tenantId } }];
        }
        const [reviews, total] = await Promise.all([
            database_1.default.review.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: { select: { id: true, name: true, email: true, avatar: true } },
                    course: { select: { id: true, title: true, titleAr: true } },
                },
            }),
            database_1.default.review.count({ where }),
        ]);
        return { data: reviews, total, page, limit };
    },
    async createAdminReview(data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        let comment = '';
        if (data.comment?.trim() && data.commentAr?.trim()) {
            comment = `${data.comment.trim()}\n---\n${data.commentAr.trim()}`;
        }
        else {
            comment = (data.commentAr || data.comment || '').trim();
        }
        if (data.reviewType === 'TEXT' && !comment.trim()) {
            throw Object.assign(new Error('Comment is required for text reviews'), { statusCode: 400 });
        }
        if (data.reviewType === 'VIDEO' && !String(data.videoUrl || '').trim()) {
            throw Object.assign(new Error('Video URL is required for video reviews'), { statusCode: 400 });
        }
        let courseId = data.courseId?.trim() || null;
        if (courseId && tenantId) {
            const course = await database_1.default.course.findFirst({ where: { id: courseId, tenantId } });
            if (!course)
                courseId = null;
        }
        return database_1.default.review.create({
            data: {
                userId: null,
                courseId,
                tenantId: tenantId ?? null,
                rating: Math.min(5, Math.max(1, Math.round(data.rating))),
                comment: comment || null,
                reviewType: data.reviewType,
                videoUrl: data.videoUrl?.trim() || null,
                authorName: data.authorName.trim(),
                authorAvatar: data.authorAvatar?.trim() || null,
                authorRole: data.authorRole?.trim() || null,
                isAdminCreated: true,
                status: 'APPROVED',
                showOnHomepage: !!data.showOnHomepage,
            },
            include: {
                user: { select: { id: true, name: true, email: true } },
                course: { select: { id: true, title: true, titleAr: true } },
            },
        });
    },
    async deleteAdminReview(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const review = await database_1.default.review.findFirst({
            where: {
                id,
                isAdminCreated: true,
                ...(tenantId ? { OR: [{ tenantId }, { course: { tenantId } }] } : {}),
            },
        });
        if (!review)
            return null;
        await database_1.default.review.delete({ where: { id } });
        if (review.courseId) {
            const { reviewsService } = await Promise.resolve().then(() => __importStar(require('../reviews/reviews.service')));
            await reviewsService.updateCourseRating(review.courseId);
        }
        return true;
    },
    async approveReview(id) {
        const review = await database_1.default.review.findUnique({ where: { id }, include: { course: true } });
        if (!review)
            return null;
        await database_1.default.review.update({
            where: { id },
            data: { status: 'APPROVED' },
        });
        const { reviewsService } = await Promise.resolve().then(() => __importStar(require('../reviews/reviews.service')));
        if (review.courseId) {
            await reviewsService.updateCourseRating(review.courseId);
        }
        return database_1.default.review.findUnique({
            where: { id },
            include: { user: { select: { name: true } }, course: { select: { title: true, titleAr: true } } },
        });
    },
    async rejectReview(id) {
        return database_1.default.review.update({
            where: { id },
            data: { status: 'REJECTED', showOnHomepage: false },
        });
    },
    async setReviewShowOnHomepage(id, showOnHomepage) {
        const review = await database_1.default.review.findUnique({ where: { id } });
        if (!review)
            return null;
        if (showOnHomepage && review.status !== 'APPROVED')
            return null;
        return database_1.default.review.update({
            where: { id },
            data: { showOnHomepage },
        });
    },
    // ==================== BROCHURE LEADS ====================
    async listBrochureLeads(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const status = typeof query.status === 'string' ? query.status : undefined;
        const search = typeof query.search === 'string' ? query.search.trim() : '';
        const where = {};
        if (status)
            where.status = status;
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
                { whatsapp: { contains: search } },
                { courseTitle: { contains: search } },
                { courseSlug: { contains: search } },
            ];
        }
        const [rows, total] = await Promise.all([
            database_1.default.brochureLead.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            database_1.default.brochureLead.count({ where }),
        ]);
        return { data: rows, total, page, limit };
    },
    async updateBrochureLeadStatus(id, status) {
        const row = await database_1.default.brochureLead.findUnique({ where: { id } });
        if (!row)
            return null;
        return database_1.default.brochureLead.update({
            where: { id },
            data: { status },
        });
    },
    // ==================== CONSULTATION LEADS ====================
    async listConsultationLeads(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const status = typeof query.status === 'string' ? query.status : undefined;
        const search = typeof query.search === 'string' ? query.search.trim() : '';
        const where = {};
        if (status)
            where.status = status;
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
                { phone: { contains: search } },
                { company: { contains: search } },
                { interest: { contains: search } },
            ];
        }
        const [rows, total] = await Promise.all([
            database_1.default.consultationLead.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            database_1.default.consultationLead.count({ where }),
        ]);
        return { data: rows, total, page, limit };
    },
    async updateConsultationLeadStatus(id, status) {
        const row = await database_1.default.consultationLead.findUnique({ where: { id } });
        if (!row)
            return null;
        return database_1.default.consultationLead.update({
            where: { id },
            data: { status },
        });
    },
    // ==================== INSTRUCTOR APPLICATIONS ====================
    async listInstructorApplications(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const status = typeof query.status === 'string' ? query.status : undefined;
        const search = typeof query.search === 'string' ? query.search.trim() : '';
        const tenantId = (0, tenant_context_1.getTenantId)();
        const where = tenantId ? { tenantId } : { tenantId: null };
        if (status)
            where.status = status;
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { email: { contains: search } },
                { phone: { contains: search } },
                { specialization: { contains: search } },
            ];
        }
        const [rows, total] = await Promise.all([
            database_1.default.instructorApplication.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            database_1.default.instructorApplication.count({ where }),
        ]);
        return { data: rows, total, page, limit };
    },
    async updateInstructorApplicationStatus(id, status) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const row = await database_1.default.instructorApplication.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!row)
            return null;
        return database_1.default.instructorApplication.update({
            where: { id },
            data: { status },
        });
    },
    // ==================== CERTIFICATES ====================
    async listCertificates(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const [certificates, total] = await Promise.all([
            database_1.default.certificate.findMany({
                skip,
                take: limit,
                orderBy: { issuedAt: 'desc' },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    course: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            instructor: { select: { id: true, name: true } },
                        },
                    },
                },
            }),
            database_1.default.certificate.count(),
        ]);
        return { data: certificates, total, page, limit };
    },
    async verifyCertificate(certNo) {
        const cert = await database_1.default.certificate.findUnique({
            where: { certificateNo: certNo },
            include: {
                user: { select: { id: true, name: true, email: true } },
                course: { select: { id: true, title: true } },
            },
        });
        return cert;
    },
    async listCertificateTemplates() {
        return database_1.default.certificateTemplate.findMany({ orderBy: { createdAt: 'desc' } });
    },
    async createCertificateTemplate(data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (data.isDefault) {
            await database_1.default.certificateTemplate.updateMany({
                where: tenantId ? { tenantId } : {},
                data: { isDefault: false },
            });
        }
        return database_1.default.certificateTemplate.create({
            data: {
                name: data.name,
                nameAr: data.nameAr ?? null,
                imageUrl: data.imageUrl ?? null,
                thumbnail: data.imageUrl ?? null,
                overlayFields: data.overlayFields ?? null,
                isDefault: data.isDefault ?? false,
            },
        });
    },
    async updateCertificateTemplate(id, data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (data.isDefault) {
            await database_1.default.certificateTemplate.updateMany({
                where: { id: { not: id }, ...(tenantId ? { tenantId } : {}) },
                data: { isDefault: false },
            });
        }
        return database_1.default.certificateTemplate.update({
            where: { id },
            data: {
                ...(data.name != null && { name: data.name }),
                ...(data.nameAr != null && { nameAr: data.nameAr }),
                ...(data.imageUrl != null && { imageUrl: data.imageUrl, thumbnail: data.imageUrl }),
                ...(data.overlayFields != null && { overlayFields: data.overlayFields }),
                ...(data.isDefault != null && { isDefault: data.isDefault }),
            },
        });
    },
    async deleteCertificateTemplate(id) {
        return database_1.default.certificateTemplate.delete({ where: { id } });
    },
    // ==================== NOTIFICATIONS ====================
    async getNotificationStats() {
        const [totalSent, readCount, totalUsers] = await Promise.all([
            database_1.default.notification.count(),
            database_1.default.notification.count({ where: { read: true } }),
            database_1.default.notification.groupBy({ by: ['userId'], _count: true }),
        ]);
        const readRate = totalSent > 0 ? Math.round((readCount / totalSent) * 100) : 0;
        return {
            totalSent,
            readRate,
            totalRecipients: totalUsers.length,
        };
    },
    async getNotificationHistory(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const logs = await database_1.default.activityLog.findMany({
            where: { action: 'send_notification' },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
        });
        const totalLogs = await database_1.default.activityLog.count({ where: { action: 'send_notification' } });
        const history = await Promise.all(logs.map(async (log) => {
            const details = JSON.parse(log.details ?? '{}');
            const title = details.title ?? '';
            const target = details.target ?? 'all';
            const count = details.count ?? 0;
            const readCount = await database_1.default.notification.count({
                where: { title, read: true },
            });
            return {
                id: log.id,
                title,
                target,
                channel: 'inapp',
                sentAt: log.createdAt.toISOString().split('T')[0],
                read: readCount,
                total: count,
                status: 'delivered',
            };
        }));
        return { data: history, total: totalLogs, page, limit };
    },
    async sendNotification(input, adminId) {
        let userIds = [];
        const target = input.target;
        const roleMap = {
            students: 'STUDENT',
            teachers: 'TEACHER',
            instructors: 'INSTRUCTOR',
            parents: 'PARENT',
            admins: 'ADMIN',
        };
        if (target === 'all') {
            const allUsers = await database_1.default.user.findMany({ select: { id: true } });
            userIds = allUsers.map((u) => u.id);
        }
        else if (roleMap[target]) {
            const users = await database_1.default.user.findMany({ where: { role: roleMap[target] }, select: { id: true } });
            userIds = users.map((u) => u.id);
        }
        else if (target === 'specific') {
            if (input.targetEmail) {
                const user = await database_1.default.user.findFirst({ where: { email: input.targetEmail }, select: { id: true } });
                if (user)
                    userIds = [user.id];
            }
            if (input.userIds?.length) {
                userIds = [...userIds, ...input.userIds];
            }
        }
        if (userIds.length === 0) {
            return { sent: 0, userIds: [] };
        }
        const created = await database_1.default.notification.createMany({
            data: userIds.map((userId) => ({
                userId,
                title: input.title,
                message: input.message,
                type: input.type ?? 'info',
                channel: 'IN_APP',
            })),
        });
        await database_1.default.activityLog.create({
            data: {
                userId: adminId,
                action: 'send_notification',
                entity: 'Notification',
                details: JSON.stringify({
                    target: input.target,
                    count: created.count,
                    title: input.title,
                }),
            },
        });
        return { sent: created.count, userIds };
    },
    // ==================== REPORTS ====================
    async getReport(type, dateRange) {
        const t = (type || '').trim();
        if (!t)
            return null;
        const months = dateRange === '1year' ? 12 : dateRange === '30days' ? 1 : 6;
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - months);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        // === تقارير تفصيلية شاملة ===
        if (t === 'students-detail') {
            const students = await database_1.default.user.findMany({
                where: { role: 'STUDENT' },
                select: {
                    id: true, name: true, email: true, phone: true, city: true, country: true,
                    status: true, createdAt: true, lastLoginAt: true,
                    enrollments: { select: { courseId: true, progress: true, createdAt: true } },
                },
                orderBy: { createdAt: 'desc' },
            });
            const courseIds = [...new Set(students.flatMap(s => s.enrollments.map(e => e.courseId)))];
            const courses = await database_1.default.course.findMany({ where: { id: { in: courseIds } }, select: { id: true, title: true, titleAr: true } });
            const courseMap = new Map(courses.map(c => [c.id, c]));
            const rows = students.map(s => ({
                id: s.id, name: s.name, email: s.email, phone: s.phone || '', city: s.city || '', country: s.country || '',
                status: s.status, createdAt: s.createdAt, lastLoginAt: s.lastLoginAt,
                enrollmentsCount: s.enrollments.length,
                courses: s.enrollments.map(e => courseMap.get(e.courseId)?.titleAr || courseMap.get(e.courseId)?.title || '').join('; '),
            }));
            return { summary: { total: rows.length }, detailedData: rows };
        }
        if (t === 'instructors-detail') {
            const instructors = await database_1.default.user.findMany({
                where: { role: 'INSTRUCTOR' },
                include: { instructorProfile: true },
                orderBy: { createdAt: 'desc' },
            });
            const rows = instructors.map(u => ({
                id: u.id, name: u.name, email: u.email, phone: u.phone || '',
                specialty: u.instructorProfile?.specialty || '',
                totalStudents: u.instructorProfile?.totalStudents ?? 0,
                totalCourses: u.instructorProfile?.totalCourses ?? 0,
                totalRevenue: u.instructorProfile?.totalRevenue ?? 0,
                averageRating: u.instructorProfile?.averageRating ?? 0,
                verified: u.instructorProfile?.verified ?? false,
                createdAt: u.createdAt,
            }));
            return { summary: { total: rows.length }, detailedData: rows };
        }
        if (t === 'courses-detail') {
            const courses = await database_1.default.course.findMany({
                include: { instructor: { select: { name: true, email: true } } },
                orderBy: { createdAt: 'desc' },
            });
            const rows = courses.map(c => ({
                id: c.id, title: c.titleAr || c.title, slug: c.slug,
                instructor: c.instructor?.name || '', instructorEmail: c.instructor?.email || '',
                price: c.price, discountPrice: c.discountPrice, currency: c.currency,
                status: c.status, level: c.level, category: c.category,
                totalStudents: c.totalStudents, averageRating: c.averageRating, totalReviews: c.totalReviews,
                duration: c.duration, language: c.language, featured: c.featured,
                createdAt: c.createdAt,
            }));
            return { summary: { total: rows.length }, detailedData: rows };
        }
        if (t === 'orders-detail') {
            const orders = await database_1.default.order.findMany({
                where: { createdAt: { gte: startDate } },
                include: { user: { select: { name: true, email: true } }, items: { include: { course: true, bundle: true } } },
                orderBy: { createdAt: 'desc' },
            });
            let rows = orders.flatMap(o => o.items.length > 0
                ? o.items.map(item => ({
                    orderId: o.id, orderDate: o.createdAt, status: o.status,
                    customerName: o.user?.name || '', customerEmail: o.user?.email || '',
                    itemTitle: item.title, itemType: item.courseId ? 'course' : item.bundleId ? 'bundle' : 'product',
                    price: item.price, quantity: item.quantity, subtotal: item.price * item.quantity,
                    orderTotal: o.total, currency: o.currency, paymentMethod: o.paymentMethod || '',
                }))
                : [{
                        orderId: o.id, orderDate: o.createdAt, status: o.status,
                        customerName: o.user?.name || '', customerEmail: o.user?.email || '',
                        itemTitle: '-', itemType: '-', price: 0, quantity: 0, subtotal: 0,
                        orderTotal: o.total, currency: o.currency, paymentMethod: o.paymentMethod || '',
                    }]);
            return { summary: { total: orders.length, totalRevenue: orders.filter(o => o.status === 'COMPLETED').reduce((s, o) => s + o.total, 0) }, detailedData: rows };
        }
        if (t === 'enrollments-detail') {
            const enrollments = await database_1.default.enrollment.findMany({
                where: { createdAt: { gte: startDate } },
                include: { user: { select: { name: true, email: true } }, course: { select: { title: true, titleAr: true } } },
                orderBy: { createdAt: 'desc' },
            });
            const rows = enrollments.map(e => ({
                id: e.id, studentName: e.user?.name || '', studentEmail: e.user?.email || '',
                course: e.course?.titleAr || e.course?.title || '', progress: e.progress, status: e.status,
                source: e.source, createdAt: e.createdAt, completedAt: e.completedAt,
            }));
            return { summary: { total: rows.length }, detailedData: rows };
        }
        if (t === 'exams-detail') {
            const results = await database_1.default.comprehensiveExamResult.findMany({
                where: { createdAt: { gte: startDate } },
                include: {
                    student: { select: { name: true, email: true } },
                    comprehensiveExam: { select: { title: true, titleAr: true } },
                },
                orderBy: { createdAt: 'desc' },
            });
            const rows = results.map(r => ({
                id: r.id, studentName: r.student?.name || '', studentEmail: r.student?.email || '',
                exam: r.comprehensiveExam?.titleAr || r.comprehensiveExam?.title || '',
                score: r.score, passed: r.passed, attempts: r.attempts, timeTaken: r.timeTaken,
                createdAt: r.createdAt,
            }));
            return { summary: { total: rows.length }, detailedData: rows };
        }
        if (t === 'reviews-detail') {
            const reviews = await database_1.default.review.findMany({
                include: { user: { select: { name: true, email: true } }, course: { select: { title: true, titleAr: true } } },
                orderBy: { createdAt: 'desc' },
            });
            const rows = reviews.map(r => ({
                id: r.id, userName: r.user?.name || '', userEmail: r.user?.email || '',
                course: r.course?.titleAr || r.course?.title || '', rating: r.rating, comment: r.comment || '',
                status: r.status, helpful: r.helpful, createdAt: r.createdAt,
            }));
            return { summary: { total: rows.length }, detailedData: rows };
        }
        if (t === 'certificates-detail') {
            const certs = await database_1.default.certificate.findMany({
                include: { user: { select: { name: true, email: true } }, course: { select: { title: true, titleAr: true } } },
                orderBy: { issuedAt: 'desc' },
            });
            const rows = certs.map(c => ({
                certificateNo: c.certificateNo, userName: c.user?.name || '', userEmail: c.user?.email || '',
                course: c.course?.titleAr || c.course?.title || '', grade: c.grade, issuedAt: c.issuedAt,
            }));
            return { summary: { total: rows.length }, detailedData: rows };
        }
        if (t === 'students') {
            const [enrollments, studentsWithExams, totalStudents] = await Promise.all([
                database_1.default.enrollment.findMany({
                    where: { createdAt: { gte: startDate } },
                    select: { createdAt: true },
                }),
                database_1.default.comprehensiveExamResult.findMany({
                    include: {
                        student: { select: { id: true, name: true, email: true } },
                        comprehensiveExam: { select: { id: true, title: true, titleAr: true } },
                    },
                    orderBy: { score: 'desc' },
                    take: 20,
                }),
                database_1.default.user.count({ where: { role: 'STUDENT' } }),
            ]);
            const monthCounts = {};
            for (let i = 0; i < months; i++) {
                const d = new Date(startDate);
                d.setMonth(d.getMonth() + i);
                const key = d.toLocaleString('en', { month: 'short' });
                monthCounts[key] = 0;
            }
            for (const e of enrollments) {
                const key = new Date(e.createdAt).toLocaleString('en', { month: 'short' });
                if (monthCounts[key] !== undefined)
                    monthCounts[key]++;
            }
            const monthlyData = Object.entries(monthCounts).map(([month, students]) => ({
                month,
                students,
                courses: 0,
                revenue: 0,
                exams: 0,
            }));
            const topPerformers = studentsWithExams.slice(0, 8).map((r) => ({
                name: r.student?.name ?? r.student?.email ?? '—',
                metric: `${r.score.toFixed(0)}%`,
                metricAr: `${r.score.toFixed(0)}%`,
                type: 'student',
                examTitle: r.comprehensiveExam?.titleAr ?? r.comprehensiveExam?.title ?? undefined,
            }));
            return { monthlyData, topPerformers, rawStudents: totalStudents };
        }
        if (t === 'exams') {
            const [results, examStats] = await Promise.all([
                database_1.default.comprehensiveExamResult.findMany({
                    where: { createdAt: { gte: startDate } },
                    select: { createdAt: true },
                }),
                database_1.default.comprehensiveExamResult.groupBy({
                    by: ['comprehensiveExamId'],
                    _avg: { score: true },
                    _count: true,
                }),
            ]);
            const examIds = examStats.map((e) => e.comprehensiveExamId);
            const exams = await database_1.default.comprehensiveExam.findMany({
                where: { id: { in: examIds } },
                select: { id: true, title: true, titleAr: true },
            });
            const examMap = new Map(exams.map((e) => [e.id, e]));
            const monthCounts = {};
            for (let i = 0; i < months; i++) {
                const d = new Date(startDate);
                d.setMonth(d.getMonth() + i);
                const key = d.toLocaleString('en', { month: 'short' });
                monthCounts[key] = 0;
            }
            for (const r of results) {
                const key = new Date(r.createdAt).toLocaleString('en', { month: 'short' });
                if (monthCounts[key] !== undefined)
                    monthCounts[key]++;
            }
            const monthlyData = Object.entries(monthCounts).map(([month, exams]) => ({
                month,
                students: 0,
                courses: 0,
                revenue: 0,
                exams,
            }));
            const topPerformers = examStats.slice(0, 8).map((s) => {
                const exam = examMap.get(s.comprehensiveExamId);
                const passRate = s._count > 0 && s._avg?.score != null ? s._avg.score : 0;
                return {
                    name: exam?.titleAr ?? exam?.title ?? '—',
                    metric: `${passRate.toFixed(0)}% avg · ${s._count} attempts`,
                    metricAr: `${passRate.toFixed(0)}% متوسط · ${s._count} محاولة`,
                    type: 'exam',
                };
            });
            return { monthlyData, topPerformers };
        }
        if (t === 'courses') {
            const courses = await database_1.default.course.findMany({
                include: { instructor: { select: { id: true, name: true } } },
            });
            const enrollments = await database_1.default.enrollment.findMany({
                where: { createdAt: { gte: startDate } },
                select: { createdAt: true },
            });
            const monthCounts = {};
            for (let i = 0; i < months; i++) {
                const d = new Date(startDate);
                d.setMonth(d.getMonth() + i);
                const key = d.toLocaleString('en', { month: 'short' });
                monthCounts[key] = 0;
            }
            for (const e of enrollments) {
                const key = new Date(e.createdAt).toLocaleString('en', { month: 'short' });
                if (monthCounts[key] !== undefined)
                    monthCounts[key]++;
            }
            const monthlyData = Object.entries(monthCounts).map(([month, students]) => ({
                month,
                students,
                courses: courses.length,
                revenue: 0,
                exams: 0,
            }));
            const topPerformers = courses.slice(0, 8).map((c) => ({
                name: c.titleAr ?? c.title,
                metric: `${c.totalStudents ?? 0} students`,
                metricAr: `${c.totalStudents ?? 0} طالب`,
                type: 'course',
            }));
            return { monthlyData, topPerformers };
        }
        if (t === 'revenue') {
            const orders = await database_1.default.order.findMany({
                where: { status: 'COMPLETED', createdAt: { gte: startDate } },
                select: { total: true, createdAt: true },
            });
            const monthRevenue = {};
            for (let i = 0; i < months; i++) {
                const d = new Date(startDate);
                d.setMonth(d.getMonth() + i);
                const key = d.toLocaleString('en', { month: 'short' });
                monthRevenue[key] = 0;
            }
            for (const o of orders) {
                const key = new Date(o.createdAt).toLocaleString('en', { month: 'short' });
                if (monthRevenue[key] !== undefined)
                    monthRevenue[key] += o.total;
            }
            const totalRev = orders.reduce((s, o) => s + o.total, 0);
            const monthlyData = Object.entries(monthRevenue).map(([month, revenue]) => ({
                month,
                students: 0,
                courses: 0,
                revenue,
                exams: 0,
            }));
            const topPerformers = [{
                    name: 'Total Revenue',
                    metric: `$${totalRev.toLocaleString()}`,
                    metricAr: `${totalRev.toLocaleString()} $`,
                    type: 'instructor',
                }];
            return { monthlyData, topPerformers };
        }
        if (t === 'financial-detail') {
            const orders = await database_1.default.order.findMany({
                where: { createdAt: { gte: startDate } },
                select: { total: true, status: true, createdAt: true, paymentMethod: true },
                orderBy: { createdAt: 'desc' },
            });
            const completedOrders = orders.filter(o => o.status === 'COMPLETED');
            const totalRevenue = completedOrders.reduce((s, o) => s + o.total, 0);
            const monthStats = {};
            for (let i = 0; i < months; i++) {
                const d = new Date(startDate);
                d.setMonth(d.getMonth() + i);
                const key = d.toLocaleString('en', { month: 'short' });
                monthStats[key] = { revenue: 0, ordersCount: 0 };
            }
            for (const o of orders) {
                const key = new Date(o.createdAt).toLocaleString('en', { month: 'short' });
                if (monthStats[key]) {
                    monthStats[key].ordersCount++;
                    if (o.status === 'COMPLETED')
                        monthStats[key].revenue += o.total;
                }
            }
            const rows = Object.entries(monthStats).map(([month, stats]) => ({
                month,
                revenue: Math.round(stats.revenue * 100) / 100,
                ordersCount: stats.ordersCount,
                avgOrderValue: stats.ordersCount > 0 ? Math.round((stats.revenue / stats.ordersCount) * 100) / 100 : 0,
            }));
            return {
                summary: { total: orders.length, totalRevenue, completedOrders: completedOrders.length },
                detailedData: rows,
            };
        }
        switch (t) {
            case 'enrollments':
                return database_1.default.enrollment.findMany({
                    include: {
                        user: { select: { id: true, name: true, email: true } },
                        course: { select: { id: true, title: true } },
                    },
                    take: 100,
                    orderBy: { createdAt: 'desc' },
                });
            default:
                // Return empty report for unknown types instead of 400
                return { summary: { total: 0 }, detailedData: [] };
        }
    },
    async exportReport(type, format, dateRange) {
        const XLSX = await Promise.resolve().then(() => __importStar(require('xlsx')));
        const data = await this.getReport(type, dateRange);
        if (!data)
            return null;
        let rows = [];
        const d = data;
        if (d.detailedData && Array.isArray(d.detailedData)) {
            rows = d.detailedData;
        }
        else if (d.monthlyData && Array.isArray(d.monthlyData)) {
            rows = d.monthlyData;
        }
        else if (d.topPerformers && Array.isArray(d.topPerformers)) {
            rows = d.topPerformers;
        }
        else if (Array.isArray(data)) {
            rows = data;
        }
        else {
            rows = [data];
        }
        if (rows.length === 0)
            rows = [{ message: 'No data' }];
        // Flatten dates for Excel
        const flatRows = rows.map(r => {
            const out = {};
            for (const [k, v] of Object.entries(r)) {
                out[k] = v instanceof Date ? v.toISOString() : v;
            }
            return out;
        });
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(flatRows);
        XLSX.utils.book_append_sheet(wb, ws, type || 'Report');
        if (format === 'excel' || format === 'xlsx') {
            const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
            return { buffer: buf };
        }
        if (format === 'csv') {
            const csv = XLSX.utils.sheet_to_csv(ws);
            return { buffer: Buffer.from(csv, 'utf-8') };
        }
        return { data: flatRows };
    },
    // ==================== ADMIN COURSE CRUD ====================
    async createCourse(adminId, data) {
        const { slugify } = await Promise.resolve().then(() => __importStar(require('../../utils/helpers')));
        const tenantId = (0, tenant_context_1.getTenantId)();
        const instructorId = data.instructorId || adminId;
        const { instructorId: _, ...rest } = data;
        const { sanitizeCourseWritePayload } = await Promise.resolve().then(() => __importStar(require('../../lib/course-field-payload')));
        const sanitized = (await sanitizeCourseWritePayload(rest, tenantId));
        const baseSlug = slugify(sanitized.title || sanitized.titleAr || 'course');
        let slug = baseSlug;
        let counter = 1;
        while (await database_1.default.course.findFirst({ where: { slug, ...(tenantId ? { tenantId } : { tenantId: null }) } })) {
            slug = `${baseSlug}-${counter++}`;
        }
        const course = await database_1.default.course.create({
            data: {
                ...sanitized,
                slug,
                instructorId,
                tenantId,
                status: sanitized.status || 'DRAFT',
            },
            include: {
                instructor: { select: { id: true, name: true, avatar: true } },
            },
        });
        if (course.thumbnail?.startsWith('data:')) {
            const { persistDataUrlThumbnail } = await Promise.resolve().then(() => __importStar(require('../../lib/course-thumbnail')));
            const persisted = await persistDataUrlThumbnail(course.id, course.thumbnail);
            if (persisted) {
                return { ...course, thumbnail: persisted };
            }
        }
        return course;
    },
    async updateCourse(id, data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const course = await database_1.default.course.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!course)
            return null;
        const { sanitizeCourseWritePayload } = await Promise.resolve().then(() => __importStar(require('../../lib/course-field-payload')));
        const sanitized = await sanitizeCourseWritePayload(data, tenantId);
        return database_1.default.course.update({
            where: { id: course.id },
            data: sanitized,
            include: {
                instructor: { select: { id: true, name: true, avatar: true } },
            },
        });
    },
    async deleteCourse(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const course = await database_1.default.course.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!course)
            return null;
        await database_1.default.course.delete({ where: { id: course.id } });
        return true;
    },
    // ==================== ADMIN PRODUCTS (STORE) ====================
    async listProducts(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const search = query.search;
        const status = query.status;
        const where = {};
        if (search) {
            where.OR = [
                { title: { contains: search } },
                { titleAr: { contains: search } },
            ];
        }
        if (status)
            where.status = status;
        const [products, total] = await Promise.all([
            database_1.default.product.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    seller: { select: { id: true, name: true } },
                    _count: { select: { orderItems: true, productOrders: true } },
                },
            }),
            database_1.default.product.count({ where }),
        ]);
        return { data: products, total, page, limit };
    },
    async listStoreOrders(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const status = query.status;
        const where = {};
        if (status)
            where.status = status;
        const [orders, total] = await Promise.all([
            database_1.default.productOrder.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    product: { select: { id: true, title: true, titleAr: true, thumbnail: true, price: true, type: true } },
                    user: { select: { id: true, name: true, email: true } },
                },
            }),
            database_1.default.productOrder.count({ where }),
        ]);
        return { data: orders, total, page, limit };
    },
    async getStoreOrderStats() {
        const [totalOrders, totalRevenue, pendingCount] = await Promise.all([
            database_1.default.productOrder.count(),
            database_1.default.productOrder.aggregate({ _sum: { total: true } }),
            database_1.default.productOrder.count({ where: { status: 'pending' } }),
        ]);
        return {
            totalOrders,
            totalRevenue: totalRevenue._sum.total ?? 0,
            pendingCount,
        };
    },
    async updateStoreOrderStatus(id, status) {
        const order = await database_1.default.productOrder.findUnique({ where: { id } });
        if (!order)
            return null;
        return database_1.default.productOrder.update({
            where: { id },
            data: { status },
        });
    },
    async deleteStoreOrder(id) {
        const order = await database_1.default.productOrder.findUnique({ where: { id } });
        if (!order)
            return null;
        await database_1.default.productOrder.delete({ where: { id } });
        return true;
    },
    async createProduct(adminId, data) {
        const productType = (data.type || 'DIGITAL').toUpperCase();
        if (productType === 'DIGITAL' && !data.fileUrl?.trim()) {
            throw Object.assign(new Error('Digital products require an uploaded file'), { statusCode: 400 });
        }
        return database_1.default.product.create({
            data: {
                sellerId: adminId,
                title: data.title,
                titleAr: data.titleAr,
                description: data.description,
                price: data.price,
                currency: data.currency || 'USD',
                type: data.type || 'DIGITAL',
                category: data.category,
                thumbnail: data.thumbnail,
                fileUrl: data.fileUrl,
                stock: data.stock,
                status: data.status || 'active',
            },
            include: {
                seller: { select: { id: true, name: true } },
            },
        });
    },
    async updateProduct(id, data) {
        const product = await database_1.default.product.findUnique({ where: { id } });
        if (!product)
            return null;
        const nextType = (data.type ?? product.type).toUpperCase();
        const nextFileUrl = data.fileUrl !== undefined ? data.fileUrl : product.fileUrl;
        if (nextType === 'DIGITAL' && !nextFileUrl?.trim()) {
            throw Object.assign(new Error('Digital products require an uploaded file'), { statusCode: 400 });
        }
        return database_1.default.product.update({
            where: { id },
            data,
            include: {
                seller: { select: { id: true, name: true } },
            },
        });
    },
    async deleteProduct(id) {
        const product = await database_1.default.product.findUnique({ where: { id } });
        if (!product)
            return null;
        await database_1.default.product.update({
            where: { id },
            data: { status: 'inactive' },
        });
        return true;
    },
    // ==================== CATEGORIES ====================
    /** All descendants of rootId (not including rootId). Used to block circular parent chains. */
    _categoryDescendantIds(all, rootId) {
        const byParent = new Map();
        for (const row of all) {
            const key = row.parentId;
            if (!byParent.has(key))
                byParent.set(key, []);
            byParent.get(key).push(row.id);
        }
        const out = new Set();
        const stack = [...(byParent.get(rootId) ?? [])];
        while (stack.length) {
            const id = stack.pop();
            if (out.has(id))
                continue;
            out.add(id);
            for (const ch of byParent.get(id) ?? [])
                stack.push(ch);
        }
        return out;
    },
    async getCategoryById(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        return database_1.default.category.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
            include: {
                parent: { select: { id: true, name: true, nameEn: true, slug: true } },
            },
        });
    },
    async listCategories(query) {
        const service = query.service;
        const tenantId = (0, tenant_context_1.getTenantId)();
        const where = tenantId ? { tenantId } : { tenantId: null };
        if (service)
            where.service = service;
        const categories = await database_1.default.category.findMany({
            where,
            orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
            include: {
                parent: { select: { id: true, name: true, nameEn: true, slug: true } },
                children: {
                    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
                },
            },
        });
        return categories;
    },
    async createCategory(data) {
        if (data.parentId) {
            const parent = await database_1.default.category.findUnique({ where: { id: data.parentId } });
            if (!parent)
                throw new Error('Selected parent category does not exist');
            if (parent.service !== (data.service || 'platform')) {
                throw new Error('Parent category must be under the same service (platform / store)');
            }
        }
        const existing = await database_1.default.category.findFirst({ where: { slug: data.slug } });
        if (existing) {
            let newSlug = data.slug;
            let counter = 1;
            while (await database_1.default.category.findFirst({ where: { slug: newSlug } })) {
                newSlug = `${data.slug}-${counter++}`;
            }
            data.slug = newSlug;
        }
        const tenantId = (0, tenant_context_1.getTenantId)();
        return database_1.default.category.create({
            data: {
                name: data.name,
                nameEn: data.nameEn,
                slug: data.slug,
                service: data.service || 'platform',
                icon: data.icon,
                position: data.position ?? 0,
                parentId: data.parentId || null,
                price: data.price ?? 0,
                discountPrice: data.discountPrice ?? null,
                currency: data.currency?.trim() || 'USD',
                tenantId: tenantId ?? null,
            },
        });
    },
    async updateCategory(id, data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const category = await database_1.default.category.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!category)
            return null;
        const payload = { ...data };
        if (typeof payload.name === 'string')
            payload.name = payload.name.trim();
        if (typeof payload.nameEn === 'string')
            payload.nameEn = payload.nameEn.trim() || '';
        if (typeof payload.slug === 'string')
            payload.slug = payload.slug.trim();
        if (typeof payload.icon === 'string')
            payload.icon = payload.icon.trim();
        if (typeof payload.parentId === 'string' && !payload.parentId.trim())
            payload.parentId = null;
        if (payload.parentId === id)
            payload.parentId = null; // prevent self-reference
        if (payload.parentId) {
            const parent = await database_1.default.category.findUnique({ where: { id: payload.parentId } });
            if (!parent) {
                throw new Error('Selected parent category does not exist');
            }
            if (parent.service !== category.service) {
                throw new Error('Parent category must be under the same service (platform / store)');
            }
        }
        if (payload.parentId && payload.parentId !== category.parentId) {
            const all = await database_1.default.category.findMany({
                where: { service: category.service },
                select: { id: true, parentId: true },
            });
            if (this._categoryDescendantIds(all, id).has(payload.parentId)) {
                throw new Error('Cannot set parent to a subcategory of this category (would create a cycle)');
            }
        }
        if (payload.slug) {
            const slugBase = payload.slug;
            let candidate = slugBase;
            let counter = 1;
            while (await database_1.default.category.findFirst({
                where: {
                    slug: candidate,
                    NOT: { id },
                },
            })) {
                candidate = `${slugBase}-${counter++}`;
            }
            payload.slug = candidate;
        }
        return database_1.default.category.update({ where: { id }, data: payload });
    },
    async deleteCategory(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const category = await database_1.default.category.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!category)
            return null;
        await database_1.default.category.delete({ where: { id } });
        return true;
    },
    // ==================== ADMIN COURSE CONTENT ====================
    async getCourseContentWithLessons(courseId) {
        const course = await database_1.default.course.findUnique({ where: { id: courseId } });
        if (!course)
            return null;
        return database_1.default.chapter.findMany({
            where: { courseId },
            orderBy: { order: 'asc' },
            include: {
                lessons: {
                    orderBy: { order: 'asc' },
                    include: { attachments: true },
                },
            },
        });
    },
    /** @internal Sync lesson attachments */
    async _syncLessonAttachments(tx, lessonId, attachments) {
        const payloadIds = new Set();
        for (const att of attachments) {
            if (att.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(att.id)) {
                payloadIds.add(att.id);
            }
        }
        await tx.lessonAttachment.deleteMany({
            where: payloadIds.size > 0
                ? { lessonId, id: { notIn: Array.from(payloadIds) } }
                : { lessonId },
        });
        for (const att of attachments) {
            const url = att.url?.startsWith('/') ? att.url : `/${att.url}`;
            if (att.id && payloadIds.has(att.id)) {
                await tx.lessonAttachment.updateMany({
                    where: { id: att.id, lessonId },
                    data: { name: att.name, url, type: att.type || 'OTHER' },
                });
            }
            else if (!att.id) {
                await tx.lessonAttachment.create({
                    data: {
                        lessonId,
                        name: att.name,
                        url,
                        type: att.type || 'OTHER',
                        size: 0,
                    },
                });
            }
        }
    },
    /** @internal Sync quiz questions from lesson content JSON to Quiz table */
    async _syncLessonQuizToTable(tx, lessonId, contentStr) {
        let parsed;
        try {
            parsed = JSON.parse(contentStr);
        }
        catch {
            return;
        }
        const questions = parsed?.questions;
        if (!Array.isArray(questions) || questions.length === 0)
            return;
        const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const sortedQuestions = [...questions]
            .map((q, index) => ({ q, index }))
            .sort((a, b) => {
            const ao = typeof a.q?.order === 'number' ? a.q.order : a.index;
            const bo = typeof b.q?.order === 'number' ? b.q.order : b.index;
            if (ao !== bo)
                return ao - bo;
            return a.index - b.index;
        })
            .map(({ q }) => q);
        await tx.quiz.deleteMany({ where: { lessonId } });
        for (let i = 0; i < sortedQuestions.length; i++) {
            const q = sortedQuestions[i];
            const opts = q.options ?? [];
            const correctOpt = opts.find((o) => o.isCorrect);
            const correctAnswer = correctOpt ? String(correctOpt.id ?? '') : '';
            const optionsJson = JSON.stringify(opts.map((o) => ({
                id: String(o.id ?? ''),
                text: o.text ?? '',
                textAr: o.textAr ?? o.text ?? '',
                textEn: o.textEn ?? o.text ?? '',
                image: o.image?.trim() || undefined,
                isCorrect: o.isCorrect ?? false,
            })));
            const questionImageUrl = q.questionImageUrl?.trim() || q.image?.trim() || null;
            const questionId = q.id && UUID_REGEX.test(String(q.id)) ? String(q.id) : undefined;
            await tx.quiz.create({
                data: {
                    ...(questionId ? { id: questionId } : {}),
                    lessonId,
                    question: q.question ?? q.questionAr ?? (questionImageUrl ? 'Question' : ''),
                    questionAr: q.questionAr ?? q.question ?? null,
                    questionImageUrl,
                    type: (q.type ?? 'multiple_choice').replace('mcq', 'multiple_choice'),
                    options: optionsJson,
                    correctAnswer: correctAnswer || null,
                    category: q.category?.trim() ? q.category.trim() : null,
                    difficulty: q.difficulty?.trim() ? q.difficulty.trim() : null,
                    points: 1,
                    order: i,
                    answerExplanation: q.answerExplanation?.trim() ? q.answerExplanation : null,
                },
            });
        }
    },
    /** @internal Sync course quiz lesson to MathApex tests library (mathapex-academy tenant only) */
    async _syncCourseQuizToMathApexTestLibrary(courseId, lesson) {
        const mathapex = await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')));
        const tenant = await mathapex.getCurrentMathapexTenant();
        if (!tenant)
            return;
        if (lesson.type !== 'QUIZ' || !lesson.content?.trim())
            return;
        let parsed;
        try {
            parsed = JSON.parse(lesson.content);
        }
        catch {
            return;
        }
        if (parsed?.settings?.importedFromTestId)
            return;
        const questions = parsed?.questions;
        if (!Array.isArray(questions) || questions.length === 0)
            return;
        const settings = parsed?.settings ?? {};
        const now = new Date();
        const examMonth = now.getMonth() + 1;
        const examYear = now.getFullYear();
        const duration = settings.timeLimitEnabled && settings.timeLimit != null
            ? Math.min(600, Math.max(1, Math.floor(Number(settings.timeLimit))))
            : 60;
        const passingScore = settings.passingScore != null
            ? Math.min(100, Math.max(0, Number(settings.passingScore)))
            : 70;
        const maxAttempts = settings.maxAttempts != null
            ? Math.max(0, Math.floor(Number(settings.maxAttempts)))
            : 1;
        const title = (lesson.title || 'Course Quiz').trim();
        const titleAr = (lesson.titleAr ?? lesson.title ?? 'اختبار').trim();
        const testPayload = {
            title,
            titleAr,
            examMonth,
            examYear,
            duration,
            passingScore,
            maxAttempts,
            retakeUntilPass: Boolean(settings.retakeUntilPass),
            randomizeQuestions: Boolean(settings.randomizeQuestions),
            randomizeOptions: Boolean(settings.randomizeOptions),
            sourceCourseId: courseId,
            status: 'active',
        };
        let test = await database_1.default.mathApexTest.findFirst({
            where: { tenantId: tenant.id, sourceLessonId: lesson.id },
        });
        if (test) {
            test = await database_1.default.mathApexTest.update({
                where: { id: test.id },
                data: testPayload,
            });
        }
        else {
            test = await database_1.default.mathApexTest.create({
                data: {
                    tenantId: tenant.id,
                    sourceLessonId: lesson.id,
                    ...testPayload,
                },
            });
        }
        const sortedQuestions = [...questions]
            .map((q, index) => ({ q, index }))
            .sort((a, b) => {
            const ao = typeof a.q?.order === 'number' ? a.q.order : a.index;
            const bo = typeof b.q?.order === 'number' ? b.q.order : b.index;
            if (ao !== bo)
                return ao - bo;
            return a.index - b.index;
        })
            .map(({ q }) => q);
        await database_1.default.mathApexTestQuestion.deleteMany({ where: { mathApexTestId: test.id } });
        for (let i = 0; i < sortedQuestions.length; i++) {
            const q = sortedQuestions[i];
            const opts = q.options ?? [];
            const correctOpt = opts.find((o) => o.isCorrect);
            const correctAnswer = correctOpt ? String(correctOpt.id ?? '') : (q.correctAnswerText ?? '');
            const optionsJson = JSON.stringify(opts.map((o) => ({
                id: String(o.id ?? ''),
                text: o.text ?? '',
                textAr: o.textAr ?? o.text ?? '',
                textEn: o.textEn ?? o.text ?? '',
                image: o.image?.trim() || undefined,
                isCorrect: o.isCorrect ?? false,
            })));
            const questionText = q.question ?? q.questionAr ?? '';
            const questionImageUrl = q.questionImageUrl?.trim() || q.image?.trim() || null;
            if (!questionText.trim() && !questionImageUrl)
                continue;
            await database_1.default.mathApexTestQuestion.create({
                data: {
                    mathApexTestId: test.id,
                    question: questionText.trim() || (questionImageUrl ? '[image]' : ''),
                    questionAr: q.questionAr?.trim() || null,
                    questionImageUrl,
                    type: (q.type ?? 'multiple_choice').replace('mcq', 'multiple_choice'),
                    options: optionsJson,
                    correctAnswer: correctAnswer || null,
                    category: q.category?.trim() ? q.category.trim() : null,
                    difficulty: q.difficulty?.trim() ? q.difficulty.trim() : null,
                    points: typeof q.points === 'number' && q.points > 0 ? Math.floor(q.points) : 1,
                    order: i,
                    answerExplanation: q.answerExplanation?.trim() ? q.answerExplanation : null,
                },
            });
        }
    },
    async syncCourseContent(courseId, chapters, options) {
        const course = await database_1.default.course.findUnique({ where: { id: courseId } });
        if (!course)
            return null;
        const allowDeletes = options?.allowDeletes !== false;
        const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const isValidUuid = (s) => !!s && typeof s === 'string' && UUID_REGEX.test(s);
        const existingChapters = await database_1.default.chapter.findMany({
            where: { courseId },
            include: { lessons: true },
        });
        const existingTotalLessons = existingChapters.reduce((sum, ch) => sum + ch.lessons.length, 0);
        const payloadTotalLessons = chapters.reduce((sum, ch) => sum + (ch.lessons?.length ?? 0), 0);
        if (!allowDeletes && payloadTotalLessons < existingTotalLessons) {
            throw new Error(`PARTIAL_SYNC_BLOCKED: payload has ${payloadTotalLessons} lessons but database has ${existingTotalLessons}. Reload the page before saving.`);
        }
        const payloadChapterIds = new Set();
        const syncedChapters = await database_1.default.$transaction(async (tx) => {
            const result = [];
            for (let chIdx = 0; chIdx < chapters.length; chIdx++) {
                const ch = chapters[chIdx];
                let chapterId;
                /** On create: default pricing when client omits fields (e.g. instructor sync). */
                const chapterCreatePricing = {
                    isFree: typeof ch.isFree === 'boolean' ? ch.isFree : false,
                    price: typeof ch.isFree === 'boolean' && ch.isFree
                        ? null
                        : typeof ch.price === 'number' && isFinite(ch.price) && ch.price >= 0
                            ? ch.price
                            : null,
                    isPublished: ch.isPublished !== false,
                };
                /** On update: only change pricing when payload includes isFree and/or price (admin sends both; legacy clients omit). */
                const chapterUpdatePricing = {
                    isPublished: ch.isPublished !== false,
                };
                if (typeof ch.isFree === 'boolean') {
                    chapterUpdatePricing.isFree = ch.isFree;
                    chapterUpdatePricing.price = ch.isFree
                        ? null
                        : typeof ch.price === 'number' && isFinite(ch.price)
                            ? ch.price
                            : null;
                }
                else if (typeof ch.price === 'number' && isFinite(ch.price) && ch.price >= 0) {
                    chapterUpdatePricing.price = ch.price;
                }
                else if (ch.price === null) {
                    chapterUpdatePricing.price = null;
                }
                if (isValidUuid(ch.id)) {
                    const existing = await tx.chapter.findFirst({
                        where: { id: ch.id, courseId },
                    });
                    if (existing) {
                        await tx.chapter.update({
                            where: { id: ch.id },
                            data: {
                                title: ch.title,
                                titleAr: ch.titleAr ?? ch.title,
                                order: chIdx,
                                ...chapterUpdatePricing,
                            },
                        });
                        chapterId = ch.id;
                    }
                    else {
                        const created = await tx.chapter.create({
                            data: {
                                id: ch.id,
                                courseId,
                                title: ch.title,
                                titleAr: ch.titleAr ?? ch.title,
                                order: chIdx,
                                ...chapterCreatePricing,
                            },
                        });
                        chapterId = created.id;
                    }
                }
                else {
                    const created = await tx.chapter.create({
                        data: {
                            courseId,
                            title: ch.title,
                            titleAr: ch.titleAr ?? ch.title,
                            order: chIdx,
                            ...chapterCreatePricing,
                        },
                    });
                    chapterId = created.id;
                }
                payloadChapterIds.add(chapterId);
                const lessons = ch.lessons ?? [];
                const existingLessonIds = (await tx.lesson.findMany({ where: { chapterId }, select: { id: true } })).map((l) => l.id);
                const keptLessonIds = new Set();
                for (let lesIdx = 0; lesIdx < lessons.length; lesIdx++) {
                    const les = lessons[lesIdx];
                    const lessonType = (les.type?.toUpperCase() || 'VIDEO');
                    const validTypes = [
                        'VIDEO',
                        'TEXT',
                        'QUIZ',
                        'PDF',
                        'LIVE_SESSION',
                        'SCORM',
                        'INTERACTIVE_FLOW',
                        'FLASHCARDS',
                        'INTERACTIVE_IMAGE',
                        'ASSIGNMENT',
                    ];
                    let type = validTypes.includes(lessonType) ? lessonType : 'VIDEO';
                    const { isInteractiveLessonType, isInteractiveLessonsEnabledForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/interactive-lessons-feature')));
                    const { isLessonAttachedQuizEnabledForTenant, lessonTypeSupportsAttachedQuiz, } = await Promise.resolve().then(() => __importStar(require('../../lib/lesson-attached-quiz-feature')));
                    const attachedQuizFeatureOn = await isLessonAttachedQuizEnabledForTenant();
                    if (isInteractiveLessonType(type)) {
                        const enabled = await isInteractiveLessonsEnabledForTenant();
                        if (!enabled) {
                            throw new Error('Interactive lesson types are disabled for this tenant. Enable "Interactive lessons" in Super Admin.');
                        }
                    }
                    const { normalizeLessonVideoUrl } = await Promise.resolve().then(() => __importStar(require('../../lib/lesson-video-url')));
                    const rawVideoUrl = les.videoUrl ?? undefined;
                    const normalizedVideoUrl = rawVideoUrl && type !== 'SCORM' ? normalizeLessonVideoUrl(rawVideoUrl) ?? rawVideoUrl : rawVideoUrl;
                    const videoUrl = type === 'PDF' || type === 'SCORM' || type === 'ASSIGNMENT' ? undefined : (normalizedVideoUrl ?? undefined);
                    const pdfUrl = type === 'PDF' ? (normalizedVideoUrl ?? undefined) : undefined;
                    let meetingUrl = les.meetingUrl ?? null;
                    const meetingProvider = type === 'LIVE_SESSION' ? (les.meetingProvider ?? 'zoom') : null;
                    let scheduledAt = null;
                    if (type === 'LIVE_SESSION' && les.scheduledAt) {
                        const d = new Date(les.scheduledAt);
                        if (!isNaN(d.getTime()))
                            scheduledAt = d;
                    }
                    if (type === 'LIVE_SESSION' && meetingProvider === 'zoom' && scheduledAt && !meetingUrl) {
                        const zoomMeeting = await (0, zoom_service_1.createZoomMeeting)({
                            topic: les.titleAr ?? les.title,
                            startTime: scheduledAt,
                            durationMinutes: les.duration ?? 60,
                        });
                        if (zoomMeeting)
                            meetingUrl = zoomMeeting.joinUrl;
                    }
                    if (type === 'LIVE_SESSION' && meetingProvider === 'teams' && scheduledAt && !meetingUrl) {
                        const { isTeamsIntegrationAllowedForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/teams-integration-feature')));
                        const { createTeamsMeeting, isTeamsConfigured } = await Promise.resolve().then(() => __importStar(require('../../services/teams.service')));
                        if (!(await isTeamsIntegrationAllowedForTenant())) {
                            throw new Error('Microsoft Teams is disabled for this tenant. Enable "Microsoft Teams integration" in Super Admin.');
                        }
                        if (!(await isTeamsConfigured())) {
                            throw new Error('Microsoft Teams is not configured. Enable Teams, save Azure credentials, and Connect Microsoft in Admin Settings.');
                        }
                        const teamsMeeting = await createTeamsMeeting({
                            topic: les.titleAr ?? les.title,
                            startTime: scheduledAt,
                            durationMinutes: les.duration ?? 60,
                        });
                        if (!teamsMeeting) {
                            throw new Error('Failed to create Microsoft Teams meeting. Reconnect Microsoft in Admin Settings and try again.');
                        }
                        meetingUrl = teamsMeeting.joinUrl;
                    }
                    const lessonData = {
                        title: les.title,
                        titleAr: les.titleAr ?? les.title,
                        description: typeof les.description === 'string' ? (les.description.trim() || null) : (les.description ?? null),
                        type,
                        duration: les.duration ?? 0,
                        rewardPoints: typeof les.rewardPoints === 'number' && les.rewardPoints >= 0 ? Math.floor(les.rewardPoints) : 0,
                        isFree: les.isFree ?? false,
                        isDownloadable: les.isDownloadable === true,
                        isPublished: les.isPublished !== false,
                        price: typeof les.price === 'number' && isFinite(les.price) ? les.price : null,
                        videoUrl: videoUrl ?? null,
                        pdfUrl: pdfUrl ?? null,
                        content: les.content ?? null,
                        ...(attachedQuizFeatureOn && lessonTypeSupportsAttachedQuiz(type)
                            ? { attachedQuiz: les.attachedQuiz?.trim() ? les.attachedQuiz : null }
                            : {}),
                        meetingProvider,
                        meetingUrl,
                        scheduledAt,
                        order: lesIdx,
                    };
                    if (isValidUuid(les.id)) {
                        const existingLesson = await tx.lesson.findFirst({
                            where: { id: les.id, chapterId },
                        });
                        if (existingLesson) {
                            const videoChanged = (existingLesson.videoUrl ?? null) !== (videoUrl ?? null);
                            const hlsReset = videoChanged && (0, video_transcode_service_1.isLocalVideoUrl)(videoUrl)
                                ? { hlsStatus: 'PENDING', hlsUrl: null }
                                : {};
                            await tx.lesson.update({
                                where: { id: les.id },
                                data: { ...lessonData, ...hlsReset },
                            });
                            keptLessonIds.add(les.id);
                            await exports.adminService._syncLessonAttachments(tx, les.id, les.attachments ?? []);
                            if (type === 'QUIZ' && les.content) {
                                await exports.adminService._syncLessonQuizToTable(tx, les.id, les.content);
                            }
                            else if (attachedQuizFeatureOn &&
                                lessonTypeSupportsAttachedQuiz(type) &&
                                les.attachedQuiz?.trim()) {
                                await exports.adminService._syncLessonQuizToTable(tx, les.id, les.attachedQuiz);
                            }
                            else if (type !== 'QUIZ' && attachedQuizFeatureOn && lessonTypeSupportsAttachedQuiz(type)) {
                                await tx.quiz.deleteMany({ where: { lessonId: les.id } });
                            }
                        }
                        else {
                            const created = await tx.lesson.create({
                                data: {
                                    id: les.id,
                                    chapterId,
                                    ...lessonData,
                                    ...((0, video_transcode_service_1.isLocalVideoUrl)(videoUrl) ? { hlsStatus: 'PENDING', hlsUrl: null } : {}),
                                },
                            });
                            keptLessonIds.add(created.id);
                            await exports.adminService._syncLessonAttachments(tx, created.id, les.attachments ?? []);
                            if (type === 'QUIZ' && les.content) {
                                await exports.adminService._syncLessonQuizToTable(tx, created.id, les.content);
                            }
                            else if (attachedQuizFeatureOn &&
                                lessonTypeSupportsAttachedQuiz(type) &&
                                les.attachedQuiz?.trim()) {
                                await exports.adminService._syncLessonQuizToTable(tx, created.id, les.attachedQuiz);
                            }
                        }
                    }
                    else {
                        const created = await tx.lesson.create({
                            data: {
                                chapterId,
                                ...lessonData,
                                ...((0, video_transcode_service_1.isLocalVideoUrl)(videoUrl) ? { hlsStatus: 'PENDING', hlsUrl: null } : {}),
                            },
                        });
                        keptLessonIds.add(created.id);
                        await exports.adminService._syncLessonAttachments(tx, created.id, les.attachments ?? []);
                        if (type === 'QUIZ' && les.content) {
                            await exports.adminService._syncLessonQuizToTable(tx, created.id, les.content);
                        }
                        else if (attachedQuizFeatureOn &&
                            lessonTypeSupportsAttachedQuiz(type) &&
                            les.attachedQuiz?.trim()) {
                            await exports.adminService._syncLessonQuizToTable(tx, created.id, les.attachedQuiz);
                        }
                    }
                }
                if (allowDeletes) {
                    for (const oldId of existingLessonIds) {
                        if (!keptLessonIds.has(oldId)) {
                            await tx.lesson.delete({ where: { id: oldId } });
                        }
                    }
                }
                const chapter = await tx.chapter.findUnique({
                    where: { id: chapterId },
                    include: { lessons: { orderBy: { order: 'asc' }, include: { attachments: true } } },
                });
                if (chapter)
                    result.push(chapter);
            }
            if (allowDeletes) {
                const toDelete = existingChapters.filter((c) => !payloadChapterIds.has(c.id));
                for (const ch of toDelete) {
                    await tx.chapter.delete({ where: { id: ch.id } });
                }
            }
            return result;
        });
        const lessonIdsToTranscode = [];
        for (const ch of syncedChapters) {
            for (const les of ch.lessons ?? []) {
                if (les.type === 'VIDEO' &&
                    (0, video_transcode_service_1.isLocalVideoUrl)(les.videoUrl) &&
                    les.hlsStatus !== 'READY') {
                    lessonIdsToTranscode.push(les.id);
                }
            }
        }
        if (lessonIdsToTranscode.length > 0) {
            void Promise.resolve().then(() => __importStar(require('../../services/video-transcode.service'))).then(({ queueHlsTranscodeForLessons }) => queueHlsTranscodeForLessons(lessonIdsToTranscode));
        }
        for (const ch of syncedChapters) {
            for (const les of ch.lessons ?? []) {
                if (les.type === 'QUIZ' && les.content?.trim()) {
                    try {
                        await exports.adminService._syncCourseQuizToMathApexTestLibrary(courseId, les);
                    }
                    catch (err) {
                        console.error('[syncCourseQuizToMathApexTestLibrary]', les.id, err);
                    }
                }
            }
        }
        return syncedChapters;
    },
    // ==================== PAYMENT REQUESTS (طلبات الطلاب) ====================
    async listPaymentRequests(query) {
        const page = Math.max(1, query.page ?? 1);
        const limit = Math.min(100, Math.max(1, query.limit ?? 20));
        const skip = (page - 1) * limit;
        const tenantId = (0, tenant_context_1.getTenantId)();
        const where = {};
        if (query.status)
            where.status = query.status;
        if (!(0, tenant_context_1.isSuperAdminContext)() && tenantId) {
            where.tenantId = tenantId;
        }
        else if (!(0, tenant_context_1.isSuperAdminContext)() && !tenantId) {
            return { data: [], total: 0, page, limit };
        }
        const [items, total] = await Promise.all([
            database_1.default.paymentRequest.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true,
                            avatar: true,
                            role: true,
                            status: true,
                            city: true,
                            country: true,
                            createdAt: true,
                        },
                    },
                    course: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            slug: true,
                            price: true,
                            discountPrice: true,
                            currency: true,
                            thumbnail: true,
                            category: true,
                            description: true,
                        },
                    },
                    product: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            price: true,
                        },
                    },
                },
            }),
            database_1.default.paymentRequest.count({ where }),
        ]);
        const reviewerIds = [...new Set(items.map((i) => i.reviewedBy).filter(Boolean))];
        const reviewers = reviewerIds.length > 0
            ? await database_1.default.user.findMany({
                where: { id: { in: reviewerIds } },
                select: { id: true, name: true, email: true },
            })
            : [];
        const reviewerMap = new Map(reviewers.map((r) => [r.id, r]));
        const metaRows = items.map((item) => ({
            item,
            meta: (0, payment_request_notes_1.parsePaymentRequestNotesMeta)(item.notes),
        }));
        const chapterIds = [
            ...new Set(metaRows.filter((r) => r.meta?.kind === 'chapter' && r.meta.chapterId).map((r) => r.meta.chapterId)),
        ];
        const lessonIds = [
            ...new Set(metaRows.filter((r) => r.meta?.kind === 'lesson' && r.meta.lessonId).map((r) => r.meta.lessonId)),
        ];
        const categoryIds = [
            ...new Set(metaRows
                .filter((r) => r.meta?.kind === 'category_bundle' && r.meta.categoryId)
                .map((r) => r.meta.categoryId)),
        ];
        const [chapters, lessons, categories] = await Promise.all([
            chapterIds.length
                ? database_1.default.chapter.findMany({
                    where: { id: { in: chapterIds } },
                    include: {
                        course: { select: { id: true, title: true, titleAr: true } },
                    },
                })
                : Promise.resolve([]),
            lessonIds.length
                ? database_1.default.lesson.findMany({
                    where: { id: { in: lessonIds } },
                    include: {
                        chapter: {
                            include: { course: { select: { id: true, title: true, titleAr: true } } },
                        },
                    },
                })
                : Promise.resolve([]),
            categoryIds.length
                ? database_1.default.category.findMany({
                    where: { id: { in: categoryIds } },
                    select: { id: true, name: true, nameEn: true, slug: true },
                })
                : Promise.resolve([]),
        ]);
        const chapterById = new Map(chapters.map((c) => [c.id, c]));
        const lessonById = new Map(lessons.map((l) => [l.id, l]));
        const categoryById = new Map(categories.map((c) => [c.id, c]));
        const enriched = metaRows.map(({ item, meta }) => {
            let requestKind = 'unknown';
            let requestLabel = '';
            let requestLabelAr;
            if (item.courseId && item.course) {
                requestKind = 'course';
                requestLabel = item.course.title;
                requestLabelAr = item.course.titleAr ?? undefined;
            }
            else if (item.productId && item.product) {
                requestKind = 'product';
                requestLabel = item.product.title;
                requestLabelAr = item.product.titleAr ?? undefined;
            }
            else if (meta?.kind === 'chapter' && meta.chapterId) {
                const ch = chapterById.get(meta.chapterId);
                requestKind = 'chapter';
                if (ch) {
                    const ct = ch.course;
                    requestLabel = `${ct.title} – ${ch.title}`;
                    requestLabelAr = [ct.titleAr ?? ct.title, ch.titleAr ?? ch.title].join(' – ');
                }
                else {
                    requestLabel = 'Chapter purchase';
                    requestLabelAr = 'شراء فصل';
                }
            }
            else if (meta?.kind === 'lesson' && meta.lessonId) {
                const ls = lessonById.get(meta.lessonId);
                requestKind = 'lesson';
                if (ls?.chapter?.course) {
                    const c = ls.chapter.course;
                    requestLabel = `${c.title} – ${ls.title}`;
                    requestLabelAr = [c.titleAr ?? c.title, ls.titleAr ?? ls.title].join(' – ');
                }
                else {
                    requestLabel = 'Lesson purchase';
                    requestLabelAr = 'شراء درس';
                }
            }
            else if (meta?.kind === 'category_bundle' && meta.categoryId) {
                const cat = categoryById.get(meta.categoryId);
                requestKind = 'category_bundle';
                if (cat) {
                    requestLabel = `${cat.nameEn ?? cat.name} (category bundle)`;
                    requestLabelAr = `${cat.name} (حزمة تصنيف)`;
                }
                else {
                    requestLabel = 'Category bundle';
                    requestLabelAr = 'حزمة تصنيف';
                }
            }
            else if (meta?.kind === 'global_subscription' && meta.globalPlanId) {
                requestKind = 'global_subscription';
                const planName = String(meta.planName || '').trim();
                requestLabel = planName ? `Subscription: ${planName}` : 'Global subscription';
                requestLabelAr = planName ? `اشتراك: ${planName}` : 'اشتراك المنصة';
            }
            return {
                ...item,
                reviewedByUser: item.reviewedBy ? reviewerMap.get(item.reviewedBy) : null,
                requestKind,
                requestLabel,
                requestLabelAr,
                paymentMethod: meta?.paymentMethod ?? null,
                referenceCode: meta?.referenceCode ?? null,
                receiptUrl: meta?.receiptUrl ?? null,
            };
        });
        return { data: enriched, total, page, limit };
    },
    async approvePaymentRequest(id, adminId) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const req = await database_1.default.paymentRequest.findFirst({
            where: {
                id,
                status: 'PENDING',
                ...((0, tenant_context_1.isSuperAdminContext)() || !tenantId ? {} : { tenantId }),
            },
        });
        if (!req)
            return null;
        const meta = (0, payment_request_notes_1.parsePaymentRequestNotesMeta)(req.notes);
        let policyTenantId = req.tenantId ?? tenantId ?? null;
        if (!policyTenantId && req.courseId) {
            const course = await database_1.default.course.findUnique({
                where: { id: req.courseId },
                select: { tenantId: true },
            });
            policyTenantId = course?.tenantId ?? null;
        }
        const policy = policyTenantId
            ? await (0, platform_purchase_policy_1.getTenantPurchasePolicy)(policyTenantId)
            : null;
        let purchaseMode = null;
        if (req.courseId && !meta?.kind) {
            purchaseMode = 'course';
        }
        else if (meta?.kind === 'chapter') {
            purchaseMode = 'chapter';
        }
        else if (meta?.kind === 'lesson') {
            purchaseMode = 'lesson';
        }
        else if (meta?.kind === 'category_bundle') {
            purchaseMode = 'categoryBundle';
        }
        else if (meta?.kind === 'global_subscription') {
            purchaseMode = 'subscriptions';
        }
        if (purchaseMode && policy && !(0, platform_purchase_policy_1.isModeEnabledInPolicy)(policy, purchaseMode)) {
            throw new Error(`Cannot approve: ${purchaseMode} purchase is disabled for this platform`);
        }
        const accessPolicy = await (0, student_access_policy_1.getStudentAccessPolicy)(policyTenantId);
        const accessExpiresAt = (0, student_access_policy_1.computeAccessExpiresAt)(accessPolicy);
        await database_1.default.$transaction(async (tx) => {
            await tx.paymentRequest.update({
                where: { id },
                data: { status: 'APPROVED', reviewedBy: adminId, reviewedAt: new Date() },
            });
            if (req.courseId) {
                const existing = await tx.enrollment.findUnique({
                    where: { userId_courseId: { userId: req.userId, courseId: req.courseId } },
                });
                await tx.enrollment.upsert({
                    where: { userId_courseId: { userId: req.userId, courseId: req.courseId } },
                    create: {
                        userId: req.userId,
                        courseId: req.courseId,
                        source: 'purchase',
                        expiresAt: accessExpiresAt,
                    },
                    update: {
                        status: 'ACTIVE',
                        source: 'purchase',
                        expiresAt: accessExpiresAt,
                    },
                });
                if (!existing) {
                    await tx.course.update({
                        where: { id: req.courseId },
                        data: { totalStudents: { increment: 1 } },
                    });
                }
            }
            else if (meta?.kind === 'chapter' && meta.chapterId) {
                await tx.chapterAccess.upsert({
                    where: { userId_chapterId: { userId: req.userId, chapterId: meta.chapterId } },
                    create: {
                        userId: req.userId,
                        chapterId: meta.chapterId,
                        expiresAt: accessExpiresAt,
                    },
                    update: { expiresAt: accessExpiresAt },
                });
            }
            else if (meta?.kind === 'lesson' && meta.lessonId) {
                await tx.lessonAccess.upsert({
                    where: { userId_lessonId: { userId: req.userId, lessonId: meta.lessonId } },
                    create: {
                        userId: req.userId,
                        lessonId: meta.lessonId,
                        expiresAt: accessExpiresAt,
                    },
                    update: { expiresAt: accessExpiresAt },
                });
            }
            else if (meta?.kind === 'category_bundle' && meta.categoryId) {
                await (0, category_bundle_enrollments_1.enrollUserInCurrentCategoryBundleCourses)(tx, req.userId, meta.categoryId, accessExpiresAt);
            }
            else if (req.productId) {
                const product = await tx.product.findUnique({ where: { id: req.productId } });
                if (product) {
                    const qty = 1;
                    const lineTotal = product.price * qty;
                    await tx.productOrder.create({
                        data: {
                            productId: product.id,
                            userId: req.userId,
                            quantity: qty,
                            total: lineTotal,
                            status: 'completed',
                        },
                    });
                }
            }
            else if (meta?.kind === 'global_subscription' && meta.globalPlanId) {
                const plan = await tx.globalPlan.findUnique({ where: { id: meta.globalPlanId } });
                if (plan) {
                    const start = new Date();
                    const end = (0, student_access_policy_1.computeSubscriptionEndDate)(accessPolicy, plan.durationDays, start);
                    const subscription = await tx.globalSubscription.create({
                        data: {
                            planId: plan.id,
                            studentId: req.userId,
                            tenantId: plan.tenantId ?? tenantId ?? undefined,
                            startDate: start,
                            endDate: end,
                            status: 'ACTIVE',
                        },
                    });
                    Promise.resolve().then(() => __importStar(require('../../lib/xp-action-rules'))).then(({ subscriptionRenewalActionForDays }) => {
                        const actionDays = accessPolicy.mode === 'monthly' ? accessPolicy.durationDays : plan.durationDays;
                        const actionKey = subscriptionRenewalActionForDays(actionDays);
                        if (!actionKey)
                            return;
                        Promise.resolve().then(() => __importStar(require('../gamification/gamification-engine.service'))).then(({ triggerGamificationAction }) => {
                            triggerGamificationAction(req.userId, actionKey, {
                                tenantId: plan.tenantId ?? tenantId ?? undefined,
                                referenceId: subscription.id,
                                referenceType: 'subscription',
                            });
                        }).catch(() => { });
                    }).catch(() => { });
                }
            }
        });
        const gtTenant = await (0, goals_targets_1.getCurrentGoalsTargetsTenant)();
        if (gtTenant && meta?.kind === 'global_subscription' && meta.globalPlanId) {
            const plan = await database_1.default.globalPlan.findUnique({
                where: { id: meta.globalPlanId },
                select: { name: true },
            });
            Promise.resolve().then(() => __importStar(require('../../services/goals-targets-notifications.service'))).then(({ notifyGoalsTargetsPaymentApproved }) => notifyGoalsTargetsPaymentApproved(req.userId, Number(req.amount), plan?.name || null, 'ar').catch(() => { }));
        }
        else {
            Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyPaymentRequestApproved }) => notifyPaymentRequestApproved(req.userId, Number(req.amount), 'ar').catch(() => { }));
        }
        return true;
    },
    async rejectPaymentRequest(id, adminId, notes) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const req = await database_1.default.paymentRequest.findFirst({
            where: {
                id,
                status: 'PENDING',
                ...((0, tenant_context_1.isSuperAdminContext)() || !tenantId ? {} : { tenantId }),
            },
        });
        if (!req)
            return null;
        await database_1.default.paymentRequest.update({
            where: { id },
            data: { status: 'REJECTED', reviewedBy: adminId, reviewedAt: new Date(), notes: notes ?? null },
        });
        Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyPaymentRequestRejected }) => notifyPaymentRequestRejected(req.userId, notes, 'ar').catch(() => { }));
        return true;
    },
    // ==================== COUPONS ====================
    async listCoupons(query) {
        const page = Math.max(1, query.page ?? 1);
        const limit = Math.min(100, Math.max(1, query.limit ?? 20));
        const skip = (page - 1) * limit;
        const where = {};
        if (query.used === true)
            where.usedCount = { gt: 0 };
        else if (query.used === false)
            where.usedCount = { equals: 0 };
        const [items, total] = await Promise.all([
            database_1.default.coupon.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: { courseIds: { include: { course: { select: { id: true, title: true, titleAr: true } } } } },
            }),
            database_1.default.coupon.count({ where }),
        ]);
        return { data: items, total, page, limit };
    },
    async createCoupon(data) {
        const { courseIds, ...rest } = data;
        const coupon = await database_1.default.coupon.create({
            data: rest,
            include: { courseIds: { include: { course: true } } },
        });
        if (courseIds?.length) {
            for (const cid of courseIds) {
                await database_1.default.couponCourse.create({ data: { couponId: coupon.id, courseId: cid } });
            }
        }
        return database_1.default.coupon.findUnique({
            where: { id: coupon.id },
            include: { courseIds: { include: { course: { select: { id: true, title: true, titleAr: true } } } } },
        });
    },
    async bulkCreateCoupons(count, data) {
        const { courseIds, ...couponData } = data;
        const codes = [];
        const coupons = [];
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        for (let i = 0; i < count; i++) {
            let code = '';
            for (let j = 0; j < 8; j++)
                code += chars[Math.floor(Math.random() * chars.length)];
            if (codes.includes(code)) {
                i--;
                continue;
            }
            codes.push(code);
            const coupon = await database_1.default.coupon.create({
                data: { ...couponData, code },
            });
            coupons.push({ id: coupon.id, code: coupon.code });
            if (courseIds?.length) {
                for (const cid of courseIds) {
                    await database_1.default.couponCourse.create({ data: { couponId: coupon.id, courseId: cid } });
                }
            }
        }
        return coupons;
    },
    async updateCoupon(id, data) {
        return database_1.default.coupon.update({ where: { id }, data });
    },
    async deleteCoupon(id) {
        await database_1.default.couponCourse.deleteMany({ where: { couponId: id } });
        await database_1.default.coupon.delete({ where: { id } });
        return true;
    },
    // ==================== ACCESS LOGIN CODES ====================
    async setAccessLoginCodeAssociations(accessLoginCodeId, { categoryIds, courseIds }) {
        if (categoryIds !== undefined) {
            await database_1.default.accessLoginCodeCategory.deleteMany({ where: { accessLoginCodeId } });
            if (categoryIds?.length) {
                for (const categoryId of categoryIds) {
                    await database_1.default.accessLoginCodeCategory.create({
                        data: { accessLoginCodeId, categoryId },
                    });
                }
            }
        }
        if (courseIds !== undefined) {
            await database_1.default.accessLoginCodeCourse.deleteMany({ where: { accessLoginCodeId } });
            if (courseIds?.length) {
                for (const courseId of courseIds) {
                    await database_1.default.accessLoginCodeCourse.create({
                        data: { accessLoginCodeId, courseId },
                    });
                }
            }
        }
    },
    async listAccessLoginCodes(query) {
        const page = Math.max(1, query.page ?? 1);
        const limit = Math.min(100, Math.max(1, query.limit ?? 20));
        const skip = (page - 1) * limit;
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId || !(await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
            throw Object.assign(new Error('Access codes feature is not enabled'), { statusCode: 403 });
        }
        const where = { tenantId };
        if (query.search?.trim()) {
            where.code = { contains: query.search.trim().toUpperCase() };
        }
        const [items, total] = await Promise.all([
            database_1.default.accessLoginCode.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    createdBy: { select: { id: true, name: true } },
                    categories: { include: { category: { select: { id: true, name: true, nameEn: true } } } },
                    courses: { include: { course: { select: { id: true, title: true, titleAr: true } } } },
                },
            }),
            database_1.default.accessLoginCode.count({ where }),
        ]);
        return { data: items, total, page, limit };
    },
    async lookupAccessLoginCodeStudent(rawCode) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId || !(await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
            throw Object.assign(new Error('Access codes feature is not enabled'), { statusCode: 403 });
        }
        const code = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
        if (!code) {
            throw Object.assign(new Error('Registration code is required'), { statusCode: 400 });
        }
        const row = await database_1.default.accessLoginCode.findFirst({
            where: { code, tenantId },
            include: {
                user: { select: { id: true, name: true, email: true, phone: true } },
            },
        });
        if (!row) {
            throw Object.assign(new Error('Registration code not found'), { statusCode: 404 });
        }
        if (!row.isActive) {
            throw Object.assign(new Error('Registration code is inactive'), { statusCode: 400 });
        }
        if (!row.userId || !row.user) {
            throw Object.assign(new Error('Code not used yet — student must register/login with it first'), { statusCode: 400 });
        }
        return {
            code: row.code,
            label: row.label,
            student: {
                id: row.user.id,
                name: row.user.name,
                email: row.user.email,
                phone: row.user.phone,
            },
        };
    },
    async createAccessLoginCode(data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId || !(await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
            throw Object.assign(new Error('Access codes feature is not enabled'), { statusCode: 403 });
        }
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = (data.code || '').trim().toUpperCase().replace(/\s+/g, '');
        if (!code) {
            for (let attempt = 0; attempt < 20; attempt++) {
                code = '';
                for (let j = 0; j < 8; j++)
                    code += chars[Math.floor(Math.random() * chars.length)];
                const exists = await database_1.default.accessLoginCode.findFirst({ where: { code, tenantId } });
                if (!exists)
                    break;
                if (attempt === 19)
                    throw new Error('Failed to generate unique code');
            }
        }
        const duplicate = await database_1.default.accessLoginCode.findFirst({ where: { code, tenantId } });
        if (duplicate)
            throw new Error('Code already exists');
        const row = await database_1.default.accessLoginCode.create({
            data: {
                code,
                tenantId,
                label: data.label?.trim() || null,
                maxUses: data.maxUses ?? 1,
                expiresAt: data.expiresAt,
                createdById: data.createdById,
            },
            include: {
                user: { select: { id: true, name: true, email: true } },
                createdBy: { select: { id: true, name: true } },
                categories: { include: { category: { select: { id: true, name: true, nameEn: true } } } },
                courses: { include: { course: { select: { id: true, title: true, titleAr: true } } } },
            },
        });
        if (data.categoryIds?.length || data.courseIds?.length) {
            await this.setAccessLoginCodeAssociations(row.id, {
                categoryIds: data.categoryIds ?? [],
                courseIds: data.courseIds ?? [],
            });
            return database_1.default.accessLoginCode.findUniqueOrThrow({
                where: { id: row.id },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    createdBy: { select: { id: true, name: true } },
                    categories: { include: { category: { select: { id: true, name: true, nameEn: true } } } },
                    courses: { include: { course: { select: { id: true, title: true, titleAr: true } } } },
                },
            });
        }
        return row;
    },
    async bulkCreateAccessLoginCodes(count, data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId || !(await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
            throw Object.assign(new Error('Access codes feature is not enabled'), { statusCode: 403 });
        }
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const codes = [];
        const created = [];
        const safeCount = Math.min(500, Math.max(1, count));
        for (let i = 0; i < safeCount; i++) {
            let code = '';
            for (let j = 0; j < 8; j++)
                code += chars[Math.floor(Math.random() * chars.length)];
            if (codes.includes(code)) {
                i--;
                continue;
            }
            const exists = await database_1.default.accessLoginCode.findFirst({ where: { code, tenantId } });
            if (exists) {
                i--;
                continue;
            }
            codes.push(code);
            const row = await database_1.default.accessLoginCode.create({
                data: {
                    code,
                    tenantId,
                    label: data.label?.trim() || null,
                    maxUses: data.maxUses ?? 1,
                    expiresAt: data.expiresAt,
                    createdById: data.createdById,
                },
            });
            if (data.categoryIds?.length || data.courseIds?.length) {
                await this.setAccessLoginCodeAssociations(row.id, {
                    categoryIds: data.categoryIds ?? [],
                    courseIds: data.courseIds ?? [],
                });
            }
            created.push({ id: row.id, code: row.code });
        }
        return created;
    },
    async updateAccessLoginCode(id, data) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId || !(await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
            throw Object.assign(new Error('Access codes feature is not enabled'), { statusCode: 403 });
        }
        const { categoryIds, courseIds, ...rest } = data;
        const row = await database_1.default.accessLoginCode.update({
            where: { id },
            data: rest,
            include: {
                user: { select: { id: true, name: true, email: true } },
                createdBy: { select: { id: true, name: true } },
                categories: { include: { category: { select: { id: true, name: true, nameEn: true } } } },
                courses: { include: { course: { select: { id: true, title: true, titleAr: true } } } },
            },
        });
        if (categoryIds !== undefined || courseIds !== undefined) {
            await this.setAccessLoginCodeAssociations(id, { categoryIds, courseIds });
            return database_1.default.accessLoginCode.findUniqueOrThrow({
                where: { id },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    createdBy: { select: { id: true, name: true } },
                    categories: { include: { category: { select: { id: true, name: true, nameEn: true } } } },
                    courses: { include: { course: { select: { id: true, title: true, titleAr: true } } } },
                },
            });
        }
        return row;
    },
    async deleteAccessLoginCode(id) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId || !(await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId))) {
            throw Object.assign(new Error('Access codes feature is not enabled'), { statusCode: 403 });
        }
        await database_1.default.accessLoginCode.delete({ where: { id } });
        return true;
    },
    // ==================== PAYOUTS (طلبات السحب) ====================
    async listPayouts(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const statusFilter = query.status || undefined;
        const where = statusFilter ? { status: statusFilter } : {};
        const [payouts, total] = await Promise.all([
            database_1.default.payout.findMany({
                where,
                skip,
                take: limit,
                orderBy: { requestedAt: 'desc' },
                include: {
                    user: {
                        select: {
                            id: true, name: true, email: true, phone: true, avatar: true, role: true,
                        },
                    },
                },
            }),
            database_1.default.payout.count({ where }),
        ]);
        const enriched = await Promise.all(payouts.map(async (p) => {
            const instructorProfile = await database_1.default.instructorProfile.findUnique({
                where: { userId: p.userId },
            });
            const teacherProfile = await database_1.default.teacherProfile.findUnique({
                where: { userId: p.userId },
            });
            return {
                ...p,
                payoutMethod: instructorProfile?.payoutMethod ?? teacherProfile?.payoutMethod ?? null,
                payoutEmail: instructorProfile?.payoutEmail ?? teacherProfile?.payoutEmail ?? null,
                bankDetails: instructorProfile?.bankDetails ?? teacherProfile?.bankDetails ?? null,
            };
        }));
        return { data: enriched, total, page, limit };
    },
    async getPayoutDetail(id) {
        const payout = await database_1.default.payout.findUnique({
            where: { id },
            include: {
                user: {
                    select: {
                        id: true, name: true, email: true, phone: true, avatar: true, role: true, city: true, country: true,
                    },
                },
            },
        });
        if (!payout)
            return null;
        const instructorProfile = await database_1.default.instructorProfile.findUnique({ where: { userId: payout.userId } });
        const teacherProfile = await database_1.default.teacherProfile.findUnique({ where: { userId: payout.userId } });
        return {
            ...payout,
            payoutMethod: instructorProfile?.payoutMethod ?? teacherProfile?.payoutMethod ?? null,
            payoutEmail: instructorProfile?.payoutEmail ?? teacherProfile?.payoutEmail ?? null,
            bankDetails: instructorProfile?.bankDetails ?? teacherProfile?.bankDetails ?? null,
            revenueShare: instructorProfile?.revenueShare ?? teacherProfile?.revenueShare ?? 70,
        };
    },
    async approvePayout(id) {
        const payout = await database_1.default.payout.findUnique({ where: { id } });
        if (!payout || payout.status !== 'PENDING')
            return null;
        const result = await database_1.default.payout.update({
            where: { id },
            data: { status: 'COMPLETED', processedAt: new Date() },
        });
        Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyPayoutProcessed }) => notifyPayoutProcessed(payout.userId, Number(payout.netAmount ?? payout.amount), payout.currency ?? 'USD', 'ar').catch(() => { })).catch(() => { });
        return result;
    },
    async rejectPayout(id, notes) {
        const payout = await database_1.default.payout.findUnique({ where: { id } });
        if (!payout || payout.status !== 'PENDING')
            return null;
        return database_1.default.payout.update({
            where: { id },
            data: { status: 'REJECTED', reference: notes ?? null, processedAt: new Date() },
        });
    },
    // ==================== COMMISSION CONFIG ====================
    async getCommissionConfig() {
        const setting = await database_1.default.platformSetting.findFirst({
            where: { key: 'commission_config' },
        });
        if (setting?.value) {
            try {
                return JSON.parse(setting.value);
            }
            catch { /* fall through */ }
        }
        return {
            type: 'percentage',
            percentage: 30,
            amountPerStudent: 0,
            tiers: [],
        };
    },
    async updateCommissionConfig(config) {
        const validTypes = ['percentage', 'per_student', 'tiered'];
        if (!validTypes.includes(config.type)) {
            throw new Error('Invalid commission type');
        }
        const data = {
            type: config.type,
            percentage: Math.max(0, Math.min(100, config.percentage ?? 30)),
            amountPerStudent: Math.max(0, config.amountPerStudent ?? 0),
            tiers: (config.tiers ?? []).map((t) => ({
                from: Math.max(1, t.from),
                to: t.to != null ? Math.max(t.from, t.to) : null,
                amount: Math.max(0, t.amount),
            })),
        };
        const existingConfig = await database_1.default.platformSetting.findFirst({ where: { key: 'commission_config' } });
        if (existingConfig) {
            await database_1.default.platformSetting.update({
                where: { id: existingConfig.id },
                data: { value: JSON.stringify(data) },
            });
        }
        else {
            await database_1.default.platformSetting.create({
                data: { key: 'commission_config', value: JSON.stringify(data), group: 'payment' },
            });
        }
        return data;
    },
    async previewCommission(config, exampleRevenue, exampleStudents) {
        const pct = config.percentage ?? 30;
        const perStudent = config.amountPerStudent ?? 0;
        const tiers = config.tiers ?? [];
        let platformFee = 0;
        let detail = '';
        if (config.type === 'percentage') {
            platformFee = exampleRevenue * (pct / 100);
            detail = `${pct}% of ${exampleRevenue} = ${Math.round(platformFee * 100) / 100}`;
        }
        else if (config.type === 'per_student') {
            platformFee = exampleStudents * perStudent;
            detail = `${perStudent} × ${exampleStudents} students = ${Math.round(platformFee * 100) / 100}`;
        }
        else if (config.type === 'tiered') {
            const sorted = [...tiers].sort((a, b) => a.from - b.from);
            let remaining = exampleStudents;
            const breakdown = [];
            for (const tier of sorted) {
                if (remaining <= 0)
                    break;
                const tierEnd = tier.to ?? Infinity;
                const tierSize = tierEnd - tier.from + 1;
                const count = Math.min(remaining, tierSize);
                const tierFee = count * tier.amount;
                platformFee += tierFee;
                breakdown.push(`${count} × ${tier.amount}`);
                remaining -= count;
            }
            detail = breakdown.join(' + ') + ` = ${Math.round(platformFee * 100) / 100}`;
        }
        const instructorEarnings = Math.max(0, exampleRevenue - platformFee);
        return {
            platformFee: Math.round(platformFee * 100) / 100,
            instructorEarnings: Math.round(instructorEarnings * 100) / 100,
            detail,
        };
    },
    async listAssignments(query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const type = query.type || 'all'; // 'all' | 'teacher' | 'instructor'
        const [teacherAssignments, courseAssignments] = await Promise.all([
            type === 'instructor' ? [] : database_1.default.assignment.findMany({
                include: {
                    class: { select: { id: true, name: true, nameAr: true } },
                    creator: { select: { id: true, name: true } },
                    _count: { select: { submissions: true } },
                },
            }),
            type === 'teacher' ? [] : database_1.default.courseAssignment.findMany({
                include: {
                    course: { select: { id: true, title: true, titleAr: true } },
                    instructor: { select: { id: true, name: true } },
                    _count: { select: { submissions: true, assignees: true } },
                },
            }),
        ]);
        const teacherItems = teacherAssignments.map((a) => ({
            id: a.id,
            type: 'teacher',
            title: a.title,
            titleAr: null,
            context: a.class?.name,
            contextAr: a.class?.nameAr,
            creator: a.creator?.name,
            dueDate: a.dueDate,
            totalPoints: a.totalPoints,
            status: a.status,
            submissionsCount: a._count?.submissions ?? 0,
            createdAt: a.createdAt,
        }));
        const courseItems = courseAssignments.map((a) => ({
            id: a.id,
            type: 'instructor',
            courseId: a.courseId,
            kind: a.kind ?? 'assignment',
            difficulty: a.difficulty ?? null,
            title: a.title,
            titleAr: a.titleAr,
            description: a.description,
            context: a.course?.title,
            contextAr: a.course?.titleAr,
            creator: a.instructor?.name,
            dueDate: a.dueDate,
            opensAt: a.opensAt,
            closesAt: a.closesAt ?? a.dueDate,
            duration: a.duration,
            passingScore: a.passingScore,
            totalPoints: a.totalPoints,
            rewardPoints: a.rewardPoints,
            status: a.status,
            assignedOnly: a.assignedOnly,
            submissionsCount: a._count?.submissions ?? 0,
            assignedCount: a._count?.assignees ?? 0,
            createdAt: a.createdAt,
        }));
        const combined = [...teacherItems, ...courseItems].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        const total = combined.length;
        const data = combined.slice(skip, skip + limit);
        return { data, total, page, limit };
    },
    async getAssignmentById(id, type) {
        if (type === 'instructor') {
            const assignment = await database_1.default.courseAssignment.findUnique({
                where: { id },
                include: {
                    course: { select: { id: true, title: true, titleAr: true } },
                    instructor: { select: { id: true, name: true, email: true } },
                    submissions: { orderBy: { submittedAt: 'desc' } },
                    questions: { orderBy: { order: 'asc' } },
                },
            });
            if (!assignment)
                return null;
            const studentIds = assignment.submissions.map((s) => s.studentId);
            const students = studentIds.length > 0
                ? await database_1.default.user.findMany({
                    where: { id: { in: studentIds } },
                    select: { id: true, name: true, email: true, avatar: true },
                })
                : [];
            const studentMap = new Map(students.map((s) => [s.id, s]));
            return {
                id: assignment.id,
                type: 'instructor',
                kind: assignment.kind ?? 'assignment',
                title: assignment.title,
                titleAr: assignment.titleAr,
                description: assignment.description,
                course: assignment.course,
                class: null,
                creator: assignment.instructor,
                dueDate: assignment.dueDate,
                closesAt: assignment.closesAt ?? assignment.dueDate,
                totalPoints: assignment.totalPoints,
                status: assignment.status,
                submissions: assignment.submissions.map((s) => ({
                    ...s,
                    student: studentMap.get(s.studentId) ?? null,
                })),
                questions: assignment.questions ?? [],
            };
        }
        const assignment = await database_1.default.assignment.findUnique({
            where: { id },
            include: {
                class: { select: { id: true, name: true, nameAr: true } },
                creator: { select: { id: true, name: true, email: true } },
                submissions: { orderBy: { submittedAt: 'desc' } },
            },
        });
        if (!assignment)
            return null;
        const studentIds = assignment.submissions.map((s) => s.studentId);
        const students = studentIds.length > 0
            ? await database_1.default.user.findMany({
                where: { id: { in: studentIds } },
                select: { id: true, name: true, email: true, avatar: true },
            })
            : [];
        const studentMap = new Map(students.map((s) => [s.id, s]));
        return {
            id: assignment.id,
            type: 'teacher',
            kind: 'assignment',
            title: assignment.title,
            titleAr: null,
            description: assignment.description,
            course: null,
            class: assignment.class,
            creator: assignment.creator,
            dueDate: assignment.dueDate,
            closesAt: assignment.dueDate,
            totalPoints: assignment.totalPoints,
            status: assignment.status,
            submissions: assignment.submissions.map((s) => ({
                ...s,
                student: studentMap.get(s.studentId) ?? null,
            })),
        };
    },
    async listLessonHomeworkSubmissions(query, adminUser) {
        const courseId = typeof query.courseId === 'string' ? query.courseId : undefined;
        const lessonId = typeof query.lessonId === 'string' ? query.lessonId : undefined;
        const where = {};
        if (lessonId)
            where.lessonId = lessonId;
        const isSuper = (0, tenant_context_1.isSuperAdminContext)() || adminUser?.role === 'SUPER_ADMIN';
        const chapterWhere = {
            ...(courseId ? { courseId } : {}),
        };
        if (!isSuper) {
            const effectiveTenant = adminUser?.tenantId ?? (0, tenant_context_1.getTenantId)();
            chapterWhere.course = effectiveTenant ? { tenantId: effectiveTenant } : { tenantId: null };
        }
        where.lesson = { chapter: chapterWhere };
        const data = await (0, lesson_homework_submissions_1.listLessonHomeworkSubmissions)(where);
        return { data, total: data.length };
    },
    async _copyQuestionBankItemsToCourseAssignment(assignmentId, questionBankItemIds) {
        const uniqueIds = [...new Set((questionBankItemIds || []).filter(Boolean))];
        if (uniqueIds.length === 0)
            return 0;
        const items = await database_1.default.questionBankItem.findMany({
            where: { id: { in: uniqueIds } },
        });
        if (items.length === 0)
            return 0;
        const existingCount = await database_1.default.courseAssignmentQuestion.count({ where: { assignmentId } });
        await database_1.default.courseAssignmentQuestion.createMany({
            data: items.map((item, idx) => ({
                assignmentId,
                question: item.question,
                questionAr: item.questionAr,
                questionImageUrl: item.questionImageUrl ?? null,
                type: item.type,
                options: item.options,
                correctAnswer: item.correctAnswer,
                points: item.points,
                category: item.category ?? null,
                difficulty: item.difficulty ?? null,
                answerExplanation: item.answerExplanation ?? null,
                order: existingCount + idx,
            })),
        });
        return items.length;
    },
    async _copyMathApexTestToCourseAssignment(assignmentId, sourceTestId) {
        if (!sourceTestId)
            return 0;
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const test = await database_1.default.mathApexTest.findFirst({
            where: { id: sourceTestId, tenantId: tenant.id },
            include: { questions: { orderBy: { order: 'asc' } } },
        });
        if (!test || !test.questions?.length)
            return 0;
        const existingCount = await database_1.default.courseAssignmentQuestion.count({ where: { assignmentId } });
        await database_1.default.courseAssignmentQuestion.createMany({
            data: test.questions.map((item, idx) => ({
                assignmentId,
                question: item.question,
                questionAr: item.questionAr,
                questionImageUrl: item.questionImageUrl ?? null,
                type: item.type,
                options: item.options,
                correctAnswer: item.correctAnswer,
                points: item.points,
                category: item.category ?? null,
                difficulty: item.difficulty ?? null,
                answerExplanation: item.answerExplanation ?? null,
                order: existingCount + idx,
            })),
        });
        return test.questions.length;
    },
    async createAdminCourseAssignment(input) {
        const course = await database_1.default.course.findFirst({
            where: { id: input.courseId, ...tenantCourseWhere() },
            select: { id: true, instructorId: true },
        });
        if (!course?.instructorId)
            return null;
        const closesAt = input.closesAt ? new Date(input.closesAt) : input.dueDate ? new Date(input.dueDate) : null;
        const assignment = await database_1.default.courseAssignment.create({
            data: {
                title: input.title,
                titleAr: input.titleAr ?? null,
                description: input.description ?? null,
                courseId: course.id,
                instructorId: course.instructorId,
                kind: input.kind ?? 'assignment',
                difficulty: input.difficulty ?? null,
                opensAt: input.opensAt ? new Date(input.opensAt) : null,
                closesAt,
                dueDate: closesAt,
                duration: input.duration ?? null,
                passingScore: input.passingScore ?? null,
                maxAttempts: input.maxAttempts ?? 1,
                totalPoints: input.totalPoints ?? 100,
                rewardPoints: typeof input.rewardPoints === 'number' && input.rewardPoints >= 0
                    ? Math.floor(input.rewardPoints)
                    : 0,
                answerFileUrl: input.answerFileUrl ?? null,
                status: 'active',
                randomizeQuestions: input.randomizeQuestions ?? false,
                randomizeOptions: input.randomizeOptions ?? false,
            },
            include: {
                course: { select: { id: true, title: true, titleAr: true } },
                instructor: { select: { id: true, name: true } },
            },
        });
        if (input.kind === 'exam' && Array.isArray(input.questionBankItemIds) && input.questionBankItemIds.length) {
            await this._copyQuestionBankItemsToCourseAssignment(assignment.id, input.questionBankItemIds);
        }
        else if (input.kind === 'exam' && input.sourceTestId) {
            await this._copyMathApexTestToCourseAssignment(assignment.id, input.sourceTestId);
        }
        return assignment;
    },
    async updateAdminCourseAssignment(id, input) {
        const assignment = await database_1.default.courseAssignment.findFirst({
            where: { id, course: tenantCourseWhere() },
        });
        if (!assignment)
            return null;
        let courseId = assignment.courseId;
        let instructorId = assignment.instructorId;
        if (input.courseId && input.courseId !== assignment.courseId) {
            const course = await database_1.default.course.findFirst({
                where: { id: input.courseId, ...tenantCourseWhere() },
                select: { id: true, instructorId: true },
            });
            if (!course?.instructorId)
                return null;
            courseId = course.id;
            instructorId = course.instructorId;
        }
        let closesAt;
        if (input.closesAt !== undefined) {
            closesAt = input.closesAt ? new Date(input.closesAt) : null;
        }
        else if (input.dueDate !== undefined) {
            closesAt = input.dueDate ? new Date(input.dueDate) : null;
        }
        return database_1.default.courseAssignment.update({
            where: { id },
            data: {
                title: input.title,
                titleAr: input.titleAr,
                description: input.description,
                courseId,
                instructorId,
                kind: input.kind,
                difficulty: input.difficulty,
                opensAt: input.opensAt !== undefined ? (input.opensAt ? new Date(input.opensAt) : null) : undefined,
                closesAt,
                dueDate: closesAt,
                duration: input.duration,
                passingScore: input.passingScore,
                maxAttempts: input.maxAttempts,
                totalPoints: input.totalPoints,
                ...(input.rewardPoints != null && {
                    rewardPoints: Math.max(0, Math.floor(Number(input.rewardPoints) || 0)),
                }),
                answerFileUrl: input.answerFileUrl,
                status: input.status,
                ...(input.randomizeQuestions != null && { randomizeQuestions: input.randomizeQuestions }),
                ...(input.randomizeOptions != null && { randomizeOptions: input.randomizeOptions }),
            },
            include: {
                course: { select: { id: true, title: true, titleAr: true } },
                instructor: { select: { id: true, name: true } },
            },
        });
    },
    async deleteAdminCourseAssignment(id) {
        const assignment = await database_1.default.courseAssignment.findFirst({
            where: { id, course: tenantCourseWhere() },
        });
        if (!assignment)
            return null;
        await database_1.default.courseAssignment.delete({ where: { id } });
        return true;
    },
    async listAdminCourseAssignmentQuestions(assignmentId) {
        const assignment = await database_1.default.courseAssignment.findFirst({
            where: { id: assignmentId, course: tenantCourseWhere() },
            select: { id: true },
        });
        if (!assignment)
            return null;
        return database_1.default.courseAssignmentQuestion.findMany({
            where: { assignmentId },
            orderBy: { order: 'asc' },
        });
    },
    async addAdminCourseAssignmentQuestion(assignmentId, input) {
        const assignment = await database_1.default.courseAssignment.findFirst({
            where: { id: assignmentId, course: tenantCourseWhere() },
            select: { id: true },
        });
        if (!assignment)
            return null;
        const order = await database_1.default.courseAssignmentQuestion.count({ where: { assignmentId } });
        const questionText = input.question?.trim() || '';
        const imageUrl = input.questionImageUrl?.trim() || null;
        if (!questionText && !imageUrl && !input.options)
            return null;
        return database_1.default.courseAssignmentQuestion.create({
            data: {
                assignmentId,
                question: questionText || (imageUrl ? '[صورة]' : 'Question'),
                questionAr: input.questionAr ?? null,
                questionImageUrl: imageUrl,
                type: input.type ?? 'multiple_choice',
                options: input.options,
                correctAnswer: input.correctAnswer ?? null,
                points: input.points ?? 1,
                category: input.category ?? null,
                difficulty: input.difficulty ?? null,
                answerExplanation: input.answerExplanation ?? null,
                order,
            },
        });
    },
    async deleteAdminCourseAssignmentQuestion(assignmentId, questionId) {
        const assignment = await database_1.default.courseAssignment.findFirst({
            where: { id: assignmentId, course: tenantCourseWhere() },
            select: { id: true },
        });
        if (!assignment)
            return null;
        const deleted = await database_1.default.courseAssignmentQuestion.deleteMany({
            where: { id: questionId, assignmentId },
        });
        return deleted.count > 0;
    },
    async listCourseAssignmentAssignees(assignmentId) {
        const assignment = await database_1.default.courseAssignment.findUnique({
            where: { id: assignmentId },
            select: { id: true, assignedOnly: true, courseId: true },
        });
        if (!assignment)
            return null;
        const assignees = await database_1.default.courseAssignmentAssignee.findMany({
            where: { assignmentId },
            orderBy: { createdAt: 'desc' },
            include: {
                student: { select: { id: true, name: true, email: true } },
            },
        });
        return {
            assignmentId: assignment.id,
            assignedOnly: assignment.assignedOnly,
            courseId: assignment.courseId,
            assignees: assignees.map((a) => ({
                id: a.id,
                studentId: a.studentId,
                student: a.student,
                createdAt: a.createdAt,
            })),
        };
    },
    async setCourseAssignmentAssignees(assignmentId, studentIds, assignedOnly, adminId) {
        const assignment = await database_1.default.courseAssignment.findUnique({
            where: { id: assignmentId },
            select: { id: true, courseId: true },
        });
        if (!assignment)
            return null;
        const uniqueIds = [...new Set(studentIds.filter(Boolean))];
        if (assignedOnly && uniqueIds.length === 0) {
            throw new Error('At least one student is required when assigned-only mode is enabled');
        }
        if (uniqueIds.length > 0) {
            const enrollments = await database_1.default.enrollment.findMany({
                where: {
                    courseId: assignment.courseId,
                    userId: { in: uniqueIds },
                    status: 'ACTIVE',
                },
                select: { userId: true },
            });
            const enrolledSet = new Set(enrollments.map((e) => e.userId));
            const invalid = uniqueIds.filter((id) => !enrolledSet.has(id));
            if (invalid.length > 0) {
                throw new Error('Some students are not enrolled in this course');
            }
        }
        await database_1.default.$transaction([
            database_1.default.courseAssignment.update({
                where: { id: assignmentId },
                data: { assignedOnly },
            }),
            database_1.default.courseAssignmentAssignee.deleteMany({
                where: { assignmentId },
            }),
            ...(uniqueIds.length > 0
                ? [
                    database_1.default.courseAssignmentAssignee.createMany({
                        data: uniqueIds.map((studentId) => ({
                            assignmentId,
                            studentId,
                            assignedBy: adminId,
                        })),
                        skipDuplicates: true,
                    }),
                ]
                : []),
        ]);
        return this.listCourseAssignmentAssignees(assignmentId);
    },
    async updateCourseAssignmentRewardPoints(assignmentId, rewardPoints) {
        const assignment = await database_1.default.courseAssignment.findUnique({
            where: { id: assignmentId },
            select: { id: true },
        });
        if (!assignment)
            return null;
        const safePoints = Math.max(0, Math.floor(Number(rewardPoints) || 0));
        return database_1.default.courseAssignment.update({
            where: { id: assignmentId },
            data: { rewardPoints: safePoints },
            select: { id: true, rewardPoints: true },
        });
    },
    // ==================== MATHAPEX HERO ====================
    async getMathapexHeroConfig() {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requireMathapexTenant();
        const raw = await this.getTenantSiteContentRaw();
        return {
            hero_badge: String(raw.hero_badge || ''),
            hero_badge_en: String(raw.hero_badge_en || ''),
            hero_title: String(raw.hero_title || ''),
            hero_title_en: String(raw.hero_title_en || ''),
            hero_subtitle: String(raw.hero_subtitle || ''),
            hero_subtitle_en: String(raw.hero_subtitle_en || ''),
            hero_image: String(raw.hero_image || ''),
            tenantId: tenant.id,
        };
    },
    async updateMathapexHeroConfig(input) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requireMathapexTenant();
        const raw = await this.getTenantSiteContentRaw();
        const safe = input && typeof input === 'object' ? input : {};
        const patch = { hero_show_default_card: 'false' };
        const keys = [
            'hero_badge',
            'hero_badge_en',
            'hero_title',
            'hero_title_en',
            'hero_subtitle',
            'hero_subtitle_en',
            'hero_image',
        ];
        for (const key of keys) {
            if (typeof safe[key] === 'string')
                patch[key] = safe[key];
        }
        await this.mergeTenantSiteContent(tenant.id, raw, patch);
        return this.getMathapexHeroConfig();
    },
    // ==================== MATHAPEX BOOKS ====================
    async listMathApexBooks(query) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requireMathapexTenant();
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const status = typeof query.status === 'string' ? query.status : undefined;
        const search = typeof query.search === 'string' ? query.search.trim() : '';
        const where = { tenantId: tenant.id };
        if (status)
            where.status = status;
        if (search) {
            where.OR = [{ title: { contains: search } }, { titleAr: { contains: search } }];
        }
        const [rows, total] = await Promise.all([
            database_1.default.mathApexBook.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
            }),
            database_1.default.mathApexBook.count({ where }),
        ]);
        return { data: rows, total, page, limit };
    },
    async listPublicMathApexBooks() {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).getCurrentMathapexTenant();
        if (!tenant)
            return [];
        return database_1.default.mathApexBook.findMany({
            where: { tenantId: tenant.id, status: 'active' },
            orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
            select: {
                id: true,
                title: true,
                titleAr: true,
                coverUrl: true,
                pdfUrl: true,
                position: true,
            },
        });
    },
    async createMathApexBook(input) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requireMathapexTenant();
        return database_1.default.mathApexBook.create({
            data: {
                tenantId: tenant.id,
                title: input.title.trim(),
                titleAr: input.titleAr?.trim() || null,
                coverUrl: input.coverUrl?.trim() || null,
                pdfUrl: input.pdfUrl.trim(),
                position: input.position ?? 0,
                status: input.status || 'active',
            },
        });
    },
    async updateMathApexBook(id, input) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requireMathapexTenant();
        const existing = await database_1.default.mathApexBook.findFirst({
            where: { id, tenantId: tenant.id },
        });
        if (!existing)
            return null;
        return database_1.default.mathApexBook.update({
            where: { id },
            data: {
                ...(input.title !== undefined ? { title: input.title.trim() } : {}),
                ...(input.titleAr !== undefined ? { titleAr: input.titleAr?.trim() || null } : {}),
                ...(input.coverUrl !== undefined ? { coverUrl: input.coverUrl?.trim() || null } : {}),
                ...(input.pdfUrl !== undefined ? { pdfUrl: input.pdfUrl.trim() } : {}),
                ...(input.position !== undefined ? { position: input.position } : {}),
                ...(input.status !== undefined ? { status: input.status } : {}),
            },
        });
    },
    async deleteMathApexBook(id) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requireMathapexTenant();
        const existing = await database_1.default.mathApexBook.findFirst({
            where: { id, tenantId: tenant.id },
        });
        if (!existing)
            return null;
        await database_1.default.mathApexBook.delete({ where: { id } });
        return existing;
    },
    // ==================== MATHAPEX TESTS ====================
    _mapPastTrialRow(row) {
        const modules = (row.modules || [])
            .slice()
            .sort((a, b) => (a.moduleSlot ?? 99) - (b.moduleSlot ?? 99))
            .map((m) => ({
            id: m.id,
            title: m.title,
            titleAr: m.titleAr,
            moduleSlot: m.moduleSlot,
            status: m.status,
            questionsCount: m._count?.questions ?? m.questionsCount ?? 0,
            duration: m.duration,
            passingScore: m.passingScore,
            maxAttempts: m.maxAttempts,
            retakeUntilPass: m.retakeUntilPass,
        }));
        const module1 = modules.find((m) => m.moduleSlot === 1) || null;
        const module2 = modules.find((m) => m.moduleSlot === 2) || null;
        return {
            id: row.id,
            title: row.title,
            titleAr: row.titleAr,
            coverUrl: row.coverUrl,
            pdfUrl: row.pdfUrl,
            examMonth: row.examMonth,
            examYear: row.examYear,
            region: row.region ?? null,
            duration: row.duration,
            passingScore: row.passingScore,
            maxAttempts: row.maxAttempts,
            retakeUntilPass: row.retakeUntilPass,
            randomizeQuestions: row.randomizeQuestions,
            randomizeOptions: row.randomizeOptions,
            category: row.category,
            status: row.status,
            position: row.position,
            parentId: row.parentId ?? null,
            moduleSlot: row.moduleSlot ?? null,
            questions: row._count?.questions ?? row.questions ?? 0,
            modules,
            module1,
            module2,
            isPastTrial: !row.parentId,
        };
    },
    async _ensurePastTrialModules(parent, input = {}) {
        const existing = await database_1.default.mathApexTest.findMany({
            where: { parentId: parent.id },
            select: { id: true, moduleSlot: true },
        });
        const bySlot = new Map(existing.map((m) => [m.moduleSlot, m.id]));
        const base = {
            tenantId: parent.tenantId,
            examMonth: parent.examMonth,
            examYear: parent.examYear,
            region: parent.region,
            coverUrl: parent.coverUrl,
            duration: parent.duration,
            passingScore: parent.passingScore,
            maxAttempts: parent.maxAttempts,
            retakeUntilPass: parent.retakeUntilPass,
            randomizeQuestions: parent.randomizeQuestions,
            randomizeOptions: parent.randomizeOptions,
            category: parent.category,
            status: parent.status,
            parentId: parent.id,
            sourceCourseId: parent.sourceCourseId,
        };
        if (input.module1TestId) {
            await database_1.default.mathApexTest.update({
                where: { id: input.module1TestId },
                data: { parentId: parent.id, moduleSlot: 1, region: parent.region },
            });
        }
        else if (!bySlot.has(1)) {
            const createdM1 = await database_1.default.mathApexTest.create({
                data: {
                    ...base,
                    title: (input.module1Title || `${parent.title} — Module 1`).trim(),
                    titleAr: parent.titleAr ? `${parent.titleAr} — الوحدة 1` : null,
                    moduleSlot: 1,
                    position: 0,
                },
            });
            // Legacy parents often stored questions on the parent — move them onto M1.
            await database_1.default.mathApexTestQuestion.updateMany({
                where: { mathApexTestId: parent.id },
                data: { mathApexTestId: createdM1.id },
            });
        }
        if (input.module2TestId) {
            await database_1.default.mathApexTest.update({
                where: { id: input.module2TestId },
                data: { parentId: parent.id, moduleSlot: 2, region: parent.region },
            });
        }
        else if (!bySlot.has(2)) {
            await database_1.default.mathApexTest.create({
                data: {
                    ...base,
                    title: (input.module2Title || `${parent.title} — Module 2`).trim(),
                    titleAr: parent.titleAr ? `${parent.titleAr} — الوحدة 2` : null,
                    moduleSlot: 2,
                    position: 1,
                },
            });
        }
    },
    async _backfillPastTrialModulesForTenant(tenantId) {
        // Never create M1/M2 under course-quiz syncs (sourceLessonId) — those stay standalone homework.
        const parents = await database_1.default.mathApexTest.findMany({
            where: { tenantId, parentId: null, sourceLessonId: null, moduleSlot: null },
            include: { modules: { select: { id: true, moduleSlot: true } } },
        });
        for (const parent of parents) {
            const slots = new Set((parent.modules || []).map((m) => m.moduleSlot));
            if (!slots.has(1) || !slots.has(2)) {
                await this._ensurePastTrialModules(parent);
            }
        }
        // Clean up modules accidentally created under synced homework quizzes.
        const homeworkParents = await database_1.default.mathApexTest.findMany({
            where: { tenantId, parentId: null, sourceLessonId: { not: null } },
            select: { id: true },
        });
        if (homeworkParents.length > 0) {
            await database_1.default.mathApexTest.deleteMany({
                where: { parentId: { in: homeworkParents.map((p) => p.id) } },
            });
        }
    },
    async listMathApexTests(query) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        // One-shot auto-upgrade: create M1/M2 for legacy flat tests.
        await this._backfillPastTrialModulesForTenant(tenant.id);
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const status = typeof query.status === 'string' ? query.status : undefined;
        const search = typeof query.search === 'string' ? query.search.trim() : '';
        const includeModules = query.includeModules !== 'false' && query.includeModules !== false;
        const where = { tenantId: tenant.id, parentId: null, moduleSlot: null, sourceLessonId: null };
        if (status)
            where.status = status;
        if (search) {
            where.OR = [{ title: { contains: search } }, { titleAr: { contains: search } }];
        }
        const [rows, total] = await Promise.all([
            database_1.default.mathApexTest.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ examYear: 'desc' }, { examMonth: 'desc' }, { position: 'asc' }],
                include: {
                    _count: { select: { questions: true } },
                    ...(includeModules
                        ? {
                            modules: {
                                orderBy: { moduleSlot: 'asc' },
                                include: { _count: { select: { questions: true } } },
                            },
                        }
                        : {}),
                },
            }),
            database_1.default.mathApexTest.count({ where }),
        ]);
        const data = rows.map((row) => this._mapPastTrialRow(row));
        return { data, total, page, limit };
    },
    async getMathApexTest(id) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const row = await database_1.default.mathApexTest.findFirst({
            where: { id, tenantId: tenant.id },
            include: {
                questions: { orderBy: { order: 'asc' } },
                _count: { select: { questions: true } },
                modules: {
                    orderBy: { moduleSlot: 'asc' },
                    include: { _count: { select: { questions: true } } },
                },
                parent: { select: { id: true, title: true, titleAr: true } },
            },
        });
        if (!row)
            return null;
        return {
            ...row,
            questionsCount: row._count.questions,
            ...this._mapPastTrialRow(row),
            questions: row.questions,
            parent: row.parent,
        };
    },
    async listPublicMathApexTests() {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).getCurrentPastTestsTenant();
        if (!tenant)
            return [];
        const rows = await database_1.default.mathApexTest.findMany({
            where: { tenantId: tenant.id, status: 'active', parentId: null, moduleSlot: null, sourceLessonId: null },
            orderBy: [{ examYear: 'desc' }, { examMonth: 'desc' }, { position: 'asc' }],
            include: {
                _count: { select: { questions: true } },
                modules: {
                    where: { status: 'active' },
                    orderBy: { moduleSlot: 'asc' },
                    include: { _count: { select: { questions: true } } },
                },
            },
        });
        return rows.map((row) => {
            const mapped = this._mapPastTrialRow(row);
            return {
                id: mapped.id,
                title: mapped.title,
                titleAr: mapped.titleAr,
                coverUrl: mapped.coverUrl,
                pdfUrl: mapped.pdfUrl,
                examMonth: mapped.examMonth,
                examYear: mapped.examYear,
                region: mapped.region,
                duration: mapped.duration,
                position: mapped.position,
                questionsCount:
                    (mapped.module1?.questionsCount || 0) +
                        (mapped.module2?.questionsCount || 0) ||
                    mapped.questions,
                module1: mapped.module1,
                module2: mapped.module2,
                modules: mapped.modules,
            };
        });
    },
    _sanitizeMathApexTestQuestion(q) {
        let safeOptions = null;
        if (q.options) {
            try {
                const arr = JSON.parse(q.options);
                safeOptions = JSON.stringify(Array.isArray(arr)
                    ? arr.map(({ id, text, textAr, textEn }) => ({ id, text, textAr, textEn }))
                    : []);
            }
            catch {
                safeOptions = null;
            }
        }
        return {
            id: q.id,
            question: q.question,
            questionAr: q.questionAr,
            questionImageUrl: q.questionImageUrl ?? null,
            type: q.type,
            options: safeOptions,
            points: q.points,
            order: q.order,
            category: q.category ?? null,
            difficulty: q.difficulty ?? null,
            answerExplanation: q.answerExplanation ?? null,
        };
    },
    _formatMathApexCorrectAnswerLabel(q) {
        const type = String(q?.type || 'multiple_choice').toLowerCase().replace(/mcq/i, 'multiple_choice');
        let options = [];
        try {
            options = q?.options ? JSON.parse(q.options) : [];
        }
        catch {
            options = [];
        }
        if (!Array.isArray(options))
            options = [];
        const { extractAcceptedShortAnswers } = require('../../utils/grade-text-answer');
        if (type === 'short_answer' || type === 'text' || type === 'multiple_short_answer' || type === 'multi_short_answer') {
            const accepted = extractAcceptedShortAnswers(options, q.correctAnswer);
            if (accepted.length)
                return accepted.join(' | ');
            return '—';
        }
        const formatChoice = (idRaw, textRaw) => {
            const id = String(idRaw || '').trim();
            const text = String(textRaw || '').trim();
            const idUpper = id.toUpperCase();
            // Letter-only bank options store text as "a"/"b"/"c" — show just "C"
            if (id && (!text || text.toLowerCase() === id.toLowerCase()))
                return idUpper || text;
            if (text && id)
                return `${idUpper}. ${text}`;
            return text || idUpper || '—';
        };
        const marked = options.find((o) => o && o.isCorrect === true);
        if (marked) {
            return formatChoice(marked.id, marked.textEn || marked.text || marked.textAr);
        }
        const ca = String(q.correctAnswer || '').trim();
        if (ca) {
            // Match option by id case-insensitively (stored as "c" / "C")
            const byId = options.find((o) => String(o?.id || '').trim().toLowerCase() === ca.toLowerCase());
            if (byId) {
                return formatChoice(byId.id || ca, byId.textEn || byId.text || byId.textAr);
            }
            return ca.toUpperCase();
        }
        return '—';
    },
    async getPublicMathApexTest(id) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).getCurrentPastTestsTenant();
        if (!tenant)
            return null;
        const test = await database_1.default.mathApexTest.findFirst({
            where: { id, tenantId: tenant.id, status: 'active' },
            include: { questions: { orderBy: { order: 'asc' } } },
        });
        if (!test || test.questions.length === 0)
            return null;
        return {
            id: test.id,
            title: test.title,
            titleAr: test.titleAr,
            examMonth: test.examMonth,
            examYear: test.examYear,
            region: test.region ?? null,
            parentId: test.parentId ?? null,
            moduleSlot: test.moduleSlot ?? null,
            duration: test.duration ?? 60,
            passingScore: test.passingScore ?? 70,
            maxAttempts: test.maxAttempts ?? 1,
            retakeUntilPass: Boolean(test.retakeUntilPass),
            randomizeQuestions: Boolean(test.randomizeQuestions),
            randomizeOptions: Boolean(test.randomizeOptions),
            questions: test.questions.map((q) => this._sanitizeMathApexTestQuestion(q)),
        };
    },
    async submitPublicMathApexTest(id, answers, studentId) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).getCurrentPastTestsTenant();
        if (!tenant)
            return null;
        const test = await database_1.default.mathApexTest.findFirst({
            where: { id, tenantId: tenant.id, status: 'active' },
            include: {
                questions: true,
            },
        });
        if (!test || test.questions.length === 0)
            return null;
        let instructorId = null;
        if (test.sourceCourseId) {
            const course = await database_1.default.course.findUnique({
                where: { id: test.sourceCourseId },
                select: { instructorId: true },
            });
            instructorId = course?.instructorId || null;
        }
        const answerMap = new Map(answers.map((a) => [a.questionId, a.answer]));
        let totalScore = 0;
        let maxScore = 0;
        let correctCount = 0;
        let wrongCount = 0;
        let unansweredCount = 0;
        const graded = {};
        for (const q of test.questions) {
            maxScore += q.points;
            const userAnswer = answerMap.get(q.id);
            if (!userAnswer) {
                unansweredCount += 1;
                graded[q.id] = {
                    answer: null,
                    correct: false,
                    correctAnswerLabel: this._formatMathApexCorrectAnswerLabel(q),
                };
                continue;
            }
            const { isQuestionAnswerCorrect } = require('../../utils/grade-text-answer');
            const correct = isQuestionAnswerCorrect(q, userAnswer);
            if (correct) {
                totalScore += q.points;
                correctCount += 1;
            }
            else {
                wrongCount += 1;
            }
            graded[q.id] = {
                answer: userAnswer,
                correct,
                correctAnswerLabel: this._formatMathApexCorrectAnswerLabel(q),
            };
        }
        const score = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
        const passingScore = test.passingScore ?? 70;
        const passed = score >= passingScore;

        if (studentId) {
            try {
                const existingCount = await database_1.default.assessmentAttempt.count({
                    where: {
                        studentId,
                        assessmentType: 'EXAM',
                        assessmentId: id,
                    },
                });
                const { recordAssessmentAttemptAndPoints } = await Promise.resolve().then(() => __importStar(require('../../lib/assessment-points.service')));
                await recordAssessmentAttemptAndPoints({
                    tenantId: tenant.id,
                    studentId,
                    assessmentType: 'EXAM',
                    assessmentId: id,
                    courseId: test.sourceCourseId || undefined,
                    title: test.title,
                    attemptNumber: existingCount + 1,
                    scorePercent: score,
                    earnedScore: totalScore,
                    totalScore: maxScore,
                    correctCount,
                    wrongCount,
                    unansweredCount,
                    answers: { answers: Object.fromEntries(answerMap), graded },
                });
            }
            catch (err) {
                console.error('[submitPublicMathApexTest] record attempt failed', err);
            }
            try {
                const notification = await Promise.resolve().then(() => __importStar(require('../../services/notification.service')));
                const studentName = await notification.resolveStudentDisplayName(studentId);
                await notification.notifyAdminsAndInstructorOnSubmission({
                    tenantId: tenant.id,
                    instructorId,
                    studentId,
                    studentName,
                    title: test.titleAr || test.title,
                    score,
                    kind: 'mathapex_test',
                    adminLink: '/admin/student-results',
                    instructorLink: '/instructor-dashboard/student-results',
                    teacherLink: '/teacher-dashboard/student-results',
                });
            }
            catch (err) {
                console.error('[submitPublicMathApexTest] notify staff failed', err);
            }

            // Aggregate Module 1 + Module 2 into the Past Trial parent result
            if (test.parentId) {
                try {
                    await this._syncPastTrialCombinedResult({
                        tenantId: tenant.id,
                        studentId,
                        parentId: test.parentId,
                        courseId: test.sourceCourseId || undefined,
                    });
                }
                catch (err) {
                    console.error('[submitPublicMathApexTest] combined result sync failed', err);
                }
            }
        }

        return {
            score,
            totalScore,
            maxScore,
            correctCount,
            wrongCount,
            unansweredCount,
            totalQuestions: test.questions.length,
            passed,
            parentId: test.parentId ?? null,
            moduleSlot: test.moduleSlot ?? null,
            graded: Object.fromEntries(
                Object.entries(graded).map(([questionId, entry]) => [
                    questionId,
                    {
                        correct: Boolean(entry?.correct),
                        correctAnswerLabel: entry?.correctAnswerLabel || null,
                    },
                ]),
            ),
        };
    },
    async _syncPastTrialCombinedResult({ tenantId, studentId, parentId, courseId }) {
        const parent = await database_1.default.mathApexTest.findFirst({
            where: { id: parentId, tenantId },
            include: {
                modules: {
                    where: { status: 'active' },
                    select: { id: true, moduleSlot: true, title: true },
                },
            },
        });
        if (!parent || !parent.modules?.length)
            return null;
        const moduleIds = parent.modules.map((m) => m.id);
        const attempts = await database_1.default.assessmentAttempt.findMany({
            where: {
                studentId,
                assessmentType: 'EXAM',
                assessmentId: { in: moduleIds },
            },
            select: {
                assessmentId: true,
                scorePercent: true,
                earnedScore: true,
                totalScore: true,
                attemptNumber: true,
                isBest: true,
            },
        });
        // Best attempt per module
        const bestByModule = new Map();
        for (const a of attempts) {
            const prev = bestByModule.get(a.assessmentId);
            if (!prev || a.scorePercent > prev.scorePercent || (a.isBest && !prev.isBest)) {
                bestByModule.set(a.assessmentId, a);
            }
        }
        if (bestByModule.size === 0)
            return null;

        let earned = 0;
        let max = 0;
        let percentSum = 0;
        let completed = 0;
        for (const mid of moduleIds) {
            const best = bestByModule.get(mid);
            if (!best)
                continue;
            completed += 1;
            percentSum += Number(best.scorePercent) || 0;
            earned += Number(best.earnedScore) || 0;
            max += Number(best.totalScore) || 0;
        }
        if (completed === 0)
            return null;

        const scorePercent =
            max > 0
                ? (earned / max) * 100
                : percentSum / completed;
        const existingCount = await database_1.default.assessmentAttempt.count({
            where: {
                studentId,
                assessmentType: 'EXAM',
                assessmentId: parentId,
            },
        });
        const { recordAssessmentAttemptAndPoints } = await Promise.resolve().then(() => __importStar(require('../../lib/assessment-points.service')));
        await recordAssessmentAttemptAndPoints({
            tenantId,
            studentId,
            assessmentType: 'EXAM',
            assessmentId: parentId,
            courseId,
            title: parent.title,
            attemptNumber: existingCount + 1,
            scorePercent,
            earnedScore: earned,
            totalScore: max > 0 ? max : completed * 100,
            correctCount: null,
            wrongCount: null,
            unansweredCount: null,
            answers: {
                combinedFromModules: true,
                modulesCompleted: completed,
                modulesTotal: moduleIds.length,
                moduleScores: Object.fromEntries(
                    [...bestByModule.entries()].map(([mid, a]) => [mid, a.scorePercent]),
                ),
            },
        });
        return { scorePercent, completed, modulesTotal: moduleIds.length };
    },
    async _copyQuestionBankItemsToMathApexTest(testId, questionBankItemIds) {
        const uniqueIds = [...new Set(questionBankItemIds.filter(Boolean))];
        if (uniqueIds.length === 0)
            return 0;
        const items = await database_1.default.questionBankItem.findMany({
            where: { id: { in: uniqueIds } },
        });
        if (items.length === 0)
            return 0;
        const byId = new Map(items.map((item) => [item.id, item]));
        const ordered = uniqueIds
            .map((id) => byId.get(id))
            .filter(Boolean)
            .sort((a, b) => {
            const ac = a.category || '';
            const bc = b.category || '';
            if (ac !== bc)
                return ac.localeCompare(bc);
            const ao = typeof a.order === 'number' ? a.order : 0;
            const bo = typeof b.order === 'number' ? b.order : 0;
            if (ao !== bo)
                return ao - bo;
            return String(a.id).localeCompare(String(b.id));
        });
        const maxOrder = await database_1.default.mathApexTestQuestion
            .findFirst({ where: { mathApexTestId: testId }, orderBy: { order: 'desc' }, select: { order: true } })
            .then((r) => (r?.order ?? -1) + 1);
        await database_1.default.mathApexTestQuestion.createMany({
            data: ordered.map((item, idx) => ({
                mathApexTestId: testId,
                question: item.question,
                questionAr: item.questionAr,
                questionImageUrl: item.questionImageUrl,
                type: item.type,
                options: item.options,
                correctAnswer: item.correctAnswer,
                points: item.points,
                category: item.category,
                difficulty: item.difficulty,
                answerExplanation: item.answerExplanation,
                order: maxOrder + idx,
            })),
        });
        return ordered.length;
    },
    async createMathApexTest(input) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const examMonth = Math.min(12, Math.max(1, Math.floor(input.examMonth)));
        const examYear = Math.floor(input.examYear);
        const createModules = input.createModules !== false;
        const test = await database_1.default.mathApexTest.create({
            data: {
                tenantId: tenant.id,
                title: input.title.trim(),
                titleAr: input.titleAr?.trim() || null,
                coverUrl: input.coverUrl?.trim() || null,
                pdfUrl: input.pdfUrl?.trim() || null,
                examMonth,
                examYear,
                region: input.region?.trim() || null,
                duration: input.duration != null ? Math.min(600, Math.max(1, Math.floor(input.duration))) : 60,
                passingScore: input.passingScore != null
                    ? Math.min(100, Math.max(0, Number(input.passingScore)))
                    : 70,
                maxAttempts: input.maxAttempts != null
                    ? Math.max(0, Math.floor(Number(input.maxAttempts)))
                    : 1,
                retakeUntilPass: Boolean(input.retakeUntilPass),
                randomizeQuestions: input.randomizeQuestions ?? false,
                randomizeOptions: input.randomizeOptions ?? false,
                category: input.category?.trim() || null,
                position: input.position ?? 0,
                status: input.status || 'active',
            },
        });
        if (createModules || input.module1TestId || input.module2TestId) {
            await this._ensurePastTrialModules(test, {
                module1Title: input.module1Title,
                module2Title: input.module2Title,
                module1TestId: input.module1TestId,
                module2TestId: input.module2TestId,
            });
        }
        // Questions go to Module 1 by default when this is a Past Trial parent.
        let questionTargetId = test.id;
        if (createModules || input.module1TestId) {
            const m1 = await database_1.default.mathApexTest.findFirst({
                where: { parentId: test.id, moduleSlot: 1 },
                select: { id: true },
            });
            if (m1)
                questionTargetId = m1.id;
        }
        if (input.questionBankItemIds?.length) {
            await this._copyQuestionBankItemsToMathApexTest(questionTargetId, input.questionBankItemIds);
        }
        if (input.manualQuestions?.length) {
            for (const q of input.manualQuestions) {
                await this.addMathApexTestQuestion(questionTargetId, q);
            }
        }
        return this.getMathApexTest(test.id);
    },
    async updateMathApexTest(id, input) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const existing = await database_1.default.mathApexTest.findFirst({
            where: { id, tenantId: tenant.id },
        });
        if (!existing)
            return null;
        const updated = await database_1.default.mathApexTest.update({
            where: { id },
            data: {
                ...(input.title !== undefined ? { title: input.title.trim() } : {}),
                ...(input.titleAr !== undefined ? { titleAr: input.titleAr?.trim() || null } : {}),
                ...(input.coverUrl !== undefined ? { coverUrl: input.coverUrl?.trim() || null } : {}),
                ...(input.pdfUrl !== undefined ? { pdfUrl: input.pdfUrl?.trim() || null } : {}),
                ...(input.examMonth !== undefined
                    ? { examMonth: Math.min(12, Math.max(1, Math.floor(input.examMonth))) }
                    : {}),
                ...(input.examYear !== undefined ? { examYear: Math.floor(input.examYear) } : {}),
                ...(input.region !== undefined ? { region: input.region?.trim() || null } : {}),
                ...(input.duration !== undefined
                    ? { duration: Math.min(600, Math.max(1, Math.floor(input.duration))) }
                    : {}),
                ...(input.passingScore !== undefined
                    ? { passingScore: Math.min(100, Math.max(0, Number(input.passingScore))) }
                    : {}),
                ...(input.maxAttempts !== undefined
                    ? { maxAttempts: Math.max(0, Math.floor(Number(input.maxAttempts))) }
                    : {}),
                ...(input.retakeUntilPass !== undefined
                    ? { retakeUntilPass: Boolean(input.retakeUntilPass) }
                    : {}),
                ...(input.randomizeQuestions != null && { randomizeQuestions: input.randomizeQuestions }),
                ...(input.randomizeOptions != null && { randomizeOptions: input.randomizeOptions }),
                ...(input.position !== undefined ? { position: input.position } : {}),
                ...(input.status !== undefined ? { status: input.status } : {}),
                ...(input.category !== undefined ? { category: input.category?.trim() || null } : {}),
            },
        });
        if (!updated.parentId && input.createModules !== false) {
            await this._ensurePastTrialModules(updated, {
                module1Title: input.module1Title,
                module2Title: input.module2Title,
                module1TestId: input.module1TestId,
                module2TestId: input.module2TestId,
            });
        }
        // Keep child modules aligned with parent month/year/region/status when parent updates
        if (!updated.parentId) {
            await database_1.default.mathApexTest.updateMany({
                where: { parentId: updated.id },
                data: {
                    examMonth: updated.examMonth,
                    examYear: updated.examYear,
                    region: updated.region,
                    ...(input.status !== undefined ? { status: updated.status } : {}),
                },
            });
        }
        return this.getMathApexTest(id);
    },
    async deleteMathApexTest(id) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const existing = await database_1.default.mathApexTest.findFirst({
            where: { id, tenantId: tenant.id },
        });
        if (!existing)
            return null;
        await database_1.default.mathApexTest.delete({ where: { id } });
        return existing;
    },
    async addMathApexTestQuestion(testId, data) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const test = await database_1.default.mathApexTest.findFirst({ where: { id: testId, tenantId: tenant.id } });
        if (!test)
            return null;
        const questionText = data.question?.trim() || '';
        const imageUrl = data.questionImageUrl?.trim() || null;
        if (!questionText && !imageUrl)
            return null;
        const maxOrder = await database_1.default.mathApexTestQuestion
            .findFirst({ where: { mathApexTestId: testId }, orderBy: { order: 'desc' }, select: { order: true } })
            .then((r) => (r?.order ?? -1) + 1);
        return database_1.default.mathApexTestQuestion.create({
            data: {
                mathApexTestId: testId,
                question: questionText || (imageUrl ? '[image]' : ''),
                questionAr: data.questionAr?.trim() || null,
                questionImageUrl: imageUrl,
                type: data.type ?? 'multiple_choice',
                options: data.options,
                correctAnswer: data.correctAnswer ?? null,
                points: data.points ?? 1,
                category: data.category?.trim() || null,
                difficulty: data.difficulty?.trim() || null,
                answerExplanation: data.answerExplanation?.trim() || null,
                order: data.order ?? maxOrder,
            },
        });
    },
    async updateMathApexTestQuestion(testId, questionId, data) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const test = await database_1.default.mathApexTest.findFirst({ where: { id: testId, tenantId: tenant.id } });
        if (!test)
            return null;
        const existing = await database_1.default.mathApexTestQuestion.findFirst({
            where: { id: questionId, mathApexTestId: testId },
        });
        if (!existing)
            return null;
        const questionText = data.question != null ? String(data.question).trim() : existing.question;
        const imageUrl = data.questionImageUrl !== undefined
            ? (data.questionImageUrl?.trim() || null)
            : existing.questionImageUrl;
        if (!questionText && !imageUrl)
            return null;
        return database_1.default.mathApexTestQuestion.update({
            where: { id: questionId },
            data: {
                question: questionText || (imageUrl ? '[image]' : existing.question),
                ...(data.questionAr !== undefined && { questionAr: data.questionAr?.trim() || null }),
                ...(data.questionImageUrl !== undefined && { questionImageUrl: imageUrl }),
                ...(data.type != null && { type: data.type }),
                ...(data.options != null && { options: data.options }),
                ...(data.correctAnswer !== undefined && { correctAnswer: data.correctAnswer ?? null }),
                ...(data.points != null && { points: data.points }),
                ...(data.category !== undefined && { category: data.category?.trim() || null }),
                ...(data.difficulty !== undefined && { difficulty: data.difficulty?.trim() || null }),
                ...(data.answerExplanation !== undefined && {
                    answerExplanation: data.answerExplanation?.trim() || null,
                }),
                ...(data.order != null && { order: data.order }),
            },
        });
    },
    async importMathApexTestQuestionsFromBank(testId, questionBankItemIds) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const test = await database_1.default.mathApexTest.findFirst({ where: { id: testId, tenantId: tenant.id } });
        if (!test)
            return null;
        await this._copyQuestionBankItemsToMathApexTest(testId, questionBankItemIds);
        return this.getMathApexTest(testId);
    },
    async deleteMathApexTestQuestion(testId, questionId) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const test = await database_1.default.mathApexTest.findFirst({ where: { id: testId, tenantId: tenant.id } });
        if (!test)
            return null;
        await database_1.default.mathApexTestQuestion.delete({ where: { id: questionId, mathApexTestId: testId } });
        return { deleted: true };
    },
    async reorderMathApexTestQuestions(testId, questionIds) {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const test = await database_1.default.mathApexTest.findFirst({ where: { id: testId, tenantId: tenant.id } });
        if (!test)
            return null;
        const uniqueIds = [...new Set(questionIds.filter(Boolean))];
        if (uniqueIds.length === 0)
            throw new Error('No question ids provided');
        const existing = await database_1.default.mathApexTestQuestion.findMany({
            where: { mathApexTestId: testId },
            select: { id: true },
        });
        if (existing.length !== uniqueIds.length) {
            throw new Error('Reorder list must include every question in the test');
        }
        const existingSet = new Set(existing.map((q) => q.id));
        for (const id of uniqueIds) {
            if (!existingSet.has(id)) {
                throw new Error('One or more questions do not belong to this test');
            }
        }
        await database_1.default.$transaction(uniqueIds.map((id, index) => database_1.default.mathApexTestQuestion.update({
            where: { id },
            data: { order: index },
        })));
        return this.getMathApexTest(testId);
    },
    async seedMathApexDemoTests() {
        const tenant = await (await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')))).requirePastTestsTenant();
        const bankItems = await database_1.default.questionBankItem.findMany({ take: 8, orderBy: { createdAt: 'desc' } });
        let bank = bankItems;
        if (bank.length < 4) {
            const samples = [
                {
                    question: 'What is the derivative of x²?',
                    questionAr: 'ما مشتقة x²؟',
                    options: JSON.stringify([
                        { id: 'a', text: '2x', textAr: '2x', isCorrect: true },
                        { id: 'b', text: 'x', textAr: 'x', isCorrect: false },
                    ]),
                    correctAnswer: 'a',
                },
                {
                    question: 'Speed of light in vacuum (approx.)?',
                    questionAr: 'سرعة الضوء في الفراغ (تقريباً)؟',
                    options: JSON.stringify([
                        { id: 'a', text: '3×10⁸ m/s', textAr: '3×10⁸ m/s', isCorrect: true },
                        { id: 'b', text: '3×10⁶ m/s', textAr: '3×10⁶ m/s', isCorrect: false },
                    ]),
                    correctAnswer: 'a',
                },
                {
                    question: 'Solve: 2x + 6 = 14',
                    questionAr: 'حل: 2x + 6 = 14',
                    options: JSON.stringify([
                        { id: 'a', text: 'x = 4', textAr: 'x = 4', isCorrect: true },
                        { id: 'b', text: 'x = 10', textAr: 'x = 10', isCorrect: false },
                    ]),
                    correctAnswer: 'a',
                },
                {
                    question: 'Unit of force?',
                    questionAr: 'وحدة القوة؟',
                    options: JSON.stringify([
                        { id: 'a', text: 'Newton', textAr: 'نيوتن', isCorrect: true },
                        { id: 'b', text: 'Joule', textAr: 'جول', isCorrect: false },
                    ]),
                    correctAnswer: 'a',
                },
            ];
            for (const s of samples) {
                const created = await database_1.default.questionBankItem.create({
                    data: { ...s, type: 'multiple_choice', points: 1 },
                });
                bank.push(created);
            }
        }
        const bankIds = bank.map((b) => b.id);
        const demoTests = [
            { title: 'Math Test — March 2023', titleAr: 'اختبار رياضيات — مارس 2023', examMonth: 3, examYear: 2023 },
            { title: 'Physics Test — June 2023', titleAr: 'اختبار فيزياء — يونيو 2023', examMonth: 6, examYear: 2023 },
            { title: 'Math Test — November 2023', titleAr: 'اختبار رياضيات — نوفمبر 2023', examMonth: 11, examYear: 2023 },
            { title: 'Combined Test — March 2024', titleAr: 'اختبار شامل — مارس 2024', examMonth: 3, examYear: 2024 },
            { title: 'Physics Test — August 2024', titleAr: 'اختبار فيزياء — أغسطس 2024', examMonth: 8, examYear: 2024 },
            { title: 'Math Test — December 2024', titleAr: 'اختبار رياضيات — ديسمبر 2024', examMonth: 12, examYear: 2024 },
            { title: 'Math Test — March 2025', titleAr: 'اختبار رياضيات — مارس 2025', examMonth: 3, examYear: 2025 },
            { title: 'Physics Test — June 2025', titleAr: 'اختبار فيزياء — يونيو 2025', examMonth: 6, examYear: 2025 },
            { title: 'Combined Test — September 2025', titleAr: 'اختبار شامل — سبتمبر 2025', examMonth: 9, examYear: 2025 },
            { title: 'Final Review — December 2025', titleAr: 'مراجعة نهائية — ديسمبر 2025', examMonth: 12, examYear: 2025 },
        ];
        const existingCount = await database_1.default.mathApexTest.count({ where: { tenantId: tenant.id } });
        if (existingCount >= demoTests.length) {
            return { seeded: 0, message: 'Demo tests already exist', total: existingCount };
        }
        let seeded = 0;
        for (let i = 0; i < demoTests.length; i++) {
            const d = demoTests[i];
            const dup = await database_1.default.mathApexTest.findFirst({
                where: { tenantId: tenant.id, title: d.title, examMonth: d.examMonth, examYear: d.examYear },
            });
            if (dup)
                continue;
            const pickIds = bankIds.slice(0, 2 + (i % 3));
            await this.createMathApexTest({
                ...d,
                duration: 30 + (i % 3) * 15,
                status: 'active',
                position: i,
                questionBankItemIds: pickIds,
            });
            seeded += 1;
        }
        return { seeded, total: await database_1.default.mathApexTest.count({ where: { tenantId: tenant.id } }) };
    },
};
