import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { studentReportController } from './student-report.controller';

const router = Router();
const access = [authenticate, authorize('ADMIN', 'TEACHER', 'INSTRUCTOR')];

router.get('/:studentId', ...access, studentReportController.getReport);
router.get('/:studentId/attendance', ...access, studentReportController.listAttendance);
router.post('/:studentId/attendance', ...access, studentReportController.recordAttendance);
router.delete('/:studentId/attendance/:recordId', ...access, studentReportController.deleteAttendance);

export default router;
