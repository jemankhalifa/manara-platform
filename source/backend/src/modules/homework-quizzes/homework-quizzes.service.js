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
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.homeworkQuizzesService = void 0;
const crypto_1 = require("crypto");
const database_1 = __importDefault(require("../../config/database"));
const tenant_context_1 = require("../../config/tenant-context");
const admin_service_1 = require("../admin/admin.service");

function newQuestionId() {
    return (0, crypto_1.randomUUID)();
}

function parseQuizPayload(lesson) {
    const source = lesson.type === 'QUIZ' ? lesson.content : lesson.attachedQuiz;
    if (!source?.trim())
        return { questions: [], settings: {} };
    try {
        const parsed = JSON.parse(source);
        return {
            questions: Array.isArray(parsed?.questions) ? parsed.questions : [],
            settings: parsed?.settings && typeof parsed.settings === 'object' ? parsed.settings : {},
        };
    }
    catch {
        return { questions: [], settings: {} };
    }
}

function isHomeworkQuizLesson(lesson) {
    if (lesson.type === 'QUIZ')
        return true;
    if (lesson.attachedQuiz?.trim()) {
        const { questions } = parseQuizPayload(lesson);
        return questions.length > 0;
    }
    return false;
}

function serializeQuizPayload(questions, settings, existingSource, lessonType) {
    let instructions = '';
    try {
        if (existingSource?.trim()) {
            const parsed = JSON.parse(existingSource);
            if (typeof parsed?.instructions === 'string')
                instructions = parsed.instructions;
        }
    }
    catch { /* ignore */ }
    const payload = { questions, settings };
    if (instructions)
        payload.instructions = instructions;
    return JSON.stringify(payload);
}

function regenerateQuestionIds(questions) {
    return questions.map((q, i) => {
        const newId = newQuestionId();
        const opts = Array.isArray(q.options) ? q.options : [];
        return {
            ...q,
            id: newId,
            order: typeof q.order === 'number' ? q.order : i,
            options: opts.map((o) => ({
                ...o,
                id: (0, crypto_1.randomUUID)(),
            })),
        };
    });
}

function studentCanSeeQuiz(settings, studentId) {
    if (!settings?.assignedOnly)
        return true;
    const ids = Array.isArray(settings.assigneeStudentIds) ? settings.assigneeStudentIds : [];
    return ids.includes(studentId);
}

async function getEnrolledCourseIds(userId) {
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
    return [...new Set([
            ...enrollments.map((e) => e.courseId),
            ...paymentRequests.map((p) => p.courseId).filter(Boolean),
        ])];
}

async function resolveQuizStudentIds(courseId, settings) {
    if (settings?.assignedOnly) {
        const ids = Array.isArray(settings.assigneeStudentIds) ? settings.assigneeStudentIds.filter(Boolean) : [];
        return [...new Set(ids)];
    }
    const enrollments = await database_1.default.enrollment.findMany({
        where: { courseId, status: { in: ['ACTIVE', 'COMPLETED'] } },
        select: { userId: true },
    });
    return [...new Set(enrollments.map((e) => e.userId))];
}

async function notifyStudentsOfPublishedQuiz(lesson, course, settings) {
    try {
        const studentIds = await resolveQuizStudentIds(course.id, settings);
        if (studentIds.length === 0)
            return;
        const { notifyStudentsNewQuiz } = await Promise.resolve().then(() => __importStar(require('../../services/notification.service')));
        await notifyStudentsNewQuiz({
            studentIds,
            quizTitle: lesson.title,
            quizTitleAr: lesson.titleAr,
            courseTitle: course.title,
            courseTitleAr: course.titleAr,
            courseId: course.id,
            lessonId: lesson.id,
        });
    }
    catch (err) {
        console.error('[homework-quizzes notifyStudentsOfPublishedQuiz]', lesson?.id, err);
    }
}

function mapQuizRow(lesson, course, chapter, opts = {}) {
    const { questions, settings } = parseQuizPayload(lesson);
    const quizType = lesson.type === 'QUIZ' ? 'QUIZ' : 'ATTACHED';
    return {
        id: lesson.id,
        title: lesson.title,
        titleAr: lesson.titleAr,
        type: quizType,
        questionCount: questions.length,
        duration: typeof settings.duration === 'number' ? settings.duration : lesson.duration ?? 0,
        isPublished: lesson.isPublished !== false,
        assignedOnly: settings.assignedOnly === true,
        assigneeCount: Array.isArray(settings.assigneeStudentIds) ? settings.assigneeStudentIds.length : 0,
        settings: {
            duration: settings.duration ?? null,
            passingScore: settings.passingScore ?? null,
            maxAttempts: settings.maxAttempts ?? null,
            retakeUntilPass: settings.retakeUntilPass === true,
            randomizeQuestions: settings.randomizeQuestions ?? false,
            randomizeOptions: settings.randomizeOptions ?? false,
            instructions: settings.instructions ?? null,
        },
        courseId: course.id,
        course: {
            id: course.id,
            title: course.title,
            titleAr: course.titleAr,
            thumbnail: course.thumbnail ?? null,
            slug: course.slug ?? null,
        },
        chapter: {
            id: chapter.id,
            title: chapter.title,
            titleAr: chapter.titleAr,
            order: chapter.order ?? 0,
        },
        order: lesson.order ?? 0,
        ...opts,
    };
}

function groupQuizzesByCourseChapter(quizRows) {
    const courseMap = new Map();
    for (const row of quizRows) {
        if (!courseMap.has(row.courseId)) {
            courseMap.set(row.courseId, {
                course: row.course,
                chapters: new Map(),
            });
        }
        const courseEntry = courseMap.get(row.courseId);
        const chId = row.chapter.id;
        if (!courseEntry.chapters.has(chId)) {
            courseEntry.chapters.set(chId, { chapter: row.chapter, quizzes: [] });
        }
        const { course, chapter, ...quiz } = row;
        courseEntry.chapters.get(chId).quizzes.push(quiz);
    }
    const groups = [];
    for (const entry of courseMap.values()) {
        const chapters = [...entry.chapters.values()]
            .sort((a, b) => (a.chapter.order ?? 0) - (b.chapter.order ?? 0))
            .map((ch) => ({
                chapter: ch.chapter,
                quizzes: ch.quizzes.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
            }));
        groups.push({ course: entry.course, chapters });
    }
    return groups.sort((a, b) => (a.course.title || '').localeCompare(b.course.title || ''));
}

async function fetchQuizLessons(where) {
    const lessons = await database_1.default.lesson.findMany({
        where,
        include: {
            chapter: {
                include: {
                    course: {
                        select: {
                            id: true,
                            title: true,
                            titleAr: true,
                            thumbnail: true,
                            slug: true,
                            instructorId: true,
                        },
                    },
                },
            },
        },
        orderBy: [{ order: 'asc' }],
    });
    return lessons.filter(isHomeworkQuizLesson);
}

exports.homeworkQuizzesService = {
    async listForStudent(userId) {
        const { requireMathapexTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')));
        await requireMathapexTenant();
        const courseIds = await getEnrolledCourseIds(userId);
        if (courseIds.length === 0)
            return { groups: [] };
        const lessons = await fetchQuizLessons({
            isPublished: true,
            chapter: { courseId: { in: courseIds } },
        });
        const visible = lessons.filter((l) => {
            const { settings } = parseQuizPayload(l);
            return studentCanSeeQuiz(settings, userId);
        });
        const quizLessonIds = visible.map((l) => l.id);
        const { parseQuizAttemptProgress } = require('../../utils/quiz-attempt-policy');
        /** Latest earned score + attempt count per quiz lesson. */
        const quizResultById = new Map();
        if (quizLessonIds.length > 0) {
            const [quizAttempts, quizProgressRows] = await Promise.all([
                database_1.default.assessmentAttempt.findMany({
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
                }),
                database_1.default.lessonProgress.findMany({
                    where: { userId, lessonId: { in: quizLessonIds } },
                    select: { lessonId: true, progressData: true },
                }),
            ]);
            for (const attempt of quizAttempts) {
                const prev = quizResultById.get(attempt.assessmentId);
                if (!prev || attempt.attemptNumber >= prev.attempts) {
                    quizResultById.set(attempt.assessmentId, {
                        score: Number(attempt.scorePercent) || 0,
                        attempts: attempt.attemptNumber,
                        // Prefer higher attemptNumber as "latest"; same number keeps this score.
                        passed: false,
                        fromAttempt: true,
                    });
                }
            }
            for (const row of quizProgressRows) {
                let progressData = null;
                try {
                    progressData = row.progressData ? JSON.parse(row.progressData) : null;
                }
                catch {
                    progressData = null;
                }
                const quiz = parseQuizAttemptProgress(progressData);
                if (quiz.attempts <= 0)
                    continue;
                const prev = quizResultById.get(row.lessonId);
                const latestScore =
                    quiz.lastScore != null && quiz.attempts > 0
                        ? quiz.lastScore
                        : (quiz.bestScore ?? 0);
                // Progress lastScore is authoritative for "latest" when attempts are at least as high.
                if (!prev || quiz.attempts >= prev.attempts) {
                    quizResultById.set(row.lessonId, {
                        score: latestScore,
                        attempts: Math.max(prev?.attempts ?? 0, quiz.attempts),
                        passed: Boolean(quiz.passed),
                        fromAttempt: false,
                    });
                }
                else if (prev && quiz.attempts > 0) {
                    quizResultById.set(row.lessonId, {
                        ...prev,
                        passed: prev.passed || Boolean(quiz.passed),
                    });
                }
            }
        }
        const rows = visible.map((l) => {
            const { settings } = parseQuizPayload(l);
            const passingScore =
                settings.passingScore != null ? Number(settings.passingScore) : 70;
            const raw = quizResultById.get(l.id);
            const myResult = raw && raw.attempts > 0
                ? {
                    score: raw.score,
                    attempts: raw.attempts,
                    passed: raw.passed || raw.score >= passingScore,
                }
                : null;
            return mapQuizRow(l, l.chapter.course, l.chapter, { myResult });
        });
        return { groups: groupQuizzesByCourseChapter(rows) };
    },
    async listForEducator(userId, role) {
        const { requireMathapexTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')));
        await requireMathapexTenant();
        const tenantId = (0, tenant_context_1.getTenantId)();
        let courseFilter = {};
        if (role === 'ADMIN' || role === 'TEACHER') {
            courseFilter = tenantId ? { tenantId } : {};
        }
        else {
            courseFilter = { instructorId: userId };
        }
        const lessons = await fetchQuizLessons({
            chapter: { course: courseFilter },
        });
        const rows = lessons.map((l) => mapQuizRow(l, l.chapter.course, l.chapter));
        return { groups: groupQuizzesByCourseChapter(rows) };
    },
    async getQuizDetail(lessonId, userId, role) {
        const { requireMathapexTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/mathapex')));
        await requireMathapexTenant();
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            include: {
                chapter: {
                    include: {
                        course: {
                            select: {
                                id: true,
                                title: true,
                                titleAr: true,
                                instructorId: true,
                            },
                        },
                    },
                },
            },
        });
        if (!lesson || !isHomeworkQuizLesson(lesson))
            throw new Error('QUIZ_NOT_FOUND');
        if (role !== 'ADMIN' && role !== 'TEACHER' && lesson.chapter.course.instructorId !== userId)
            throw new Error('FORBIDDEN');
        const { questions, settings } = parseQuizPayload(lesson);
        const source = lesson.type === 'QUIZ' ? lesson.content : lesson.attachedQuiz;
        let instructions = '';
        try {
            if (source?.trim()) {
                const parsed = JSON.parse(source);
                if (typeof parsed?.instructions === 'string')
                    instructions = parsed.instructions;
            }
        }
        catch { /* ignore */ }
        return {
            ...mapQuizRow(lesson, lesson.chapter.course, lesson.chapter),
            lessonType: lesson.type,
            instructions,
            questions,
            assigneeStudentIds: Array.isArray(settings.assigneeStudentIds) ? settings.assigneeStudentIds : [],
        };
    },
    async updateQuiz(lessonId, data, userId, role) {
        const detail = await exports.homeworkQuizzesService.getQuizDetail(lessonId, userId, role);
        const lesson = await database_1.default.lesson.findUnique({ where: { id: lessonId } });
        if (!lesson)
            throw new Error('QUIZ_NOT_FOUND');
        const { questions: existingQuestions, settings: existingSettings } = parseQuizPayload(lesson);
        const source = lesson.type === 'QUIZ' ? lesson.content : lesson.attachedQuiz;
        const nextSettings = {
            ...existingSettings,
            ...(data.settings && typeof data.settings === 'object' ? data.settings : {}),
        };
        const nextQuestions = Array.isArray(data.questions) ? data.questions : existingQuestions;
        const contentStr = serializeQuizPayload(nextQuestions, nextSettings, source, lesson.type);
        const updateData = {
            title: data.title ?? lesson.title,
            titleAr: data.titleAr ?? lesson.titleAr,
            isPublished: typeof data.isPublished === 'boolean' ? data.isPublished : lesson.isPublished,
            duration: typeof data.duration === 'number' ? data.duration : lesson.duration,
        };
        if (lesson.type === 'QUIZ') {
            updateData.content = contentStr;
        }
        else {
            updateData.attachedQuiz = contentStr;
        }
        if (typeof data.instructions === 'string') {
            try {
                const parsed = JSON.parse(contentStr);
                parsed.instructions = data.instructions;
                const updated = JSON.stringify(parsed);
                if (lesson.type === 'QUIZ')
                    updateData.content = updated;
                else
                    updateData.attachedQuiz = updated;
            }
            catch { /* ignore */ }
        }
        await database_1.default.$transaction(async (tx) => {
            await tx.lesson.update({ where: { id: lessonId }, data: updateData });
            const syncSource = lesson.type === 'QUIZ' ? updateData.content : updateData.attachedQuiz;
            if (syncSource)
                await admin_service_1.adminService._syncLessonQuizToTable(tx, lessonId, syncSource);
        });
        const updatedLesson = await database_1.default.lesson.findUnique({ where: { id: lessonId } });
        if (updatedLesson?.type === 'QUIZ' && updatedLesson.content?.trim()) {
            try {
                await admin_service_1.adminService._syncCourseQuizToMathApexTestLibrary(detail.courseId, updatedLesson);
            }
            catch (err) {
                console.error('[homework-quizzes update sync]', lessonId, err);
            }
        }
        const becamePublished =
            updateData.isPublished === true && lesson.isPublished !== true;
        if (becamePublished && updatedLesson) {
            await notifyStudentsOfPublishedQuiz(
                updatedLesson,
                {
                    id: detail.courseId,
                    title: detail.course?.title,
                    titleAr: detail.course?.titleAr,
                },
                nextSettings,
            );
        }
        return exports.homeworkQuizzesService.getQuizDetail(lessonId, userId, role);
    },
    async cloneQuiz(lessonId, data, userId, role) {
        const source = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            include: {
                chapter: {
                    include: { course: { select: { id: true, title: true, titleAr: true, instructorId: true } } },
                },
            },
        });
        if (!source || !isHomeworkQuizLesson(source))
            throw new Error('QUIZ_NOT_FOUND');
        if (role !== 'ADMIN' && source.chapter.course.instructorId !== userId)
            throw new Error('FORBIDDEN');
        const targetChapterId = data.chapterId || source.chapterId;
        const targetChapter = await database_1.default.chapter.findFirst({
            where: { id: targetChapterId, courseId: source.chapter.course.id },
        });
        if (!targetChapter)
            throw new Error('CHAPTER_NOT_FOUND');
        const { questions, settings } = parseQuizPayload(source);
        const clonedQuestions = regenerateQuestionIds(questions);
        const clonedSettings = { ...settings, assignedOnly: false, assigneeStudentIds: [] };
        const sourceStr = source.type === 'QUIZ' ? source.content : source.attachedQuiz;
        const contentStr = serializeQuizPayload(clonedQuestions, clonedSettings, sourceStr, 'QUIZ');
        const maxOrder = await database_1.default.lesson.aggregate({
            where: { chapterId: targetChapterId },
            _max: { order: true },
        });
        const newTitle = data.title?.trim() || `${source.title} (Copy)`;
        const newTitleAr = data.titleAr?.trim() || (source.titleAr ? `${source.titleAr} (نسخة)` : newTitle);
        const created = await database_1.default.$transaction(async (tx) => {
            const lesson = await tx.lesson.create({
                data: {
                    chapterId: targetChapterId,
                    title: newTitle,
                    titleAr: newTitleAr,
                    type: 'QUIZ',
                    content: contentStr,
                    duration: source.duration ?? 0,
                    isPublished: data.isPublished === true,
                    isFree: source.isFree ?? false,
                    order: (maxOrder._max.order ?? -1) + 1,
                },
            });
            await admin_service_1.adminService._syncLessonQuizToTable(tx, lesson.id, contentStr);
            return lesson;
        });
        try {
            await admin_service_1.adminService._syncCourseQuizToMathApexTestLibrary(source.chapter.course.id, created);
        }
        catch (err) {
            console.error('[homework-quizzes clone sync]', created.id, err);
        }
        if (created.isPublished) {
            await notifyStudentsOfPublishedQuiz(
                created,
                {
                    id: source.chapter.course.id,
                    title: source.chapter.course.title,
                    titleAr: source.chapter.course.titleAr,
                },
                clonedSettings,
            );
        }
        return { id: created.id, title: created.title, titleAr: created.titleAr, courseId: source.chapter.course.id };
    },
    async getAssignees(lessonId, userId, role) {
        const detail = await exports.homeworkQuizzesService.getQuizDetail(lessonId, userId, role);
        return {
            assignedOnly: detail.assignedOnly,
            assignees: (detail.assigneeStudentIds ?? []).map((studentId) => ({ studentId })),
        };
    },
    async setAssignees(lessonId, studentIds, assignedOnly, userId, role) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            include: {
                chapter: {
                    include: {
                        course: {
                            select: { id: true, title: true, titleAr: true, instructorId: true },
                        },
                    },
                },
            },
        });
        if (!lesson || !isHomeworkQuizLesson(lesson))
            throw new Error('QUIZ_NOT_FOUND');
        if (role !== 'ADMIN' && role !== 'TEACHER' && lesson.chapter.course.instructorId !== userId)
            throw new Error('FORBIDDEN');
        if (assignedOnly && (!studentIds || studentIds.length === 0))
            throw new Error('ASSIGNEES_REQUIRED');
        const uniqueIds = [...new Set((studentIds ?? []).filter(Boolean))];
        const { questions, settings } = parseQuizPayload(lesson);
        const prevAssignees = new Set(
            Array.isArray(settings.assigneeStudentIds) ? settings.assigneeStudentIds.filter(Boolean) : [],
        );
        const nextSettings = {
            ...settings,
            assignedOnly: !!assignedOnly,
            assigneeStudentIds: assignedOnly ? uniqueIds : [],
        };
        const source = lesson.type === 'QUIZ' ? lesson.content : lesson.attachedQuiz;
        const contentStr = serializeQuizPayload(questions, nextSettings, source, lesson.type);
        const updateData = lesson.type === 'QUIZ'
            ? { content: contentStr }
            : { attachedQuiz: contentStr };
        await database_1.default.lesson.update({ where: { id: lessonId }, data: updateData });
        // Notify newly assigned students when the quiz is already published.
        if (lesson.isPublished && assignedOnly && uniqueIds.length > 0) {
            const newlyAssigned = uniqueIds.filter((id) => !prevAssignees.has(id));
            if (newlyAssigned.length > 0) {
                try {
                    const { notifyStudentsNewQuiz } = await Promise.resolve().then(() => __importStar(require('../../services/notification.service')));
                    await notifyStudentsNewQuiz({
                        studentIds: newlyAssigned,
                        quizTitle: lesson.title,
                        quizTitleAr: lesson.titleAr,
                        courseTitle: lesson.chapter.course.title,
                        courseTitleAr: lesson.chapter.course.titleAr,
                        courseId: lesson.chapter.course.id,
                        lessonId: lesson.id,
                    });
                }
                catch (err) {
                    console.error('[homework-quizzes setAssignees notify]', lessonId, err);
                }
            }
        }
        return {
            assignedOnly: !!assignedOnly,
            assignees: uniqueIds.map((studentId) => ({ studentId })),
        };
    },
};
