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
exports.enrollmentsService = void 0;
const database_1 = __importDefault(require("../../config/database"));
const helpers_1 = require("../../utils/helpers");
const tenant_context_1 = require("../../config/tenant-context");
const category_bundle_enrollments_1 = require("../categories/category-bundle-enrollments");
function getEffectiveCoursePrice(price, discountPrice) {
    return discountPrice != null ? discountPrice : (price ?? 0);
}
function isPublishedCourseStatus(status) {
    return String(status).toUpperCase() === 'PUBLISHED';
}
exports.enrollmentsService = {
    async getLiveSessions(userId) {
        const [enrollments, paymentRequests] = await Promise.all([
            database_1.default.enrollment.findMany({
                where: { userId, status: { in: ['ACTIVE', 'COMPLETED'] } },
                select: { courseId: true },
            }),
            database_1.default.paymentRequest.findMany({
                where: { userId, status: 'APPROVED', courseId: { not: null } },
                select: { courseId: true },
            }),
        ]);
        const courseIds = [...new Set([
                ...enrollments.map((e) => e.courseId),
                ...paymentRequests.map((p) => p.courseId).filter(Boolean),
            ])];
        if (courseIds.length === 0)
            return [];
        const lessons = await database_1.default.lesson.findMany({
            where: {
                type: 'LIVE_SESSION',
                scheduledAt: { gte: new Date() },
                chapter: { courseId: { in: courseIds } },
            },
            include: {
                chapter: {
                    include: {
                        course: {
                            select: { id: true, title: true, titleAr: true, slug: true, thumbnail: true },
                        },
                    },
                },
            },
            orderBy: { scheduledAt: 'asc' },
        });
        return lessons.map((l) => ({
            id: l.id,
            title: l.titleAr ?? l.title,
            scheduledAt: l.scheduledAt,
            meetingUrl: l.meetingUrl,
            meetingProvider: l.meetingProvider,
            duration: l.duration,
            course: l.chapter.course,
        }));
    },
    async getRecordedSessions(userId) {
        const [enrollments, paymentRequests] = await Promise.all([
            database_1.default.enrollment.findMany({
                where: { userId, status: { in: ['ACTIVE', 'COMPLETED'] } },
                select: { courseId: true },
            }),
            database_1.default.paymentRequest.findMany({
                where: { userId, status: 'APPROVED', courseId: { not: null } },
                select: { courseId: true },
            }),
        ]);
        const courseIds = [...new Set([
                ...enrollments.map((e) => e.courseId),
                ...paymentRequests.map((p) => p.courseId).filter(Boolean),
            ])];
        if (courseIds.length === 0)
            return [];
        const now = new Date();
        const lessons = await database_1.default.lesson.findMany({
            where: {
                OR: [
                    {
                        type: 'VIDEO',
                        videoUrl: { not: null },
                        chapter: { courseId: { in: courseIds } },
                    },
                    {
                        type: 'LIVE_SESSION',
                        scheduledAt: { lt: now },
                        OR: [{ videoUrl: { not: null } }, { meetingUrl: { not: null } }],
                        chapter: { courseId: { in: courseIds } },
                    },
                ],
            },
            include: {
                chapter: {
                    include: {
                        course: {
                            select: { id: true, title: true, titleAr: true, slug: true, thumbnail: true },
                        },
                    },
                },
            },
            orderBy: [{ scheduledAt: 'desc' }, { createdAt: 'desc' }],
        });
        return lessons.map((l) => ({
            id: l.id,
            title: l.titleAr ?? l.title,
            type: l.type,
            videoUrl: l.videoUrl,
            meetingUrl: l.meetingUrl,
            scheduledAt: l.scheduledAt,
            duration: l.duration,
            course: l.chapter.course,
            courseId: l.chapter.course.id,
        }));
    },
    async getStudentSchedule(userId) {
        const classStudents = await database_1.default.classStudent.findMany({
            where: { studentId: userId, status: 'active' },
            include: {
                class: {
                    select: {
                        id: true,
                        name: true,
                        nameAr: true,
                        subject: true,
                        schedule: true,
                        teacherId: true,
                        teacher: { select: { id: true, name: true } },
                    },
                },
            },
        });
        const classIds = [...new Set(classStudents.map((cs) => cs.classId))];
        const teacherIds = [...new Set(classStudents.map((cs) => cs.class.teacherId))];
        const scheduleSlots = await database_1.default.schedule.findMany({
            where: {
                OR: [
                    ...(classIds.length ? [{ classId: { in: classIds } }] : []),
                    ...(teacherIds.length ? [{ teacherId: { in: teacherIds } }] : []),
                ],
            },
            orderBy: [{ day: 'asc' }, { startTime: 'asc' }],
        });
        const dayOrder = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const slots = classStudents.flatMap((cs) => {
            const cls = cs.class;
            const matched = scheduleSlots.filter((s) => s.classId === cls.id || (s.teacherId === cls.teacherId && !s.classId));
            if (matched.length === 0 && cls.schedule) {
                try {
                    const parsed = JSON.parse(cls.schedule);
                    if (Array.isArray(parsed)) {
                        return parsed.map((slot) => ({
                            classId: cls.id,
                            className: cls.name,
                            classNameAr: cls.nameAr,
                            subject: slot.subject || cls.subject,
                            day: slot.day || '',
                            startTime: slot.startTime || '',
                            endTime: slot.endTime || '',
                            room: slot.room || null,
                            teacher: cls.teacher,
                            dayIndex: dayOrder.indexOf(String(slot.day).toLowerCase()),
                        }));
                    }
                }
                catch {
                    /* ignore invalid schedule JSON */
                }
            }
            return matched.map((slot) => ({
                classId: cls.id,
                className: cls.name,
                classNameAr: cls.nameAr,
                subject: slot.subject || cls.subject,
                day: slot.day,
                startTime: slot.startTime,
                endTime: slot.endTime,
                room: slot.room,
                teacher: cls.teacher,
                dayIndex: dayOrder.indexOf(String(slot.day).toLowerCase()),
            }));
        });
        return slots.sort((a, b) => {
            const dayDiff = (a.dayIndex ?? 99) - (b.dayIndex ?? 99);
            if (dayDiff !== 0)
                return dayDiff;
            return String(a.startTime).localeCompare(String(b.startTime));
        });
    },
    async listForUser(userId, query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        try {
            await (0, category_bundle_enrollments_1.syncCategoryBundleEnrollmentsForUser)(userId, { listMode: true });
        }
        catch (err) {
            console.error('Category bundle enrollment sync failed:', err);
        }
        const where = { userId, status: { in: ['ACTIVE', 'COMPLETED'] } };
        const [enrollments, total] = await Promise.all([
            database_1.default.enrollment.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    course: {
                        select: {
                            id: true,
                            title: true,
                            slug: true,
                            thumbnail: true,
                            status: true,
                            instructor: {
                                select: { id: true, name: true, avatar: true },
                            },
                        },
                    },
                },
            }),
            database_1.default.enrollment.count({ where }),
        ]);
        return { data: enrollments, total, page, limit };
    },
    async listAdmin(query, filters) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const { search, status } = filters;
        const where = {};
        if (status) {
            where.status = status;
        }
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
                    user: {
                        select: { id: true, name: true, email: true },
                    },
                    course: {
                        select: { id: true, title: true, slug: true },
                    },
                },
            }),
            database_1.default.enrollment.count({ where }),
        ]);
        return { data: enrollments, total, page, limit };
    },
    async enroll(userId, input) {
        const { courseId, source = 'purchase', assignedBy } = input;
        const tenantId = (0, tenant_context_1.getTenantId)();
        const course = await database_1.default.course.findFirst({
            where: {
                OR: [{ id: courseId }, { slug: courseId }],
                ...(tenantId ? { tenantId } : { tenantId: null }),
            },
            select: { id: true, status: true, price: true, discountPrice: true },
        });
        if (!course)
            return { error: 'COURSE_NOT_FOUND' };
        if (!isPublishedCourseStatus(course.status))
            return { error: 'COURSE_NOT_PUBLISHED' };
        const effectivePrice = getEffectiveCoursePrice(course.price, course.discountPrice);
        if (source === 'free' && effectivePrice > 0)
            return { error: 'COURSE_NOT_FREE' };
        const courseInclude = {
            course: {
                select: { id: true, title: true, slug: true },
            },
        };
        const existing = await database_1.default.enrollment.findUnique({
            where: { userId_courseId: { userId, courseId: course.id } },
        });
        if (existing) {
            if (existing.status === 'ACTIVE' || existing.status === 'COMPLETED') {
                const enrollment = await database_1.default.enrollment.findUnique({
                    where: { id: existing.id },
                    include: courseInclude,
                });
                return { enrollment, alreadyEnrolled: true };
            }
            if (existing.status === 'CANCELLED' || existing.status === 'EXPIRED') {
                const updated = await database_1.default.enrollment.update({
                    where: { id: existing.id },
                    data: { status: 'ACTIVE', source, assignedBy: assignedBy ?? null },
                    include: courseInclude,
                });
                return { enrollment: updated };
            }
        }
        const created = await database_1.default.enrollment.create({
            data: {
                userId,
                courseId: course.id,
                source,
                assignedBy: assignedBy ?? null,
            },
            include: courseInclude,
        });
        return { enrollment: created };
    },
    async assign(actorId, input, actorRole) {
        const { courseId } = input;
        const tenantId = (0, tenant_context_1.getTenantId)();
        let studentId = input.studentId;
        if (!studentId && input.email?.trim()) {
            const byEmail = await database_1.default.user.findFirst({
                where: {
                    email: input.email.trim().toLowerCase(),
                    role: 'STUDENT',
                    ...(tenantId ? { tenantId } : {}),
                },
                select: { id: true },
            });
            if (!byEmail)
                return { error: 'STUDENT_NOT_FOUND' };
            studentId = byEmail.id;
        }
        if (!studentId)
            return { error: 'STUDENT_NOT_FOUND' };
        const [course, student] = await Promise.all([
            database_1.default.course.findFirst({
                where: {
                    id: courseId,
                    ...(tenantId ? { tenantId } : {}),
                },
                select: { id: true, instructorId: true, status: true, tenantId: true },
            }),
            database_1.default.user.findFirst({
                where: {
                    id: studentId,
                    role: 'STUDENT',
                    ...(tenantId ? { tenantId } : {}),
                },
                select: { id: true, role: true },
            }),
        ]);
        if (!course || !student)
            return { error: 'NOT_FOUND' };
        const isCourseOwner = course.instructorId === actorId;
        const isAdmin = actorRole === 'ADMIN';
        if (!isAdmin && !isPublishedCourseStatus(course.status))
            return { error: 'COURSE_NOT_PUBLISHED' };
        const isTeacherInClass = await database_1.default.classStudent.findFirst({
            where: {
                class: { teacherId: actorId },
                studentId,
            },
        });
        if (!isAdmin && !isCourseOwner && !isTeacherInClass)
            return { error: 'FORBIDDEN' };
        const existing = await database_1.default.enrollment.findUnique({
            where: { userId_courseId: { userId: studentId, courseId } },
        });
        if (existing) {
            if (existing.status === 'ACTIVE' || existing.status === 'COMPLETED')
                return { enrollment: existing };
            const updated = await database_1.default.enrollment.update({
                where: { id: existing.id },
                data: { status: 'ACTIVE', source: 'teacher_assigned', assignedBy: actorId },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    course: { select: { id: true, title: true, titleAr: true } },
                },
            });
            return { enrollment: updated };
        }
        const created = await database_1.default.enrollment.create({
            data: {
                userId: studentId,
                courseId,
                source: 'teacher_assigned',
                assignedBy: actorId,
            },
            include: {
                user: { select: { id: true, name: true, email: true } },
                course: { select: { id: true, title: true, titleAr: true } },
            },
        });
        Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyEnrollment, notifyParentChildEnrollment }) => {
            notifyEnrollment(studentId, created.course.title, created.course.titleAr ?? undefined, 'ar').catch(() => { });
            database_1.default.parentChild.findMany({ where: { childId: studentId }, select: { parentId: true } }).then((pcs) => {
                for (const pc of pcs) {
                    notifyParentChildEnrollment(pc.parentId, created.user.name, created.course.titleAr || created.course.title, 'ar').catch(() => { });
                }
            }).catch(() => { });
        }).catch(() => { });
        return { enrollment: created };
    },
    async listPendingCourseRequests(userId, userRole) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const isAdmin = userRole === 'ADMIN';
        return database_1.default.paymentRequest.findMany({
            where: {
                status: 'PENDING',
                courseId: { not: null },
                ...(isAdmin
                    ? tenantId
                        ? { tenantId }
                        : {}
                    : { course: { instructorId: userId } }),
            },
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { id: true, name: true, email: true, avatar: true } },
                course: { select: { id: true, title: true, titleAr: true, price: true } },
            },
        });
    },
    async approveCoursePaymentRequest(requestId, actorId, actorRole) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const req = await database_1.default.paymentRequest.findFirst({
            where: {
                id: requestId,
                status: 'PENDING',
                courseId: { not: null },
                ...(tenantId ? { tenantId } : {}),
            },
            include: {
                course: { select: { id: true, instructorId: true, tenantId: true } },
            },
        });
        if (!req?.courseId || !req.course)
            return null;
        const isCourseOwner = req.course.instructorId === actorId;
        const isAdmin = actorRole === 'ADMIN';
        if (!isAdmin && !isCourseOwner)
            return null;
        await database_1.default.$transaction(async (tx) => {
            await tx.paymentRequest.update({
                where: { id: requestId },
                data: { status: 'APPROVED', reviewedBy: actorId, reviewedAt: new Date() },
            });
            const existing = await tx.enrollment.findUnique({
                where: { userId_courseId: { userId: req.userId, courseId: req.courseId } },
            });
            await tx.enrollment.upsert({
                where: { userId_courseId: { userId: req.userId, courseId: req.courseId } },
                create: { userId: req.userId, courseId: req.courseId, source: 'purchase', assignedBy: actorId },
                update: { status: 'ACTIVE', source: 'purchase' },
            });
            if (!existing) {
                await tx.course.update({
                    where: { id: req.courseId },
                    data: { totalStudents: { increment: 1 } },
                });
            }
        });
        return database_1.default.paymentRequest.findUnique({
            where: { id: requestId },
            include: {
                user: { select: { id: true, name: true, email: true } },
                course: { select: { id: true, title: true, titleAr: true } },
            },
        });
    },
    async rejectCoursePaymentRequest(requestId, actorId, actorRole, notes) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        const req = await database_1.default.paymentRequest.findFirst({
            where: {
                id: requestId,
                status: 'PENDING',
                courseId: { not: null },
                ...(tenantId ? { tenantId } : {}),
            },
            include: {
                course: { select: { id: true, instructorId: true } },
            },
        });
        if (!req?.courseId || !req.course)
            return null;
        const isCourseOwner = req.course.instructorId === actorId;
        const isAdmin = actorRole === 'ADMIN';
        if (!isAdmin && !isCourseOwner)
            return null;
        await database_1.default.paymentRequest.update({
            where: { id: requestId },
            data: {
                status: 'REJECTED',
                reviewedBy: actorId,
                reviewedAt: new Date(),
                notes: notes?.trim() || null,
            },
        });
        Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyPaymentRequestRejected }) => notifyPaymentRequestRejected(req.userId, notes, 'ar').catch(() => { }));
        return true;
    },
    async cancel(id, userId, userRole) {
        const enrollment = await database_1.default.enrollment.findUnique({
            where: { id },
            include: { course: true },
        });
        if (!enrollment)
            return null;
        const canCancel = enrollment.userId === userId ||
            enrollment.course.instructorId === userId ||
            userRole === 'ADMIN';
        if (!canCancel)
            return null;
        return database_1.default.enrollment.update({
            where: { id },
            data: { status: 'CANCELLED' },
        });
    },
    async getProgress(id, userId, userRole) {
        const enrollment = await database_1.default.enrollment.findUnique({
            where: { id },
            include: {
                course: {
                    select: { id: true, title: true, instructorId: true },
                },
            },
        });
        if (!enrollment)
            return null;
        const canView = enrollment.userId === userId ||
            enrollment.course.instructorId === userId ||
            userRole === 'ADMIN';
        if (!canView)
            return null;
        const totalLessons = await database_1.default.lesson.count({
            where: { chapter: { courseId: enrollment.courseId } },
        });
        const completedLessons = await database_1.default.lessonProgress.count({
            where: {
                userId: enrollment.userId,
                completed: true,
                lesson: { chapter: { courseId: enrollment.courseId } },
            },
        });
        const progress = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;
        await database_1.default.enrollment.update({
            where: { id },
            data: { progress },
        });
        return {
            enrollment: {
                id: enrollment.id,
                status: enrollment.status,
                progress,
                completedAt: enrollment.completedAt,
            },
            totalLessons,
            completedLessons,
        };
    },
};
