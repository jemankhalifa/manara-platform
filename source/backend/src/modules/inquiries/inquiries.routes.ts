import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate';
import { inquiriesController } from './inquiries.controller';

const router = Router();

const submitSchema = z.object({
  formId: z.string().min(1),
  payload: z.record(z.unknown()),
});

router.post('/submit', validate(submitSchema), inquiriesController.submit);

export default router;
