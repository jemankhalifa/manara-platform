import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authenticateMedia } from '../../middleware/authenticate-media';
import { uploadVideo } from '../../middleware/upload';
import { videoController } from './video.controller';
import { checkCourseAccess } from '../../middleware/check-course-access';

const router = Router();

const resolveCourseId = async (req: { query: Record<string, unknown> }) =>
  typeof req.query.courseId === 'string' ? req.query.courseId : null;

router.get('/status', authenticate, (_req, res) => {
  res.json({ success: true, data: { status: 'active', provider: 'secure-stream', storageUsed: 0 } });
});
router.post('/upload', authenticate, uploadVideo, videoController.upload);

router.get('/resolve-url', videoController.resolveUrl);

router.get(
  '/youtube/:videoId/qualities',
  authenticate,
  checkCourseAccess(resolveCourseId),
  videoController.getYouTubeQualities
);
router.post(
  '/youtube/:videoId/prepare',
  authenticate,
  checkCourseAccess(resolveCourseId),
  videoController.prepareYouTubeQuality
);
router.get(
  '/youtube/:videoId/stream',
  authenticateMedia,
  checkCourseAccess(resolveCourseId),
  videoController.streamYouTubeQuality
);

router.get(
  '/:id/stream',
  authenticate,
  checkCourseAccess(async (req) => (typeof req.query.courseId === 'string' ? req.query.courseId : null)),
  videoController.getStreamUrl
);
router.delete('/:id', authenticate, videoController.deleteVideo);

export default router;
