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
exports.lessonsService = void 0;
const database_1 = __importDefault(require("../../config/database"));
const courses_service_1 = require("../courses/courses.service");
const enrollment_access_1 = require("../../utils/enrollment-access");
const resolve_upload_path_1 = require("../../utils/resolve-upload-path");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const normalizeDay = (value = new Date()) => {
    const day = new Date(value);
    day.setHours(0, 0, 0, 0);
    return day;
};
async function markLessonAttendanceAsPresent(_params) {
    // AttendanceRecord is keyed by classStudentId in Prisma; enrollment-based writes are not supported yet.
    return;
}
const ACTIVE_ENROLLMENT_STATUSES = ['ACTIVE', 'COMPLETED', 'active', 'completed'];
exports.lessonsService = {
    async listByChapter(chapterId) {
        return database_1.default.lesson.findMany({
            where: { chapterId },
            orderBy: { order: 'asc' },
        });
    },
    async create(chapterId, userId, input, file) {
        const chapter = await database_1.default.chapter.findUnique({
            where: { id: chapterId },
            include: { course: true },
        });
        if (!chapter || chapter.course.instructorId !== userId)
            return null;
        let videoUrl;
        let videoSize;
        if (input.videoUrl) {
            videoUrl = input.videoUrl;
            videoSize = input.videoSize;
        }
        else if (file?.filename) {
            videoUrl = `uploads/${file.filename}`;
            videoSize = file.size ? file.size / (1024 * 1024) : undefined;
        }
        const maxOrder = await database_1.default.lesson.aggregate({
            where: { chapterId },
            _max: { order: true },
        });
        const order = input.order ?? (maxOrder._max.order ?? -1) + 1;
        const lesson = await database_1.default.lesson.create({
            data: {
                title: input.title,
                titleAr: input.titleAr,
                description: input.description,
                type: input.type || 'VIDEO',
                order,
                duration: input.duration ?? 0,
                content: input.content,
                pdfUrl: input.pdfUrl,
                isFree: input.isFree ?? false,
                isDownloadable: input.isDownloadable ?? false,
                isPreview: input.isPreview ?? false,
                chapterId,
                videoUrl,
                videoSize,
            },
        });
        if (videoSize) {
            await courses_service_1.coursesService.recalculateTotalVideoSize(chapter.courseId);
        }
        return lesson;
    },
    async update(id, userId, input) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id },
            include: { chapter: { include: { course: true } } },
        });
        if (!lesson || lesson.chapter.course.instructorId !== userId)
            return null;
        return database_1.default.lesson.update({
            where: { id },
            data: input,
        });
    },
    async delete(id, userId) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id },
            include: { chapter: { include: { course: true } } },
        });
        if (!lesson || lesson.chapter.course.instructorId !== userId)
            return null;
        await database_1.default.lesson.delete({ where: { id } });
        if (lesson.videoSize) {
            await courses_service_1.coursesService.recalculateTotalVideoSize(lesson.chapter.courseId);
        }
        return true;
    },
    async complete(lessonId, userId) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            include: { chapter: { include: { course: true } } },
        });
        if (!lesson)
            return null;
        const enrollment = await database_1.default.enrollment.findFirst({
            where: {
                userId,
                courseId: lesson.chapter.courseId,
                status: { in: [...ACTIVE_ENROLLMENT_STATUSES] },
            },
        });
        if (!enrollment)
            return null;
        if (!(0, enrollment_access_1.isEnrollmentAccessCurrentlyValid)(enrollment)) {
            return { error: 'ACCESS_EXPIRED' };
        }
        await markLessonAttendanceAsPresent({
            enrollmentId: enrollment.id,
            lessonId,
            chapterId: lesson.chapterId,
            markedById: userId,
            source: 'lesson_complete',
        });
        const progress = await database_1.default.lessonProgress.upsert({
            where: {
                userId_lessonId: { userId, lessonId },
            },
            create: {
                userId,
                lessonId,
                completed: true,
                completedAt: new Date(),
            },
            update: {
                completed: true,
                completedAt: new Date(),
            },
        });
        const totalLessons = await database_1.default.lesson.count({
            where: { chapter: { courseId: lesson.chapter.courseId } },
        });
        const completedLessons = await database_1.default.lessonProgress.count({
            where: {
                userId,
                completed: true,
                lesson: { chapter: { courseId: lesson.chapter.courseId } },
            },
        });
        const progressPercent = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;
        const now = new Date();
        await database_1.default.enrollment.update({
            where: { id: enrollment.id },
            data: {
                progress: progressPercent,
                // Keep status ACTIVE so finishing the course does not revoke access.
                ...(progressPercent >= 100 ? { completedAt: now } : {}),
            },
        });
        if (progressPercent >= 100) {
            const course = lesson.chapter.course;
            if (course?.certificateTemplateId) {
                const { certificatesService } = await Promise.resolve().then(() => __importStar(require('../certificates/certificates.service')));
                await certificatesService.issue(userId, lesson.chapter.courseId, undefined, course.certificateTemplateId);
            }
        }
        return progress;
    },
    async getNotes(lessonId, userId) {
        const note = await database_1.default.lessonNote.findUnique({
            where: {
                userId_lessonId: { userId, lessonId },
            },
        });
        return note;
    },
    async saveNotes(lessonId, userId, content) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            include: { chapter: { include: { course: true } } },
        });
        if (!lesson)
            return null;
        const enrollment = await database_1.default.enrollment.findFirst({
            where: {
                userId,
                courseId: lesson.chapter.courseId,
                status: { in: [...ACTIVE_ENROLLMENT_STATUSES] },
            },
        });
        if (!enrollment)
            return null;
        if (!(0, enrollment_access_1.isEnrollmentAccessCurrentlyValid)(enrollment)) {
            return { error: 'ACCESS_EXPIRED' };
        }
        return database_1.default.lessonNote.upsert({
            where: {
                userId_lessonId: { userId, lessonId },
            },
            create: { userId, lessonId, content },
            update: { content },
        });
    },
    async getQuiz(lessonId) {
        const lessonMeta = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            select: {
                content: true,
                type: true,
                attachedQuiz: true,
                title: true,
                titleAr: true,
            },
        });
        if (!lessonMeta)
            return { questions: [], settings: {}, title: null, titleAr: null };
        let quizzes = await database_1.default.quiz.findMany({
            where: { lessonId },
            orderBy: { order: 'asc' },
        });
        const contentSource = lessonMeta.type === 'QUIZ' ? lessonMeta.content : lessonMeta.attachedQuiz;
        let contentQuestions = [];
        let settings = {};
        if (contentSource) {
            try {
                const parsed = JSON.parse(contentSource);
                contentQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];
                if (parsed?.settings && typeof parsed.settings === 'object') {
                    settings = parsed.settings;
                }
            }
            catch {
                contentQuestions = [];
            }
        }
        const buildSynthetic = (q, i) => {
            const opts = Array.isArray(q.options) ? q.options : [];
            const correctOpt = opts.find((o) => o.isCorrect) || opts[0];
            const rawType = String(q.type ?? 'multiple_choice').replace('mcq', 'multiple_choice');
            return {
                id: q.id || `q-${i}`,
                lessonId,
                examId: null,
                question: q.question ?? q.questionAr ?? '',
                questionAr: q.questionAr ?? null,
                questionImageUrl: q.questionImageUrl || q.image || null,
                type: rawType,
                options: typeof q.options === 'string' ? q.options : JSON.stringify(q.options ?? []),
                correctAnswer: correctOpt ? String(correctOpt.id ?? '') : String(q.correctAnswer || ''),
                points: 1,
                order: i,
                answerExplanation: q.answerExplanation ?? null,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
        };
        if (contentQuestions.length > 0) {
            const sortedContent = [...contentQuestions]
                .map((q, index) => ({ q, index }))
                .sort((a, b) => {
                const ao = typeof a.q?.order === 'number' ? a.q.order : a.index;
                const bo = typeof b.q?.order === 'number' ? b.q.order : b.index;
                if (ao !== bo)
                    return ao - bo;
                return a.index - b.index;
            })
                .map(({ q }) => q);
            const quizzesById = new Map(quizzes.map((row) => [String(row.id), row]));
            const quizzesByOrder = [...quizzes].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            const ordered = sortedContent.map((q, i) => {
                // Content question ids are often short (e.g. "vi74fws1"); Quiz rows use UUIDs.
                // Match by id first, then by order so the client submits a real Quiz UUID.
                const dbRow = (q.id ? quizzesById.get(String(q.id)) : undefined) ||
                    quizzesByOrder.find((row) => (row.order ?? -1) === i) ||
                    quizzesByOrder[i];
                const base = dbRow ?? buildSynthetic(q, i);
                return {
                    ...base,
                    contentId: q.id ? String(q.id) : undefined,
                    order: i,
                    questionImageUrl: q.questionImageUrl || q.image || base.questionImageUrl || null,
                    answerExplanation: q.answerExplanation || base.answerExplanation || null,
                    options: Array.isArray(q.options)
                        ? JSON.stringify(q.options)
                        : (base.options ?? JSON.stringify([])),
                    type: String(q.type ?? base.type ?? 'multiple_choice').replace('mcq', 'multiple_choice'),
                };
            });
            return {
                questions: ordered,
                settings,
                title: lessonMeta.title || null,
                titleAr: lessonMeta.titleAr || null,
            };
        }
        const lessonTitle = {
            title: lessonMeta.title || null,
            titleAr: lessonMeta.titleAr || null,
        };
        if (quizzes.length === 0) {
            return { questions: [], settings, ...lessonTitle };
        }
        return {
            questions: [...quizzes].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
            settings,
            ...lessonTitle,
        };
    },
    async submitQuiz(lessonId, userId, quizId, answer) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            include: { chapter: { include: { course: true } } },
        });
        if (!lesson)
            return null;
        const enrollment = await database_1.default.enrollment.findFirst({
            where: {
                userId,
                courseId: lesson.chapter.courseId,
                status: { in: [...ACTIVE_ENROLLMENT_STATUSES] },
            },
        });
        if (!enrollment)
            return null;
        if (!(0, enrollment_access_1.isEnrollmentAccessCurrentlyValid)(enrollment)) {
            return { error: 'ACCESS_EXPIRED' };
        }
        await markLessonAttendanceAsPresent({
            enrollmentId: enrollment.id,
            lessonId,
            chapterId: lesson.chapterId,
            markedById: userId,
            source: 'quiz_submit',
        });
        const { isQuestionAnswerCorrect } = require('../../utils/grade-text-answer');
        const isAnswerCorrectForQuiz = (row, ans) => {
            return isQuestionAnswerCorrect({
                type: String(row.type || 'multiple_choice').replace('mcq', 'multiple_choice'),
                options: row.options,
                correctAnswer: row.correctAnswer,
            }, ans);
        };
        let quiz = await database_1.default.quiz.findFirst({
            where: { id: quizId, lessonId },
        });
        // Frontend often sends content JSON question ids (e.g. "vi74fws1"), not Quiz UUIDs.
        if (!quiz) {
            try {
                const contentSource = lesson.type === 'QUIZ' ? lesson.content : lesson.attachedQuiz;
                const parsed = JSON.parse(String(contentSource || '{}'));
                const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
                const sorted = [...questions]
                    .map((q, index) => ({ q, index }))
                    .sort((a, b) => {
                    const ao = typeof a.q?.order === 'number' ? a.q.order : a.index;
                    const bo = typeof b.q?.order === 'number' ? b.q.order : b.index;
                    if (ao !== bo)
                        return ao - bo;
                    return a.index - b.index;
                })
                    .map(({ q }) => q);
                const idxFromId = Number(String(quizId).replace(/^q-/, ''));
                let idx = sorted.findIndex((qq) => String(qq.id || '').trim() === String(quizId).trim());
                if (idx < 0 && Number.isFinite(idxFromId) && idxFromId >= 0 && idxFromId < sorted.length) {
                    idx = idxFromId;
                }
                if (idx >= 0) {
                    const rows = await database_1.default.quiz.findMany({
                        where: { lessonId },
                        orderBy: { order: 'asc' },
                    });
                    quiz = rows.find((r) => (r.order ?? -1) === idx) || rows[idx] || null;
                }
            }
            catch {
                quiz = null;
            }
        }
        if (quiz) {
            const isCorrect = isAnswerCorrectForQuiz(quiz, answer);
            const score = isCorrect ? quiz.points : 0;
            const attempt = await database_1.default.quizAttempt.create({
                data: {
                    userId,
                    quizId: quiz.id,
                    answer,
                    isCorrect,
                    score,
                },
            });
            return { attempt, isCorrect, score };
        }
        // Fallback for lessons whose quiz is stored in lesson.content / attachedQuiz JSON and not in quiz table.
        try {
            const contentSource = lesson.type === 'QUIZ' ? lesson.content : (lesson.attachedQuiz || lesson.content);
            const parsed = JSON.parse(String(contentSource || '{}'));
            const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
            const idxFromId = Number(String(quizId).replace(/^q-/, ''));
            const q = questions.find((qq) => String(qq.id || '').trim() === String(quizId).trim()) ||
                (Number.isFinite(idxFromId) && idxFromId >= 0 ? questions[idxFromId] : undefined);
            if (!q)
                return null;
            const isCorrect = isAnswerCorrectForQuiz({
                type: q.type,
                options: q.options,
                correctAnswer: q.correctAnswer || q.correctAnswerText,
            }, answer);
            return {
                attempt: null,
                isCorrect,
                score: isCorrect ? 1 : 0,
            };
        }
        catch {
            return null;
        }
    },

    async getProgressData(lessonId, userId) {
        const progress = await database_1.default.lessonProgress.findUnique({
            where: { userId_lessonId: { userId, lessonId } },
        });
        let progressData = null;
        if (progress?.progressData) {
            try {
                progressData = JSON.parse(progress.progressData);
            }
            catch {
                progressData = null;
            }
        }
        return {
            progressData,
            completed: Boolean(progress?.completed),
            watchTime: Number(progress?.watchTime || 0),
        };
    },
    async saveProgressData(lessonId, userId, progressData) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            include: { chapter: { include: { course: true } } },
        });
        if (!lesson)
            return null;
        const enrollment = await database_1.default.enrollment.findFirst({
            where: {
                userId,
                courseId: lesson.chapter.courseId,
                status: { in: [...ACTIVE_ENROLLMENT_STATUSES] },
            },
        });
        if (!enrollment)
            return null;
        if (!(0, enrollment_access_1.isEnrollmentAccessCurrentlyValid)(enrollment)) {
            return { error: 'ACCESS_EXPIRED' };
        }
        const existing = await database_1.default.lessonProgress.findUnique({
            where: { userId_lessonId: { userId, lessonId } },
        });
        let merged = progressData && typeof progressData === 'object' ? { ...progressData } : {};
        if (existing?.progressData) {
            try {
                const prev = JSON.parse(existing.progressData);
                if (prev && typeof prev === 'object') {
                    // Preserve server-owned quiz attempt block unless caller is not overwriting via finishQuiz
                    merged = { ...prev, ...merged };
                    if (prev.quiz && merged.quiz == null)
                        merged.quiz = prev.quiz;
                }
            }
            catch { }
        }
        const serialized = JSON.stringify(merged);
        return database_1.default.lessonProgress.upsert({
            where: { userId_lessonId: { userId, lessonId } },
            create: { userId, lessonId, progressData: serialized },
            update: { progressData: serialized },
        });
    },
    async getQuizAttemptStatus(lessonId, userId) {
        const quiz = await this.getQuiz(lessonId);
        const settings = (quiz && quiz.settings) || {};
        const [progressRow, assessmentAttempts] = await Promise.all([
            database_1.default.lessonProgress.findUnique({
                where: { userId_lessonId: { userId, lessonId } },
            }),
            database_1.default.assessmentAttempt.findMany({
                where: {
                    studentId: userId,
                    assessmentType: 'QUIZ',
                    assessmentId: lessonId,
                },
                select: {
                    attemptNumber: true,
                    scorePercent: true,
                },
                orderBy: { attemptNumber: 'desc' },
                take: 20,
            }),
        ]);
        let progressData = null;
        if (progressRow?.progressData) {
            try {
                progressData = JSON.parse(progressRow.progressData);
            }
            catch {
                progressData = null;
            }
        }
        const policy = require('../../utils/quiz-attempt-policy');
        let attemptProgress = policy.parseQuizAttemptProgress(progressData);
        // Fall back to AssessmentAttempt rows when lessonProgress.quiz is missing
        // (legacy / partial writes) so score + retake gating still work on learning cards.
        if (attemptProgress.attempts <= 0 && assessmentAttempts.length > 0) {
            const latest = assessmentAttempts[0];
            const scores = assessmentAttempts
                .map((a) => Number(a.scorePercent))
                .filter((n) => Number.isFinite(n));
            const lastScore = Number(latest.scorePercent) || 0;
            const bestScore = scores.length ? Math.max(...scores) : lastScore;
            const normalizedSettings = policy.normalizeQuizAttemptSettings(settings);
            attemptProgress = {
                attempts: Math.max(0, Number(latest.attemptNumber) || assessmentAttempts.length),
                lastScore,
                bestScore,
                passed: bestScore >= normalizedSettings.passingScore || lastScore >= normalizedSettings.passingScore,
                history: assessmentAttempts
                    .slice()
                    .reverse()
                    .map((a) => ({
                    score: Number(a.scorePercent) || 0,
                    at: '',
                })),
            };
        }
        else if (assessmentAttempts.length > 0 && attemptProgress.attempts > 0) {
            const latest = assessmentAttempts[0];
            const attemptFromRows = Math.max(0, Number(latest.attemptNumber) || assessmentAttempts.length);
            if (attemptFromRows > attemptProgress.attempts) {
                const lastScore = Number(latest.scorePercent) || 0;
                const normalizedSettings = policy.normalizeQuizAttemptSettings(settings);
                attemptProgress = {
                    ...attemptProgress,
                    attempts: attemptFromRows,
                    lastScore,
                    bestScore: Math.max(attemptProgress.bestScore, lastScore),
                    passed: attemptProgress.passed || lastScore >= normalizedSettings.passingScore,
                };
            }
        }
        const gate = policy.canStartQuizAttempt(settings, attemptProgress);
        const normalized = policy.normalizeQuizAttemptSettings(settings);
        return {
            settings: normalized,
            progress: attemptProgress,
            canAttempt: gate.allowed,
            reason: gate.reason,
            completed: Boolean(progressRow?.completed),
        };
    },
    async finishQuizAttempt(lessonId, userId, scorePercent, extras = {}) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonId },
            include: { chapter: { include: { course: true } } },
        });
        if (!lesson)
            return null;
        const enrollment = await database_1.default.enrollment.findFirst({
            where: {
                userId,
                courseId: lesson.chapter.courseId,
                status: { in: [...ACTIVE_ENROLLMENT_STATUSES] },
            },
        });
        if (!enrollment)
            return null;
        if (!(0, enrollment_access_1.isEnrollmentAccessCurrentlyValid)(enrollment)) {
            return { error: 'ACCESS_EXPIRED' };
        }
        const quizPayload = await this.getQuiz(lessonId);
        const settings = (quizPayload && quizPayload.settings) || {};
        const policy = require('../../utils/quiz-attempt-policy');
        const existing = await database_1.default.lessonProgress.findUnique({
            where: { userId_lessonId: { userId, lessonId } },
        });
        let progressData = null;
        if (existing?.progressData) {
            try {
                progressData = JSON.parse(existing.progressData);
            }
            catch {
                progressData = null;
            }
        }
        const prev = policy.parseQuizAttemptProgress(progressData);
        const gate = policy.canStartQuizAttempt(settings, prev);
        if (!gate.allowed) {
            return {
                error: gate.reason === 'passed' ? 'ALREADY_PASSED' : 'MAX_ATTEMPTS',
                status: await this.getQuizAttemptStatus(lessonId, userId),
            };
        }
        const next = policy.applyQuizAttemptResult(settings, prev, scorePercent);
        const merged = policy.mergeQuizProgressIntoData(progressData, next);
        const normalized = policy.normalizeQuizAttemptSettings(settings);
        const shouldComplete = next.passed || !normalized.requiredToContinue;
        const progress = await database_1.default.lessonProgress.upsert({
            where: { userId_lessonId: { userId, lessonId } },
            create: {
                userId,
                lessonId,
                progressData: JSON.stringify(merged),
                completed: shouldComplete,
                completedAt: shouldComplete ? new Date() : null,
            },
            update: {
                progressData: JSON.stringify(merged),
                ...(shouldComplete
                    ? { completed: true, completedAt: existing?.completedAt || new Date() }
                    : {}),
            },
        });
        if (shouldComplete && !existing?.completed) {
            // Reuse complete side-effects (enrollment %, certificates) without double-upsert issues
            try {
                await this.complete(lessonId, userId, true);
            }
            catch { }
        }
        const tenantId = lesson.chapter?.course?.tenantId;
        if (tenantId) {
            try {
                const { deriveQuizAttemptCounts } = require('../../lib/quiz-attempt-counts');
                const { isQuestionAnswerCorrect } = require('../../utils/grade-text-answer');
                const questions = Array.isArray(quizPayload?.questions) ? quizPayload.questions : [];
                const questionCount = questions.length;
                const answersMap =
                    extras?.answers && typeof extras.answers === 'object' && !Array.isArray(extras.answers)
                        ? extras.answers
                        : null;
                const timings =
                    extras?.questionTimings && typeof extras.questionTimings === 'object'
                        ? extras.questionTimings
                        : {};
                const clientCorrect =
                    extras?.correctCount != null && Number.isFinite(Number(extras.correctCount))
                        ? Math.max(0, Math.round(Number(extras.correctCount)))
                        : null;
                const clientTotal =
                    extras?.totalQuestions != null && Number.isFinite(Number(extras.totalQuestions))
                        ? Math.max(0, Math.round(Number(extras.totalQuestions)))
                        : null;
                let graded = null;
                let correctFromAnswers = null;
                let wrongFromAnswers = null;
                let matchedAnswerCount = 0;
                if (answersMap && questions.length) {
                    graded = {};
                    correctFromAnswers = 0;
                    wrongFromAnswers = 0;
                    for (const q of questions) {
                        const qid = String(q.id);
                        const contentId = q.contentId != null ? String(q.contentId) : null;
                        const answerRaw =
                            answersMap[qid] != null
                                ? answersMap[qid]
                                : contentId && answersMap[contentId] != null
                                    ? answersMap[contentId]
                                    : '';
                        const answer = answerRaw != null ? String(answerRaw) : '';
                        if (answer.trim()) matchedAnswerCount += 1;
                        let options = q.options;
                        if (typeof options === 'string') {
                            try {
                                options = JSON.parse(options);
                            }
                            catch {
                                options = [];
                            }
                        }
                        const isCorrect = answer
                            ? isQuestionAnswerCorrect(
                                {
                                    type: String(q.type || 'multiple_choice').replace('mcq', 'multiple_choice'),
                                    options,
                                    correctAnswer: q.correctAnswer,
                                },
                                answer,
                            )
                            : false;
                        if (answer) {
                            if (isCorrect) correctFromAnswers += 1;
                            else wrongFromAnswers += 1;
                        }
                        const timeSpentSec =
                            timings[qid] != null && Number.isFinite(Number(timings[qid]))
                                ? Math.max(0, Math.round(Number(timings[qid])))
                                : contentId && timings[contentId] != null && Number.isFinite(Number(timings[contentId]))
                                    ? Math.max(0, Math.round(Number(timings[contentId])))
                                    : undefined;
                        graded[qid] = {
                            answer: answer || null,
                            correct: isCorrect,
                            ...(timeSpentSec != null ? { timeSpentSec } : {}),
                        };
                    }
                }
                const totalScoreBase = Math.max(questionCount, clientTotal || 0);
                let counts;
                if (correctFromAnswers != null && matchedAnswerCount > 0 && totalScoreBase > 0) {
                    counts = {
                        correctCount: correctFromAnswers,
                        wrongCount: wrongFromAnswers ?? 0,
                        unansweredCount: Math.max(
                            0,
                            totalScoreBase - correctFromAnswers - (wrongFromAnswers ?? 0),
                        ),
                        earnedScore: correctFromAnswers,
                        totalScore: totalScoreBase,
                        scorePercent: Math.round((correctFromAnswers / totalScoreBase) * 100),
                    };
                }
                else if (clientCorrect != null && clientTotal != null && clientTotal > 0) {
                    const correctCount = Math.min(clientCorrect, clientTotal);
                    counts = {
                        correctCount,
                        wrongCount: Math.max(0, clientTotal - correctCount),
                        unansweredCount: 0,
                        earnedScore: correctCount,
                        totalScore: clientTotal,
                        scorePercent: Math.round((correctCount / clientTotal) * 100),
                    };
                }
                else {
                    counts = deriveQuizAttemptCounts(next.lastScore, totalScoreBase || questionCount);
                }
                // Prefer student player totals when provided so admin matches the student result screen.
                if (clientCorrect != null && clientTotal != null && clientTotal > 0) {
                    const correctCount = Math.min(clientCorrect, clientTotal);
                    counts = {
                        ...counts,
                        correctCount,
                        wrongCount: Math.max(0, clientTotal - correctCount),
                        unansweredCount: 0,
                        earnedScore: correctCount,
                        totalScore: clientTotal,
                        scorePercent: Math.round((correctCount / clientTotal) * 100),
                    };
                }
                let startedAt = extras?.startedAt ?? null;
                if (startedAt != null) {
                    const parsed =
                        startedAt instanceof Date
                            ? startedAt
                            : new Date(typeof startedAt === 'number' ? startedAt : String(startedAt));
                    startedAt = Number.isNaN(parsed.getTime()) ? null : parsed;
                }
                if (!startedAt) {
                    const timingsSum = Object.values(timings).reduce((sum, v) => {
                        const n = Number(v);
                        return sum + (Number.isFinite(n) && n > 0 ? n : 0);
                    }, 0);
                    if (timingsSum > 0) {
                        startedAt = new Date(Date.now() - Math.round(timingsSum) * 1000);
                    }
                }
                const { recordAssessmentAttemptAndPoints } = await Promise.resolve().then(() => __importStar(require('../../lib/assessment-points.service')));
                await recordAssessmentAttemptAndPoints({
                    tenantId,
                    studentId: userId,
                    assessmentType: 'QUIZ',
                    assessmentId: lessonId,
                    courseId: lesson.chapter.courseId,
                    title: lesson.title || lesson.titleAr || 'Lesson Quiz',
                    attemptNumber: next.attempts,
                    startedAt,
                    scorePercent: counts.scorePercent,
                    earnedScore: counts.earnedScore,
                    totalScore: counts.totalScore,
                    correctCount: counts.correctCount,
                    wrongCount: counts.wrongCount,
                    unansweredCount: counts.unansweredCount,
                    answers: {
                        scorePercent: next.lastScore,
                        history: next.history ?? [],
                        ...(answersMap ? { answers: answersMap } : {}),
                        ...(graded ? { graded } : {}),
                        ...(Object.keys(timings).length ? { questionTimings: timings } : {}),
                        ...(startedAt ? { startedAt: startedAt.toISOString() } : {}),
                    },
                });
            }
            catch (err) {
                console.error('[finishQuizAttempt] recordAssessmentAttemptAndPoints failed', {
                    lessonId,
                    userId,
                    message: err instanceof Error ? err.message : String(err),
                });
            }
            Promise.resolve()
                .then(() => __importStar(require('../../services/notification.service')))
                .then(async (notification) => {
                const studentName = await notification.resolveStudentDisplayName(userId);
                await notification.notifyAdminsAndInstructorOnSubmission({
                    tenantId,
                    instructorId: lesson.chapter?.course?.instructorId,
                    studentId: userId,
                    studentName,
                    title: lesson.titleAr || lesson.title || 'Quiz',
                    score: next.lastScore,
                    kind: 'quiz',
                    adminLink: '/admin/student-results',
                    instructorLink: '/instructor-dashboard/student-results',
                    teacherLink: '/teacher-dashboard/student-results',
                });
            })
                .catch((err) => {
                console.error('[finishQuizAttempt] notify staff failed', err);
            });
        }
        const status = {
            settings: normalized,
            progress: next,
            canAttempt: policy.canStartQuizAttempt(settings, next).allowed,
            reason: policy.canStartQuizAttempt(settings, next).reason,
            completed: Boolean(progress.completed),
        };
        return { status, scorePercent: next.lastScore, passed: next.passed };
    },

    async getDownloadTargetForUser(params) {
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: params.lessonId },
            include: {
                attachments: true,
                chapter: { include: { course: true } },
            },
        });
        if (!lesson)
            return null;
        const role = String(params.userRole || '').toUpperCase();
        const bypassForStaff = role === 'ADMIN' || role === 'INSTRUCTOR' || role === 'TEACHER';
        if (!bypassForStaff) {
            if (lesson.isPublished === false || lesson.chapter?.isPublished === false) {
                return null;
            }
            const enrollment = await database_1.default.enrollment.findFirst({
                where: {
                    userId: params.userId,
                    courseId: lesson.chapter.courseId,
                    status: { in: [...ACTIVE_ENROLLMENT_STATUSES] },
                },
            });
            if (!enrollment)
                return null;
            if (!(0, enrollment_access_1.isEnrollmentAccessCurrentlyValid)(enrollment)) {
                return { error: 'ACCESS_EXPIRED' };
            }
        }
        const resolvedKind = params.kind || (params.attachmentId ? 'attachment' : 'pdf');
        if (resolvedKind === 'pdf') {
            if (!lesson.pdfUrl)
                return null;
            if (!lesson.isDownloadable)
                return { error: 'DOWNLOAD_DISABLED' };
            const sourcePath = (0, resolve_upload_path_1.resolveLocalUploadPath)(lesson.pdfUrl);
            if (!sourcePath || !fs_1.default.existsSync(sourcePath))
                return null;
            return {
                sourcePath,
                fileName: path_1.default.basename(sourcePath),
                lessonId: lesson.id,
                kind: 'pdf',
            };
        }
        if (resolvedKind === 'attachment') {
            const attachment = lesson.attachments.find((a) => a.id === params.attachmentId);
            if (!attachment)
                return null;
            if (!lesson.isDownloadable)
                return { error: 'DOWNLOAD_DISABLED' };
            const sourcePath = (0, resolve_upload_path_1.resolveLocalUploadPath)(attachment.url);
            if (!sourcePath || !fs_1.default.existsSync(sourcePath))
                return null;
            return {
                sourcePath,
                fileName: attachment.name || path_1.default.basename(sourcePath),
                lessonId: lesson.id,
                attachmentId: attachment.id,
                kind: 'attachment',
            };
        }
        if (!lesson.videoUrl || !lesson.isDownloadable)
            return null;
        const sourcePath = (0, resolve_upload_path_1.resolveLocalUploadPath)(lesson.videoUrl);
        if (!sourcePath || !fs_1.default.existsSync(sourcePath))
            return null;
        return {
            sourcePath,
            fileName: path_1.default.basename(sourcePath),
            lessonId: lesson.id,
            kind: 'video',
        };
    },
};
//# sourceMappingURL=lessons.service.js.map