"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lessonsController = void 0;
const apiResponse_1 = require("../../utils/apiResponse");
const lessons_service_1 = require("./lessons.service");
exports.lessonsController = {
    async listByChapter(req, res) {
        try {
            const chapterId = (req.params.id ?? req.params.chapterId);
            if (!chapterId)
                return apiResponse_1.ApiResponse.badRequest(res, 'Chapter ID required');
            const id = Array.isArray(chapterId) ? chapterId[0] : chapterId;
            const lessons = await lessons_service_1.lessonsService.listByChapter(id);
            return apiResponse_1.ApiResponse.success(res, lessons);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list lessons', 500);
        }
    },
    async create(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const chapterId = (req.params.id ?? req.params.chapterId);
            if (!chapterId)
                return apiResponse_1.ApiResponse.badRequest(res, 'Chapter ID required');
            const id = Array.isArray(chapterId) ? chapterId[0] : chapterId;
            const body = { ...req.body };
            if (req.file?.filename) {
                body.videoUrl = `uploads/${req.file.filename}`;
                body.videoSize = req.file.size ? req.file.size / (1024 * 1024) : undefined;
            }
            const lesson = await lessons_service_1.lessonsService.create(id, req.user.id, body, req.file);
            if (!lesson)
                return apiResponse_1.ApiResponse.notFound(res, 'Chapter not found');
            return apiResponse_1.ApiResponse.created(res, lesson, 'Lesson created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create lesson', 500);
        }
    },
    async update(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const lesson = await lessons_service_1.lessonsService.update(id, req.user.id, req.body);
            if (!lesson)
                return apiResponse_1.ApiResponse.notFound(res, 'Lesson not found');
            return apiResponse_1.ApiResponse.success(res, lesson, 'Lesson updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update lesson', 500);
        }
    },
    async delete(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await lessons_service_1.lessonsService.delete(id, req.user.id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Lesson not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Lesson deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete lesson', 500);
        }
    },
    async progress(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await lessons_service_1.lessonsService.updateProgress(id, req.user.id, req.body.watchTime);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Lesson not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Progress updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update progress', 500);
        }
    },
    async complete(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const progress = await lessons_service_1.lessonsService.complete(id, req.user.id, req.body?.reachedEnd);
            if (!progress)
                return apiResponse_1.ApiResponse.notFound(res, 'Lesson not found');
            if ('error' in progress) {
                const message = typeof progress.error === 'string' ? progress.error : 'Unable to complete lesson';
                return apiResponse_1.ApiResponse.badRequest(res, message);
            }
            return apiResponse_1.ApiResponse.success(res, progress, 'Lesson marked complete');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to mark lesson complete', 500);
        }
    },
    async getNotes(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const note = await lessons_service_1.lessonsService.getNotes(id, req.user.id);
            return apiResponse_1.ApiResponse.success(res, note ?? { content: '' });
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get notes', 500);
        }
    },
    async saveNotes(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const note = await lessons_service_1.lessonsService.saveNotes(id, req.user.id, req.body.content);
            if (!note)
                return apiResponse_1.ApiResponse.notFound(res, 'Lesson not found');
            return apiResponse_1.ApiResponse.success(res, note, 'Notes saved');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to save notes', 500);
        }
    },
    async getQuiz(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const quizzes = await lessons_service_1.lessonsService.getQuiz(id);
            const settings = quizzes?.settings ?? {};
            const role = String(req.user.role || '').toUpperCase();
            if (role === 'STUDENT' && settings.assignedOnly === true) {
                const assigneeIds = Array.isArray(settings.assigneeStudentIds) ? settings.assigneeStudentIds : [];
                if (!assigneeIds.includes(req.user.id)) {
                    return apiResponse_1.ApiResponse.error(res, 'This quiz is not assigned to you', 403);
                }
            }
            const attemptStatus = await lessons_service_1.lessonsService.getQuizAttemptStatus(id, req.user.id);
            return apiResponse_1.ApiResponse.success(res, { ...quizzes, attemptStatus });
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get quiz', 500);
        }
    },
    async getQuizAttemptStatus(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const status = await lessons_service_1.lessonsService.getQuizAttemptStatus(id, req.user.id);
            return apiResponse_1.ApiResponse.success(res, status);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get quiz attempt status', 500);
        }
    },
    async finishQuizAttempt(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await lessons_service_1.lessonsService.finishQuizAttempt(id, req.user.id, req.body.scorePercent, {
                answers: req.body.answers,
                startedAt: req.body.startedAt,
                questionTimings: req.body.questionTimings,
                correctCount: req.body.correctCount,
                totalQuestions: req.body.totalQuestions,
            });
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Lesson not found');
            if (result.error === 'ACCESS_EXPIRED')
                return apiResponse_1.ApiResponse.error(res, 'Access expired', 403);
            if (result.error === 'MAX_ATTEMPTS')
                return apiResponse_1.ApiResponse.error(res, 'Maximum quiz attempts reached', 403, result);
            if (result.error === 'ALREADY_PASSED')
                return apiResponse_1.ApiResponse.error(res, 'Quiz already passed', 403, result);
            return apiResponse_1.ApiResponse.success(res, result, 'Quiz attempt recorded');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to finish quiz attempt', 500);
        }
    },
    async getProgressData(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await lessons_service_1.lessonsService.getProgressData(id, req.user.id);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get progress data', 500);
        }
    },
    async saveProgressData(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await lessons_service_1.lessonsService.saveProgressData(id, req.user.id, req.body.progressData);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Lesson not found');
            if (result.error === 'HOMEWORK_ALREADY_SUBMITTED') {
                return apiResponse_1.ApiResponse.error(res, 'Homework already submitted', 409);
            }
            return apiResponse_1.ApiResponse.success(res, result, 'Progress data saved');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to save progress data', 500);
        }
    },
    async submitQuiz(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await lessons_service_1.lessonsService.submitQuiz(id, req.user.id, req.body.quizId, req.body.answer);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Quiz not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Quiz submitted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to submit quiz', 500);
        }
    },
    async downloadWatermarked(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const attachmentId = req.params.attachmentId
                ? (Array.isArray(req.params.attachmentId) ? req.params.attachmentId[0] : req.params.attachmentId)
                : undefined;
            const kindRaw = typeof req.query.kind === 'string' ? req.query.kind : undefined;
            const kind = kindRaw === 'attachment' || kindRaw === 'video' || kindRaw === 'pdf'
                ? kindRaw
                : (attachmentId ? 'attachment' : 'pdf');
            const target = await lessons_service_1.lessonsService.getDownloadTargetForUser({
                lessonId: id,
                userId: req.user.id,
                userRole: req.user.role,
                kind,
                attachmentId,
            });
            if (!target)
                return apiResponse_1.ApiResponse.notFound(res, 'File not found');
            if (target.error === 'DOWNLOAD_DISABLED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Download is disabled for this lesson');
            }
            if (target.error === 'ACCESS_EXPIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Access expired');
            }
            if (!target.sourcePath) {
                return apiResponse_1.ApiResponse.notFound(res, 'File not found');
            }
            const { applyPdfWatermark } = require('../../utils/pdf-watermark');
            const watermark = [req.user.name, req.user.phone || req.user.email, req.user.id]
                .filter(Boolean)
                .join(' · ');
            const stamped = await applyPdfWatermark(target.sourcePath, watermark);
            const safeName = String(target.fileName || 'download')
                .replace(/[^\w.\-()\s\u0600-\u06FF]+/g, '_')
                .slice(0, 180);
            res.setHeader('Content-Type', stamped.contentType);
            res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
            res.setHeader('Content-Length', String(stamped.buffer.length));
            return res.send(stamped.buffer);
        }
        catch (err) {
            console.error('downloadWatermarked failed', err);
            return apiResponse_1.ApiResponse.error(res, 'Failed to download file', 500);
        }
    },
};
