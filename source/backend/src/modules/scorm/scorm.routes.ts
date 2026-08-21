import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { checkLessonAccess } from '../../middleware/check-lesson-access';
import { uploadScormPackage } from '../../middleware/upload';
import { scormController } from './scorm.controller';

const router = Router();

const adminAuth = [authenticate, authorize('ADMIN', 'INSTRUCTOR', 'TEACHER')];

router.post('/upload', ...adminAuth, uploadScormPackage, scormController.upload);
router.get('/lessons/:id/state', authenticate, checkLessonAccess(), scormController.getState);
router.post('/lessons/:id/commit', authenticate, checkLessonAccess(), scormController.commit);

export default router;
