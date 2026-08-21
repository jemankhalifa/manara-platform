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
exports.coursesService = void 0;
const database_1 = __importDefault(require("../../config/database"));
const database_2 = require("../../config/database");
const lesson_duration_1 = require("../../utils/lesson-duration");
const helpers_1 = require("../../utils/helpers");
const category_bundle_enrollments_1 = require("../categories/category-bundle-enrollments");
const subscription_access_service_1 = require("../subscriptions/subscription-access.service");
const tenant_context_1 = require("../../config/tenant-context");
const course_instructor_profile_feature_1 = require("../../lib/course-instructor-profile-feature");
const course_field_controls_1 = require("../../lib/course-field-controls");
const course_field_payload_1 = require("../../lib/course-field-payload");
const course_thumbnail_1 = require("../../lib/course-thumbnail");
function parseJson(val, fallback) {
    if (!val)
        return fallback;
    try {
        return JSON.parse(val);
    }
    catch {
        return fallback;
    }
}
const ENROLLED_COURSE_STATUSES = new Set(['ACTIVE', 'COMPLETED', 'active', 'completed']);
function isPrivilegedCourseViewer(userRole) {
    return userRole === 'ADMIN' ||
        userRole === 'SUPER_ADMIN' ||
        userRole === 'INSTRUCTOR' ||
        userRole === 'TEACHER';
}
async function resolveCourseByIdOrSlug(courseIdOrSlug, userId, userRole, queryOptions = {}) {
    const tenantId = (0, tenant_context_1.getTenantId)();
    const tenantScope = tenantId ? { tenantId } : { tenantId: null };
    let course = await database_1.default.course.findFirst({
        where: {
            OR: [{ id: courseIdOrSlug }, { slug: courseIdOrSlug }],
            ...tenantScope,
        },
        ...queryOptions,
    });
    if (course)
        return course;
    if (!userId)
        return null;
    if (isPrivilegedCourseViewer(userRole)) {
        const crossTenant = await database_1.default.course.findFirst({
            where: {
                OR: [{ id: courseIdOrSlug }, { slug: courseIdOrSlug }],
                ...database_2.BYPASS_TENANT,
            },
            select: { id: true },
        });
        if (!crossTenant)
            return null;
        return database_1.default.course.findUnique({
            where: { id: crossTenant.id },
            ...queryOptions,
        });
    }
    const enrollments = await database_1.default.enrollment.findMany({
        where: {
            userId,
            status: { in: Array.from(ENROLLED_COURSE_STATUSES) },
        },
        select: { courseId: true },
    });
    for (const enrollment of enrollments) {
        const enrolledCourse = await database_1.default.course.findUnique({
            where: { id: enrollment.courseId },
            select: { id: true, slug: true, instructorId: true },
        });
        if (!enrolledCourse)
            continue;
        const matches = enrolledCourse.id === courseIdOrSlug ||
            enrolledCourse.slug === courseIdOrSlug;
        if (!matches)
            continue;
        return database_1.default.course.findUnique({
            where: { id: enrolledCourse.id },
            ...queryOptions,
        });
    }
    const owned = await database_1.default.course.findFirst({
        where: {
            OR: [{ id: courseIdOrSlug }, { slug: courseIdOrSlug }],
            instructorId: userId,
            ...database_2.BYPASS_TENANT,
        },
        ...queryOptions,
    });
    return owned ?? null;
}
const coursePublicListSelect = {
    id: true,
    title: true,
    titleAr: true,
    slug: true,
    description: true,
    descriptionAr: true,
    previewVideo: true,
    brochureUrl: true,
    price: true,
    currency: true,
    discountPrice: true,
    category: true,
    level: true,
    language: true,
    duration: true,
    status: true,
    featured: true,
    instructorId: true,
    totalStudents: true,
    averageRating: true,
    totalReviews: true,
    tenantId: true,
    createdAt: true,
    updatedAt: true,
    instructor: {
        select: {
            id: true,
            name: true,
            avatar: true,
            instructorProfile: {
                select: { averageRating: true, totalStudents: true },
            },
        },
    },
    _count: {
        select: { chapters: true },
    },
};
async function withPublicListingThumbnails(courses) {
    return (0, course_thumbnail_1.attachListingThumbnails)(courses);
}
/** Aggregates for public course sidebar ("This Course Includes"); uses DB so counts work before purchase. */
function computeCourseIncludesStats(lessons) {
    let videoSeconds = 0;
    let totalContentSeconds = 0;
    let articlesCount = 0;
    let downloadableResourcesCount = 0;
    for (const l of lessons) {
        const type = (l.type || 'VIDEO').toUpperCase();
        const durSec = (0, lesson_duration_1.lessonDurationMinutesToSeconds)(Number(l.duration ?? 0));
        totalContentSeconds += durSec;
        if (type === 'VIDEO') {
            videoSeconds += durSec;
        }
        if (type === 'TEXT' || type === 'PDF') {
            articlesCount += 1;
        }
        const att = l._count?.attachments ?? 0;
        const hasPdf = !!(l.pdfUrl && String(l.pdfUrl).trim());
        downloadableResourcesCount += att + (hasPdf ? 1 : 0);
    }
    const videoHoursFromLessons = videoSeconds > 0 ? videoSeconds / 3600 : 0;
    const contentHoursFromLessons = totalContentSeconds > 0 ? totalContentSeconds / 3600 : 0;
    return {
        totalContentSeconds,
        videoHoursFromLessons,
        contentHoursFromLessons,
        articlesCount,
        downloadableResourcesCount,
    };
}
exports.coursesService = {
    async list(params, query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const { search, category, status, sort } = params;
        const tenantId = (0, tenant_context_1.getTenantId)();
        const where = {};
        if (tenantId)
            where.tenantId = tenantId;
        else
            where.tenantId = null;
        if (search) {
            where.title = { contains: search };
        }
        if (category) {
            where.category = category;
        }
        // Public listing: only show PUBLISHED courses unless status is explicitly requested.
        // Historically some rows were saved with lowercase statuses; include both cases.
        const effectiveStatus = (status ?? 'PUBLISHED').toUpperCase();
        where.OR = [
            { status: effectiveStatus },
            { status: effectiveStatus.toLowerCase() },
        ];
        const orderBy = {};
        switch (sort) {
            case 'popular':
                orderBy.totalStudents = 'desc';
                break;
            case 'newest':
                orderBy.createdAt = 'desc';
                break;
            case 'priceAsc':
                orderBy.price = 'asc';
                break;
            case 'priceDesc':
                orderBy.price = 'desc';
                break;
            case 'rating':
                orderBy.averageRating = 'desc';
                break;
            default:
                orderBy.createdAt = 'desc';
        }
        const [courses, total] = await Promise.all([
            database_1.default.course.findMany({
                where,
                orderBy,
                skip,
                take: limit,
                select: coursePublicListSelect,
            }),
            database_1.default.course.count({ where }),
        ]);
        const coursesWithCounts = courses.map((c) => ({
            ...c,
            chaptersCount: c._count.chapters,
            lessonsCount: 0,
        }));
        const lessonCounts = await database_1.default.chapter.findMany({
            where: { courseId: { in: courses.map((c) => c.id) } },
            select: {
                courseId: true,
                _count: { select: { lessons: true } },
            },
        });
        const lessonCountMap = lessonCounts.reduce((acc, ch) => {
            acc[ch.courseId] = (acc[ch.courseId] || 0) + ch._count.lessons;
            return acc;
        }, {});
        const result = coursesWithCounts.map((c) => {
            const { _count, ...rest } = c;
            return {
                ...rest,
                chaptersCount: c.chaptersCount,
                lessonsCount: lessonCountMap[c.id] || 0,
            };
        });
        return { data: await withPublicListingThumbnails(result), total, page, limit };
    },
    async listInstructors(params) {
        const { role, limit = 50 } = params;
        const where = {
            role: role === 'INSTRUCTOR' ? 'INSTRUCTOR' : role === 'TEACHER' ? 'TEACHER' : { in: ['INSTRUCTOR', 'TEACHER'] },
            status: 'ACTIVE',
        };
        const instructors = await database_1.default.user.findMany({
            where,
            take: Math.min(limit, 100),
            orderBy: { createdAt: 'desc' },
            include: {
                instructorProfile: { select: { specialty: true, totalStudents: true, totalCourses: true, averageRating: true } },
                teacherProfile: { select: { subject: true, specialty: true } },
                _count: { select: { courses: true } },
            },
        });
        return instructors.map((u) => {
            const inst = u.instructorProfile;
            const teacher = u.teacherProfile;
            const specialty = inst?.specialty ?? teacher?.subject ?? teacher?.specialty ?? (u.role === 'TEACHER' ? 'مدرس' : 'مدرب');
            return {
                id: u.id,
                nameAr: u.name,
                nameEn: u.name,
                titleAr: specialty,
                titleEn: specialty,
                avatar: u.avatar || '/user-avatar.png',
                role: u.role,
                courses: inst?.totalCourses ?? u._count.courses ?? 0,
                students: inst?.totalStudents ?? 0,
                rating: inst?.averageRating ?? 4.5,
                bio: u.bio?.trim() || undefined,
            };
        });
    },
    async getFeaturedInstructors(limit = 6) {
        const instructors = await database_1.default.user.findMany({
            where: {
                role: { in: ['INSTRUCTOR', 'TEACHER'] },
                status: 'ACTIVE',
                OR: [
                    { role: 'INSTRUCTOR', instructorProfile: { verified: true }, courses: { some: { status: 'PUBLISHED' } } },
                    { role: 'TEACHER' },
                ],
            },
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                instructorProfile: {
                    select: {
                        specialty: true,
                        totalStudents: true,
                        totalCourses: true,
                        averageRating: true,
                    },
                },
                teacherProfile: {
                    select: {
                        subject: true,
                        specialty: true,
                    },
                },
                _count: { select: { courses: true } },
            },
        });
        return instructors.map((u) => {
            const inst = u.instructorProfile;
            const teacher = u.teacherProfile;
            const specialty = inst?.specialty ?? teacher?.subject ?? teacher?.specialty ?? (u.role === 'TEACHER' ? 'مدرس' : 'مدرب');
            return {
                id: u.id,
                nameAr: u.name,
                nameEn: u.name,
                titleAr: specialty,
                titleEn: specialty,
                avatar: u.avatar || '/user-avatar.png',
                courses: inst?.totalCourses ?? u._count.courses ?? 0,
                students: inst?.totalStudents ?? 0,
                rating: inst?.averageRating ?? 4.5,
                bio: u.bio?.trim() || undefined,
            };
        });
    },
    async getInstructorProfile(instructorId) {
        const user = await database_1.default.user.findUnique({
            where: { id: instructorId },
            include: {
                instructorProfile: true,
                teacherProfile: true,
                courses: {
                    where: { status: 'PUBLISHED' },
                    orderBy: { createdAt: 'desc' },
                    include: {
                        _count: { select: { chapters: true, enrollments: true } },
                    },
                },
                _count: { select: { courses: true } },
            },
        });
        if (!user || (user.role !== 'INSTRUCTOR' && user.role !== 'TEACHER'))
            return null;
        // Calculate real average rating from approved student reviews on instructor's courses
        const courseIds = user.courses.map((c) => c.id);
        const reviewsAgg = courseIds.length
            ? await database_1.default.review.aggregate({
                where: {
                    courseId: { in: courseIds },
                    status: 'APPROVED',
                },
                _avg: { rating: true },
                _count: { id: true },
            })
            : { _avg: { rating: null }, _count: { id: 0 } };
        const averageRating = reviewsAgg._count.id > 0 && reviewsAgg._avg.rating != null
            ? Math.round(reviewsAgg._avg.rating * 10) / 10
            : 0;
        return {
            id: user.id,
            name: user.name,
            avatar: user.avatar,
            bio: user.bio,
            role: user.role,
            city: user.city,
            country: user.country,
            createdAt: user.createdAt,
            specialty: user.instructorProfile?.specialty ?? user.teacherProfile?.subject ?? user.teacherProfile?.specialty,
            website: user.instructorProfile?.website,
            twitter: user.instructorProfile?.twitter,
            totalStudents: user.instructorProfile?.totalStudents ?? 0,
            totalCourses: user._count.courses,
            averageRating,
            totalReviews: reviewsAgg._count.id,
            totalRevenue: user.instructorProfile?.totalRevenue ?? 0,
            verified: user.instructorProfile?.verified ?? false,
            courses: user.courses.map((c) => ({
                id: c.id,
                title: c.title,
                titleAr: c.titleAr,
                slug: c.slug,
                thumbnail: c.thumbnail,
                price: c.price,
                currency: c.currency,
                level: c.level,
                category: c.category,
                totalStudents: c.totalStudents,
                averageRating: c.averageRating,
                totalReviews: c.totalReviews,
                chaptersCount: c._count.chapters,
                enrollmentsCount: c._count.enrollments,
            })),
        };
    },
    async getFeatured(limit = 10) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const tenantScope = tenantId ? { tenantId } : { tenantId: null };
        const includeBlock = {
            instructor: {
                select: {
                    id: true,
                    name: true,
                    avatar: true,
                },
            },
            _count: { select: { chapters: true } },
        };
        let courses = await database_1.default.course.findMany({
            where: { ...tenantScope, featured: true, status: 'PUBLISHED' },
            take: limit,
            orderBy: { totalStudents: 'desc' },
            select: coursePublicListSelect,
        });
        // If nothing is marked featured yet, show the earliest published course(s) on the homepage
        if (courses.length === 0) {
            courses = await database_1.default.course.findMany({
                where: {
                    ...tenantScope,
                    OR: [{ status: 'PUBLISHED' }, { status: 'published' }],
                },
                take: limit,
                orderBy: { createdAt: 'asc' },
                select: coursePublicListSelect,
            });
        }
        const courseIds = courses.map((c) => c.id);
        const chaptersWithLessons = await database_1.default.chapter.findMany({
            where: { courseId: { in: courseIds } },
            select: { courseId: true, _count: { select: { lessons: true } } },
        });
        const lessonCountMap = chaptersWithLessons.reduce((acc, ch) => {
            acc[ch.courseId] = (acc[ch.courseId] || 0) + ch._count.lessons;
            return acc;
        }, {});
        const mapped = courses.map((c) => {
            const { _count, ...rest } = c;
            return {
                ...rest,
                chaptersCount: _count.chapters,
                lessonsCount: lessonCountMap[c.id] || 0,
            };
        });
        return withPublicListingThumbnails(mapped);
    },
    async getById(idOrSlug, userId, userRole) {
        const course = await resolveCourseByIdOrSlug(idOrSlug, userId, userRole, {
            include: {
                instructor: {
                    select: {
                        id: true,
                        name: true,
                        avatar: true,
                        bio: true,
                        email: true,
                        phone: true,
                        _count: { select: { courses: true } },
                        instructorProfile: {
                            select: {
                                specialty: true,
                                averageRating: true,
                                totalStudents: true,
                                totalCourses: true,
                            },
                        },
                    },
                },
                _count: {
                    select: { chapters: true },
                },
            },
        });
        if (!course)
            return null;
        const tenantId = course.tenantId ?? (0, tenant_context_1.getTenantId)();
        // Non-published courses: only visible to instructor or admin
        const isPublishedStatus = String(course.status).toUpperCase() === 'PUBLISHED';
        if (!isPublishedStatus) {
            const isOwner = userId && course.instructorId === userId;
            const isAdmin = userRole === 'ADMIN';
            if (!isOwner && !isAdmin)
                return null;
        }
        const [lessonsCount, lessonsForIncludes] = await Promise.all([
            database_1.default.lesson.count({
                where: { chapter: { courseId: course.id } },
            }),
            database_1.default.lesson.findMany({
                where: { chapter: { courseId: course.id } },
                select: {
                    type: true,
                    duration: true,
                    pdfUrl: true,
                    _count: { select: { attachments: true } },
                },
            }),
        ]);
        const includesAgg = computeCourseIncludesStats(lessonsForIncludes);
        const courseDurationMinutes = Number(course.duration) || 0;
        /** Hours from summed lesson durations (minutes); falls back to Course.duration metadata (minutes). */
        const contentHours = includesAgg.totalContentSeconds > 0
            ? includesAgg.totalContentSeconds / 3600
            : courseDurationMinutes / 60;
        const profileFeatureEnabled = await (0, course_instructor_profile_feature_1.isCourseInstructorProfileEnabledForTenant)(tenantId);
        const instructorId = course.instructorId;
        let instructorOtherCourses = [];
        if (profileFeatureEnabled && instructorId) {
            instructorOtherCourses = await withPublicListingThumbnails(await database_1.default.course.findMany({
                where: {
                    instructorId,
                    status: 'PUBLISHED',
                    id: { not: course.id },
                    ...(tenantId ? { tenantId } : { tenantId: null }),
                },
                orderBy: { createdAt: 'desc' },
                take: 8,
                select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    slug: true,
                    price: true,
                    averageRating: true,
                    totalStudents: true,
                },
            }));
        }
        const { _count, instructor, ...rest } = course;
        const { email: instructorEmail, phone: instructorPhone, ...instructorPublic } = instructor;
        const fieldControls = await (0, course_field_controls_1.getCourseFieldControlsForTenant)(tenantId);
        const enriched = (0, course_field_payload_1.enrichCourseResponseFields)((0, course_field_payload_1.filterCourseForPublicControls)(rest, fieldControls));
        return {
            ...enriched,
            thumbnail: (0, course_thumbnail_1.resolveListingThumbnail)(course.id, course.thumbnail),
            durationMinutes: courseDurationMinutes,
            instructor: {
                ...instructorPublic,
                ...(profileFeatureEnabled
                    ? {
                        otherCourses: instructorOtherCourses,
                        contact: instructorEmail?.trim() || instructorPhone?.trim()
                            ? {
                                email: instructorEmail?.trim() || undefined,
                                whatsapp: instructorPhone?.trim() || undefined,
                            }
                            : undefined,
                    }
                    : {}),
            },
            chaptersCount: _count.chapters,
            lessonsCount,
            includesStats: {
                totalContentSeconds: includesAgg.totalContentSeconds,
                contentHours,
                contentHoursFromLessons: includesAgg.contentHoursFromLessons,
                videoHoursFromLessons: includesAgg.videoHoursFromLessons,
                articlesCount: includesAgg.articlesCount,
                downloadableResourcesCount: includesAgg.downloadableResourcesCount,
            },
        };
    },
    async getCurriculum(courseIdOrSlug, userId, userRole) {
        const course = await resolveCourseByIdOrSlug(courseIdOrSlug, userId, userRole, {
            select: { id: true, instructorId: true, status: true, tenantId: true },
        });
        if (!course)
            return null;
        // Non-published courses: only visible to instructor or admin
        const isPublishedStatus = String(course.status).toUpperCase() === 'PUBLISHED';
        if (!isPublishedStatus) {
            const isOwner = userId && course.instructorId === userId;
            const isAdmin = userRole === 'ADMIN';
            if (!isOwner && !isAdmin)
                return null;
        }
        const courseId = course.id;
        const isPrivilegedViewer = userRole === 'ADMIN' ||
            userRole === 'SUPER_ADMIN' ||
            userRole === 'INSTRUCTOR' ||
            userRole === 'TEACHER';
        if (userId && !isPrivilegedViewer) {
            await (0, category_bundle_enrollments_1.syncCategoryBundleEnrollmentsForUser)(userId);
        }
        let sequentialLessonsEnabled = true;
        if (course.tenantId) {
            const tenant = await database_1.default.tenant.findUnique({
                where: { id: course.tenantId },
                select: { generalSettings: true },
            });
            const gs = parseJson(tenant?.generalSettings, {});
            sequentialLessonsEnabled = gs?.sequential_lessons_enabled !== false;
        }
        const { isFreePreviewLessonsEnabled } = await Promise.resolve().then(() => __importStar(require('../../lib/free-preview-lessons')));
        const freePreviewLessonsEnabled = await isFreePreviewLessonsEnabled(course.tenantId);
        let isEnrolled = false;
        let enrollmentSource = null;
        let hasSubscriptionAccess = false;
        if (userId) {
            const enrollment = await database_1.default.enrollment.findUnique({
                where: {
                    userId_courseId: { userId, courseId },
                },
                select: { source: true, status: true },
            });
            // COMPLETED enrollments must retain curriculum access (videos, PDFs) for review.
            isEnrolled =
                !!enrollment &&
                    (enrollment.status === 'ACTIVE' || enrollment.status === 'COMPLETED');
            enrollmentSource = enrollment?.source ?? null;
            if (!isEnrolled && !isPrivilegedViewer) {
                const subscriptionsOn = await subscription_access_service_1.subscriptionAccessService.isSubscriptionsFeatureEnabled();
                if (subscriptionsOn) {
                    hasSubscriptionAccess = await subscription_access_service_1.subscriptionAccessService.hasAccessToCourse(userId, courseId);
                }
            }
        }
        const hasFullCourseAccess = isPrivilegedViewer || isEnrolled || hasSubscriptionAccess;
        // Always hide unpublished chapters/lessons on the student learning curriculum,
        // including when an admin/instructor previews the player. Content management
        // uses the admin chapters API, which returns unpublished items.
        const chapters = await database_1.default.chapter.findMany({
            where: {
                courseId,
                isPublished: true,
            },
            orderBy: { order: 'asc' },
            include: {
                lessons: {
                    where: { isPublished: true },
                    orderBy: { order: 'asc' },
                    include: {
                        attachments: true,
                    },
                },
            },
        });
        const assignmentOpensAt = new Map();
        if (course.tenantId && !isPrivilegedViewer) {
            const mathapex = await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')));
            const tenant = await database_1.default.tenant.findUnique({
                where: { id: course.tenantId },
                select: { subdomain: true, name: true, customDomain: true },
            });
            if (mathapex.isMathapexTenantRecord(tenant)) {
                const assignmentIds = [];
                for (const ch of chapters) {
                    for (const l of ch.lessons) {
                        if (String(l.type || '').toUpperCase() !== 'ASSIGNMENT' || !l.content)
                            continue;
                        try {
                            const parsed = JSON.parse(l.content);
                            if (parsed?.courseAssignmentId)
                                assignmentIds.push(String(parsed.courseAssignmentId));
                        }
                        catch {
                            /* ignore */
                        }
                    }
                }
                if (assignmentIds.length) {
                    const rows = await database_1.default.courseAssignment.findMany({
                        where: { id: { in: assignmentIds } },
                        select: { id: true, opensAt: true },
                    });
                    for (const row of rows) {
                        assignmentOpensAt.set(row.id, row.opensAt);
                    }
                }
            }
        }
        const scheduleNow = Date.now();
        const chapterAccessSet = new Set();
        const lessonAccessSet = new Set();
        if (userId && !hasFullCourseAccess) {
            const rows = await database_1.default.chapterAccess.findMany({
                where: { userId, chapter: { courseId } },
                select: { chapterId: true },
            });
            for (const r of rows)
                chapterAccessSet.add(r.chapterId);
            const lrows = await database_1.default.lessonAccess.findMany({
                where: { userId, lesson: { chapter: { courseId } } },
                select: { lessonId: true },
            });
            for (const r of lrows)
                lessonAccessSet.add(r.lessonId);
        }
        const progressMap = new Map();
        /** Latest quiz score per lesson for student curriculum cards (QUIZ only). */
        const quizResultByLessonId = new Map();
        if (userId) {
            const lessonIds = chapters.flatMap((c) => c.lessons.map((l) => l.id));
            const quizLessonIds = chapters.flatMap((c) => c.lessons
                .filter((l) => String(l.type || '').toUpperCase() === 'QUIZ')
                .map((l) => l.id));
            if (lessonIds.length) {
                const rows = await database_1.default.lessonProgress.findMany({
                    where: { userId, lessonId: { in: lessonIds } },
                    select: { lessonId: true, completed: true, watchTime: true, progressData: true },
                });
                for (const r of rows)
                    progressMap.set(r.lessonId, {
                        completed: r.completed,
                        watchTime: r.watchTime,
                        progressData: r.progressData,
                    });
            }
            if (quizLessonIds.length) {
                const policy = require('../../utils/quiz-attempt-policy');
                const assessmentRows = await database_1.default.assessmentAttempt.findMany({
                    where: {
                        studentId: userId,
                        assessmentType: 'QUIZ',
                        assessmentId: { in: quizLessonIds },
                    },
                    select: {
                        assessmentId: true,
                        attemptNumber: true,
                        scorePercent: true,
                    },
                });
                for (const attempt of assessmentRows) {
                    const prev = quizResultByLessonId.get(attempt.assessmentId);
                    if (!prev || attempt.attemptNumber >= prev.attempts) {
                        quizResultByLessonId.set(attempt.assessmentId, {
                            score: Number(attempt.scorePercent) || 0,
                            attempts: attempt.attemptNumber,
                            passed: false,
                        });
                    }
                }
                for (const lessonId of quizLessonIds) {
                    const row = progressMap.get(lessonId);
                    let progressData = null;
                    if (row?.progressData) {
                        try {
                            progressData = JSON.parse(row.progressData);
                        }
                        catch {
                            progressData = null;
                        }
                    }
                    const quiz = policy.parseQuizAttemptProgress(progressData);
                    if (quiz.attempts <= 0)
                        continue;
                    const prev = quizResultByLessonId.get(lessonId);
                    const latestScore =
                        quiz.lastScore != null && quiz.attempts > 0
                            ? quiz.lastScore
                            : (quiz.bestScore ?? 0);
                    if (!prev || quiz.attempts >= prev.attempts) {
                        quizResultByLessonId.set(lessonId, {
                            score: latestScore,
                            attempts: Math.max(prev?.attempts ?? 0, quiz.attempts),
                            passed: Boolean(quiz.passed),
                        });
                    }
                    else if (prev) {
                        quizResultByLessonId.set(lessonId, {
                            ...prev,
                            passed: prev.passed || Boolean(quiz.passed),
                        });
                    }
                }
            }
        }
        // Sequential lock: full course from a category bundle skips it (all lessons unlocked).
        // Chapter-only access skips sequential within that chapter so every lesson in the section is usable.
        const skipSequentialForCourse = enrollmentSource === 'category_bundle';
        let previousAccessibleLessonCompleted = true;
        const chaptersWithFilteredLessons = chapters.map((ch) => {
            const chapterPurchased = hasFullCourseAccess || ch.isFree === true || chapterAccessSet.has(ch.id);
            return {
                ...ch,
                chapterAccess: chapterPurchased ? (hasFullCourseAccess ? 'course' : ch.isFree ? 'free' : 'chapter') : 'none',
                lessons: ch.lessons
                    .filter((l) => {
                        if (isPrivilegedViewer || assignmentOpensAt.size === 0)
                            return true;
                        if (String(l.type || '').toUpperCase() !== 'ASSIGNMENT' || !l.content)
                            return true;
                        try {
                            const parsed = JSON.parse(l.content);
                            const opensAt = assignmentOpensAt.get(String(parsed?.courseAssignmentId || ''));
                            if (opensAt && new Date(opensAt).getTime() > scheduleNow)
                                return false;
                        }
                        catch {
                            /* ignore */
                        }
                        return true;
                    })
                    .map((l) => {
                    const p = progressMap.get(l.id);
                    const completed = p?.completed === true;
                    const watchTime = p?.watchTime ?? 0;
                    const freeLesson = freePreviewLessonsEnabled && (l.isFree === true || l.isPreview === true);
                    const hasLessonAccess = hasFullCourseAccess || chapterPurchased || lessonAccessSet.has(l.id) || freeLesson;
                    const chapterOnlyUnlock = chapterPurchased && !hasFullCourseAccess;
                    const shouldApplySequential = sequentialLessonsEnabled &&
                        !freeLesson &&
                        !skipSequentialForCourse &&
                        !chapterOnlyUnlock;
                    const isLocked = hasLessonAccess && shouldApplySequential && !previousAccessibleLessonCompleted;
                    if (hasLessonAccess && shouldApplySequential) {
                        previousAccessibleLessonCompleted = completed;
                    }
                    const { videoUrl, content, pdfUrl, description, attachments, hlsUrl, hlsStatus, ...rest } = l;
                    const lessonType = String(l.type || 'VIDEO').toUpperCase();
                    // Quiz questions/answers live in GET /lessons/:id/quiz — never expose content JSON here
                    // (it includes isCorrect and would render as raw JSON in the learning UI).
                    const safeContent = lessonType === 'QUIZ' ? undefined : content;
                    let myResult = null;
                    if (lessonType === 'QUIZ') {
                        const raw = quizResultByLessonId.get(l.id);
                        if (raw && raw.attempts > 0) {
                            let passingScore = 70;
                            try {
                                const parsed = content ? JSON.parse(content) : null;
                                if (parsed?.settings?.passingScore != null) {
                                    passingScore = Number(parsed.settings.passingScore) || 70;
                                }
                            }
                            catch { /* ignore */ }
                            myResult = {
                                score: raw.score,
                                attempts: raw.attempts,
                                passed: Boolean(raw.passed) || raw.score >= passingScore,
                            };
                        }
                    }
                    // Enrolled / privileged users already own the course: always return media URLs.
                    // Sequential lock is UI guidance only for them (isLocked), so completing a prior
                    // lesson does not require a curriculum refetch to reveal PDFs/videos.
                    const revealMedia = hasLessonAccess && (!isLocked || hasFullCourseAccess);
                    if (revealMedia) {
                        return {
                            ...rest,
                            videoUrl,
                            hlsUrl,
                            hlsStatus,
                            content: safeContent,
                            pdfUrl,
                            description,
                            attachments,
                            completed,
                            watchTime,
                            isLocked,
                            hasAccess: true,
                            ...(myResult ? { myResult } : {}),
                        };
                    }
                    // hide sensitive fields when not accessible or locked (preview / unpaid)
                    return {
                        ...rest,
                        ...(lessonType === 'TEXT' && hasLessonAccess ? { content: safeContent } : {}),
                        attachments: [],
                        completed,
                        watchTime,
                        isLocked,
                        hasAccess: hasLessonAccess,
                        ...(myResult ? { myResult } : {}),
                    };
                }),
            };
        }).filter((ch) => isPrivilegedViewer || ch.lessons.length > 0);
        return {
            courseId,
            chapters: chaptersWithFilteredLessons,
            isEnrolled,
            hasSubscriptionAccess,
            sequentialLessonsEnabled,
            freePreviewLessonsEnabled,
        };
    },
    async create(instructorId, input, isAdmin = false) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const sanitized = (await (0, course_field_payload_1.sanitizeCourseWritePayload)(input, tenantId));
        const baseSlug = (0, helpers_1.slugify)(sanitized.title);
        let slug = baseSlug;
        let counter = 1;
        while (await database_1.default.course.findFirst({ where: { slug, ...(tenantId ? { tenantId } : { tenantId: null }) } })) {
            slug = `${baseSlug}-${counter++}`;
        }
        let status = sanitized.status || 'DRAFT';
        if (!isAdmin && (status === 'PUBLISHED' || status === 'published')) {
            status = 'REVIEW';
        }
        return database_1.default.course.create({
            data: {
                ...sanitized,
                slug,
                instructorId,
                tenantId,
                status,
            },
        });
    },
    async update(id, userId, input, userRole) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const course = await database_1.default.course.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!course)
            return null;
        const isAdmin = userRole === 'ADMIN';
        if (course.instructorId !== userId && !isAdmin)
            return null;
        const sanitized = (await (0, course_field_payload_1.sanitizeCourseWritePayload)(input, tenantId));
        // Instructors cannot set status to PUBLISHED - only admin can approve
        const data = { ...sanitized };
        if (!isAdmin && data.status === 'PUBLISHED') {
            data.status = 'REVIEW';
        }
        return database_1.default.course.update({
            where: { id: course.id },
            data,
        });
    },
    async delete(id, userId, userRole) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const course = await database_1.default.course.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!course)
            return null;
        const canDelete = course.instructorId === userId || userRole === 'ADMIN';
        if (!canDelete)
            return 'forbidden';
        await database_1.default.$transaction(async (tx) => {
            await tx.orderItem.updateMany({ where: { courseId: course.id }, data: { courseId: null } });
            await tx.certificate.deleteMany({ where: { courseId: course.id } });
            await tx.course.delete({ where: { id: course.id } });
        });
        return true;
    },
    async updateStatus(id, userId, userRole, status) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const course = await database_1.default.course.findFirst({
            where: tenantId ? { id, tenantId } : { id, tenantId: null },
        });
        if (!course)
            return null;
        const isAdmin = userRole === 'ADMIN';
        const canUpdate = course.instructorId === userId || isAdmin;
        if (!canUpdate)
            return null;
        // Only admin can set status to PUBLISHED (approve course)
        const effectiveStatus = !isAdmin && status === 'PUBLISHED' ? 'REVIEW' : status;
        return database_1.default.course.update({
            where: { id: course.id },
            data: { status: effectiveStatus },
        });
    },
    async recalculateTotalVideoSize(courseId) {
        const result = await database_1.default.lesson.aggregate({
            where: {
                chapter: { courseId },
                videoSize: { not: null },
            },
            _sum: { videoSize: true },
        });
        const totalVideoSize = result._sum.videoSize ?? 0;
        await database_1.default.course.update({
            where: { id: courseId },
            data: { totalVideoSize },
        });
        return totalVideoSize;
    },
};
//# sourceMappingURL=courses.service.js.map