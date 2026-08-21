"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const upload_1 = require("../../middleware/upload");
const instructor_controller_1 = require("./instructor.controller");
const homework_quizzes_routes_1 = require("../homework-quizzes/homework-quizzes.routes");
const admin_validation_1 = require("../admin/admin.validation");
const router = (0, express_1.Router)();
const instructorAuth = [auth_1.authenticate, (0, auth_1.authorize)("INSTRUCTOR", "TEACHER")];
const instructorOrTeacherAuth = instructorAuth;
const updateProfileSchema = zod_1.z.object({
    specialty: zod_1.z.string().optional(),
    experience: zod_1.z.string().optional(),
    website: zod_1.z.string().url().optional().or(zod_1.z.literal("")),
    twitter: zod_1.z.string().optional(),
    payoutMethod: zod_1.z.string().optional(),
    payoutEmail: zod_1.z.string().email().optional().or(zod_1.z.literal("")),
    bankDetails: zod_1.z.record(zod_1.z.unknown()).optional(),
    revenueShare: zod_1.z.number().min(0).max(100).optional(),
});
const updatePaymentSchema = zod_1.z.object({
    payoutMethod: zod_1.z.string().optional(),
    payoutEmail: zod_1.z.string().optional(),
    bankDetails: zod_1.z.record(zod_1.z.unknown()).optional(),
});
const updateNotificationSettingsSchema = zod_1.z.object({
    email: zod_1.z.boolean().optional(),
    push: zod_1.z.boolean().optional(),
    inApp: zod_1.z.boolean().optional(),
    settings: zod_1.z.record(zod_1.z.unknown()).optional(),
});
const createConversationSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid(),
    title: zod_1.z.string().optional(),
});
const sendMessageSchema = zod_1.z
    .object({
    content: zod_1.z.string().optional(),
    attachmentUrl: zod_1.z.string().optional(),
    attachmentType: zod_1.z.enum(["image", "audio"]).optional(),
})
    .refine((d) => (d.content ?? "").trim() || d.attachmentUrl, {
    message: "Content or attachment required",
});
const replyToReviewSchema = zod_1.z.object({
    reply: zod_1.z.string().min(1),
});
const createCourseAssignmentSchema = zod_1.z.object({
    title: zod_1.z.string().min(1),
    titleAr: zod_1.z.string().optional(),
    description: zod_1.z.string().optional(),
    courseId: zod_1.z.string().uuid(),
    kind: zod_1.z.enum(["assignment", "exam"]).optional(),
    difficulty: zod_1.z.enum(["easy", "medium", "hard"]).optional(),
    opensAt: zod_1.z.string().optional(),
    closesAt: zod_1.z.string().optional(),
    dueDate: zod_1.z.string().optional(),
    duration: zod_1.z.number().min(0).optional(),
    passingScore: zod_1.z.number().min(0).max(100).optional(),
    maxAttempts: zod_1.z.number().min(0).optional(),
    totalPoints: zod_1.z.number().min(0).optional(),
    answerFileUrl: zod_1.z.string().optional().nullable(),
    questionBankItemIds: zod_1.z.array(zod_1.z.string().uuid()).optional(),
    sourceTestId: zod_1.z.string().uuid().optional(),
    rewardPoints: zod_1.z.number().min(0).optional(),
    randomizeQuestions: zod_1.z.boolean().optional(),
    randomizeOptions: zod_1.z.boolean().optional(),
});
const updateCourseAssignmentSchema = zod_1.z.object({
    title: zod_1.z.string().min(1).optional(),
    titleAr: zod_1.z.string().optional(),
    description: zod_1.z.string().optional(),
    kind: zod_1.z.enum(["assignment", "exam"]).optional(),
    opensAt: zod_1.z.string().optional().nullable(),
    closesAt: zod_1.z.string().optional().nullable(),
    dueDate: zod_1.z.string().optional(),
    duration: zod_1.z.number().min(0).optional(),
    passingScore: zod_1.z.number().min(0).max(100).optional(),
    maxAttempts: zod_1.z.number().min(0).optional(),
    totalPoints: zod_1.z.number().min(0).optional(),
    answerFileUrl: zod_1.z.string().optional().nullable(),
    status: zod_1.z.string().optional(),
    randomizeQuestions: zod_1.z.boolean().optional(),
    randomizeOptions: zod_1.z.boolean().optional(),
});
const gradeSubmissionSchema = zod_1.z.object({
    grade: zod_1.z.number().min(0).optional(),
    feedback: zod_1.z.string().optional(),
});
// Dashboard
router.get("/dashboard/stats", ...instructorAuth, instructor_controller_1.instructorController.getDashboardStats);
router.get("/dashboard/revenue-monthly", ...instructorAuth, instructor_controller_1.instructorController.getMonthlyRevenue);
router.get("/dashboard/enrollments-recent", ...instructorAuth, instructor_controller_1.instructorController.getRecentEnrollments);
router.get("/dashboard/top-courses", ...instructorAuth, instructor_controller_1.instructorController.getTopCourses);
// Courses
router.get("/courses", ...instructorOrTeacherAuth, instructor_controller_1.instructorController.listCourses);
router.get("/courses/:id/chapters", ...instructorOrTeacherAuth, instructor_controller_1.instructorController.getCourseChapters);
router.post("/courses/:id/content", ...instructorOrTeacherAuth, instructor_controller_1.instructorController.syncCourseContent);
// Students
router.get("/students", ...instructorAuth, instructor_controller_1.instructorController.listStudents);
router.put("/enrollments/:id/cancel", ...instructorAuth, instructor_controller_1.instructorController.cancelEnrollment);
router.get("/students/export", ...instructorAuth, instructor_controller_1.instructorController.exportStudents);
// Assignments
router.get("/assignments", ...instructorAuth, instructor_controller_1.instructorController.listCourseAssignments);
router.get("/lesson-homework", ...instructorAuth, instructor_controller_1.instructorController.listLessonHomeworkSubmissions);
router.use("/homework-quizzes", homework_quizzes_routes_1.default);
router.post("/assignments", ...instructorAuth, (0, validate_1.validate)(createCourseAssignmentSchema), instructor_controller_1.instructorController.createCourseAssignment);
router.get("/assignments/:id", ...instructorAuth, instructor_controller_1.instructorController.getCourseAssignmentById);
router.put("/assignments/:id", ...instructorAuth, (0, validate_1.validate)(updateCourseAssignmentSchema), instructor_controller_1.instructorController.updateCourseAssignment);
router.delete("/assignments/:id", ...instructorAuth, instructor_controller_1.instructorController.deleteCourseAssignment);
router.get("/assignments/:id/questions", ...instructorAuth, instructor_controller_1.instructorController.listAssignmentQuestions);
router.post("/assignments/:id/questions", ...instructorAuth, instructor_controller_1.instructorController.addAssignmentQuestion);
router.delete("/assignments/:id/questions/:questionId", ...instructorAuth, instructor_controller_1.instructorController.deleteAssignmentQuestion);
router.post("/assignments/:id/submissions/:studentId/grade", ...instructorAuth, (0, validate_1.validate)(gradeSubmissionSchema), instructor_controller_1.instructorController.gradeCourseAssignmentSubmission);
// Revenue
router.get("/revenue/summary", ...instructorAuth, instructor_controller_1.instructorController.getRevenueSummary);
router.get("/revenue/by-course", ...instructorAuth, instructor_controller_1.instructorController.getRevenueByCourse);
// Wallet & Payouts
router.get("/wallet/summary", ...instructorAuth, instructor_controller_1.instructorController.getWalletSummary);
router.get("/payouts", ...instructorAuth, instructor_controller_1.instructorController.listPayouts);
router.post("/payouts/request", ...instructorAuth, instructor_controller_1.instructorController.requestPayout);
// Analytics
router.get("/analytics/metrics", ...instructorAuth, instructor_controller_1.instructorController.getAnalyticsMetrics);
router.get("/analytics/enrollments", ...instructorAuth, instructor_controller_1.instructorController.getEnrollmentTrends);
router.get("/analytics/courses", ...instructorAuth, instructor_controller_1.instructorController.getCoursePerformance);
router.get("/analytics/lessons-popular", ...instructorAuth, instructor_controller_1.instructorController.getPopularLessons);
// Reviews - specific routes before :id
router.get("/reviews/summary", ...instructorAuth, instructor_controller_1.instructorController.getReviewSummary);
router.get("/reviews", ...instructorAuth, instructor_controller_1.instructorController.listReviews);
router.post("/reviews/:id/reply", ...instructorAuth, (0, validate_1.validate)(replyToReviewSchema), instructor_controller_1.instructorController.replyToReview);
router.post("/reviews/:id/report", ...instructorAuth, instructor_controller_1.instructorController.reportReview);
// Conversations & messaging
router.get("/enrolled-students", ...instructorAuth, instructor_controller_1.instructorController.getEnrolledStudents);
router.get("/enrolled-students-parents", ...instructorAuth, instructor_controller_1.instructorController.getEnrolledStudentsParents);
router.get("/conversations", ...instructorAuth, instructor_controller_1.instructorController.listConversations);
router.get("/conversations/:id/messages", ...instructorAuth, instructor_controller_1.instructorController.getConversationMessages);
router.post("/conversations", ...instructorAuth, (0, validate_1.validate)(createConversationSchema), instructor_controller_1.instructorController.createConversation);
router.post("/conversations/:id/messages", ...instructorAuth, (0, validate_1.validate)(sendMessageSchema), instructor_controller_1.instructorController.sendMessage);
// Profile
router.get("/profile", ...instructorAuth, instructor_controller_1.instructorController.getProfile);
router.put("/profile", ...instructorAuth, (0, validate_1.validate)(updateProfileSchema), instructor_controller_1.instructorController.updateProfile);
router.put("/payment", ...instructorAuth, (0, validate_1.validate)(updatePaymentSchema), instructor_controller_1.instructorController.updatePaymentSettings);
router.put("/notification-settings", ...instructorAuth, (0, validate_1.validate)(updateNotificationSettingsSchema), instructor_controller_1.instructorController.updateNotificationSettings);
// Content Bank
router.get("/content-bank", ...instructorAuth, instructor_controller_1.instructorController.listContentBank);
router.post("/content-bank", ...instructorAuth, instructor_controller_1.instructorController.createContentBankItem);
router.delete("/content-bank/:id", ...instructorAuth, instructor_controller_1.instructorController.deleteContentBankItem);
router.post("/files", ...instructorAuth, upload_1.uploadFile, instructor_controller_1.instructorController.uploadFile);
// Question Bank
router.get("/question-bank", ...instructorAuth, instructor_controller_1.instructorController.listQuestionBank);
router.get("/question-bank/folders", ...instructorAuth, instructor_controller_1.instructorController.listQuestionBankFolders);
router.post("/question-bank/folders", ...instructorAuth, instructor_controller_1.instructorController.createQuestionBankFolder);
router.put("/question-bank/folders/:id", ...instructorAuth, instructor_controller_1.instructorController.updateQuestionBankFolder);
router.delete("/question-bank/folders/:id", ...instructorAuth, instructor_controller_1.instructorController.deleteQuestionBankFolder);
router.post("/question-bank/move", ...instructorAuth, instructor_controller_1.instructorController.moveQuestionsToFolder);
router.post("/question-bank/bulk-import", ...instructorAuth, upload_1.uploadScormPackage, instructor_controller_1.instructorController.bulkImportQuestionBank);
router.post("/question-bank", ...instructorAuth, instructor_controller_1.instructorController.createQuestionBankItem);
router.put("/question-bank/reorder", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.reorderQuestionBankSchema), instructor_controller_1.instructorController.reorderQuestionBankItems);
router.put("/question-bank/:id", ...instructorAuth, instructor_controller_1.instructorController.updateQuestionBankItem);
router.delete("/question-bank/:id", ...instructorAuth, instructor_controller_1.instructorController.deleteQuestionBankItem);
// MathApex monthly tests (tenant-wide, same as admin)
router.get("/tests", ...instructorAuth, instructor_controller_1.instructorController.listMathApexTests);
router.post("/tests/seed-demo", ...instructorAuth, instructor_controller_1.instructorController.seedMathApexDemoTests);
router.get("/tests/:id", ...instructorAuth, instructor_controller_1.instructorController.getMathApexTest);
router.post("/tests", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestSchema), instructor_controller_1.instructorController.createMathApexTest);
router.put("/tests/:id", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.updateMathApexTestSchema), instructor_controller_1.instructorController.updateMathApexTest);
router.delete("/tests/:id", ...instructorAuth, instructor_controller_1.instructorController.deleteMathApexTest);
router.post("/tests/:id/questions", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestQuestionSchema), instructor_controller_1.instructorController.addMathApexTestQuestion);
router.post("/tests/:id/questions/import-bank", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.importMathApexTestQuestionsSchema), instructor_controller_1.instructorController.importMathApexTestQuestionsFromBank);
router.put("/tests/:id/questions/reorder", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.reorderMathApexTestQuestionsSchema), instructor_controller_1.instructorController.reorderMathApexTestQuestions);
router.put("/tests/:id/questions/:questionId", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestQuestionSchema), instructor_controller_1.instructorController.updateMathApexTestQuestion);
router.delete("/tests/:id/questions/:questionId", ...instructorAuth, instructor_controller_1.instructorController.deleteMathApexTestQuestion);
// Exams (filtered to instructor's courses)
router.get("/exams", ...instructorAuth, instructor_controller_1.instructorController.listExams);
router.get("/exams/:id", ...instructorAuth, instructor_controller_1.instructorController.getExamById);
router.post("/exams", ...instructorAuth, instructor_controller_1.instructorController.createExam);
router.put("/exams/:id", ...instructorAuth, instructor_controller_1.instructorController.updateExam);
router.delete("/exams/:id", ...instructorAuth, instructor_controller_1.instructorController.deleteExam);
router.get("/exams/:id/questions", ...instructorAuth, instructor_controller_1.instructorController.getExamQuestions);
router.post("/exams/:id/questions", ...instructorAuth, instructor_controller_1.instructorController.addExamQuestion);
router.post("/exams/:id/questions/import-bank", ...instructorAuth, instructor_controller_1.instructorController.importExamQuestionsFromBank);
router.put("/exams/:id/questions/reorder", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.reorderMathApexTestQuestionsSchema), instructor_controller_1.instructorController.reorderExamQuestions);
router.put("/exams/:id/questions/:questionId", ...instructorAuth, instructor_controller_1.instructorController.updateExamQuestion);
router.delete("/exams/:id/questions/:questionId", ...instructorAuth, instructor_controller_1.instructorController.deleteExamQuestion);
router.get("/exams-results", ...instructorAuth, instructor_controller_1.instructorController.getExamResults);
// Comprehensive Exams (filtered to instructor's courses)
router.get("/comprehensive-exams", ...instructorAuth, instructor_controller_1.instructorController.listComprehensiveExams);
router.get("/comprehensive-exams/:id", ...instructorAuth, instructor_controller_1.instructorController.getComprehensiveExamById);
router.post("/comprehensive-exams", ...instructorAuth, instructor_controller_1.instructorController.createComprehensiveExam);
router.put("/comprehensive-exams/:id", ...instructorAuth, instructor_controller_1.instructorController.updateComprehensiveExam);
router.delete("/comprehensive-exams/:id", ...instructorAuth, instructor_controller_1.instructorController.deleteComprehensiveExam);
router.post("/comprehensive-exams/:id/questions", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestQuestionSchema), instructor_controller_1.instructorController.addComprehensiveExamQuestion);
router.put("/comprehensive-exams/:id/questions/:questionId", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestQuestionSchema), instructor_controller_1.instructorController.updateComprehensiveExamQuestion);
router.post("/comprehensive-exams/:id/questions/import-bank", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.importMathApexTestQuestionsSchema), instructor_controller_1.instructorController.importComprehensiveExamQuestionsFromBank);
router.put("/comprehensive-exams/:id/questions/reorder", ...instructorAuth, (0, validate_1.validate)(admin_validation_1.reorderMathApexTestQuestionsSchema), instructor_controller_1.instructorController.reorderComprehensiveExamQuestions);
router.delete("/comprehensive-exams/:id/questions/:questionId", ...instructorAuth, instructor_controller_1.instructorController.deleteComprehensiveExamQuestion);
router.get("/comprehensive-exams-results", ...instructorAuth, instructor_controller_1.instructorController.getComprehensiveExamResults);
router.get("/assessment-results", ...instructorAuth, instructor_controller_1.instructorController.listAssessmentResults);
router.get("/assessment-results/analysis-catalog", ...instructorAuth, instructor_controller_1.instructorController.listAssessmentAnalysisCatalog);
router.get("/assessment-results/question-analysis", ...instructorAuth, instructor_controller_1.instructorController.getAssessmentQuestionAnalysis);
exports.default = router;
