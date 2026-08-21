"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const upload_1 = require("../../middleware/upload");
const admin_controller_1 = require("./admin.controller");
const inquiries_controller_1 = require("../inquiries/inquiries.controller");
const course_discussions_routes_1 = require("../course-discussions/course-discussions.routes");
const demo_classes_routes_1 = require("../demo-classes/demo-classes.routes");
const free_workshop_routes_1 = require("../free-workshop/free-workshop.routes");
const events_workshops_routes_1 = require("../events-workshops/events-workshops.routes");
const gamification_routes_1 = require("../gamification/gamification.routes");
const course_levels_routes_1 = require("../course-levels/course-levels.routes");
const admin_validation_1 = require("./admin.validation");
const homework_quizzes_routes_1 = require("../homework-quizzes/homework-quizzes.routes");
const router = (0, express_1.Router)();
const adminAuth = [auth_1.authenticate, (0, auth_1.authorize)('ADMIN')];
// ==================== COURSE DISCUSSIONS (Q&A) ====================
router.use(course_discussions_routes_1.courseDiscussionsAdminRoutes);
router.use(demo_classes_routes_1.demoClassesAdminRoutes);
router.use(free_workshop_routes_1.freeWorkshopAdminRoutes);
router.use(events_workshops_routes_1.eventsWorkshopsAdminRoutes);
router.use(gamification_routes_1.gamificationAdminRoutes);
router.use(course_levels_routes_1.courseLevelsAdminRoutes);
// ==================== MESSAGES (Admin view all) ====================
router.get('/messages/conversations', ...adminAuth, admin_controller_1.adminController.listAllConversations);
router.get('/messages/conversations/:id/messages', ...adminAuth, admin_controller_1.adminController.getConversationMessages);
// ==================== DASHBOARD ====================
router.get('/dashboard/stats', ...adminAuth, admin_controller_1.adminController.getDashboardStats);
router.get('/dashboard/goals-targets-stats', ...adminAuth, admin_controller_1.adminController.getGoalsTargetsDashboardStats);
router.get('/dashboard/access-ending-soon', ...adminAuth, admin_controller_1.adminController.listAccessEndingSoon);
router.get('/dashboard/revenue', ...adminAuth, admin_controller_1.adminController.getMonthlyRevenue);
router.get('/dashboard/user-growth', ...adminAuth, admin_controller_1.adminController.getUserGrowth);
router.get('/dashboard/top-courses', ...adminAuth, admin_controller_1.adminController.getTopCourses);
router.get('/dashboard/recent-activity', ...adminAuth, admin_controller_1.adminController.getRecentActivity);
router.get('/dashboard/enrollments-by-course', ...adminAuth, admin_controller_1.adminController.getEnrollmentsByCourse);
router.get('/dashboard/enrollments-by-category', ...adminAuth, admin_controller_1.adminController.getEnrollmentsByCategory);
// ==================== ASSIGNMENTS ====================
router.get('/assignments', ...adminAuth, admin_controller_1.adminController.listAssignments);
router.get('/lesson-homework', ...adminAuth, admin_controller_1.adminController.listLessonHomeworkSubmissions);
router.use('/homework-quizzes', homework_quizzes_routes_1.default);
router.get('/assignments/:id', ...adminAuth, admin_controller_1.adminController.getAssignment);
router.post('/assignments/course', ...adminAuth, admin_controller_1.adminController.createCourseAssignment);
router.put('/assignments/course/:id', ...adminAuth, admin_controller_1.adminController.updateCourseAssignment);
router.delete('/assignments/course/:id', ...adminAuth, admin_controller_1.adminController.deleteCourseAssignment);
router.get('/assignments/course/:id/assignees', ...adminAuth, admin_controller_1.adminController.listCourseAssignmentAssignees);
router.put('/assignments/course/:id/assignees', ...adminAuth, admin_controller_1.adminController.setCourseAssignmentAssignees);
router.put('/assignments/course/:id/reward-points', ...adminAuth, admin_controller_1.adminController.updateCourseAssignmentRewardPoints);
router.get('/assignments/course/:id/questions', ...adminAuth, admin_controller_1.adminController.listCourseAssignmentQuestions);
router.post('/assignments/course/:id/questions', ...adminAuth, admin_controller_1.adminController.addCourseAssignmentQuestion);
router.delete('/assignments/course/:id/questions/:questionId', ...adminAuth, admin_controller_1.adminController.deleteCourseAssignmentQuestion);
// ==================== POINTS ====================
router.get('/points/leaderboard', ...adminAuth, admin_controller_1.adminController.listPointsLeaderboard);
// ==================== USERS ====================
router.get('/users/stats', ...adminAuth, admin_controller_1.adminController.getUsersStats);
router.get('/users', ...adminAuth, (0, validate_1.validateQuery)(admin_validation_1.listUsersQuerySchema), admin_controller_1.adminController.listUsers);
router.get('/users/:id', ...adminAuth, admin_controller_1.adminController.getUserDetail);
router.post('/users', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createUserSchema), admin_controller_1.adminController.createUser);
router.put('/users/:id', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateUserSchema), admin_controller_1.adminController.updateUser);
router.post('/users/:id/avatar', ...adminAuth, upload_1.uploadImage, admin_controller_1.adminController.uploadUserAvatar);
router.delete('/users/:id', ...adminAuth, admin_controller_1.adminController.deleteUser);
router.post('/users/:id/reset-password', ...adminAuth, (0, validate_1.validate)(admin_validation_1.resetPasswordSchema), admin_controller_1.adminController.resetUserPassword);
router.put('/users/:id/status', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateUserStatusSchema), admin_controller_1.adminController.updateUserStatus);
router.post('/users/:id/impersonate', ...adminAuth, admin_controller_1.adminController.impersonate);
router.put('/users/:id/commission-config', ...adminAuth, (0, validate_1.validate)(admin_validation_1.commissionConfigSchema), admin_controller_1.adminController.setUserCommissionConfig);
// ==================== STUDENTS ====================
router.get('/students', ...adminAuth, admin_controller_1.adminController.listStudents);
router.get('/students-progress', ...adminAuth, admin_controller_1.adminController.listStudentsProgress);
router.get('/students-progress/:id', ...adminAuth, admin_controller_1.adminController.getStudentProgressDetail);
router.get('/assessment-results', ...adminAuth, admin_controller_1.adminController.listAssessmentResults);
router.get('/assessment-results/analysis-catalog', ...adminAuth, admin_controller_1.adminController.listAssessmentAnalysisCatalog);
router.get('/assessment-results/question-analysis', ...adminAuth, admin_controller_1.adminController.getAssessmentQuestionAnalysis);
router.get('/students/:id', ...adminAuth, admin_controller_1.adminController.getStudentDetails);
// ==================== INSTRUCTORS ====================
router.get('/instructors', ...adminAuth, admin_controller_1.adminController.listInstructors);
router.get('/instructors/pending', ...adminAuth, admin_controller_1.adminController.getPendingInstructors);
router.post('/instructors/:id/approve', ...adminAuth, admin_controller_1.adminController.approveInstructor);
router.post('/instructors/:id/reject', ...adminAuth, admin_controller_1.adminController.rejectInstructor);
// ==================== TEACHERS ====================
router.get('/teachers/pending', ...adminAuth, admin_controller_1.adminController.getPendingTeachers);
router.post('/teachers/:id/approve', ...adminAuth, admin_controller_1.adminController.approveTeacher);
router.post('/teachers/:id/reject', ...adminAuth, admin_controller_1.adminController.rejectTeacher);
router.put('/instructors/:id/revenue-share', ...adminAuth, (0, validate_1.validate)(admin_validation_1.revenueShareSchema), admin_controller_1.adminController.setInstructorRevenueShare);
router.put('/instructors/:id/status', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateInstructorStatusSchema), admin_controller_1.adminController.setInstructorStatus);
// ==================== PARENTS ====================
router.get('/parents', ...adminAuth, admin_controller_1.adminController.listParents);
router.post('/parents/:parentId/link-student/:studentId', ...adminAuth, admin_controller_1.adminController.linkParentToStudent);
// ==================== COURSES ====================
router.get('/courses', ...adminAuth, admin_controller_1.adminController.listCourses);
router.get('/courses/:id/chapters', ...adminAuth, admin_controller_1.adminController.getCourseChapters);
router.get('/courses/:courseId/enrolled-students', ...adminAuth, admin_controller_1.adminController.listCourseEnrolledStudents);
router.get('/courses/:id/content', ...adminAuth, admin_controller_1.adminController.getCourseChapters);
router.get('/courses/:id/analytics', ...adminAuth, admin_controller_1.adminController.getCourseAnalytics);
router.post('/courses/:id/content', ...adminAuth, admin_controller_1.adminController.syncCourseContent);
router.post('/courses', ...adminAuth, admin_controller_1.adminController.createCourse);
router.put('/courses/:id', ...adminAuth, admin_controller_1.adminController.updateCourse);
router.delete('/courses/:id', ...adminAuth, admin_controller_1.adminController.deleteCourse);
router.put('/courses/:id/status', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateCourseStatusSchema), admin_controller_1.adminController.updateCourseStatus);
// ==================== PRODUCTS (STORE) ====================
router.get('/products', ...adminAuth, admin_controller_1.adminController.listProducts);
router.get('/store/orders', ...adminAuth, admin_controller_1.adminController.listStoreOrders);
router.get('/store/orders/stats', ...adminAuth, admin_controller_1.adminController.getStoreOrderStats);
router.put('/store/orders/:id/status', ...adminAuth, admin_controller_1.adminController.updateStoreOrderStatus);
router.delete('/store/orders/:id', ...adminAuth, admin_controller_1.adminController.deleteStoreOrder);
router.post('/products', ...adminAuth, admin_controller_1.adminController.createProduct);
router.put('/products/:id', ...adminAuth, admin_controller_1.adminController.updateProduct);
router.delete('/products/:id', ...adminAuth, admin_controller_1.adminController.deleteProduct);
// ==================== ENROLLMENTS ====================
router.get('/enrollments', ...adminAuth, admin_controller_1.adminController.listEnrollments);
router.post('/enrollments', ...adminAuth, (0, validate_1.validate)(admin_validation_1.manualEnrollSchema), admin_controller_1.adminController.manualEnroll);
router.put('/enrollments/:id/cancel', ...adminAuth, admin_controller_1.adminController.cancelEnrollment);
// ==================== SETTINGS ====================
router.get('/settings', ...adminAuth, admin_controller_1.adminController.getAllSettings);
router.post('/settings/email/test', ...adminAuth, admin_controller_1.adminController.sendTestEmail);
router.get('/integrations/teams/status', ...adminAuth, admin_controller_1.adminController.getTeamsIntegrationStatus);
router.get('/integrations/teams/connect', ...adminAuth, admin_controller_1.adminController.connectTeams);
router.get('/integrations/teams/callback', admin_controller_1.adminController.teamsOAuthCallback);
router.post('/integrations/teams/disconnect', ...adminAuth, admin_controller_1.adminController.disconnectTeams);
router.get('/settings/:group', ...adminAuth, admin_controller_1.adminController.getSettingsByGroup);
router.put('/settings/:group', ...adminAuth, (0, validate_1.validate)(admin_validation_1.settingsGroupSchema), admin_controller_1.adminController.updateSettingsGroup);
// ==================== HOMEPAGE (TENANT) ====================
router.get('/homepage/success-stories', ...adminAuth, admin_controller_1.adminController.getHomeSuccessStories);
router.put('/homepage/success-stories', ...adminAuth, admin_controller_1.adminController.updateHomeSuccessStories);
router.get('/homepage/hero-slider', ...adminAuth, admin_controller_1.adminController.getHomeHeroSlider);
router.put('/homepage/hero-slider', ...adminAuth, admin_controller_1.adminController.updateHomeHeroSlider);
router.get('/homepage/services-steps', ...adminAuth, admin_controller_1.adminController.getHomeServicesSteps);
router.put('/homepage/services-steps', ...adminAuth, admin_controller_1.adminController.updateHomeServicesSteps);
router.get('/homepage/hero-features', ...adminAuth, admin_controller_1.adminController.getHomeHeroFeatures);
router.put('/homepage/hero-features', ...adminAuth, admin_controller_1.adminController.updateHomeHeroFeatures);
router.get('/homepage/personal-partners', ...adminAuth, admin_controller_1.adminController.getHomePersonalPartners);
router.put('/homepage/personal-partners', ...adminAuth, admin_controller_1.adminController.updateHomePersonalPartners);
router.get('/homepage/corporate-partners', ...adminAuth, admin_controller_1.adminController.getHomeCorporatePartners);
router.put('/homepage/corporate-partners', ...adminAuth, admin_controller_1.adminController.updateHomeCorporatePartners);
router.get('/homepage/speakora', ...adminAuth, admin_controller_1.adminController.getHomeSpeakora);
router.put('/homepage/speakora', ...adminAuth, admin_controller_1.adminController.updateHomeSpeakora);
router.get('/branding/site-logos', ...adminAuth, admin_controller_1.adminController.getSiteLogos);
router.put('/branding/site-logos', ...adminAuth, admin_controller_1.adminController.updateSiteLogos);
// ==================== ROLES & PERMISSIONS ====================
router.get('/permissions', ...adminAuth, admin_controller_1.adminController.listPermissions);
router.get('/roles', ...adminAuth, admin_controller_1.adminController.listRoles);
router.post('/roles', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createRoleSchema), admin_controller_1.adminController.createRole);
router.put('/roles/:id', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateRoleSchema), admin_controller_1.adminController.updateRole);
router.delete('/roles/:id', ...adminAuth, admin_controller_1.adminController.deleteRole);
router.put('/roles/:id/permissions', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateRolePermissionsSchema), admin_controller_1.adminController.updateRolePermissions);
// ==================== CONTENT ====================
router.get('/content', ...adminAuth, admin_controller_1.adminController.listContent);
router.post('/content', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createContentSchema), admin_controller_1.adminController.createContent);
router.post('/recommendations/import', ...adminAuth, (0, validate_1.validate)(admin_validation_1.importRecommendationsSchema), admin_controller_1.adminController.importRecommendations);
router.put('/content/:id', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateContentSchema), admin_controller_1.adminController.updateContent);
router.delete('/content/:id', ...adminAuth, admin_controller_1.adminController.deleteContent);
// ==================== FILES ====================
router.post('/files', ...adminAuth, upload_1.uploadFile, admin_controller_1.adminController.uploadFile);
router.get('/files', ...adminAuth, admin_controller_1.adminController.listFiles);
router.get('/files/storage-stats', ...adminAuth, admin_controller_1.adminController.getStorageStats);
router.put('/files/:id', ...adminAuth, admin_controller_1.adminController.updateFile);
router.delete('/files/:id', ...adminAuth, admin_controller_1.adminController.deleteFile);
// ==================== EXAMS ====================
router.get('/exams', ...adminAuth, admin_controller_1.adminController.listExams);
router.get('/exams/results', ...adminAuth, admin_controller_1.adminController.getExamResults);
router.get('/exams/:id', ...adminAuth, admin_controller_1.adminController.getExamById);
router.post('/exams', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createExamSchema), admin_controller_1.adminController.createExam);
router.put('/exams/:id', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateExamSchema), admin_controller_1.adminController.updateExam);
router.delete('/exams/:id', ...adminAuth, admin_controller_1.adminController.deleteExam);
router.post('/exams/:id/questions', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createExamQuestionSchema), admin_controller_1.adminController.addExamQuestion);
router.post('/exams/:id/questions/import-bank', ...adminAuth, (0, validate_1.validate)(admin_validation_1.importExamQuestionsSchema), admin_controller_1.adminController.importExamQuestionsFromBank);
router.put('/exams/:id/questions/reorder', ...adminAuth, (0, validate_1.validate)(admin_validation_1.reorderMathApexTestQuestionsSchema), admin_controller_1.adminController.reorderExamQuestions);
router.put('/exams/:id/questions/:questionId', ...adminAuth, admin_controller_1.adminController.updateExamQuestion);
router.delete('/exams/:id/questions/:questionId', ...adminAuth, admin_controller_1.adminController.deleteExamQuestion);
// ==================== QUESTION BANK ====================
router.get('/question-bank', ...adminAuth, admin_controller_1.adminController.listQuestionBank);
router.get('/question-bank/folders', ...adminAuth, admin_controller_1.adminController.listQuestionBankFolders);
router.post('/question-bank/folders', ...adminAuth, admin_controller_1.adminController.createQuestionBankFolder);
router.put('/question-bank/folders/:id', ...adminAuth, admin_controller_1.adminController.updateQuestionBankFolder);
router.delete('/question-bank/folders/:id', ...adminAuth, admin_controller_1.adminController.deleteQuestionBankFolder);
router.post('/question-bank/move', ...adminAuth, admin_controller_1.adminController.moveQuestionsToFolder);
router.post('/question-bank/bulk-import', ...adminAuth, upload_1.uploadScormPackage, admin_controller_1.adminController.bulkImportQuestionBank);
router.post('/question-bank', ...adminAuth, admin_controller_1.adminController.createQuestionBankItem);
router.put('/question-bank/reorder', ...adminAuth, (0, validate_1.validate)(admin_validation_1.reorderQuestionBankSchema), admin_controller_1.adminController.reorderQuestionBankItems);
router.put('/question-bank/:id', ...adminAuth, admin_controller_1.adminController.updateQuestionBankItem);
router.delete('/question-bank/:id', ...adminAuth, admin_controller_1.adminController.deleteQuestionBankItem);
// ==================== CONTENT BANK ====================
router.get('/content-bank', ...adminAuth, admin_controller_1.adminController.listContentBank);
router.post('/content-bank', ...adminAuth, admin_controller_1.adminController.createContentBankItem);
router.put('/content-bank/:id', ...adminAuth, admin_controller_1.adminController.updateContentBankItem);
router.delete('/content-bank/:id', ...adminAuth, admin_controller_1.adminController.deleteContentBankItem);
// ==================== COMPREHENSIVE EXAMS ====================
router.get('/comprehensive-exams', ...adminAuth, admin_controller_1.adminController.listComprehensiveExams);
router.get('/comprehensive-exams/results', ...adminAuth, admin_controller_1.adminController.getComprehensiveExamResults);
router.get('/comprehensive-exams/:id/assignments', ...adminAuth, admin_controller_1.adminController.listComprehensiveExamAssignments);
router.put('/comprehensive-exams/:id/assignments', ...adminAuth, admin_controller_1.adminController.setComprehensiveExamAssignments);
router.get('/comprehensive-exams/:id', ...adminAuth, admin_controller_1.adminController.getComprehensiveExam);
router.post('/comprehensive-exams', ...adminAuth, admin_controller_1.adminController.createComprehensiveExam);
router.put('/comprehensive-exams/:id', ...adminAuth, admin_controller_1.adminController.updateComprehensiveExam);
router.delete('/comprehensive-exams/:id', ...adminAuth, admin_controller_1.adminController.deleteComprehensiveExam);
router.post('/comprehensive-exams/:id/questions', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestQuestionSchema), admin_controller_1.adminController.addComprehensiveExamQuestion);
router.put('/comprehensive-exams/:id/questions/:questionId', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestQuestionSchema), admin_controller_1.adminController.updateComprehensiveExamQuestion);
router.post('/comprehensive-exams/:id/questions/import-bank', ...adminAuth, (0, validate_1.validate)(admin_validation_1.importMathApexTestQuestionsSchema), admin_controller_1.adminController.importComprehensiveExamQuestionsFromBank);
router.put('/comprehensive-exams/:id/questions/reorder', ...adminAuth, (0, validate_1.validate)(admin_validation_1.reorderMathApexTestQuestionsSchema), admin_controller_1.adminController.reorderComprehensiveExamQuestions);
router.delete('/comprehensive-exams/:id/questions/:questionId', ...adminAuth, admin_controller_1.adminController.deleteComprehensiveExamQuestion);
// ==================== REVIEWS ====================
router.get('/reviews', ...adminAuth, admin_controller_1.adminController.listReviews);
router.post('/reviews', ...adminAuth, admin_controller_1.adminController.createReview);
router.post('/reviews/:id/approve', ...adminAuth, admin_controller_1.adminController.approveReview);
router.post('/reviews/:id/reject', ...adminAuth, admin_controller_1.adminController.rejectReview);
router.put('/reviews/:id/show-on-homepage', ...adminAuth, admin_controller_1.adminController.setReviewShowOnHomepage);
router.delete('/reviews/:id', ...adminAuth, admin_controller_1.adminController.deleteReview);
// ==================== BROCHURE LEADS ====================
router.get('/brochure-leads', ...adminAuth, admin_controller_1.adminController.listBrochureLeads);
router.put('/brochure-leads/:id/status', ...adminAuth, admin_controller_1.adminController.updateBrochureLeadStatus);
router.get('/consultation-leads', ...adminAuth, admin_controller_1.adminController.listConsultationLeads);
router.put('/consultation-leads/:id/status', ...adminAuth, admin_controller_1.adminController.updateConsultationLeadStatus);
// ==================== MATHAPEX HERO & BOOKS ====================
router.get('/mathapex/hero', ...adminAuth, admin_controller_1.adminController.getMathapexHero);
router.put('/mathapex/hero', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateMathapexHeroSchema), admin_controller_1.adminController.updateMathapexHero);
router.get('/books', ...adminAuth, admin_controller_1.adminController.listMathApexBooks);
router.post('/books', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createMathApexBookSchema), admin_controller_1.adminController.createMathApexBook);
router.put('/books/:id', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateMathApexBookSchema), admin_controller_1.adminController.updateMathApexBook);
router.delete('/books/:id', ...adminAuth, admin_controller_1.adminController.deleteMathApexBook);
router.get('/tests', ...adminAuth, admin_controller_1.adminController.listMathApexTests);
router.post('/tests/seed-demo', ...adminAuth, admin_controller_1.adminController.seedMathApexDemoTests);
router.get('/tests/:id', ...adminAuth, admin_controller_1.adminController.getMathApexTest);
router.post('/tests', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestSchema), admin_controller_1.adminController.createMathApexTest);
router.put('/tests/:id', ...adminAuth, (0, validate_1.validate)(admin_validation_1.updateMathApexTestSchema), admin_controller_1.adminController.updateMathApexTest);
router.delete('/tests/:id', ...adminAuth, admin_controller_1.adminController.deleteMathApexTest);
router.post('/tests/:id/questions', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestQuestionSchema), admin_controller_1.adminController.addMathApexTestQuestion);
router.post('/tests/:id/questions/import-bank', ...adminAuth, (0, validate_1.validate)(admin_validation_1.importMathApexTestQuestionsSchema), admin_controller_1.adminController.importMathApexTestQuestionsFromBank);
router.put('/tests/:id/questions/reorder', ...adminAuth, (0, validate_1.validate)(admin_validation_1.reorderMathApexTestQuestionsSchema), admin_controller_1.adminController.reorderMathApexTestQuestions);
router.put('/tests/:id/questions/:questionId', ...adminAuth, (0, validate_1.validate)(admin_validation_1.createMathApexTestQuestionSchema), admin_controller_1.adminController.updateMathApexTestQuestion);
router.delete('/tests/:id/questions/:questionId', ...adminAuth, admin_controller_1.adminController.deleteMathApexTestQuestion);
// ==================== INQUIRY FORMS ====================
router.get('/inquiry-forms', ...adminAuth, inquiries_controller_1.inquiriesController.getAdminForms);
router.put('/inquiry-forms', ...adminAuth, inquiries_controller_1.inquiriesController.saveAdminForms);
router.get('/inquiry-submissions', ...adminAuth, inquiries_controller_1.inquiriesController.listSubmissions);
router.put('/inquiry-submissions/:id/status', ...adminAuth, inquiries_controller_1.inquiriesController.updateSubmissionStatus);
router.get('/instructor-applications', ...adminAuth, admin_controller_1.adminController.listInstructorApplications);
router.put('/instructor-applications/:id/status', ...adminAuth, admin_controller_1.adminController.updateInstructorApplicationStatus);
// ==================== CERTIFICATES ====================
router.get('/certificates', ...adminAuth, admin_controller_1.adminController.listCertificates);
router.get('/certificates/verify/:certNo', ...adminAuth, admin_controller_1.adminController.verifyCertificate);
router.get('/certificates/templates', ...adminAuth, admin_controller_1.adminController.listCertificateTemplates);
router.post('/certificates/templates', ...adminAuth, admin_controller_1.adminController.createCertificateTemplate);
router.put('/certificates/templates/:id', ...adminAuth, admin_controller_1.adminController.updateCertificateTemplate);
router.delete('/certificates/templates/:id', ...adminAuth, admin_controller_1.adminController.deleteCertificateTemplate);
// ==================== NOTIFICATIONS ====================
router.get('/notifications/stats', ...adminAuth, admin_controller_1.adminController.getNotificationStats);
router.get('/notifications/history', ...adminAuth, admin_controller_1.adminController.getNotificationHistory);
router.post('/notifications/send', ...adminAuth, (0, validate_1.validate)(admin_validation_1.sendNotificationSchema), admin_controller_1.adminController.sendNotification);
// ==================== CATEGORIES ====================
router.get('/categories', ...adminAuth, admin_controller_1.adminController.listCategories);
router.get('/categories/:id', ...adminAuth, admin_controller_1.adminController.getCategory);
router.post('/categories', ...adminAuth, admin_controller_1.adminController.createCategory);
router.put('/categories/:id', ...adminAuth, admin_controller_1.adminController.updateCategory);
router.delete('/categories/:id', ...adminAuth, admin_controller_1.adminController.deleteCategory);
// ==================== REPORTS ====================
router.get('/reports/:type/export', ...adminAuth, admin_controller_1.adminController.exportReport);
router.get('/reports/:type', ...adminAuth, admin_controller_1.adminController.getReport);
// ==================== PAYMENT REQUESTS (طلبات الطلاب) ====================
router.get('/payment-requests', ...adminAuth, admin_controller_1.adminController.listPaymentRequests);
router.post('/payment-requests/:id/approve', ...adminAuth, admin_controller_1.adminController.approvePaymentRequest);
router.post('/payment-requests/:id/reject', ...adminAuth, admin_controller_1.adminController.rejectPaymentRequest);
// ==================== COUPONS ====================
router.get('/coupons', ...adminAuth, admin_controller_1.adminController.listCoupons);
router.post('/coupons', ...adminAuth, admin_controller_1.adminController.createCoupon);
router.post('/coupons/bulk', ...adminAuth, admin_controller_1.adminController.bulkCreateCoupons);
router.put('/coupons/:id', ...adminAuth, admin_controller_1.adminController.updateCoupon);
router.delete('/coupons/:id', ...adminAuth, admin_controller_1.adminController.deleteCoupon);
router.get('/access-codes', ...adminAuth, admin_controller_1.adminController.listAccessLoginCodes);
router.get('/access-codes/lookup', ...adminAuth, admin_controller_1.adminController.lookupAccessLoginCodeStudent);
router.post('/access-codes', ...adminAuth, admin_controller_1.adminController.createAccessLoginCode);
router.post('/access-codes/bulk', ...adminAuth, admin_controller_1.adminController.bulkCreateAccessLoginCodes);
router.put('/access-codes/:id', ...adminAuth, admin_controller_1.adminController.updateAccessLoginCode);
router.delete('/access-codes/:id', ...adminAuth, admin_controller_1.adminController.deleteAccessLoginCode);
// ==================== PAYOUTS (طلبات السحب) ====================
router.get('/payouts', ...adminAuth, admin_controller_1.adminController.listPayouts);
router.get('/payouts/:id', ...adminAuth, admin_controller_1.adminController.getPayoutDetail);
router.post('/payouts/:id/approve', ...adminAuth, admin_controller_1.adminController.approvePayout);
router.post('/payouts/:id/reject', ...adminAuth, admin_controller_1.adminController.rejectPayout);
// ==================== COMMISSION CONFIG ====================
router.get('/commission', ...adminAuth, admin_controller_1.adminController.getCommissionConfig);
router.put('/commission', ...adminAuth, admin_controller_1.adminController.updateCommissionConfig);
router.post('/commission/preview', ...adminAuth, admin_controller_1.adminController.previewCommission);
exports.default = router;
