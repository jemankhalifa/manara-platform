import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { uploadVideo } from '../../middleware/upload';
import { lessonsController } from './lessons.controller';
import { checkLessonAccess } from '../../middleware/check-lesson-access';
import {
  updateLessonSchema,
  saveNotesSchema,
  submitQuizSchema,
  lessonProgressSchema,
  completeLessonSchema,
  lessonProgressDataSchema,
  finishQuizAttemptSchema,
} from './lessons.validation';

const router = Router();

router.put(
  '/:id',
  authenticate,
  validate(updateLessonSchema),
  lessonsController.update
);
router.delete('/:id', authenticate, lessonsController.delete);
router.post(
  '/:id/progress',
  authenticate,
  checkLessonAccess(),
  validate(lessonProgressSchema),
  lessonsController.progress
);
router.post(
  '/:id/complete',
  authenticate,
  checkLessonAccess(),
  validate(completeLessonSchema),
  lessonsController.complete
);
router.get(
  '/:id/progress-data',
  authenticate,
  checkLessonAccess(),
  lessonsController.getProgressData
);
router.patch(
  '/:id/progress-data',
  authenticate,
  checkLessonAccess(),
  validate(lessonProgressDataSchema),
  lessonsController.saveProgressData
);
router.get('/:id/notes', authenticate, checkLessonAccess(), lessonsController.getNotes);
router.post(
  '/:id/notes',
  authenticate,
  checkLessonAccess(),
  validate(saveNotesSchema),
  lessonsController.saveNotes
);
router.get('/:id/quiz', authenticate, checkLessonAccess(), lessonsController.getQuiz);
router.get(
  '/:id/download-watermarked',
  authenticate,
  checkLessonAccess(),
  lessonsController.downloadWatermarked
);
router.get(
  '/:id/attachments/:attachmentId/download-watermarked',
  authenticate,
  checkLessonAccess(),
  lessonsController.downloadWatermarked
);
router.get(
  '/:id/quiz/attempt-status',
  authenticate,
  checkLessonAccess(),
  lessonsController.getQuizAttemptStatus
);
router.post(
  '/:id/quiz/finish',
  authenticate,
  checkLessonAccess(),
  validate(finishQuizAttemptSchema),
  lessonsController.finishQuizAttempt
);
router.post(
  '/:id/quiz/submit',
  authenticate,
  checkLessonAccess(),
  validate(submitQuizSchema),
  lessonsController.submitQuiz
);

export default router;
