"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enrollmentsController = void 0;
const apiResponse_1 = require("../../utils/apiResponse");
const enrollments_service_1 = require("./enrollments.service");
exports.enrollmentsController = {
    async list(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const { page, limit, total, data } = await enrollments_service_1.enrollmentsService.listForUser(req.user.id, req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list enrollments', 500);
        }
    },
    async listAdmin(req, res) {
        try {
            const { page, limit, total, data } = await enrollments_service_1.enrollmentsService.listAdmin(req.query, {
                search: req.query.search,
                status: req.query.status,
            });
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list enrollments', 500);
        }
    },
    async enroll(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const body = req.body;
            if (!body?.courseId || typeof body.courseId !== 'string' || !body.courseId.trim()) {
                return apiResponse_1.ApiResponse.badRequest(res, 'Course ID is required');
            }
            const result = await enrollments_service_1.enrollmentsService.enroll(req.user.id, {
                courseId: body.courseId.trim(),
                source: body.source || 'purchase',
            });
            if (result && typeof result === 'object' && 'error' in result) {
                const err = result.error;
                const messages = {
                    COURSE_NOT_FOUND: 'Course not found',
                    COURSE_NOT_PUBLISHED: 'Course is not published yet',
                    COURSE_NOT_FREE: 'This course is not free. Please add to cart to purchase.',
                };
                return apiResponse_1.ApiResponse.badRequest(res, err && messages[err] ? messages[err] : 'Cannot enroll');
            }
            if (result && 'enrollment' in result) {
                const alreadyEnrolled = Boolean(result.alreadyEnrolled);
                if (alreadyEnrolled) {
                    return apiResponse_1.ApiResponse.success(res, result.enrollment, 'Already enrolled in this course');
                }
                return apiResponse_1.ApiResponse.created(res, result.enrollment, 'Enrolled successfully');
            }
            return apiResponse_1.ApiResponse.badRequest(res, 'Cannot enroll');
        }
        catch (err) {
            console.error('Enrollment error:', err);
            return apiResponse_1.ApiResponse.error(res, 'Failed to enroll', 500);
        }
    },
    async assign(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const result = await enrollments_service_1.enrollmentsService.assign(req.user.id, req.body, req.user.role);
            if (result && 'error' in result) {
                const messages = {
                    STUDENT_NOT_FOUND: 'Student not found',
                    NOT_FOUND: 'Course or student not found',
                    COURSE_NOT_PUBLISHED: 'Course is not published yet',
                    FORBIDDEN: 'You do not have permission to enroll students in this course',
                };
                return apiResponse_1.ApiResponse.badRequest(res, (result.error && messages[result.error]) || 'Cannot assign student');
            }
            if (result && 'enrollment' in result) {
                return apiResponse_1.ApiResponse.created(res, result.enrollment, 'Student assigned successfully');
            }
            return apiResponse_1.ApiResponse.badRequest(res, 'Cannot assign student');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to assign student', 500);
        }
    },
    async listPendingCourseRequests(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await enrollments_service_1.enrollmentsService.listPendingCourseRequests(req.user.id, req.user.role);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list pending enrollment requests', 500);
        }
    },
    async approveCoursePaymentRequest(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const data = await enrollments_service_1.enrollmentsService.approveCoursePaymentRequest(id, req.user.id, req.user.role);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Request not found or cannot approve');
            return apiResponse_1.ApiResponse.success(res, data, 'Enrollment approved');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to approve enrollment request', 500);
        }
    },
    async rejectCoursePaymentRequest(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const notes = typeof req.body?.notes === 'string' ? req.body.notes : undefined;
            const ok = await enrollments_service_1.enrollmentsService.rejectCoursePaymentRequest(id, req.user.id, req.user.role, notes);
            if (!ok)
                return apiResponse_1.ApiResponse.notFound(res, 'Request not found or cannot reject');
            return apiResponse_1.ApiResponse.success(res, null, 'Enrollment request rejected');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to reject enrollment request', 500);
        }
    },
    async cancel(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const enrollment = await enrollments_service_1.enrollmentsService.cancel(id, req.user.id, req.user.role);
            if (!enrollment)
                return apiResponse_1.ApiResponse.notFound(res, 'Enrollment not found or cannot cancel');
            return apiResponse_1.ApiResponse.success(res, enrollment, 'Enrollment cancelled');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to cancel enrollment', 500);
        }
    },
    async getProgress(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const progress = await enrollments_service_1.enrollmentsService.getProgress(id, req.user.id, req.user.role);
            if (!progress)
                return apiResponse_1.ApiResponse.notFound(res, 'Enrollment not found');
            return apiResponse_1.ApiResponse.success(res, progress);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get progress', 500);
        }
    },
    async getLiveSessions(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const sessions = await enrollments_service_1.enrollmentsService.getLiveSessions(req.user.id);
            return apiResponse_1.ApiResponse.success(res, sessions);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get live sessions', 500);
        }
    },
    async getRecordedSessions(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const sessions = await enrollments_service_1.enrollmentsService.getRecordedSessions(req.user.id);
            return apiResponse_1.ApiResponse.success(res, sessions);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get recorded sessions', 500);
        }
    },
    async listHomeworkQuizzes(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const { homeworkQuizzesService } = require('../homework-quizzes/homework-quizzes.service');
            const data = await homeworkQuizzesService.listForStudent(req.user.id);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            const msg = err?.message || '';
            if (msg === 'MATHAPEX_TENANT_REQUIRED')
                return apiResponse_1.ApiResponse.error(res, 'Feature not available for this tenant', 403);
            return apiResponse_1.ApiResponse.error(res, 'Failed to list homework quizzes', 500);
        }
    },
    async getStudentSchedule(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const schedule = await enrollments_service_1.enrollmentsService.getStudentSchedule(req.user.id);
            return apiResponse_1.ApiResponse.success(res, schedule);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get schedule', 500);
        }
    },
};
