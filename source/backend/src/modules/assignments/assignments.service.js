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
exports.assignmentsService = void 0;
const database_1 = __importDefault(require("../../config/database"));
const mathapex_student_experience_1 = require("../../lib/mathapex-student-experience");

async function isMathapexExperience(tenantId) {
    if (!tenantId)
        return false;
    const tenant = await database_1.default.tenant.findUnique({
        where: { id: tenantId },
        select: { id: true, subdomain: true, customDomain: true, name: true, features: true },
    });
    return (0, mathapex_student_experience_1.hasMathapexStudentExperience)(tenant);
}
async function recordAssignmentActivity(tenantId, studentId, assignmentId, occurredAt) {
    if (!(await isMathapexExperience(tenantId)))
        return;
    await database_1.default.studentActivityEvent.upsert({
        where: {
            tenantId_sourceKey: {
                tenantId,
                sourceKey: `course-assignment:${assignmentId}:${studentId}:submitted`,
            },
        },
        create: {
            tenantId,
            studentId,
            eventType: 'ASSIGNMENT_COMPLETED',
            sourceType: 'COURSE_ASSIGNMENT_SUBMISSION',
            sourceId: assignmentId,
            sourceKey: `course-assignment:${assignmentId}:${studentId}:submitted`,
            occurredAt,
        },
        update: { occurredAt },
    });
}
const helpers_1 = require("../../utils/helpers");
const grade_text_answer_1 = require("../../utils/grade-text-answer");
const assessment_attempt_policy_1 = require("../../utils/assessment-attempt-policy");
function gradeAssignmentQuestion(question, answer) {
    return (0, grade_text_answer_1.isQuestionAnswerCorrect)(question, answer);
}
function parseAttemptsFromSubmissionContent(content) {
    if (!content || typeof content !== "string")
        return 0;
    try {
        const parsed = JSON.parse(content);
        const n = Number(parsed?.attempts);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    }
    catch {
        return 0;
    }
}
async function countExamAttempts(studentId, assignmentId, submission) {
    const fromAttempts = await database_1.default.assessmentAttempt.count({
        where: {
            studentId,
            assessmentType: "EXAM",
            assessmentId: assignmentId,
        },
    });
    if (fromAttempts > 0)
        return fromAttempts;
    if (!submission)
        return 0;
    const fromContent = parseAttemptsFromSubmissionContent(submission.content);
    return fromContent > 0 ? fromContent : 1;
}
function sanitizeAssignmentQuestionForStudent(question) {
    let options = null;
    if (question.options) {
        try {
            const parsed = JSON.parse(question.options);
            if (Array.isArray(parsed)) {
                options = JSON.stringify(parsed.map((o) => ({
                    id: String(o.id ?? ''),
                    text: o.text ?? '',
                    textAr: o.textAr ?? '',
                    ...(o.image ? { image: o.image } : {}),
                })));
            }
        }
        catch {
            options = null;
        }
    }
    return {
        id: question.id,
        question: question.question,
        questionAr: question.questionAr,
        type: question.type,
        options,
        points: question.points ?? 1,
        order: question.order ?? 0,
    };
}
exports.assignmentsService = {
    /** List assignments for a student: from enrolled courses (CourseAssignment) + from classes (Assignment) */
    async listStudentAssignments(studentId, query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const [enrollments, classStudents] = await Promise.all([
            database_1.default.enrollment.findMany({
                where: { userId: studentId, status: "ACTIVE" },
                select: { courseId: true },
            }),
            database_1.default.classStudent.findMany({
                where: { studentId, status: "active" },
                include: { class: { select: { id: true } } },
            }),
        ]);
        const courseIds = enrollments.map((e) => e.courseId);
        const classIds = classStudents.map((cs) => cs.classId);
        const [courseAssignments, teacherAssignments] = await Promise.all([
            courseIds.length > 0
                ? database_1.default.courseAssignment.findMany({
                    where: {
                        courseId: { in: courseIds },
                        status: "active",
                        OR: [
                            { assignedOnly: false },
                            { assignedOnly: true, assignees: { some: { studentId } } },
                        ],
                    },
                    include: {
                        course: { select: { id: true, title: true, titleAr: true, tenantId: true } },
                        instructor: { select: { id: true, name: true } },
                        submissions: { where: { studentId }, take: 1 },
                        questions: { orderBy: { order: 'asc' } },
                    },
                })
                : [],
            classIds.length > 0
                ? database_1.default.assignment.findMany({
                    where: { classId: { in: classIds }, status: "active" },
                    include: {
                        class: { select: { id: true, name: true, nameAr: true } },
                        creator: { select: { id: true, name: true } },
                        submissions: { where: { studentId }, take: 1 },
                    },
                })
                : [],
        ]);
        const examAssignmentIds = courseAssignments
            .filter((a) => (a.kind ?? "assignment") === "exam")
            .map((a) => a.id);
        const attemptCountByAssignment = {};
        if (examAssignmentIds.length > 0) {
            const grouped = await database_1.default.assessmentAttempt.groupBy({
                by: ["assessmentId"],
                where: {
                    studentId,
                    assessmentType: "EXAM",
                    assessmentId: { in: examAssignmentIds },
                },
                _count: { _all: true },
            });
            for (const row of grouped) {
                attemptCountByAssignment[row.assessmentId] = row._count._all;
            }
        }
        const courseItems = courseAssignments.map((a) => {
            const kind = a.kind ?? "assignment";
            const isExam = kind === "exam";
            const submission = a.submissions[0] ?? null;
            const maxAttempts = a.maxAttempts != null ? Number(a.maxAttempts) : 1;
            let attemptsUsed = 0;
            if (isExam) {
                const fromDb = attemptCountByAssignment[a.id] ?? 0;
                if (fromDb > 0) {
                    attemptsUsed = fromDb;
                }
                else if (submission) {
                    const fromContent = parseAttemptsFromSubmissionContent(submission.content);
                    attemptsUsed = fromContent > 0 ? fromContent : 1;
                }
            }
            const retakeGate = isExam
                ? (0, assessment_attempt_policy_1.canStartAssessmentAttempt)({ maxAttempts }, { attempts: attemptsUsed, passed: false }, 1)
                : { allowed: !submission, reason: submission ? "max_attempts" : "ok" };
            return {
                id: a.id,
                type: "course",
                kind,
                difficulty: a.difficulty ?? null,
                title: a.title,
                titleAr: a.titleAr,
                description: a.description ?? null,
                answerFileUrl: a.answerFileUrl ?? null,
                context: a.course?.title,
                contextAr: a.course?.titleAr,
                dueDate: a.dueDate,
                opensAt: a.opensAt,
                closesAt: a.closesAt ?? a.dueDate,
                totalPoints: a.totalPoints,
                maxAttempts,
                passingScore: a.passingScore != null ? Number(a.passingScore) : null,
                attemptsUsed,
                canRetake: isExam ? retakeGate.allowed : false,
                mySubmission: submission,
                instructor: a.instructor?.name,
                randomizeQuestions: Boolean(a.randomizeQuestions),
                randomizeOptions: Boolean(a.randomizeOptions),
                questions: isExam
                    ? (a.questions ?? []).map(sanitizeAssignmentQuestionForStudent)
                    : undefined,
            };
        });
        const teacherItems = teacherAssignments.map((a) => ({
            id: a.id,
            type: "teacher",
            kind: "assignment",
            difficulty: null,
            title: a.title,
            titleAr: null,
            description: a.description ?? null,
            answerFileUrl: null,
            context: a.class?.name,
            contextAr: a.class?.nameAr,
            dueDate: a.dueDate,
            opensAt: null,
            closesAt: a.dueDate,
            totalPoints: a.totalPoints,
            maxAttempts: 1,
            attemptsUsed: a.submissions[0] ? 1 : 0,
            canRetake: false,
            mySubmission: a.submissions[0] ?? null,
            teacher: a.creator?.name,
        }));
        const combined = [...courseItems, ...teacherItems].sort((a, b) => {
            const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
            const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
            return aDue - bDue;
        });
        const total = combined.length;
        const data = combined.slice(skip, skip + limit);
        return { data, total, page, limit };
    },
    /** Upcoming / overdue assignment reminders for student dashboard */
    async getStudentAssignmentReminders(studentId, limit = 8) {
        const { data } = await this.listStudentAssignments(studentId, {
            page: 1,
            limit: 50,
        });
        const now = Date.now();
        const reminders = data
            .filter((item) => !item.mySubmission)
            .map((item) => {
            const deadline = item.closesAt || item.dueDate;
            const deadlineMs = deadline ? new Date(deadline).getTime() : null;
            const opensAt = item.opensAt ? new Date(item.opensAt).getTime() : null;
            const isOverdue = deadlineMs != null && deadlineMs < now;
            const notYetOpen = opensAt != null && opensAt > now;
            const msLeft = deadlineMs != null ? deadlineMs - now : null;
            return {
                ...item,
                deadline,
                isOverdue,
                notYetOpen,
                msLeft,
                kind: item.kind ?? "assignment",
                difficulty: item.difficulty ?? null,
            };
        })
            .filter((item) => !item.notYetOpen)
            .sort((a, b) => {
            if (a.isOverdue && !b.isOverdue)
                return -1;
            if (!a.isOverdue && b.isOverdue)
                return 1;
            const aMs = a.msLeft ?? Infinity;
            const bMs = b.msLeft ?? Infinity;
            return aMs - bMs;
        })
            .slice(0, limit);
        return reminders;
    },
    /** Submit to a course assignment (student must be enrolled) */
    async submitCourseAssignment(studentId, assignmentId, input) {
        const assignment = await database_1.default.courseAssignment.findFirst({
            where: { id: assignmentId },
            include: { course: true, questions: { orderBy: { order: 'asc' } } },
        });
        if (!assignment)
            return null;
        const enrolled = await database_1.default.enrollment.findFirst({
            where: {
                userId: studentId,
                courseId: assignment.courseId,
                status: "ACTIVE",
            },
        });
        if (!enrolled)
            return null;
        if (assignment.assignedOnly) {
            const assignee = await database_1.default.courseAssignmentAssignee.findUnique({
                where: { assignmentId_studentId: { assignmentId, studentId } },
            });
            if (!assignee)
                return null;
        }
        const now = Date.now();
        if (assignment.opensAt && new Date(assignment.opensAt).getTime() > now)
            return null;
        if (assignment.closesAt && new Date(assignment.closesAt).getTime() < now)
            return null;
        if ((assignment.kind ?? 'assignment') === 'exam') {
            const existingSubmission = await database_1.default.courseAssignmentSubmission.findUnique({
                where: { assignmentId_studentId: { assignmentId, studentId } },
            });
            const attemptsUsed = await countExamAttempts(studentId, assignmentId, existingSubmission);
            const gate = (0, assessment_attempt_policy_1.canStartAssessmentAttempt)(
                { maxAttempts: assignment.maxAttempts ?? 1 },
                { attempts: attemptsUsed, passed: false },
                1,
            );
            if (!gate.allowed) {
                return { __error: gate.reason === "passed" ? "passed" : "max_attempts" };
            }
            const answers = input.answers && typeof input.answers === 'object' ? input.answers : {};
            const questions = assignment.questions ?? [];
            if (questions.length === 0)
                return null;
            let earned = 0;
            let max = 0;
            let correctCount = 0;
            let wrongCount = 0;
            let unansweredCount = 0;
            const graded = {};
            for (const q of questions) {
                const pts = Number(q.points ?? 1) || 1;
                max += pts;
                const answer = answers[q.id];
                const unanswered = answer === undefined || answer === null || String(answer).trim() === '';
                const ok = !unanswered && gradeAssignmentQuestion(q, answer);
                if (ok)
                    earned += pts;
                if (ok)
                    correctCount += 1;
                else if (unanswered)
                    unansweredCount += 1;
                else
                    wrongCount += 1;
                graded[q.id] = { answer: answer ?? null, correct: ok };
            }
            const totalPoints = Number(assignment.totalPoints ?? 100) || 100;
            const grade = max > 0 ? Math.round((earned / max) * totalPoints * 100) / 100 : 0;
            const nextAttempt = attemptsUsed + 1;
            let startedAtIso = null;
            if (input.startedAt) {
                const parsedStart = new Date(input.startedAt);
                if (!Number.isNaN(parsedStart.getTime()))
                    startedAtIso = parsedStart.toISOString();
            }
            const contentPayload = {
                type: 'exam',
                answers,
                graded,
                attempts: nextAttempt,
                ...(startedAtIso ? { startedAt: startedAtIso } : {}),
            };
            const content = JSON.stringify(contentPayload);
            const submission = await database_1.default.courseAssignmentSubmission.upsert({
                where: { assignmentId_studentId: { assignmentId, studentId } },
                create: {
                    assignmentId,
                    studentId,
                    content,
                    grade,
                    gradedAt: new Date(),
                    submittedAt: new Date(),
                },
                update: {
                    content,
                    grade,
                    gradedAt: new Date(),
                    submittedAt: new Date(),
                },
            });
            const mathapexExam = await isMathapexExperience(assignment.course?.tenantId);
            if (!mathapexExam) {
                Promise.resolve().then(() => __importStar(require("../../lib/content-points.service"))).then(({ awardCourseAssignmentPoints }) => {
                    awardCourseAssignmentPoints(studentId, assignmentId).catch(() => { });
                })
                    .catch(() => { });
            }
            if (assignment.course?.tenantId) {
                const { recordAssessmentAttemptAndPoints } = await Promise.resolve().then(() => __importStar(require("../../lib/assessment-points.service")));
                await recordAssessmentAttemptAndPoints({
                    tenantId: assignment.course.tenantId,
                    studentId,
                    assessmentType: 'EXAM',
                    assessmentId: assignmentId,
                    courseId: assignment.courseId,
                    title: assignment.title,
                    attemptNumber: nextAttempt,
                    startedAt: startedAtIso,
                    scorePercent: max > 0 ? (earned / max) * 100 : 0,
                    earnedScore: earned,
                    totalScore: max,
                    correctCount,
                    wrongCount,
                    unansweredCount,
                    answers: { answers, graded },
                });
            }
            Promise.resolve()
                .then(() => __importStar(require('../../services/notification.service')))
                .then(async (notification) => {
                const studentName = await notification.resolveStudentDisplayName(studentId);
                const scorePercent = max > 0 ? (earned / max) * 100 : 0;
                await notification.notifyAdminsAndInstructorOnSubmission({
                    tenantId: assignment.course?.tenantId,
                    instructorId: assignment.instructorId || assignment.course?.instructorId,
                    studentId,
                    studentName,
                    title: assignment.titleAr || assignment.title,
                    score: scorePercent,
                    kind: 'exam',
                    adminLink: '/admin/student-results',
                    instructorLink: '/instructor-dashboard/student-results',
                    teacherLink: '/teacher-dashboard/student-results',
                });
            })
                .catch((err) => {
                console.error('[submitCourseAssignment] notify staff failed', err);
            });
            return submission;
        }
        const submission = await database_1.default.courseAssignmentSubmission.upsert({
            where: { assignmentId_studentId: { assignmentId, studentId } },
            create: {
                assignmentId,
                studentId,
                content: input.content ?? null,
                fileUrl: input.fileUrl ?? null,
            },
            update: {
                content: input.content ?? undefined,
                fileUrl: input.fileUrl ?? undefined,
            },
        });
        Promise.resolve().then(() => __importStar(require("../../lib/content-points.service"))).then(({ awardCourseAssignmentPoints }) => {
            awardCourseAssignmentPoints(studentId, assignmentId).catch(() => { });
        })
            .catch(() => { });
        await recordAssignmentActivity(assignment.course?.tenantId, studentId, assignmentId, submission.submittedAt);
        Promise.resolve()
            .then(() => __importStar(require('../../services/notification.service')))
            .then(async (notification) => {
            const studentName = await notification.resolveStudentDisplayName(studentId);
            await notification.notifyAdminsAndInstructorOnSubmission({
                tenantId: assignment.course?.tenantId,
                instructorId: assignment.instructorId || assignment.course?.instructorId,
                studentId,
                studentName,
                title: assignment.titleAr || assignment.title,
                score: null,
                kind: 'assignment',
                adminLink: '/admin/student-results',
                instructorLink: '/instructor-dashboard/student-results',
                teacherLink: '/teacher-dashboard/student-results',
            });
        })
            .catch((err) => {
            console.error('[submitCourseAssignment] notify staff failed', err);
        });
        return submission;
    },
    /** Submit to a teacher assignment (student must be in class) */
    async submitTeacherAssignment(studentId, assignmentId, input) {
        const assignment = await database_1.default.assignment.findFirst({
            where: { id: assignmentId },
            include: { class: true },
        });
        if (!assignment)
            return null;
        const inClass = await database_1.default.classStudent.findFirst({
            where: { studentId, classId: assignment.classId, status: "active" },
        });
        if (!inClass)
            return null;
        const submission = await database_1.default.assignmentSubmission.upsert({
            where: { assignmentId_studentId: { assignmentId, studentId } },
            create: {
                assignmentId,
                studentId,
                content: input.content ?? null,
                fileUrl: input.fileUrl ?? null,
            },
            update: {
                content: input.content ?? undefined,
                fileUrl: input.fileUrl ?? undefined,
            },
        });
        Promise.resolve()
            .then(() => __importStar(require('../../services/notification.service')))
            .then(async (notification) => {
            const student = await database_1.default.user.findUnique({
                where: { id: studentId },
                select: { tenantId: true },
            });
            const studentName = await notification.resolveStudentDisplayName(studentId);
            await notification.notifyAdminsAndInstructorOnSubmission({
                tenantId: student?.tenantId,
                instructorId: assignment.class?.teacherId || assignment.creatorId,
                studentId,
                studentName,
                title: assignment.title,
                score: null,
                kind: 'assignment',
                adminLink: `/admin/assignments/${assignmentId}?type=teacher`,
                instructorLink: `/instructor-dashboard/student-results`,
                teacherLink: `/teacher-dashboard/student-results`,
            });
        })
            .catch((err) => {
            console.error('[submitTeacherAssignment] notify staff failed', err);
        });
        return submission;
    },
};
