import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { requireEducatorFeature } from '../../lib/educator-feature';
import { teacherController } from './teacher.controller';

const router = Router();

const educatorAuth = [authenticate, authorize('TEACHER', 'INSTRUCTOR')];

const createClassSchema = z.object({
  name: z.string().min(1),
  nameAr: z.string().optional(),
  subject: z.string().optional(),
  maxStudents: z.number().int().min(0).optional(),
  schedule: z.record(z.unknown()).optional(),
  status: z.string().optional(),
});

const updateClassSchema = createClassSchema.partial();

const addStudentSchema = z.object({
  studentId: z.string().uuid(),
});

const createAssignmentSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  classId: z.string().uuid(),
  dueDate: z.string().optional(),
  totalPoints: z.number().min(0).optional(),
  status: z.string().optional(),
});

const updateAssignmentSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  totalPoints: z.number().min(0).optional(),
  status: z.string().optional(),
});

const gradeSubmissionSchema = z.object({
  grade: z.number().min(0).optional(),
  feedback: z.string().optional(),
});

const createExamSchema = z.object({
  title: z.string().min(1),
  titleAr: z.string().optional(),
  classId: z.string().uuid().optional(),
  instructions: z.string().optional(),
  duration: z.number().int().min(0).optional(),
  maxAttempts: z.number().int().min(0).optional(),
  passingScore: z.number().min(0).max(100).optional(),
  status: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

const createScheduleSchema = z.object({
  day: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  subject: z.string().optional(),
  room: z.string().optional(),
  classId: z.string().uuid().optional(),
});

const updateScheduleSchema = createScheduleSchema.partial();

const recordAttendanceSchema = z.object({
  classStudentId: z.string().uuid(),
  date: z.string(),
  status: z.string().default('present'),
});

const createEvaluationSchema = z.object({
  studentId: z.string().uuid(),
  classId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional(),
  title: z.string().min(1),
  criteria: z.record(z.unknown()).optional(),
  score: z.number().min(0).optional(),
  comments: z.string().optional(),
  period: z.string().optional(),
});

const updateEvaluationSchema = createEvaluationSchema.partial().omit({ studentId: true });

const updateProfileSchema = z.object({
  name: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  specialty: z.string().optional(),
  subject: z.string().optional(),
  experience: z.string().optional(),
  maxStudents: z.number().int().min(0).optional(),
  website: z.string().url().optional().or(z.literal('')),
  twitter: z.string().optional(),
});

const updateNotificationSettingsSchema = z.object({
  email: z.boolean().optional(),
  push: z.boolean().optional(),
  inApp: z.boolean().optional(),
  settings: z.record(z.unknown()).optional(),
});

// Dashboard
router.get('/dashboard/stats', ...educatorAuth, teacherController.getDashboardStats);
router.get('/dashboard/schedule', ...educatorAuth, requireEducatorFeature('schedule'), teacherController.getTodaySchedule);
router.get(
  '/dashboard/recent-submissions',
  ...educatorAuth,
  requireEducatorFeature('assignments'),
  teacherController.getRecentSubmissions
);

// Classes
router.get('/classes', ...educatorAuth, requireEducatorFeature('classes'), teacherController.listClasses);
router.post(
  '/classes',
  ...educatorAuth,
  requireEducatorFeature('classes'),
  validate(createClassSchema),
  teacherController.createClass
);
router.get('/classes/:id', ...educatorAuth, requireEducatorFeature('classes'), teacherController.getClassById);
router.put(
  '/classes/:id',
  ...educatorAuth,
  requireEducatorFeature('classes'),
  validate(updateClassSchema),
  teacherController.updateClass
);
router.delete('/classes/:id', ...educatorAuth, requireEducatorFeature('classes'), teacherController.deleteClass);
router.post(
  '/classes/:id/students',
  ...educatorAuth,
  requireEducatorFeature('classes'),
  validate(addStudentSchema),
  teacherController.addStudentToClass
);
router.delete(
  '/classes/:id/students/:studentId',
  ...educatorAuth,
  requireEducatorFeature('classes'),
  teacherController.removeStudentFromClass
);
router.get(
  '/classes/:id/attendance',
  ...educatorAuth,
  requireEducatorFeature('attendance'),
  teacherController.getClassAttendance
);

// Students
router.get('/students', ...educatorAuth, teacherController.listStudents);

// Assignments
router.get('/assignments', ...educatorAuth, requireEducatorFeature('assignments'), teacherController.listAssignments);
router.post(
  '/assignments',
  ...educatorAuth,
  requireEducatorFeature('assignments'),
  validate(createAssignmentSchema),
  teacherController.createAssignment
);
router.get('/assignments/:id', ...educatorAuth, requireEducatorFeature('assignments'), teacherController.getAssignmentById);
router.put(
  '/assignments/:id',
  ...educatorAuth,
  requireEducatorFeature('assignments'),
  validate(updateAssignmentSchema),
  teacherController.updateAssignment
);
router.delete('/assignments/:id', ...educatorAuth, requireEducatorFeature('assignments'), teacherController.deleteAssignment);
router.post(
  '/assignments/:id/submissions/:studentId/grade',
  ...educatorAuth,
  requireEducatorFeature('assignments'),
  validate(gradeSubmissionSchema),
  teacherController.gradeSubmission
);

// Exams
router.get('/exams', ...educatorAuth, teacherController.listExams);
router.post(
  '/exams',
  ...educatorAuth,
  validate(createExamSchema),
  teacherController.createExam
);
router.get('/exams/:id', ...educatorAuth, teacherController.getExamById);

// Schedule
router.get('/schedule', ...educatorAuth, requireEducatorFeature('schedule'), teacherController.getWeeklySchedule);
router.post(
  '/schedule',
  ...educatorAuth,
  requireEducatorFeature('schedule'),
  validate(createScheduleSchema),
  teacherController.createScheduleSlot
);
router.put(
  '/schedule/:id',
  ...educatorAuth,
  requireEducatorFeature('schedule'),
  validate(updateScheduleSchema),
  teacherController.updateScheduleSlot
);
router.delete('/schedule/:id', ...educatorAuth, requireEducatorFeature('schedule'), teacherController.deleteScheduleSlot);

// Attendance
router.get(
  '/attendance/:classStudentId',
  ...educatorAuth,
  requireEducatorFeature('attendance'),
  teacherController.getAttendanceForStudent
);
router.post(
  '/attendance',
  ...educatorAuth,
  requireEducatorFeature('attendance'),
  validate(recordAttendanceSchema),
  teacherController.recordAttendance
);

// Evaluations
router.get('/evaluations', ...educatorAuth, requireEducatorFeature('student_evaluations'), teacherController.listEvaluations);
router.post(
  '/evaluations',
  ...educatorAuth,
  requireEducatorFeature('student_evaluations'),
  validate(createEvaluationSchema),
  teacherController.createEvaluation
);
router.get('/evaluations/:id', ...educatorAuth, requireEducatorFeature('student_evaluations'), teacherController.getEvaluationById);
router.put(
  '/evaluations/:id',
  ...educatorAuth,
  requireEducatorFeature('student_evaluations'),
  validate(updateEvaluationSchema),
  teacherController.updateEvaluation
);
router.delete('/evaluations/:id', ...educatorAuth, requireEducatorFeature('student_evaluations'), teacherController.deleteEvaluation);

// Profile
router.get('/profile', ...educatorAuth, teacherController.getProfile);
router.put(
  '/profile',
  ...educatorAuth,
  validate(updateProfileSchema),
  teacherController.updateProfile
);
router.put(
  '/notification-settings',
  ...educatorAuth,
  validate(updateNotificationSettingsSchema),
  teacherController.updateNotificationSettings
);

export default router;
