"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.homeworkQuizzesController = void 0;
const homework_quizzes_service_1 = require("./homework-quizzes.service");

function handleError(res, err) {
    const msg = err?.message || 'Internal error';
    if (msg === 'MATHAPEX_TENANT_REQUIRED')
        return res.status(403).json({ success: false, message: 'Feature not available for this tenant' });
    if (msg === 'QUIZ_NOT_FOUND')
        return res.status(404).json({ success: false, message: 'Quiz not found' });
    if (msg === 'FORBIDDEN')
        return res.status(403).json({ success: false, message: 'Forbidden' });
    if (msg === 'CHAPTER_NOT_FOUND')
        return res.status(404).json({ success: false, message: 'Chapter not found' });
    if (msg === 'ASSIGNEES_REQUIRED')
        return res.status(400).json({ success: false, message: 'Select at least one student when targeted assignment is enabled' });
    console.error('[homework-quizzes]', msg, err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
}

function educatorRole(req) {
    if (req.user?.role === 'ADMIN')
        return 'ADMIN';
    if (req.user?.role === 'TEACHER')
        return 'TEACHER';
    return 'INSTRUCTOR';
}

exports.homeworkQuizzesController = {
    async listStudent(req, res) {
        try {
            const data = await homework_quizzes_service_1.homeworkQuizzesService.listForStudent(req.user.id);
            return res.json({ success: true, data });
        }
        catch (err) {
            return handleError(res, err);
        }
    },
    async listEducator(req, res) {
        try {
            const data = await homework_quizzes_service_1.homeworkQuizzesService.listForEducator(req.user.id, educatorRole(req));
            return res.json({ success: true, data });
        }
        catch (err) {
            return handleError(res, err);
        }
    },
    async getDetail(req, res) {
        try {
            const data = await homework_quizzes_service_1.homeworkQuizzesService.getQuizDetail(req.params.lessonId, req.user.id, educatorRole(req));
            return res.json({ success: true, data });
        }
        catch (err) {
            return handleError(res, err);
        }
    },
    async update(req, res) {
        try {
            const data = await homework_quizzes_service_1.homeworkQuizzesService.updateQuiz(req.params.lessonId, req.body ?? {}, req.user.id, educatorRole(req));
            return res.json({ success: true, data });
        }
        catch (err) {
            return handleError(res, err);
        }
    },
    async clone(req, res) {
        try {
            const data = await homework_quizzes_service_1.homeworkQuizzesService.cloneQuiz(req.params.lessonId, req.body ?? {}, req.user.id, educatorRole(req));
            return res.json({ success: true, data });
        }
        catch (err) {
            return handleError(res, err);
        }
    },
    async getAssignees(req, res) {
        try {
            const data = await homework_quizzes_service_1.homeworkQuizzesService.getAssignees(req.params.lessonId, req.user.id, educatorRole(req));
            return res.json({ success: true, data });
        }
        catch (err) {
            return handleError(res, err);
        }
    },
    async setAssignees(req, res) {
        try {
            const { studentIds, assignedOnly } = req.body ?? {};
            const data = await homework_quizzes_service_1.homeworkQuizzesService.setAssignees(req.params.lessonId, studentIds, assignedOnly, req.user.id, educatorRole(req));
            return res.json({ success: true, data });
        }
        catch (err) {
            return handleError(res, err);
        }
    },
};
