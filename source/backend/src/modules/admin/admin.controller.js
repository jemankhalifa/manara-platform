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
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminController = void 0;
const apiResponse_1 = require("../../utils/apiResponse");
const admin_service_1 = require("./admin.service");
const messages_service_1 = require("../messages/messages.service");
const goals_targets_1 = require("../../lib/goals-targets");
const goals_targets_trial_service_1 = require("../../services/goals-targets-trial.service");
exports.adminController = {
    // ==================== DASHBOARD ====================
    async getDashboardStats(req, res) {
        try {
            const stats = await admin_service_1.adminService.getDashboardStats();
            return apiResponse_1.ApiResponse.success(res, stats);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get dashboard stats', 500);
        }
    },
    async getGoalsTargetsDashboardStats(req, res) {
        try {
            const stats = await admin_service_1.adminService.getGoalsTargetsDashboardStats();
            if (!stats) {
                return apiResponse_1.ApiResponse.notFound(res, 'Goals Targets dashboard is not available for this tenant');
            }
            return apiResponse_1.ApiResponse.success(res, stats);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get Goals Targets dashboard stats', 500);
        }
    },
    async listAccessEndingSoon(req, res) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 50;
            const result = await admin_service_1.adminService.listAccessEndingSoon({ page, limit });
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list access ending soon', 500);
        }
    },
    async importRecommendations(req, res) {
        try {
            const body = req.body;
            let rows = body.rows;
            if (!rows?.length && body.csv) {
                rows = (0, goals_targets_1.parseCsvToRows)(body.csv);
            }
            if (!rows?.length) {
                return apiResponse_1.ApiResponse.badRequest(res, 'Provide rows array or csv string');
            }
            const result = await admin_service_1.adminService.importRecommendations(rows, { publish: body.publish });
            return apiResponse_1.ApiResponse.success(res, result, `Imported ${result.imported} recommendation(s)`);
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Import failed';
            return apiResponse_1.ApiResponse.badRequest(res, msg);
        }
    },
    async getMonthlyRevenue(req, res) {
        try {
            const months = parseInt(req.query.months || '12');
            const data = await admin_service_1.adminService.getMonthlyRevenue(months);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get revenue data', 500);
        }
    },
    async getUserGrowth(req, res) {
        try {
            const months = parseInt(req.query.months || '12');
            const data = await admin_service_1.adminService.getUserGrowth(months);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get user growth data', 500);
        }
    },
    async getTopCourses(req, res) {
        try {
            const limit = parseInt(req.query.limit || '10');
            const sortBy = req.query.sortBy || 'students';
            const data = await admin_service_1.adminService.getTopCourses(limit, sortBy);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get top courses', 500);
        }
    },
    async getRecentActivity(req, res) {
        try {
            const limit = parseInt(req.query.limit || '20');
            const data = await admin_service_1.adminService.getRecentActivity(limit);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get recent activity', 500);
        }
    },
    async getEnrollmentsByCourse(req, res) {
        try {
            const limit = parseInt(req.query.limit || '6');
            const data = await admin_service_1.adminService.getEnrollmentsByCourse(limit);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get enrollments by course', 500);
        }
    },
    async getEnrollmentsByCategory(req, res) {
        try {
            const limit = parseInt(req.query.limit || '6');
            const data = await admin_service_1.adminService.getEnrollmentsByCategory(limit);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get enrollments by category', 500);
        }
    },
    async listAssignments(req, res) {
        try {
            const result = await admin_service_1.adminService.listAssignments(req.query);
            return apiResponse_1.ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list assignments', 500);
        }
    },
    async getAssignment(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const rawType = String(req.query.type || 'instructor');
            const type = rawType === 'teacher' ? 'teacher' : 'instructor';
            const assignment = await admin_service_1.adminService.getAssignmentById(id, type);
            if (!assignment)
                return apiResponse_1.ApiResponse.notFound(res, 'Assignment not found');
            return apiResponse_1.ApiResponse.success(res, assignment);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get assignment', 500);
        }
    },
    async listLessonHomeworkSubmissions(req, res) {
        try {
            const result = await admin_service_1.adminService.listLessonHomeworkSubmissions(req.query, req.user);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list lesson homework', 500);
        }
    },
    async createCourseAssignment(req, res) {
        try {
            const assignment = await admin_service_1.adminService.createAdminCourseAssignment(req.body);
            if (!assignment)
                return apiResponse_1.ApiResponse.badRequest(res, 'Course not found or has no instructor');
            return apiResponse_1.ApiResponse.created(res, assignment, 'Assignment created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create assignment', 500);
        }
    },
    async listCourseAssignmentAssignees(req, res) {
        try {
            const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const data = await admin_service_1.adminService.listCourseAssignmentAssignees(assignmentId);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Assignment not found');
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list assignment assignees', 500);
        }
    },
    async setCourseAssignmentAssignees(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { studentIds, assignedOnly } = req.body;
            const data = await admin_service_1.adminService.setCourseAssignmentAssignees(assignmentId, Array.isArray(studentIds) ? studentIds : [], assignedOnly ?? true, req.user.id);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Assignment not found');
            return apiResponse_1.ApiResponse.success(res, data, 'Assignment assignees updated');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update assignment assignees';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async updateCourseAssignmentRewardPoints(req, res) {
        try {
            const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { rewardPoints } = req.body;
            const data = await admin_service_1.adminService.updateCourseAssignmentRewardPoints(assignmentId, rewardPoints ?? 0);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Assignment not found');
            return apiResponse_1.ApiResponse.success(res, data, 'Reward points updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update reward points', 500);
        }
    },
    async updateCourseAssignment(req, res) {
        try {
            const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const assignment = await admin_service_1.adminService.updateAdminCourseAssignment(assignmentId, req.body);
            if (!assignment)
                return apiResponse_1.ApiResponse.notFound(res, 'Assignment not found');
            return apiResponse_1.ApiResponse.success(res, assignment, 'Assignment updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update assignment', 500);
        }
    },
    async deleteCourseAssignment(req, res) {
        try {
            const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.deleteAdminCourseAssignment(assignmentId);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Assignment not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Assignment deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete assignment', 500);
        }
    },
    async listCourseAssignmentQuestions(req, res) {
        try {
            const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questions = await admin_service_1.adminService.listAdminCourseAssignmentQuestions(assignmentId);
            if (!questions)
                return apiResponse_1.ApiResponse.notFound(res, 'Assignment not found');
            return apiResponse_1.ApiResponse.success(res, questions);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list assignment questions', 500);
        }
    },
    async addCourseAssignmentQuestion(req, res) {
        try {
            const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const question = await admin_service_1.adminService.addAdminCourseAssignmentQuestion(assignmentId, req.body);
            if (!question)
                return apiResponse_1.ApiResponse.badRequest(res, 'Assignment not found or invalid question');
            return apiResponse_1.ApiResponse.created(res, question, 'Question added');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to add assignment question', 500);
        }
    },
    async deleteCourseAssignmentQuestion(req, res) {
        try {
            const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionId = Array.isArray(req.params.questionId) ? req.params.questionId[0] : req.params.questionId;
            const ok = await admin_service_1.adminService.deleteAdminCourseAssignmentQuestion(assignmentId, questionId);
            if (!ok)
                return apiResponse_1.ApiResponse.notFound(res, 'Question not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Question deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete assignment question', 500);
        }
    },
    async listPointsLeaderboard(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listPointsLeaderboard(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list points leaderboard', 500);
        }
    },
    // ==================== USERS ====================
    async getUsersStats(req, res) {
        try {
            const stats = await admin_service_1.adminService.getUsersStats();
            return apiResponse_1.ApiResponse.success(res, stats);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get user stats', 500);
        }
    },
    async listUsers(req, res) {
        try {
            const { search, role, status } = req.query;
            const { data, total, page, limit } = await admin_service_1.adminService.listUsers(req.query, {
                search: search,
                role: role,
                status: status,
            });
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list users', 500);
        }
    },
    async getUserDetail(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const user = await admin_service_1.adminService.getUserDetail(id);
            if (!user)
                return apiResponse_1.ApiResponse.notFound(res, 'User not found');
            return apiResponse_1.ApiResponse.success(res, user);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get user details', 500);
        }
    },
    async createUser(req, res) {
        try {
            const user = await admin_service_1.adminService.createUser(req.body);
            if (!user)
                return apiResponse_1.ApiResponse.badRequest(res, 'Email already exists');
            return apiResponse_1.ApiResponse.created(res, user, 'User created');
        }
        catch (err) {
            const e = err;
            if (e.statusCode === 400)
                return apiResponse_1.ApiResponse.badRequest(res, e.message || 'Invalid input');
            return apiResponse_1.ApiResponse.error(res, 'Failed to create user', 500);
        }
    },
    async updateUser(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const user = await admin_service_1.adminService.updateUser(id, req.body);
            if (!user)
                return apiResponse_1.ApiResponse.notFound(res, 'User not found');
            return apiResponse_1.ApiResponse.success(res, user, 'User updated');
        }
        catch (err) {
            const e = err;
            if (e.statusCode === 400)
                return apiResponse_1.ApiResponse.badRequest(res, e.message || 'Invalid input');
            return apiResponse_1.ApiResponse.error(res, 'Failed to update user', 500);
        }
    },
    async uploadUserAvatar(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            if (!req.file?.filename)
                return apiResponse_1.ApiResponse.badRequest(res, 'No image provided');
            const user = await admin_service_1.adminService.uploadUserAvatar(id, req.file.filename);
            if (!user)
                return apiResponse_1.ApiResponse.notFound(res, 'User not found');
            return apiResponse_1.ApiResponse.success(res, user, 'Avatar uploaded');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Avatar upload failed', 500);
        }
    },
    async deleteUser(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.deleteUser(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'User not found or cannot delete admin');
            return apiResponse_1.ApiResponse.success(res, result, 'User deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete user', 500);
        }
    },
    async resetUserPassword(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { newPassword } = req.body;
            const result = await admin_service_1.adminService.resetUserPassword(id, newPassword);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'User not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Password reset');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to reset password', 500);
        }
    },
    async updateUserStatus(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { status } = req.body;
            const user = await admin_service_1.adminService.updateUserStatus(id, status);
            if (!user)
                return apiResponse_1.ApiResponse.notFound(res, 'User not found');
            return apiResponse_1.ApiResponse.success(res, user, 'Status updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update status', 500);
        }
    },
    async impersonate(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.generateImpersonationToken(req.user.id, id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'User not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Impersonation token generated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to generate impersonation token', 500);
        }
    },
    // ==================== STUDENTS ====================
    async listStudents(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listStudents(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list students', 500);
        }
    },
    async listStudentsProgress(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listStudentsProgress(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list students progress', 500);
        }
    },
    async getStudentProgressDetail(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const detail = await admin_service_1.adminService.getStudentProgressDetail(id);
            if (!detail)
                return apiResponse_1.ApiResponse.notFound(res, 'Student not found');
            return apiResponse_1.ApiResponse.success(res, detail);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get student progress', 500);
        }
    },
    async listAssessmentResults(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listAssessmentResults(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list assessment results', 500);
        }
    },
    async getAssessmentQuestionAnalysis(req, res) {
        try {
            const data = await admin_service_1.adminService.getAssessmentQuestionAnalysis(req.query);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Assessment not found');
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to get question analysis';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async listAssessmentAnalysisCatalog(req, res) {
        try {
            const data = await admin_service_1.adminService.listAssessmentAnalysisCatalog(req.query);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list assessment analysis catalog', 500);
        }
    },
    async getStudentDetails(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const student = await admin_service_1.adminService.getStudentDetails(id);
            if (!student)
                return apiResponse_1.ApiResponse.notFound(res, 'Student not found');
            return apiResponse_1.ApiResponse.success(res, student);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get student details', 500);
        }
    },
    // ==================== INSTRUCTORS ====================
    async listInstructors(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listInstructors(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list instructors', 500);
        }
    },
    async getPendingInstructors(req, res) {
        try {
            const data = await admin_service_1.adminService.getPendingInstructors();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get pending instructors', 500);
        }
    },
    async approveInstructor(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const instructor = await admin_service_1.adminService.approveInstructor(id);
            if (!instructor)
                return apiResponse_1.ApiResponse.notFound(res, 'Instructor not found');
            return apiResponse_1.ApiResponse.success(res, instructor, 'Instructor approved');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to approve instructor', 500);
        }
    },
    async rejectInstructor(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.rejectInstructor(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Instructor not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Instructor rejected');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to reject instructor', 500);
        }
    },
    async getPendingTeachers(req, res) {
        try {
            const data = await admin_service_1.adminService.getPendingTeachers();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get pending teachers', 500);
        }
    },
    async approveTeacher(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const teacher = await admin_service_1.adminService.approveTeacher(id);
            if (!teacher)
                return apiResponse_1.ApiResponse.notFound(res, 'Teacher not found');
            return apiResponse_1.ApiResponse.success(res, teacher, 'Teacher approved');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to approve teacher', 500);
        }
    },
    async rejectTeacher(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.rejectTeacher(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Teacher not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Teacher rejected');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to reject teacher', 500);
        }
    },
    async setInstructorRevenueShare(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { revenueShare } = req.body;
            const profile = await admin_service_1.adminService.setInstructorRevenueShare(id, revenueShare);
            if (!profile)
                return apiResponse_1.ApiResponse.notFound(res, 'Instructor not found');
            return apiResponse_1.ApiResponse.success(res, profile, 'Revenue share updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update revenue share', 500);
        }
    },
    async setUserCommissionConfig(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const profile = await admin_service_1.adminService.setUserCommissionConfig(id, req.body);
            if (!profile)
                return apiResponse_1.ApiResponse.notFound(res, 'User not found');
            return apiResponse_1.ApiResponse.success(res, profile, 'Commission config updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update commission config', 500);
        }
    },
    async setInstructorStatus(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { status } = req.body;
            const user = await admin_service_1.adminService.setInstructorStatus(id, status);
            if (!user)
                return apiResponse_1.ApiResponse.notFound(res, 'Instructor not found');
            return apiResponse_1.ApiResponse.success(res, user, 'Status updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update instructor status', 500);
        }
    },
    // ==================== PARENTS ====================
    async listParents(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listParents(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list parents', 500);
        }
    },
    async linkParentToStudent(req, res) {
        try {
            const parentId = Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId;
            const studentId = Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId;
            const result = await admin_service_1.adminService.linkParentToStudent(parentId, studentId);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Parent or student not found');
            return apiResponse_1.ApiResponse.created(res, result, 'Parent linked to student');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to link parent to student', 500);
        }
    },
    // ==================== COURSES ====================
    async listCourses(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listCourses(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list courses', 500);
        }
    },
    async updateCourseStatus(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { status } = req.body;
            const course = await admin_service_1.adminService.updateCourseStatus(id, status);
            return apiResponse_1.ApiResponse.success(res, course, 'Course status updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update course status', 500);
        }
    },
    async getCourseAnalytics(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const data = await admin_service_1.adminService.getCourseAnalytics(id);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Course not found');
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            console.error('getCourseAnalytics error:', err);
            return apiResponse_1.ApiResponse.error(res, 'Failed to get course analytics', 500);
        }
    },
    // ==================== ENROLLMENTS ====================
    async listEnrollments(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listEnrollments(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list enrollments', 500);
        }
    },
    async listCourseEnrolledStudents(req, res) {
        try {
            const courseId = Array.isArray(req.params.courseId) ? req.params.courseId[0] : req.params.courseId;
            const students = await admin_service_1.adminService.listCourseEnrolledStudents(courseId);
            if (!students)
                return apiResponse_1.ApiResponse.notFound(res, 'Course not found');
            return apiResponse_1.ApiResponse.success(res, students);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list course students', 500);
        }
    },
    async manualEnroll(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const { userId, courseId } = req.body;
            const enrollment = await admin_service_1.adminService.manualEnroll(userId, courseId, req.user.id);
            if (!enrollment)
                return apiResponse_1.ApiResponse.badRequest(res, 'Invalid user or course');
            return apiResponse_1.ApiResponse.created(res, enrollment, 'Enrollment created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create enrollment', 500);
        }
    },
    async cancelEnrollment(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.cancelEnrollment(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Enrollment not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Enrollment cancelled');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to cancel enrollment', 500);
        }
    },
    // ==================== SETTINGS ====================
    async getAllSettings(req, res) {
        try {
            const settings = await admin_service_1.adminService.getAllSettings();
            return apiResponse_1.ApiResponse.success(res, settings);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get settings', 500);
        }
    },
    async getSettingsByGroup(req, res) {
        try {
            const group = Array.isArray(req.params.group) ? req.params.group[0] : req.params.group;
            const settings = await admin_service_1.adminService.getSettingsByGroup(group);
            if (!settings)
                return apiResponse_1.ApiResponse.badRequest(res, 'Invalid settings group');
            return apiResponse_1.ApiResponse.success(res, settings);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get settings', 500);
        }
    },
    async updateSettingsGroup(req, res) {
        try {
            const group = Array.isArray(req.params.group) ? req.params.group[0] : req.params.group;
            const settings = await admin_service_1.adminService.updateSettingsGroup(group, req.body.settings ?? req.body);
            if (!settings)
                return apiResponse_1.ApiResponse.badRequest(res, 'Invalid settings group');
            return apiResponse_1.ApiResponse.success(res, settings, 'Settings updated');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Failed to update settings';
            if (msg.includes('disabled for this tenant') || msg.includes('Microsoft Teams')) {
                return apiResponse_1.ApiResponse.error(res, msg, 403);
            }
            return apiResponse_1.ApiResponse.error(res, msg || 'Failed to update settings', 500);
        }
    },
    async getTeamsIntegrationStatus(req, res) {
        try {
            const { isTeamsIntegrationAllowedForTenant } = require('../../lib/teams-integration-feature');
            if (!(await isTeamsIntegrationAllowedForTenant())) {
                return apiResponse_1.ApiResponse.error(res, 'Microsoft Teams integration is disabled for this tenant', 403);
            }
            const { getTeamsPublicStatus } = require('../../services/teams.service');
            const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').toString().split(',')[0].trim();
            const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
            const redirectUriHint = host ? `${proto}://${host}/api/admin/integrations/teams/callback` : null;
            const status = await getTeamsPublicStatus(redirectUriHint);
            return apiResponse_1.ApiResponse.success(res, status);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get Teams status', 500);
        }
    },
    async connectTeams(req, res) {
        try {
            const { isTeamsIntegrationAllowedForTenant } = require('../../lib/teams-integration-feature');
            if (!(await isTeamsIntegrationAllowedForTenant())) {
                return apiResponse_1.ApiResponse.error(res, 'Microsoft Teams integration is disabled for this tenant', 403);
            }
            const jsonwebtoken = require('jsonwebtoken');
            const { env } = require('../../config/env');
            const { getTenantId } = require('../../config/tenant-context');
            const { buildConnectUrl } = require('../../services/teams.service');
            const tenantId = getTenantId();
            if (!tenantId || !req.user?.id) {
                return apiResponse_1.ApiResponse.error(res, 'Unauthorized', 401);
            }
            const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').toString().split(',')[0].trim();
            const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
            if (!host) {
                return apiResponse_1.ApiResponse.badRequest(res, 'Unable to determine redirect URI host');
            }
            const redirectUri = `${proto}://${host}/api/admin/integrations/teams/callback`;
            const origin = (req.headers.origin || req.headers.referer || env.frontendUrl || `${proto}://${host}`).toString();
            let returnOrigin = env.frontendUrl;
            try {
                returnOrigin = new URL(origin).origin;
            }
            catch {
                returnOrigin = `${proto}://${host}`;
            }
            const state = jsonwebtoken.sign(
                { tenantId, userId: req.user.id, redirectUri, returnOrigin, purpose: 'teams_oauth' },
                env.jwtSecret,
                { expiresIn: '15m' }
            );
            const authorizeUrl = await buildConnectUrl(redirectUri, state);
            return apiResponse_1.ApiResponse.success(res, { authorizeUrl, redirectUri });
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Failed to start Microsoft Teams connect';
            return apiResponse_1.ApiResponse.badRequest(res, msg);
        }
    },
    async teamsOAuthCallback(req, res) {
        const { getFrontendSettingsRedirect, exchangeAuthorizationCode } = require('../../services/teams.service');
        const { tenantStorage } = require('../../config/tenant-context');
        const { env } = require('../../config/env');
        const jsonwebtoken = require('jsonwebtoken');
        const code = typeof req.query.code === 'string' ? req.query.code : '';
        const state = typeof req.query.state === 'string' ? req.query.state : '';
        const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
        let returnOrigin = env.frontendUrl;
        try {
            if (!state) {
                return res.redirect(getFrontendSettingsRedirect(returnOrigin, 'error', 'Missing OAuth state'));
            }
            const payload = jsonwebtoken.verify(state, env.jwtSecret);
            if (!payload || payload.purpose !== 'teams_oauth' || !payload.tenantId || !payload.redirectUri) {
                return res.redirect(getFrontendSettingsRedirect(returnOrigin, 'error', 'Invalid OAuth state'));
            }
            returnOrigin = payload.returnOrigin || returnOrigin;
            if (oauthError) {
                return res.redirect(getFrontendSettingsRedirect(returnOrigin, 'error', oauthError));
            }
            if (!code) {
                return res.redirect(getFrontendSettingsRedirect(returnOrigin, 'error', 'Missing authorization code'));
            }
            await new Promise((resolve, reject) => {
                tenantStorage.run({ tenantId: payload.tenantId, isSuperAdmin: false }, async () => {
                    try {
                        await exchangeAuthorizationCode(code, payload.redirectUri);
                        resolve();
                    }
                    catch (e) {
                        reject(e);
                    }
                });
            });
            return res.redirect(getFrontendSettingsRedirect(returnOrigin, 'connected'));
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'OAuth failed';
            return res.redirect(getFrontendSettingsRedirect(returnOrigin, 'error', msg));
        }
    },
    async disconnectTeams(req, res) {
        try {
            const { isTeamsIntegrationAllowedForTenant } = require('../../lib/teams-integration-feature');
            if (!(await isTeamsIntegrationAllowedForTenant())) {
                return apiResponse_1.ApiResponse.error(res, 'Microsoft Teams integration is disabled for this tenant', 403);
            }
            const { disconnectTeams } = require('../../services/teams.service');
            await disconnectTeams();
            return apiResponse_1.ApiResponse.success(res, { disconnected: true }, 'Microsoft account disconnected');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to disconnect Microsoft Teams', 500);
        }
    },
    async sendTestEmail(req, res) {
        try {
            const toEmail = (req.body?.to || req.query?.to || req.user?.email);
            const result = await admin_service_1.adminService.sendTestEmail(toEmail);
            if (!result.sent) {
                return apiResponse_1.ApiResponse.badRequest(res, result.message || 'Failed to send test email');
            }
            return apiResponse_1.ApiResponse.success(res, result, 'Test email sent');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to send test email', 500);
        }
    },
    // ==================== ROLES & PERMISSIONS ====================
    async listRoles(req, res) {
        try {
            const roles = await admin_service_1.adminService.listRoles();
            return apiResponse_1.ApiResponse.success(res, roles);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list roles', 500);
        }
    },
    async createRole(req, res) {
        try {
            const { name, description } = req.body;
            const role = await admin_service_1.adminService.createRole(name, description);
            return apiResponse_1.ApiResponse.created(res, role, 'Role created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create role', 500);
        }
    },
    async updateRole(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { name, description } = req.body;
            const role = await admin_service_1.adminService.updateRole(id, name, description);
            return apiResponse_1.ApiResponse.success(res, role, 'Role updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update role', 500);
        }
    },
    async deleteRole(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.deleteRole(id);
            if (!result)
                return apiResponse_1.ApiResponse.badRequest(res, 'Role not found or is system role');
            return apiResponse_1.ApiResponse.success(res, result, 'Role deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete role', 500);
        }
    },
    async updateRolePermissions(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { permissionIds, permissions, rbacAccess } = req.body;
            const role = await admin_service_1.adminService.updateRolePermissions(id, permissionIds ?? [], permissions, rbacAccess);
            return apiResponse_1.ApiResponse.success(res, role, 'Permissions updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update permissions', 500);
        }
    },
    async listPermissions(req, res) {
        try {
            const module = req.query.module;
            const permissions = await admin_service_1.adminService.listPermissions(module);
            return apiResponse_1.ApiResponse.success(res, permissions);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list permissions', 500);
        }
    },
    // ==================== CONTENT ====================
    async listContent(req, res) {
        try {
            const type = req.query.type;
            const { data, total, page, limit } = await admin_service_1.adminService.listContent(type, req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list content', 500);
        }
    },
    async listPublicFaqContent(_req, res) {
        try {
            const data = await admin_service_1.adminService.listPublicFaqContent();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list public FAQ content', 500);
        }
    },
    async listPublicTrainerContent(_req, res) {
        try {
            const data = await admin_service_1.adminService.listPublicTrainerContent();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list public trainer content', 500);
        }
    },
    async getPublicTrainerBySlug(req, res) {
        try {
            const slug = String(req.params.slug || '').trim();
            if (!slug)
                return apiResponse_1.ApiResponse.badRequest(res, 'Trainer slug is required');
            const data = await admin_service_1.adminService.getPublicTrainerBySlug(slug);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Trainer not found');
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to fetch trainer', 500);
        }
    },
    async listPublicBlogContent(req, res) {
        try {
            const result = await admin_service_1.adminService.listPublicBlogContent(req.query);
            return apiResponse_1.ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list public blog content', 500);
        }
    },
    async getPublicBlogBySlug(req, res) {
        try {
            const slug = String(req.params.slug || '').trim();
            if (!slug)
                return apiResponse_1.ApiResponse.badRequest(res, 'Blog slug is required');
            const data = await admin_service_1.adminService.getPublicBlogBySlug(slug);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Blog post not found');
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to fetch blog post', 500);
        }
    },
    async listPublicNavPages(_req, res) {
        try {
            const data = await admin_service_1.adminService.listPublicNavPages();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list navbar pages', 500);
        }
    },
    async getPublicPageBySlug(req, res) {
        try {
            const slug = String(req.params.slug || '').trim();
            if (!slug)
                return apiResponse_1.ApiResponse.badRequest(res, 'Page slug is required');
            const data = await admin_service_1.adminService.getPublicPageBySlug(slug);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Page not found');
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to fetch page', 500);
        }
    },
    async startRecommendationTrial(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const result = await (0, goals_targets_trial_service_1.startExplicitRecommendationTrial)(req.user.id);
            if (!result) {
                return apiResponse_1.ApiResponse.badRequest(res, 'Trial opt-in is not available on this tenant');
            }
            return apiResponse_1.ApiResponse.success(res, result, 'Trial started');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to start trial', 500);
        }
    },
    async listPublicRecommendations(req, res) {
        try {
            const result = await admin_service_1.adminService.listPublicRecommendations(req.user?.id, req.user?.role, req.query);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list recommendations', 500);
        }
    },
    async createContent(req, res) {
        try {
            const content = await admin_service_1.adminService.createContent(req.body);
            return apiResponse_1.ApiResponse.created(res, content, 'Content created');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : '';
            if (msg.toLowerCase().includes('too long')) {
                return apiResponse_1.ApiResponse.badRequest(res, 'One of the fields is too long. Please shorten role/summary text.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to create content', 500);
        }
    },
    async updateContent(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const content = await admin_service_1.adminService.updateContent(id, req.body);
            return apiResponse_1.ApiResponse.success(res, content, 'Content updated');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : '';
            if (msg.toLowerCase().includes('too long')) {
                return apiResponse_1.ApiResponse.badRequest(res, 'One of the fields is too long. Please shorten role/summary text.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to update content', 500);
        }
    },
    async deleteContent(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            await admin_service_1.adminService.deleteContent(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Content deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete content', 500);
        }
    },
    // ==================== FILES ====================
    async uploadFile(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            if (!req.file)
                return apiResponse_1.ApiResponse.badRequest(res, 'No file provided');
            const body = (req.body && typeof req.body === 'object' ? req.body : {});
            const result = await admin_service_1.adminService.uploadFile(req.user.id, req.file, {
                courseId: body.courseId || null,
                lessonId: body.lessonId || null,
            });
            if (!result)
                return apiResponse_1.ApiResponse.forbidden(res, 'Upload failed — please sign in again or contact support');
            return apiResponse_1.ApiResponse.success(res, result, 'File uploaded');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Failed to upload file';
            return apiResponse_1.ApiResponse.error(res, msg, 400);
        }
    },
    // ==================== HOMEPAGE (TENANT) ====================
    async getHomeSuccessStories(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await admin_service_1.adminService.getHomeSuccessStoriesConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get success stories config', 500);
        }
    },
    async updateHomeSuccessStories(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const payload = (req.body && typeof req.body === 'object' ? req.body : {});
            const data = await admin_service_1.adminService.updateHomeSuccessStoriesConfig(payload);
            return apiResponse_1.ApiResponse.success(res, data, 'Success stories updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update success stories config', 500);
        }
    },
    async getHomeHeroSlider(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await admin_service_1.adminService.getHomeHeroSliderConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get hero slider config', 500);
        }
    },
    async updateHomeHeroSlider(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const payload = (req.body && typeof req.body === 'object' ? req.body : {});
            const data = await admin_service_1.adminService.updateHomeHeroSliderConfig(payload);
            return apiResponse_1.ApiResponse.success(res, data, 'Hero slider updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update hero slider config', 500);
        }
    },
    async getHomeServicesSteps(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await admin_service_1.adminService.getHomeServicesStepsConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get services steps config', 500);
        }
    },
    async updateHomeServicesSteps(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const payload = (req.body && typeof req.body === 'object' ? req.body : {});
            const data = await admin_service_1.adminService.updateHomeServicesStepsConfig(payload);
            return apiResponse_1.ApiResponse.success(res, data, 'Services steps updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update services steps config', 500);
        }
    },
    async getHomeHeroFeatures(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await admin_service_1.adminService.getHomeHeroFeaturesConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get hero features config', 500);
        }
    },
    async updateHomeHeroFeatures(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const payload = (req.body && typeof req.body === 'object' ? req.body : {});
            const data = await admin_service_1.adminService.updateHomeHeroFeaturesConfig(payload);
            return apiResponse_1.ApiResponse.success(res, data, 'Hero features updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update hero features config', 500);
        }
    },
    async getHomePersonalPartners(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await admin_service_1.adminService.getHomePersonalPartnersConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get personal partners config', 500);
        }
    },
    async updateHomePersonalPartners(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const payload = (req.body && typeof req.body === 'object' ? req.body : {});
            const data = await admin_service_1.adminService.updateHomePersonalPartnersConfig(payload);
            return apiResponse_1.ApiResponse.success(res, data, 'Personal partners updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update personal partners config', 500);
        }
    },
    async getHomeSpeakora(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await admin_service_1.adminService.getHomeSpeakoraConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get Speakora homepage config', 500);
        }
    },
    async updateHomeSpeakora(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const payload = (req.body && typeof req.body === 'object' ? req.body : {});
            const data = await admin_service_1.adminService.updateHomeSpeakoraConfig(payload);
            return apiResponse_1.ApiResponse.success(res, data, 'Speakora homepage updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update Speakora homepage config', 500);
        }
    },
    async getSiteLogos(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await admin_service_1.adminService.getSiteLogosConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            const message = String(err?.message || 'Failed to get site logos');
            const status = /only available for TMC Edu/i.test(message) ? 403 : 500;
            return apiResponse_1.ApiResponse.error(res, message, status);
        }
    },
    async updateSiteLogos(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const payload = (req.body && typeof req.body === 'object' ? req.body : {});
            const data = await admin_service_1.adminService.updateSiteLogosConfig(payload);
            return apiResponse_1.ApiResponse.success(res, data, 'Site logos updated');
        }
        catch (err) {
            const message = String(err?.message || 'Failed to update site logos');
            const status = /only available for TMC Edu/i.test(message) ? 403 : 500;
            return apiResponse_1.ApiResponse.error(res, message, status);
        }
    },
    async getHomeCorporatePartners(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const data = await admin_service_1.adminService.getHomeCorporatePartnersConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get corporate partners config', 500);
        }
    },
    async updateHomeCorporatePartners(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const payload = (req.body && typeof req.body === 'object' ? req.body : {});
            const data = await admin_service_1.adminService.updateHomeCorporatePartnersConfig(payload);
            return apiResponse_1.ApiResponse.success(res, data, 'Corporate partners updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update corporate partners config', 500);
        }
    },
    async listFiles(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listFiles(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list files', 500);
        }
    },
    async getStorageStats(req, res) {
        try {
            const stats = await admin_service_1.adminService.getStorageStats();
            return apiResponse_1.ApiResponse.success(res, stats);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get storage stats', 500);
        }
    },
    async updateFile(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const body = (req.body && typeof req.body === 'object' ? req.body : {});
            const result = await admin_service_1.adminService.updateFile(id, body);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'File not found');
            return apiResponse_1.ApiResponse.success(res, result, 'File updated');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Failed to update file';
            return apiResponse_1.ApiResponse.error(res, msg, 400);
        }
    },
    async deleteFile(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.deleteFile(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'File not found');
            return apiResponse_1.ApiResponse.success(res, result, 'File deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete file', 500);
        }
    },
    // ==================== EXAMS ====================
    async listExams(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listExams(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list exams', 500);
        }
    },
    async getExamResults(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.getExamResults(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get exam results', 500);
        }
    },
    async createExam(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const input = { ...req.body, creatorId: req.user.id };
            const exam = await admin_service_1.adminService.createExam(input);
            return apiResponse_1.ApiResponse.created(res, exam, 'Exam created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create exam', 500);
        }
    },
    async updateExam(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            if (!id)
                return apiResponse_1.ApiResponse.badRequest(res, 'Exam ID required');
            const exam = await admin_service_1.adminService.updateExam(id, req.body);
            return apiResponse_1.ApiResponse.success(res, exam, 'Exam updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update exam', 500);
        }
    },
    async deleteExam(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            if (!id)
                return apiResponse_1.ApiResponse.badRequest(res, 'Exam ID required');
            await admin_service_1.adminService.deleteExam(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Exam deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete exam', 500);
        }
    },
    async getExamById(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            if (!id)
                return apiResponse_1.ApiResponse.badRequest(res, 'Exam ID required');
            const exam = await admin_service_1.adminService.getExamById(id);
            if (!exam)
                return apiResponse_1.ApiResponse.notFound(res, 'Exam not found');
            return apiResponse_1.ApiResponse.success(res, exam);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get exam', 500);
        }
    },
    async addExamQuestion(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            if (!examId)
                return apiResponse_1.ApiResponse.badRequest(res, 'Exam ID required');
            const quiz = await admin_service_1.adminService.addExamQuestion(examId, req.body);
            return apiResponse_1.ApiResponse.created(res, quiz, 'Question added');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'QUESTION_CONTENT_REQUIRED') {
                return apiResponse_1.ApiResponse.badRequest(res, 'Question text or image is required');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to add question', 500);
        }
    },
    async importExamQuestionsFromBank(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { questionBankItemIds } = req.body;
            const row = await admin_service_1.adminService.importExamQuestionsFromBank(examId, Array.isArray(questionBankItemIds) ? questionBankItemIds : []);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Exam not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Questions imported');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to import questions', 500);
        }
    },
    async updateExamQuestion(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionId = Array.isArray(req.params.questionId) ? req.params.questionId[0] : req.params.questionId;
            if (!examId || !questionId)
                return apiResponse_1.ApiResponse.badRequest(res, 'Exam ID and Question ID required');
            const quiz = await admin_service_1.adminService.updateExamQuestion(examId, questionId, req.body);
            return apiResponse_1.ApiResponse.success(res, quiz, 'Question updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update question', 500);
        }
    },
    async deleteExamQuestion(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionId = Array.isArray(req.params.questionId) ? req.params.questionId[0] : req.params.questionId;
            if (!examId || !questionId)
                return apiResponse_1.ApiResponse.badRequest(res, 'Exam ID and Question ID required');
            await admin_service_1.adminService.deleteExamQuestion(examId, questionId);
            return apiResponse_1.ApiResponse.success(res, null, 'Question deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete question', 500);
        }
    },
    async reorderExamQuestions(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionIds = Array.isArray(req.body?.questionIds) ? req.body.questionIds : [];
            const row = await admin_service_1.adminService.reorderExamQuestions(examId, questionIds);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Exam not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Question order updated');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to reorder questions';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async listQuestionBank(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listQuestionBank(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list question bank', 500);
        }
    },
    async listQuestionBankFolders(req, res) {
        try {
            const folders = await admin_service_1.adminService.listQuestionBankFolders();
            return apiResponse_1.ApiResponse.success(res, folders);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to list folders';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async createQuestionBankFolder(req, res) {
        try {
            const folder = await admin_service_1.adminService.createQuestionBankFolder(req.body || {});
            return apiResponse_1.ApiResponse.created(res, folder, 'Folder created');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to create folder';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async updateQuestionBankFolder(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const folder = await admin_service_1.adminService.updateQuestionBankFolder(id, req.body || {});
            return apiResponse_1.ApiResponse.success(res, folder, 'Folder updated');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update folder';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async deleteQuestionBankFolder(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            await admin_service_1.adminService.deleteQuestionBankFolder(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Folder deleted');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to delete folder';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async moveQuestionsToFolder(req, res) {
        try {
            const folderId = req.body?.folderId ?? null;
            const questionIds = Array.isArray(req.body?.questionIds) ? req.body.questionIds : [];
            const result = await admin_service_1.adminService.moveQuestionsToFolder({ folderId, questionIds });
            return apiResponse_1.ApiResponse.success(res, result, 'Questions moved');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to move questions';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async createQuestionBankItem(req, res) {
        try {
            const item = await admin_service_1.adminService.createQuestionBankItem(req.body);
            return apiResponse_1.ApiResponse.created(res, item, 'Question added');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to create question';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async bulkImportQuestionBank(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            if (!req.file?.path && !req.file?.buffer)
                return apiResponse_1.ApiResponse.badRequest(res, 'ZIP file is required');
            const fs = require('fs');
            const zipBuffer = req.file.buffer ?? fs.readFileSync(req.file.path);
            const defaultCategory = String(req.body?.category ?? req.query?.category ?? '').trim() || undefined;
            const folderId = String(req.body?.folderId ?? req.query?.folderId ?? '').trim() || undefined;
            const result = await admin_service_1.adminService.bulkImportQuestionBankFromZip(req.user.id, zipBuffer, { defaultCategory, folderId });
            return apiResponse_1.ApiResponse.success(res, result, `Imported ${result.imported} question(s)`);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Bulk import failed';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async updateQuestionBankItem(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const item = await admin_service_1.adminService.updateQuestionBankItem(id, req.body);
            return apiResponse_1.ApiResponse.success(res, item, 'Question updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update question', 500);
        }
    },
    async deleteQuestionBankItem(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            await admin_service_1.adminService.deleteQuestionBankItem(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Question deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete question', 500);
        }
    },
    async reorderQuestionBankItems(req, res) {
        try {
            const category = req.body?.category ?? null;
            const folderId = req.body?.folderId;
            const itemIds = Array.isArray(req.body?.itemIds) ? req.body.itemIds : [];
            const result = await admin_service_1.adminService.reorderQuestionBankItems(category, itemIds, folderId);
            return apiResponse_1.ApiResponse.success(res, result, 'Question order updated');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to reorder questions';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async listContentBank(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listContentBank(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list content bank', 500);
        }
    },
    async createContentBankItem(req, res) {
        try {
            const item = await admin_service_1.adminService.createContentBankItem(req.body);
            return apiResponse_1.ApiResponse.created(res, item, 'Content added');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create content', 500);
        }
    },
    async updateContentBankItem(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const item = await admin_service_1.adminService.updateContentBankItem(id, req.body);
            return apiResponse_1.ApiResponse.success(res, item, 'Content updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update content', 500);
        }
    },
    async deleteContentBankItem(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            await admin_service_1.adminService.deleteContentBankItem(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Content deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete content', 500);
        }
    },
    async listComprehensiveExams(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listComprehensiveExams(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list comprehensive exams', 500);
        }
    },
    async createComprehensiveExam(req, res) {
        try {
            const exam = await admin_service_1.adminService.createComprehensiveExam(req.body);
            return apiResponse_1.ApiResponse.created(res, exam, 'Comprehensive exam created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create comprehensive exam', 500);
        }
    },
    async getComprehensiveExam(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const exam = await admin_service_1.adminService.getComprehensiveExam(id);
            if (!exam)
                return apiResponse_1.ApiResponse.notFound(res, 'Exam not found');
            return apiResponse_1.ApiResponse.success(res, exam);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get exam', 500);
        }
    },
    async updateComprehensiveExam(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const exam = await admin_service_1.adminService.updateComprehensiveExam(id, req.body);
            return apiResponse_1.ApiResponse.success(res, exam, 'Exam updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update exam', 500);
        }
    },
    async deleteComprehensiveExam(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            await admin_service_1.adminService.deleteComprehensiveExam(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Exam deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete exam', 500);
        }
    },
    async addComprehensiveExamQuestion(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const item = await admin_service_1.adminService.addComprehensiveExamQuestion(examId, req.body);
            if (!item)
                return apiResponse_1.ApiResponse.error(res, 'Question text or image required', 400);
            return apiResponse_1.ApiResponse.created(res, item, 'Question added');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to add question', 500);
        }
    },
    async updateComprehensiveExamQuestion(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionId = Array.isArray(req.params.questionId) ? req.params.questionId[0] : req.params.questionId;
            const item = await admin_service_1.adminService.updateComprehensiveExamQuestion(examId, questionId, req.body);
            if (!item)
                return apiResponse_1.ApiResponse.notFound(res, 'Question not found');
            return apiResponse_1.ApiResponse.success(res, item, 'Question updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update question', 500);
        }
    },
    async importComprehensiveExamQuestionsFromBank(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionBankItemIds = Array.isArray(req.body?.questionBankItemIds) ? req.body.questionBankItemIds : [];
            const row = await admin_service_1.adminService.importComprehensiveExamQuestionsFromBank(examId, questionBankItemIds);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Exam not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Questions imported');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to import questions', 500);
        }
    },
    async deleteComprehensiveExamQuestion(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionId = Array.isArray(req.params.questionId) ? req.params.questionId[0] : req.params.questionId;
            await admin_service_1.adminService.deleteComprehensiveExamQuestion(examId, questionId);
            return apiResponse_1.ApiResponse.success(res, null, 'Question deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete question', 500);
        }
    },
    async reorderComprehensiveExamQuestions(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionIds = Array.isArray(req.body?.questionIds) ? req.body.questionIds : [];
            const row = await admin_service_1.adminService.reorderComprehensiveExamQuestions(examId, questionIds);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Exam not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Question order updated');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to reorder questions';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async getComprehensiveExamResults(req, res) {
        try {
            const examId = req.query.examId;
            const results = await admin_service_1.adminService.getComprehensiveExamResults(examId);
            return apiResponse_1.ApiResponse.success(res, results);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get results', 500);
        }
    },
    async listComprehensiveExamAssignments(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const data = await admin_service_1.adminService.listComprehensiveExamAssignments(examId);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Exam not found');
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list assignments', 500);
        }
    },
    async setComprehensiveExamAssignments(req, res) {
        try {
            const examId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { studentIds, assignedOnly } = req.body;
            const data = await admin_service_1.adminService.setComprehensiveExamAssignments(examId, Array.isArray(studentIds) ? studentIds : [], assignedOnly ?? true, req.user.id);
            if (!data)
                return apiResponse_1.ApiResponse.notFound(res, 'Exam not found');
            return apiResponse_1.ApiResponse.success(res, data, 'Assignments updated');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update assignments';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    // ==================== CERTIFICATES ====================
    async listReviews(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listReviews(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list reviews', 500);
        }
    },
    async approveReview(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const review = await admin_service_1.adminService.approveReview(id);
            if (!review)
                return apiResponse_1.ApiResponse.notFound(res, 'Review not found');
            return apiResponse_1.ApiResponse.success(res, review, 'Review approved');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to approve review', 500);
        }
    },
    async rejectReview(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const review = await admin_service_1.adminService.rejectReview(id);
            if (!review)
                return apiResponse_1.ApiResponse.notFound(res, 'Review not found');
            return apiResponse_1.ApiResponse.success(res, review, 'Review rejected');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to reject review', 500);
        }
    },
    async setReviewShowOnHomepage(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const showOnHomepage = req.body.showOnHomepage === true;
            const review = await admin_service_1.adminService.setReviewShowOnHomepage(id, showOnHomepage);
            if (!review)
                return apiResponse_1.ApiResponse.badRequest(res, 'Review must be approved before showing on homepage');
            return apiResponse_1.ApiResponse.success(res, review, showOnHomepage ? 'Shown on homepage' : 'Removed from homepage');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update review', 500);
        }
    },
    async createReview(req, res) {
        try {
            const review = await admin_service_1.adminService.createAdminReview(req.body);
            return apiResponse_1.ApiResponse.created(res, review, 'Review created');
        }
        catch (err) {
            const statusCode = err?.statusCode;
            const message = err instanceof Error ? err.message : 'Failed to create review';
            return apiResponse_1.ApiResponse.error(res, message, statusCode || 500);
        }
    },
    async deleteReview(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const ok = await admin_service_1.adminService.deleteAdminReview(id);
            if (!ok)
                return apiResponse_1.ApiResponse.notFound(res, 'Review not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Review deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete review', 500);
        }
    },
    async listBrochureLeads(req, res) {
        try {
            const { isBrochureEnabledForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/brochure-feature')));
            if (!(await isBrochureEnabledForTenant())) {
                return apiResponse_1.ApiResponse.forbidden(res, 'Brochure module is not enabled for this tenant.');
            }
            const { data, total, page, limit } = await admin_service_1.adminService.listBrochureLeads(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list brochure leads', 500);
        }
    },
    async updateBrochureLeadStatus(req, res) {
        try {
            const { isBrochureEnabledForTenant } = await Promise.resolve().then(() => __importStar(require('../../lib/brochure-feature')));
            if (!(await isBrochureEnabledForTenant())) {
                return apiResponse_1.ApiResponse.forbidden(res, 'Brochure module is not enabled for this tenant.');
            }
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const status = String(req.body?.status || '').trim();
            if (!status)
                return apiResponse_1.ApiResponse.badRequest(res, 'Status is required');
            const row = await admin_service_1.adminService.updateBrochureLeadStatus(id, status);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Brochure lead not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Brochure lead status updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update brochure lead status', 500);
        }
    },
    async listConsultationLeads(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listConsultationLeads(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list consultation leads', 500);
        }
    },
    async updateConsultationLeadStatus(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const status = String(req.body?.status || '').trim();
            if (!status)
                return apiResponse_1.ApiResponse.badRequest(res, 'Status is required');
            const row = await admin_service_1.adminService.updateConsultationLeadStatus(id, status);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Consultation lead not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Consultation lead status updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update consultation lead status', 500);
        }
    },
    async listInstructorApplications(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listInstructorApplications(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list instructor applications', 500);
        }
    },
    async updateInstructorApplicationStatus(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const status = String(req.body?.status || '').trim();
            if (!status)
                return apiResponse_1.ApiResponse.badRequest(res, 'Status is required');
            const row = await admin_service_1.adminService.updateInstructorApplicationStatus(id, status);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Instructor application not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Instructor application status updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update instructor application status', 500);
        }
    },
    async listCertificates(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listCertificates(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list certificates', 500);
        }
    },
    async verifyCertificate(req, res) {
        try {
            const certNo = Array.isArray(req.params.certNo) ? req.params.certNo[0] : req.params.certNo;
            const cert = await admin_service_1.adminService.verifyCertificate(certNo);
            if (!cert)
                return apiResponse_1.ApiResponse.notFound(res, 'Certificate not found');
            return apiResponse_1.ApiResponse.success(res, cert, 'Certificate verified');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to verify certificate', 500);
        }
    },
    async listCertificateTemplates(req, res) {
        try {
            const templates = await admin_service_1.adminService.listCertificateTemplates();
            return apiResponse_1.ApiResponse.success(res, templates);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list templates', 500);
        }
    },
    async createCertificateTemplate(req, res) {
        try {
            const { name, nameAr, imageUrl, overlayFields, isDefault } = req.body;
            const template = await admin_service_1.adminService.createCertificateTemplate({
                name: name || 'Template',
                nameAr,
                imageUrl,
                overlayFields: typeof overlayFields === 'string' ? overlayFields : JSON.stringify(overlayFields ?? []),
                isDefault,
            });
            return apiResponse_1.ApiResponse.created(res, template, 'Template created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create template', 500);
        }
    },
    async updateCertificateTemplate(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { name, nameAr, imageUrl, overlayFields, isDefault } = req.body;
            const template = await admin_service_1.adminService.updateCertificateTemplate(id, {
                name,
                nameAr,
                imageUrl,
                overlayFields: typeof overlayFields === 'string' ? overlayFields : overlayFields != null ? JSON.stringify(overlayFields) : undefined,
                isDefault,
            });
            return apiResponse_1.ApiResponse.success(res, template, 'Template updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update template', 500);
        }
    },
    async deleteCertificateTemplate(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            await admin_service_1.adminService.deleteCertificateTemplate(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Template deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete template', 500);
        }
    },
    // ==================== NOTIFICATIONS ====================
    async getNotificationStats(req, res) {
        try {
            const stats = await admin_service_1.adminService.getNotificationStats();
            return apiResponse_1.ApiResponse.success(res, stats);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get notification stats', 500);
        }
    },
    async getNotificationHistory(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.getNotificationHistory(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get notification history', 500);
        }
    },
    async sendNotification(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const { targetEmail, ...rest } = req.body;
            const result = await admin_service_1.adminService.sendNotification({ ...rest, targetEmail }, req.user.id);
            return apiResponse_1.ApiResponse.success(res, result, 'Notification sent');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to send notification', 500);
        }
    },
    // ==================== REPORTS ====================
    async getReport(req, res) {
        try {
            const raw = Array.isArray(req.params.type) ? req.params.type[0] : req.params.type;
            const type = typeof raw === 'string' ? raw.trim() : '';
            const dateRange = req.query.dateRange;
            if (!type)
                return apiResponse_1.ApiResponse.badRequest(res, 'Report type is required');
            const data = await admin_service_1.adminService.getReport(type, dateRange);
            if (!data)
                return apiResponse_1.ApiResponse.badRequest(res, `Invalid report type: "${type}". Valid types: financial-detail, students-detail, instructors-detail, courses-detail, orders-detail, enrollments-detail, exams-detail, reviews-detail, certificates-detail`);
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get report', 500);
        }
    },
    async exportReport(req, res) {
        try {
            const type = Array.isArray(req.params.type) ? req.params.type[0] : req.params.type;
            const format = (req.query.format || 'excel').toLowerCase();
            const dateRange = req.query.dateRange;
            const result = await admin_service_1.adminService.exportReport(type, format, dateRange);
            if (!result)
                return apiResponse_1.ApiResponse.badRequest(res, 'Invalid report type');
            if (result.buffer && (format === 'excel' || format === 'xlsx' || format === 'csv')) {
                const ext = format === 'csv' ? 'csv' : 'xlsx';
                const mime = format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                res.setHeader('Content-Type', mime);
                res.setHeader('Content-Disposition', `attachment; filename="${type}-report.${ext}"`);
                return res.send(result.buffer);
            }
            return apiResponse_1.ApiResponse.success(res, result.data, 'Report exported');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to export report', 500);
        }
    },
    // ==================== ADMIN COURSE CRUD ====================
    async createCourse(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const result = await admin_service_1.adminService.createCourse(req.user.id, req.body);
            return apiResponse_1.ApiResponse.success(res, result, 'Course created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to create course', 500);
        }
    },
    async updateCourse(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.updateCourse(id, req.body);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Course not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Course updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to update course', 500);
        }
    },
    async deleteCourse(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.deleteCourse(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Course not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Course deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to delete course', 500);
        }
    },
    // ==================== ADMIN PRODUCTS (STORE) ====================
    async listProducts(req, res) {
        try {
            const result = await admin_service_1.adminService.listProducts(req.query);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list products', 500);
        }
    },
    async listStoreOrders(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listStoreOrders(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list store orders', 500);
        }
    },
    async getStoreOrderStats(req, res) {
        try {
            const stats = await admin_service_1.adminService.getStoreOrderStats();
            return apiResponse_1.ApiResponse.success(res, stats);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get store order stats', 500);
        }
    },
    async updateStoreOrderStatus(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { status } = req.body;
            if (!status)
                return apiResponse_1.ApiResponse.badRequest(res, 'Status required');
            const result = await admin_service_1.adminService.updateStoreOrderStatus(id, status);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Order not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Status updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update order', 500);
        }
    },
    async deleteStoreOrder(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.deleteStoreOrder(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Order not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Order deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete order', 500);
        }
    },
    async createProduct(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const result = await admin_service_1.adminService.createProduct(req.user.id, req.body);
            return apiResponse_1.ApiResponse.success(res, result, 'Product created');
        }
        catch (err) {
            const status = err?.statusCode === 400 ? 400 : 500;
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to create product', status);
        }
    },
    async updateProduct(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.updateProduct(id, req.body);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Product not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Product updated');
        }
        catch (err) {
            const status = err?.statusCode === 400 ? 400 : 500;
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to update product', status);
        }
    },
    async deleteProduct(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.deleteProduct(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Product not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Product deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to delete product', 500);
        }
    },
    // ==================== CATEGORIES ====================
    async listCategories(req, res) {
        try {
            const result = await admin_service_1.adminService.listCategories(req.query);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list categories', 500);
        }
    },
    async getCategory(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.getCategoryById(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Category not found');
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get category', 500);
        }
    },
    async createCategory(req, res) {
        try {
            const result = await admin_service_1.adminService.createCategory(req.body);
            return apiResponse_1.ApiResponse.success(res, result, 'Category created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to create category', 500);
        }
    },
    async updateCategory(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.updateCategory(id, req.body);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Category not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Category updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to update category', 500);
        }
    },
    async deleteCategory(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.deleteCategory(id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Category not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Category deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, err.message || 'Failed to delete category', 500);
        }
    },
    // ==================== ADMIN COURSE CONTENT ====================
    async getCourseChapters(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const chapters = await admin_service_1.adminService.getCourseContentWithLessons(id);
            if (!chapters)
                return apiResponse_1.ApiResponse.notFound(res, 'Course not found');
            return apiResponse_1.ApiResponse.success(res, chapters);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get course chapters', 500);
        }
    },
    async syncCourseContent(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { chapters, allowDeletes } = req.body;
            const result = await admin_service_1.adminService.syncCourseContent(id, chapters ?? [], {
                allowDeletes: allowDeletes !== false,
            });
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Course not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Content synced');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to sync course content';
            console.error('[syncCourseContent]', message, err);
            if (message.includes('PARTIAL_SYNC_BLOCKED')) {
                return apiResponse_1.ApiResponse.error(res, 'لم يتم الحفظ — بعض الدروس لم تُحمّل. أعد تحميل الصفحة ثم حاول مرة أخرى.', 409);
            }
            const clientMessage = message.includes('Interactive lesson types are disabled')
                ? message
                : 'Failed to sync course content';
            return apiResponse_1.ApiResponse.error(res, clientMessage, 500);
        }
    },
    // Payment requests (طلبات الطلاب)
    async listPaymentRequests(req, res) {
        try {
            const { status, page, limit } = req.query;
            const result = await admin_service_1.adminService.listPaymentRequests({
                status: status,
                page: page ? Number(page) : undefined,
                limit: limit ? Number(limit) : undefined,
            });
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list payment requests', 500);
        }
    },
    async approvePaymentRequest(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const ok = await admin_service_1.adminService.approvePaymentRequest(id, req.user.id);
            if (!ok)
                return apiResponse_1.ApiResponse.notFound(res, 'Request not found or already processed');
            return apiResponse_1.ApiResponse.success(res, null, 'Approved');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to approve', 500);
        }
    },
    async rejectPaymentRequest(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { notes } = req.body;
            const ok = await admin_service_1.adminService.rejectPaymentRequest(id, req.user.id, notes);
            if (!ok)
                return apiResponse_1.ApiResponse.notFound(res, 'Request not found or already processed');
            return apiResponse_1.ApiResponse.success(res, null, 'Rejected');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to reject', 500);
        }
    },
    // Coupons
    async listCoupons(req, res) {
        try {
            const { used, page, limit } = req.query;
            const result = await admin_service_1.adminService.listCoupons({
                used: used === 'true' ? true : used === 'false' ? false : undefined,
                page: page ? Number(page) : undefined,
                limit: limit ? Number(limit) : undefined,
            });
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list coupons', 500);
        }
    },
    async createCoupon(req, res) {
        try {
            const body = req.body;
            const coupon = await admin_service_1.adminService.createCoupon({
                code: body.code,
                discount: body.discount,
                discountType: body.discountType ?? 'percent',
                maxUses: body.maxUses ?? 1,
                minPurchase: body.minPurchase,
                expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
                courseIds: body.courseIds,
            });
            return apiResponse_1.ApiResponse.success(res, coupon, 'Coupon created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to create coupon', 500);
        }
    },
    async bulkCreateCoupons(req, res) {
        try {
            const { count, discount, discountType, maxUses, minPurchase, expiresAt, courseIds } = req.body;
            const coupons = await admin_service_1.adminService.bulkCreateCoupons(count ?? 10, {
                discount,
                discountType: discountType ?? 'percent',
                maxUses: maxUses ?? 1,
                minPurchase,
                expiresAt: expiresAt ? new Date(expiresAt) : undefined,
                courseIds,
            });
            return apiResponse_1.ApiResponse.success(res, { coupons }, 'Coupons created');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to bulk create coupons', 500);
        }
    },
    async updateCoupon(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { isActive, expiresAt, maxUses } = req.body;
            const coupon = await admin_service_1.adminService.updateCoupon(id, { isActive, expiresAt, maxUses });
            return apiResponse_1.ApiResponse.success(res, coupon, 'Updated');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to update coupon', 500);
        }
    },
    async deleteCoupon(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            await admin_service_1.adminService.deleteCoupon(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Deleted');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete coupon', 500);
        }
    },
    async listAccessLoginCodes(req, res) {
        try {
            const { search, page, limit } = req.query;
            const result = await admin_service_1.adminService.listAccessLoginCodes({
                search: typeof search === 'string' ? search : undefined,
                page: page ? Number(page) : undefined,
                limit: limit ? Number(limit) : undefined,
            });
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to list access codes';
            const statusCode = err?.statusCode ?? 500;
            return apiResponse_1.ApiResponse.error(res, message, statusCode);
        }
    },
    async lookupAccessLoginCodeStudent(req, res) {
        try {
            const code = typeof req.query.code === 'string' ? req.query.code : '';
            const result = await admin_service_1.adminService.lookupAccessLoginCodeStudent(code);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to lookup registration code';
            const statusCode = err?.statusCode ?? 500;
            return apiResponse_1.ApiResponse.error(res, message, statusCode);
        }
    },
    async createAccessLoginCode(req, res) {
        try {
            const body = req.body;
            const code = await admin_service_1.adminService.createAccessLoginCode({
                code: body.code,
                label: body.label,
                maxUses: body.maxUses,
                expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
                createdById: req.user?.id,
                categoryIds: Array.isArray(body.categoryIds) ? body.categoryIds : undefined,
                courseIds: Array.isArray(body.courseIds) ? body.courseIds : undefined,
            });
            return apiResponse_1.ApiResponse.success(res, code, 'Access code created');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to create access code';
            const statusCode = err?.statusCode ?? 500;
            return apiResponse_1.ApiResponse.error(res, message, statusCode);
        }
    },
    async bulkCreateAccessLoginCodes(req, res) {
        try {
            const { count, label, maxUses, expiresAt, categoryIds, courseIds } = req.body;
            const codes = await admin_service_1.adminService.bulkCreateAccessLoginCodes(count ?? 10, {
                label,
                maxUses,
                expiresAt: expiresAt ? new Date(expiresAt) : undefined,
                createdById: req.user?.id,
                categoryIds: Array.isArray(categoryIds) ? categoryIds : undefined,
                courseIds: Array.isArray(courseIds) ? courseIds : undefined,
            });
            return apiResponse_1.ApiResponse.success(res, { codes }, 'Access codes created');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to bulk create access codes';
            const statusCode = err?.statusCode ?? 500;
            return apiResponse_1.ApiResponse.error(res, message, statusCode);
        }
    },
    async updateAccessLoginCode(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { label, isActive, expiresAt, maxUses, categoryIds, courseIds } = req.body;
            const code = await admin_service_1.adminService.updateAccessLoginCode(id, {
                label,
                isActive,
                expiresAt: expiresAt === null ? null : expiresAt ? new Date(expiresAt) : undefined,
                maxUses,
                categoryIds: Array.isArray(categoryIds) ? categoryIds : undefined,
                courseIds: Array.isArray(courseIds) ? courseIds : undefined,
            });
            return apiResponse_1.ApiResponse.success(res, code, 'Updated');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update access code';
            const statusCode = err?.statusCode ?? 500;
            return apiResponse_1.ApiResponse.error(res, message, statusCode);
        }
    },
    async deleteAccessLoginCode(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            await admin_service_1.adminService.deleteAccessLoginCode(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Deleted');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to delete access code';
            const statusCode = err?.statusCode ?? 500;
            return apiResponse_1.ApiResponse.error(res, message, statusCode);
        }
    },
    // ==================== PAYOUTS (طلبات السحب) ====================
    async listPayouts(req, res) {
        try {
            const result = await admin_service_1.adminService.listPayouts(req.query);
            return apiResponse_1.ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list payouts', 500);
        }
    },
    async getPayoutDetail(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const payout = await admin_service_1.adminService.getPayoutDetail(id);
            if (!payout)
                return apiResponse_1.ApiResponse.notFound(res, 'Payout not found');
            return apiResponse_1.ApiResponse.success(res, payout);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get payout', 500);
        }
    },
    async approvePayout(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await admin_service_1.adminService.approvePayout(id);
            if (!result)
                return apiResponse_1.ApiResponse.badRequest(res, 'Payout not found or already processed');
            return apiResponse_1.ApiResponse.success(res, result, 'Payout approved');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to approve payout', 500);
        }
    },
    async rejectPayout(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { notes } = req.body ?? {};
            const result = await admin_service_1.adminService.rejectPayout(id, notes);
            if (!result)
                return apiResponse_1.ApiResponse.badRequest(res, 'Payout not found or already processed');
            return apiResponse_1.ApiResponse.success(res, result, 'Payout rejected');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to reject payout', 500);
        }
    },
    async getCommissionConfig(req, res) {
        try {
            const config = await admin_service_1.adminService.getCommissionConfig();
            return apiResponse_1.ApiResponse.success(res, config);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get commission config', 500);
        }
    },
    async updateCommissionConfig(req, res) {
        try {
            const result = await admin_service_1.adminService.updateCommissionConfig(req.body);
            return apiResponse_1.ApiResponse.success(res, result, 'Commission config updated');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Failed to update';
            return apiResponse_1.ApiResponse.badRequest(res, msg);
        }
    },
    async previewCommission(req, res) {
        try {
            const { config, exampleRevenue = 10000, exampleStudents = 50 } = req.body;
            const result = await admin_service_1.adminService.previewCommission(config, exampleRevenue, exampleStudents);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to preview commission', 500);
        }
    },
    // ==================== MESSAGES (Admin view all conversations) ====================
    async listAllConversations(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const result = await messages_service_1.messagesService.listAllConversationsForAdmin(req.user.id, req.query);
            return apiResponse_1.ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list conversations', 500);
        }
    },
    async getConversationMessages(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await messages_service_1.messagesService.getMessagesForAdmin(id, req.query);
            return apiResponse_1.ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get messages', 500);
        }
    },
    async getMathapexHero(req, res) {
        try {
            const data = await admin_service_1.adminService.getMathapexHeroConfig();
            return apiResponse_1.ApiResponse.success(res, data);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Hero settings are only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to load hero settings', 500);
        }
    },
    async updateMathapexHero(req, res) {
        try {
            const data = await admin_service_1.adminService.updateMathapexHeroConfig(req.body);
            return apiResponse_1.ApiResponse.success(res, data, 'Hero updated');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Hero settings are only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to update hero settings', 500);
        }
    },
    async listMathApexBooks(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listMathApexBooks(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Books module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to list books', 500);
        }
    },
    async listPublicMathApexBooks(_req, res) {
        try {
            const rows = await admin_service_1.adminService.listPublicMathApexBooks();
            return apiResponse_1.ApiResponse.success(res, rows);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list books', 500);
        }
    },
    async createMathApexBook(req, res) {
        try {
            const row = await admin_service_1.adminService.createMathApexBook(req.body);
            return apiResponse_1.ApiResponse.success(res, row, 'Book created');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Books module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to create book', 500);
        }
    },
    async updateMathApexBook(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const row = await admin_service_1.adminService.updateMathApexBook(id, req.body);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Book not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Book updated');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Books module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to update book', 500);
        }
    },
    async deleteMathApexBook(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const row = await admin_service_1.adminService.deleteMathApexBook(id);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Book not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Book deleted');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Books module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete book', 500);
        }
    },
    async listMathApexTests(req, res) {
        try {
            const { data, total, page, limit } = await admin_service_1.adminService.listMathApexTests(req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to list tests', 500);
        }
    },
    async listPublicMathApexTests(_req, res) {
        try {
            const rows = await admin_service_1.adminService.listPublicMathApexTests();
            return apiResponse_1.ApiResponse.success(res, rows);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to list tests', 500);
        }
    },
    async getPublicMathApexTest(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const row = await admin_service_1.adminService.getPublicMathApexTest(id);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found');
            return apiResponse_1.ApiResponse.success(res, row);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get test', 500);
        }
    },
    async submitPublicMathApexTest(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { answers } = req.body;
            const studentId = req.user?.id || null;
            const result = await admin_service_1.adminService.submitPublicMathApexTest(
                id,
                Array.isArray(answers) ? answers : [],
                studentId,
            );
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found');
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to submit test', 500);
        }
    },
    async createMathApexTest(req, res) {
        try {
            const row = await admin_service_1.adminService.createMathApexTest(req.body);
            return apiResponse_1.ApiResponse.success(res, row, 'Test created');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to create test', 500);
        }
    },
    async getMathApexTest(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const row = await admin_service_1.adminService.getMathApexTest(id);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found');
            return apiResponse_1.ApiResponse.success(res, row);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to get test', 500);
        }
    },
    async addMathApexTestQuestion(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const item = await admin_service_1.adminService.addMathApexTestQuestion(id, req.body);
            if (!item)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found or invalid question');
            return apiResponse_1.ApiResponse.success(res, item, 'Question added');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to add question', 500);
        }
    },
    async importMathApexTestQuestionsFromBank(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const { questionBankItemIds } = req.body;
            const row = await admin_service_1.adminService.importMathApexTestQuestionsFromBank(id, Array.isArray(questionBankItemIds) ? questionBankItemIds : []);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Questions imported');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to import questions', 500);
        }
    },
    async updateMathApexTestQuestion(req, res) {
        try {
            const testId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionId = Array.isArray(req.params.questionId) ? req.params.questionId[0] : req.params.questionId;
            const item = await admin_service_1.adminService.updateMathApexTestQuestion(testId, questionId, req.body);
            if (!item)
                return apiResponse_1.ApiResponse.notFound(res, 'Question not found or invalid data');
            return apiResponse_1.ApiResponse.success(res, item, 'Question updated');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to update question', 500);
        }
    },
    async deleteMathApexTestQuestion(req, res) {
        try {
            const testId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionId = Array.isArray(req.params.questionId) ? req.params.questionId[0] : req.params.questionId;
            const result = await admin_service_1.adminService.deleteMathApexTestQuestion(testId, questionId);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found');
            return apiResponse_1.ApiResponse.success(res, result, 'Question deleted');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete question', 500);
        }
    },
    async reorderMathApexTestQuestions(req, res) {
        try {
            const testId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const questionIds = Array.isArray(req.body?.questionIds) ? req.body.questionIds : [];
            const row = await admin_service_1.adminService.reorderMathApexTestQuestions(testId, questionIds);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Question order updated');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            const message = err instanceof Error ? err.message : 'Failed to reorder questions';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async seedMathApexDemoTests(_req, res) {
        try {
            const result = await admin_service_1.adminService.seedMathApexDemoTests();
            return apiResponse_1.ApiResponse.success(res, result, 'Demo tests seeded');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to seed demo tests', 500);
        }
    },
    async updateMathApexTest(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const row = await admin_service_1.adminService.updateMathApexTest(id, req.body);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Test updated');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to update test', 500);
        }
    },
    async deleteMathApexTest(req, res) {
        try {
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const row = await admin_service_1.adminService.deleteMathApexTest(id);
            if (!row)
                return apiResponse_1.ApiResponse.notFound(res, 'Test not found');
            return apiResponse_1.ApiResponse.success(res, row, 'Test deleted');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'MATHAPEX_TENANT_REQUIRED') {
                return apiResponse_1.ApiResponse.forbidden(res, 'Tests module is only available for MathApex Academy.');
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to delete test', 500);
        }
    },
};
