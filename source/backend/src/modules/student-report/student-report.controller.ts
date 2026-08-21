import { Response } from 'express';
import { randomUUID } from 'crypto';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import prisma from '../../config/database';
import { hasMathapexStudentExperience } from '../../lib/mathapex-student-experience';

const VALID_STATUSES = ['present', 'absent', 'late', 'excused'];

let tableEnsured: Promise<unknown> | null = null;
function ensureAttendanceTable(): Promise<unknown> {
  if (!tableEnsured) {
    const ddl =
      'CREATE TABLE IF NOT EXISTS `LessonAttendance` (' +
      '`id` VARCHAR(191) NOT NULL,' +
      '`tenantId` VARCHAR(191) NULL,' +
      '`studentId` VARCHAR(191) NOT NULL,' +
      '`courseId` VARCHAR(191) NULL,' +
      '`chapterId` VARCHAR(191) NULL,' +
      '`lessonId` VARCHAR(191) NULL,' +
      '`date` DATETIME(3) NOT NULL,' +
      "`status` VARCHAR(191) NOT NULL DEFAULT 'present'," +
      '`notes` TEXT NULL,' +
      '`markedById` VARCHAR(191) NULL,' +
      '`createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),' +
      '`updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),' +
      'PRIMARY KEY (`id`),' +
      'UNIQUE KEY `LessonAttendance_student_lesson_key` (`studentId`, `lessonId`),' +
      'KEY `LessonAttendance_studentId_idx` (`studentId`),' +
      'KEY `LessonAttendance_courseId_idx` (`courseId`),' +
      'KEY `LessonAttendance_lessonId_idx` (`lessonId`),' +
      'KEY `LessonAttendance_tenantId_idx` (`tenantId`)' +
      ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;';
    tableEnsured = prisma.$executeRawUnsafe(ddl).catch((e) => {
      tableEnsured = null;
      throw e;
    });
  }
  return tableEnsured;
}

function isAdminRole(user: { role?: string } | undefined) {
  return !!user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');
}
function isEducatorRole(user: { role?: string } | undefined) {
  return !!user && (user.role === 'TEACHER' || user.role === 'INSTRUCTOR');
}

function routeParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

async function loadScope(studentId: string, reqUser: any) {
  const student = await prisma.user.findFirst({
    where: { id: studentId },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      phone: true,
      role: true,
      tenantId: true,
      createdAt: true,
      studentProfile: { select: { grade: true, school: true } },
    },
  });
  if (!student) return { student: null as any, enrollments: [], allowedCourseIds: null, courseIds: [] };
  const enrollments = await prisma.enrollment.findMany({
    where: { userId: studentId },
    orderBy: { updatedAt: 'desc' },
    include: {
      course: { select: { id: true, title: true, titleAr: true, slug: true, instructorId: true } },
    },
  });
  let allowedCourseIds: Set<string> | null = null;
  if (!isAdminRole(reqUser)) {
    allowedCourseIds = new Set(
      enrollments
        .filter((e) => e.course && e.course.instructorId === reqUser.id)
        .map((e) => e.courseId)
    );
  }
  const scopedEnrollments = allowedCourseIds
    ? enrollments.filter((e) => allowedCourseIds!.has(e.courseId))
    : enrollments;
  const courseIds = [...new Set(scopedEnrollments.map((e) => e.courseId))];
  return { student, enrollments: scopedEnrollments, allowedCourseIds, courseIds };
}

export const studentReportController = {
  async getReport(req: AuthRequest, res: Response) {
    try {
      const studentId = routeParam(req.params.studentId);
      const scope = await loadScope(studentId, req.user);
      if (!scope.student) return ApiResponse.notFound(res, 'Student not found');
      if (isEducatorRole(req.user) && scope.allowedCourseIds && scope.allowedCourseIds.size === 0) {
        return ApiResponse.forbidden(res, 'You do not teach this student');
      }
      const { student, enrollments, courseIds } = scope;

      const [
        chapters,
        lessons,
        lessonProgress,
        courseAssignments,
        caSubs,
        compExams,
        compResults,
        exams,
        examResults,
        quizAttempts,
        assessmentQuizAttempts,
      ] = await Promise.all([
        courseIds.length
          ? prisma.chapter.findMany({
              where: { courseId: { in: courseIds } },
              orderBy: { order: 'asc' },
              select: { id: true, title: true, titleAr: true, courseId: true, order: true },
            })
          : Promise.resolve([] as any[]),
        courseIds.length
          ? prisma.lesson.findMany({
              where: { chapter: { courseId: { in: courseIds } } },
              orderBy: { order: 'asc' },
              select: { id: true, title: true, titleAr: true, type: true, duration: true, chapterId: true },
            })
          : Promise.resolve([] as any[]),
        prisma.lessonProgress.findMany({
          where: { userId: studentId },
          select: {
            lessonId: true,
            completed: true,
            watchTime: true,
            completedAt: true,
            updatedAt: true,
            progressData: true,
          },
        }),
        courseIds.length
          ? prisma.courseAssignment.findMany({
              where: { courseId: { in: courseIds } },
              orderBy: { createdAt: 'desc' },
              select: { id: true, title: true, titleAr: true, kind: true, totalPoints: true, dueDate: true, courseId: true },
            })
          : Promise.resolve([] as any[]),
        prisma.courseAssignmentSubmission.findMany({
          where: { studentId },
          select: { id: true, assignmentId: true, grade: true, submittedAt: true, gradedAt: true },
        }),
        courseIds.length
          ? prisma.comprehensiveExam.findMany({
              where: { courseId: { in: courseIds } },
              orderBy: { createdAt: 'desc' },
              select: { id: true, title: true, titleAr: true, passingScore: true, courseId: true },
            })
          : Promise.resolve([] as any[]),
        prisma.comprehensiveExamResult.findMany({
          where: { studentId },
          select: { id: true, comprehensiveExamId: true, score: true, passed: true, attempts: true, createdAt: true },
        }),
        courseIds.length
          ? prisma.exam.findMany({
              where: { courseId: { in: courseIds } },
              orderBy: { createdAt: 'desc' },
              select: { id: true, title: true, titleAr: true, passingScore: true, courseId: true },
            })
          : Promise.resolve([] as any[]),
        prisma.examResult.findMany({
          where: { studentId },
          select: { id: true, examId: true, score: true, passed: true, attempts: true, createdAt: true },
        }),
        prisma.quizAttempt.findMany({
          where: { userId: studentId },
          orderBy: { createdAt: 'desc' },
          take: 100,
          select: {
            id: true,
            score: true,
            isCorrect: true,
            createdAt: true,
            quiz: {
              select: {
                lessonId: true,
                lesson: {
                  select: {
                    id: true,
                    title: true,
                    titleAr: true,
                    chapter: { select: { courseId: true, course: { select: { title: true, titleAr: true } } } },
                  },
                },
              },
            },
          },
        }),
        prisma.assessmentAttempt.findMany({
          where: {
            studentId,
            assessmentType: 'QUIZ',
            ...(student.tenantId ? { tenantId: student.tenantId } : {}),
          },
          orderBy: { submittedAt: 'desc' },
          take: 200,
          select: {
            id: true,
            assessmentId: true,
            courseId: true,
            titleSnapshot: true,
            scorePercent: true,
            correctCount: true,
            wrongCount: true,
            unansweredCount: true,
            earnedScore: true,
            totalScore: true,
            submittedAt: true,
          },
        }),
      ]);

      const courseInfo = new Map<string, { title: string; titleAr: string | null }>();
      for (const e of enrollments) {
        if (e.course) courseInfo.set(e.courseId, { title: e.course.title, titleAr: e.course.titleAr });
      }
      const chapterMap = new Map<string, any>(chapters.map((c: any) => [c.id, c]));
      const progMap = new Map<string, any>(lessonProgress.map((p: any) => [p.lessonId, p]));
      const lessonInfo = new Map<string, { title: string; titleAr: string | null }>();

      const coursesById = new Map<string, any>();
      for (const e of enrollments) {
        coursesById.set(e.courseId, {
          courseId: e.courseId,
          title: e.course ? e.course.title : '',
          titleAr: e.course ? e.course.titleAr : null,
          slug: e.course ? e.course.slug : null,
          status: e.status,
          progress: Number(e.progress || 0),
          enrolledAt: e.createdAt,
          completedAt: e.completedAt,
          videosWatched: 0,
          videosTotal: 0,
          lessons: [] as any[],
        });
      }
      for (const l of lessons as any[]) {
        const ch = chapterMap.get(l.chapterId);
        if (!ch) continue;
        const course = coursesById.get(ch.courseId);
        if (!course) continue;
        const prog = progMap.get(l.id);
        const watched = !!(prog && prog.completed);
        const isVideo = (l.type || '').toUpperCase() === 'VIDEO';
        lessonInfo.set(l.id, { title: l.title, titleAr: l.titleAr });
        course.lessons.push({
          id: l.id,
          title: l.title,
          titleAr: l.titleAr,
          type: l.type,
          duration: l.duration,
          chapterId: l.chapterId,
          chapterTitle: ch.title,
          chapterTitleAr: ch.titleAr,
          watched,
          watchTime: prog ? prog.watchTime : 0,
          completedAt: prog ? prog.completedAt : null,
        });
        if (isVideo) {
          course.videosTotal += 1;
          if (watched) course.videosWatched += 1;
        }
      }
      const courses = [...coursesById.values()];

      const caSubMap = new Map<string, any>(caSubs.map((s: any) => [s.assignmentId, s]));
      const homework: any[] = [];
      const examItems: any[] = [];
      for (const a of courseAssignments as any[]) {
        const sub = caSubMap.get(a.id);
        const ci = courseInfo.get(a.courseId);
        const base = {
          id: a.id,
          title: a.title,
          titleAr: a.titleAr,
          course: ci ? ci.title : '',
          courseAr: ci ? ci.titleAr : null,
          courseId: a.courseId,
          totalPoints: a.totalPoints,
          dueDate: a.dueDate,
          submitted: !!sub,
          entered: !!sub,
          graded: !!(sub && sub.grade != null),
          grade: sub ? sub.grade : null,
          score: sub ? sub.grade : null,
          submittedAt: sub ? sub.submittedAt : null,
        };
        if ((a.kind || 'assignment') === 'exam') {
          examItems.push({
            ...base,
            type: 'courseExam',
            passed: sub && sub.grade != null && a.totalPoints ? sub.grade >= a.totalPoints * 0.5 : null,
          });
        } else {
          homework.push(base);
        }
      }

      const compResMap = new Map<string, any>(compResults.map((r: any) => [r.comprehensiveExamId, r]));
      for (const ex of compExams as any[]) {
        const r = compResMap.get(ex.id);
        const ci = courseInfo.get(ex.courseId);
        examItems.push({
          id: ex.id,
          title: ex.title,
          titleAr: ex.titleAr,
          type: 'comprehensive',
          course: ci ? ci.title : '',
          courseAr: ci ? ci.titleAr : null,
          courseId: ex.courseId,
          passingScore: Number(ex.passingScore || 60),
          entered: !!r,
          score: r ? Number(r.score) : null,
          passed: r ? r.passed : null,
          attempts: r ? r.attempts : 0,
          takenAt: r ? r.createdAt : null,
        });
      }

      const examResMap = new Map<string, any>(examResults.map((r: any) => [r.examId, r]));
      for (const ex of exams as any[]) {
        const r = examResMap.get(ex.id);
        const ci = courseInfo.get(ex.courseId);
        examItems.push({
          id: ex.id,
          title: ex.title,
          titleAr: ex.titleAr,
          type: 'exam',
          course: ci ? ci.title : '',
          courseAr: ci ? ci.titleAr : null,
          courseId: ex.courseId,
          passingScore: Number(ex.passingScore || 60),
          entered: !!r,
          score: r ? Number(r.score) : null,
          passed: r ? r.passed : null,
          attempts: r ? r.attempts : 0,
          takenAt: r ? r.createdAt : null,
        });
      }

      const allowed = scope.allowedCourseIds;
      const quizzes: Array<{
        id: string;
        lesson: string;
        course: string;
        score: number;
        isCorrect: boolean;
        takenAt: Date | string | null;
      }> = [];
      const coveredLessonIds = new Set<string>();

      // Per-question QuizAttempt rows (legacy / synced quiz table)
      for (const q of quizAttempts as any[]) {
        const cId = q.quiz?.lesson?.chapter?.courseId ?? null;
        if (allowed && (!cId || !allowed.has(cId))) continue;
        const lessonId = q.quiz?.lesson?.id || q.quiz?.lessonId;
        if (lessonId) coveredLessonIds.add(String(lessonId));
        quizzes.push({
          id: q.id,
          lesson: q.quiz?.lesson ? q.quiz.lesson.titleAr || q.quiz.lesson.title || '' : '',
          course:
            q.quiz?.lesson?.chapter?.course
              ? q.quiz.lesson.chapter.course.titleAr || q.quiz.lesson.chapter.course.title || ''
              : '',
          score: Number(q.score),
          isCorrect: !!q.isCorrect,
          takenAt: q.createdAt,
        });
      }

      // Session AssessmentAttempt rows (MathApex finishQuizAttempt)
      for (const a of assessmentQuizAttempts as any[]) {
        if (allowed && a.courseId && !allowed.has(a.courseId)) continue;
        if (a.assessmentId) coveredLessonIds.add(String(a.assessmentId));
        const percentage = Number(a.scorePercent);
        const ci = a.courseId ? courseInfo.get(a.courseId) : null;
        quizzes.push({
          id: a.id,
          lesson: a.titleSnapshot || '',
          course: ci ? ci.titleAr || ci.title || '' : '',
          score: percentage,
          isCorrect: percentage >= 50,
          takenAt: a.submittedAt,
        });
      }

      // lessonProgress.progressData.quiz fallback when neither table has a row
      const lessonById = new Map((lessons as any[]).map((l) => [l.id, l]));
      for (const row of lessonProgress as any[]) {
        if (!row?.progressData || coveredLessonIds.has(row.lessonId)) continue;
        let parsed: any = null;
        try {
          parsed = JSON.parse(row.progressData);
        } catch {
          continue;
        }
        const quiz = parsed?.quiz;
        if (!quiz || typeof quiz !== 'object') continue;
        const attempts = Number(quiz.attempts) || 0;
        if (attempts <= 0 && quiz.lastScore == null && quiz.bestScore == null) continue;
        const lesson = lessonById.get(row.lessonId);
        const ch = lesson ? chapterMap.get(lesson.chapterId) : null;
        if (allowed && ch && !allowed.has(ch.courseId)) continue;
        const ci = ch ? courseInfo.get(ch.courseId) : null;
        const percentage = Number(quiz.bestScore ?? quiz.lastScore ?? 0);
        const history = Array.isArray(quiz.history) ? quiz.history : [];
        const lastAt = history.length ? history[history.length - 1]?.at : null;
        quizzes.push({
          id: `progress-quiz-${row.lessonId}`,
          lesson: lesson ? lesson.titleAr || lesson.title || '' : '',
          course: ci ? ci.titleAr || ci.title || '' : '',
          score: percentage,
          isCorrect: percentage >= 50,
          takenAt: lastAt || row.completedAt || row.updatedAt,
        });
        coveredLessonIds.add(row.lessonId);
      }

      quizzes.sort((a, b) => new Date(b.takenAt || 0).getTime() - new Date(a.takenAt || 0).getTime());

      let attendance: any[] = [];
      try {
        await ensureAttendanceTable();
        const rows: any[] = await prisma.$queryRawUnsafe(
          'SELECT id, courseId, chapterId, lessonId, `date`, status, notes FROM `LessonAttendance` WHERE studentId = ? ORDER BY `date` DESC',
          studentId
        );
        attendance = rows
          .filter((r) => (allowed ? (r.courseId ? allowed.has(r.courseId) : true) : true))
          .map((r) => {
            const ci = r.courseId ? courseInfo.get(r.courseId) : null;
            const li = r.lessonId ? lessonInfo.get(r.lessonId) : null;
            return {
              id: r.id,
              courseId: r.courseId,
              course: ci ? ci.title : null,
              courseAr: ci ? ci.titleAr : null,
              lessonId: r.lessonId,
              lesson: li ? li.title : null,
              lessonAr: li ? li.titleAr : null,
              date: r.date,
              status: r.status,
              notes: r.notes,
            };
          });
      } catch {
        attendance = [];
      }

      const videosTotal = courses.reduce((s, c) => s + c.videosTotal, 0);
      const videosWatched = courses.reduce((s, c) => s + c.videosWatched, 0);
      const assignmentsTotal = homework.length;
      const assignmentsSubmitted = homework.filter((h) => h.submitted).length;
      const assignmentsGraded = homework.filter((h) => h.graded).length;
      const examsTotal = examItems.length;
      const examsEntered = examItems.filter((e) => e.entered).length;
      const examsPassed = examItems.filter((e) => e.passed === true).length;
      const attCount = (st: string) => attendance.filter((a) => a.status === st).length;

      return ApiResponse.success(res, {
        student: {
          id: student.id,
          name: student.name,
          email: student.email,
          avatar: student.avatar,
          phone: (student as any).phone,
          grade: student.studentProfile ? student.studentProfile.grade : null,
          school: student.studentProfile ? student.studentProfile.school : null,
          joinedAt: student.createdAt,
        },
        summary: {
          coursesCount: courses.length,
          avgProgress: courses.length
            ? Math.round((courses.reduce((s, c) => s + c.progress, 0) / courses.length) * 10) / 10
            : 0,
          videosWatched,
          videosTotal,
          assignmentsSubmitted,
          assignmentsGraded,
          assignmentsTotal,
          examsEntered,
          examsPassed,
          examsTotal,
          quizzesTaken: quizzes.length,
          attendancePresent: attCount('present'),
          attendanceAbsent: attCount('absent'),
          attendanceLate: attCount('late'),
          attendanceExcused: attCount('excused'),
          attendanceTotal: attendance.length,
        },
        courses,
        homework,
        exams: examItems,
        quizzes,
        attendance,
      });
    } catch (error) {
      console.error('[student-report] getReport error:', error);
      return ApiResponse.error(res, 'Failed to load student report', 500);
    }
  },

  async listAttendance(req: AuthRequest, res: Response) {
    try {
      const studentId = routeParam(req.params.studentId);
      const scope = await loadScope(studentId, req.user);
      if (!scope.student) return ApiResponse.notFound(res, 'Student not found');
      if (isEducatorRole(req.user) && scope.allowedCourseIds && scope.allowedCourseIds.size === 0) {
        return ApiResponse.forbidden(res, 'You do not teach this student');
      }
      await ensureAttendanceTable();
      const rows: any[] = await prisma.$queryRawUnsafe(
        'SELECT id, courseId, chapterId, lessonId, `date`, status, notes FROM `LessonAttendance` WHERE studentId = ? ORDER BY `date` DESC',
        studentId
      );
      const allowed = scope.allowedCourseIds;
      const data = rows.filter((r) => (allowed ? (r.courseId ? allowed.has(r.courseId) : true) : true));
      return ApiResponse.success(res, data);
    } catch (error) {
      console.error('[student-report] listAttendance error:', error);
      return ApiResponse.error(res, 'Failed to load attendance', 500);
    }
  },

  async recordAttendance(req: AuthRequest, res: Response) {
    try {
      const studentId = routeParam(req.params.studentId);
      const body = req.body || {};
      const status = String(body.status || 'present').toLowerCase();
      if (!VALID_STATUSES.includes(status)) return ApiResponse.badRequest(res, 'Invalid status');
      const lessonId = body.lessonId ? String(body.lessonId) : null;
      if (!lessonId) return ApiResponse.badRequest(res, 'lessonId is required');

      const scope = await loadScope(studentId, req.user);
      if (!scope.student) return ApiResponse.notFound(res, 'Student not found');

      const lesson = await prisma.lesson.findFirst({
        where: { id: lessonId },
        select: { id: true, chapterId: true, chapter: { select: { courseId: true } } },
      });
      if (!lesson || !lesson.chapter) return ApiResponse.notFound(res, 'Lesson not found');
      const courseId = lesson.chapter.courseId;
      const chapterId = lesson.chapterId;

      if (isEducatorRole(req.user)) {
        if (!new Set(scope.courseIds).has(courseId)) {
          return ApiResponse.forbidden(res, 'You cannot mark attendance for this course');
        }
      } else {
        const enrolled = await prisma.enrollment.findFirst({ where: { userId: studentId, courseId }, select: { id: true } });
        if (!enrolled) return ApiResponse.badRequest(res, 'Student is not enrolled in this course');
      }

      const date = body.date ? new Date(body.date) : new Date();
      if (isNaN(date.getTime())) return ApiResponse.badRequest(res, 'Invalid date');
      const notes = body.notes != null ? String(body.notes).slice(0, 2000) : null;
      const tenantId = req.user && (req.user as any).tenantId ? (req.user as any).tenantId : null;
      const markedById = req.user ? req.user.id : null;

      await ensureAttendanceTable();
      const id = randomUUID();
      await prisma.$executeRawUnsafe(
        'INSERT INTO `LessonAttendance` (id, tenantId, studentId, courseId, chapterId, lessonId, `date`, status, notes, markedById, createdAt, updatedAt) ' +
          'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ' +
          'ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes), `date` = VALUES(`date`), courseId = VALUES(courseId), chapterId = VALUES(chapterId), markedById = VALUES(markedById), updatedAt = CURRENT_TIMESTAMP(3)',
        id,
        tenantId,
        studentId,
        courseId,
        chapterId,
        lessonId,
        date,
        status,
        notes,
        markedById
      );
      if (tenantId && (status === 'present' || status === 'absent')) {
        const tenant = await prisma.tenant.findUnique({
          where: { id: tenantId },
          select: {
            id: true,
            subdomain: true,
            customDomain: true,
            name: true,
            features: true,
          },
        });
        if (hasMathapexStudentExperience(tenant)) {
          await prisma.studentActivityEvent.upsert({
            where: {
              tenantId_sourceKey: {
                tenantId,
                sourceKey: `live-session:${lessonId}:${studentId}:attendance`,
              },
            },
            create: {
              tenantId,
              studentId,
              eventType:
                status === 'present' ? 'LIVE_SESSION_ATTENDED' : 'LIVE_SESSION_ABSENT',
              sourceType: 'LESSON_ATTENDANCE',
              sourceId: lessonId,
              sourceKey: `live-session:${lessonId}:${studentId}:attendance`,
              metadata: JSON.stringify({ status, markedById }),
              occurredAt: date,
            },
            update: {
              eventType:
                status === 'present' ? 'LIVE_SESSION_ATTENDED' : 'LIVE_SESSION_ABSENT',
              metadata: JSON.stringify({ status, markedById }),
              occurredAt: date,
            },
          });
        }
      }
      const rows: any[] = await prisma.$queryRawUnsafe(
        'SELECT id, courseId, chapterId, lessonId, `date`, status, notes FROM `LessonAttendance` WHERE studentId = ? AND lessonId = ? LIMIT 1',
        studentId,
        lessonId
      );
      return ApiResponse.success(res, rows && rows[0] ? rows[0] : { id, studentId, courseId, lessonId, status, notes, date });
    } catch (error) {
      console.error('[student-report] recordAttendance error:', error);
      return ApiResponse.error(res, 'Failed to record attendance', 500);
    }
  },

  async deleteAttendance(req: AuthRequest, res: Response) {
    try {
      const studentId = routeParam(req.params.studentId);
      const recordId = routeParam(req.params.recordId);
      const scope = await loadScope(studentId, req.user);
      if (!scope.student) return ApiResponse.notFound(res, 'Student not found');
      await ensureAttendanceTable();
      const rows: any[] = await prisma.$queryRawUnsafe(
        'SELECT id, courseId, lessonId, tenantId FROM `LessonAttendance` WHERE id = ? AND studentId = ? LIMIT 1',
        recordId,
        studentId
      );
      if (!rows || !rows[0]) return ApiResponse.notFound(res, 'Attendance record not found');
      if (isEducatorRole(req.user)) {
        const allowed = scope.allowedCourseIds;
        const cId = rows[0].courseId;
        if (allowed && cId && !allowed.has(cId)) return ApiResponse.forbidden(res, 'You cannot modify this record');
      }
      await prisma.$executeRawUnsafe('DELETE FROM `LessonAttendance` WHERE id = ? AND studentId = ?', recordId, studentId);
      if (rows[0].tenantId && rows[0].lessonId) {
        await prisma.studentActivityEvent.deleteMany({
          where: {
            tenantId: rows[0].tenantId,
            sourceKey: `live-session:${rows[0].lessonId}:${studentId}:attendance`,
          },
        });
      }
      return ApiResponse.success(res, { id: recordId }, 'Deleted');
    } catch (error) {
      console.error('[student-report] deleteAttendance error:', error);
      return ApiResponse.error(res, 'Failed to delete attendance', 500);
    }
  },
};
