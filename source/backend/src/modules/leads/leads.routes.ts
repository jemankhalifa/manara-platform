import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate';
import { leadsController } from './leads.controller';

const router = Router();

const brochureLeadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  whatsapp: z.string().min(6, 'WhatsApp is required'),
  courseId: z.string().optional(),
  courseSlug: z.string().optional(),
  courseTitle: z.string().optional(),
  source: z.string().optional(),
});

router.post('/brochure', validate(brochureLeadSchema), leadsController.submitBrochureLead);

const instructorApplicationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(6, 'Phone is required'),
  specialization: z.string().min(1, 'Specialization is required'),
  experienceYears: z.string().optional(),
  portfolioUrl: z.string().url('Invalid portfolio URL').optional().or(z.literal('')),
  message: z.string().min(10, 'Message must be at least 10 characters'),
  source: z.string().optional(),
});

router.post(
  '/instructor-application',
  validate(instructorApplicationSchema),
  leadsController.submitInstructorApplication
);

const consultationLeadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(6, 'Phone is required'),
  company: z.string().optional(),
  jobTitle: z.string().optional(),
  interest: z.string().optional(),
  contactPref: z.string().optional(),
  message: z.string().min(10, 'Message must be at least 10 characters'),
  source: z.string().optional(),
});

router.post('/consultation', validate(consultationLeadSchema), leadsController.submitConsultationLead);

export default router;

