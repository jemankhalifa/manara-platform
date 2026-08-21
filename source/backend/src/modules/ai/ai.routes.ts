import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { aiController } from './ai.controller';

const router = Router();

router.post('/sera/chat', authenticate, aiController.seraChat);

export default router;
