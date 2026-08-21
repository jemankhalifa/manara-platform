import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { reportsController } from './reports.controller';

const router = Router();

const instructorAuth = [authenticate, authorize('INSTRUCTOR')];
const teacherAuth = [authenticate, authorize('TEACHER')];

router.get('/instructor/students', ...instructorAuth, reportsController.getInstructorStudents);
router.get('/instructor/financial', ...instructorAuth, reportsController.getInstructorFinancial);
router.get(
  '/instructor/export/:type',
  ...instructorAuth,
  reportsController.exportInstructorReport
);

router.get('/teacher/students', ...teacherAuth, reportsController.getTeacherStudents);
router.get('/teacher/financial', ...teacherAuth, reportsController.getTeacherFinancial);

export default router;
