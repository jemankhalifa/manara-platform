import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { parentController } from './parent.controller';
import { requireParentFeature } from '../../lib/parent-dashboard-feature';
import { z } from 'zod';

const router = Router();
const parentAuth = [authenticate, authorize('PARENT'), requireParentFeature('parent_dashboard')];

const linkChildSchema = z.object({
  email: z.string().email().optional(),
  code: z.string().optional(),
  categoryId: z.string().optional(),
}).refine((data) => data.email || data.code, { message: 'Either email or code is required' });

const updateProfileSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  relationship: z.string().optional(),
  address: z.string().optional(),
});

const updateNotificationSettingsSchema = z.object({
  email: z.boolean().optional(),
  push: z.boolean().optional(),
  inApp: z.boolean().optional(),
  settings: z.record(z.unknown()).optional(),
});

const sendMessageSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  attachmentUrl: z.string().url().optional(),
});

const createConversationSchema = z.object({
  instructorId: z.string().uuid('Invalid instructor ID'),
  childId: z.string().uuid().optional(),
});

router.get('/children', ...parentAuth, parentController.listChildren);
router.get('/children/instructors', ...parentAuth, requireParentFeature('parent_messages'), parentController.getChildrenInstructors);
router.post('/conversations/create', ...parentAuth, requireParentFeature('parent_messages'), validate(createConversationSchema), parentController.createConversationWithInstructor);
router.post('/children/link', ...parentAuth, validate(linkChildSchema), parentController.linkChild);
router.get('/children/:childId/progress', ...parentAuth, requireParentFeature('parent_progress'), parentController.getChildProgress);
router.get('/children/:childId/grades', ...parentAuth, requireParentFeature('parent_grades'), parentController.getChildGrades);
router.get('/children/:childId/attendance', ...parentAuth, requireParentFeature('parent_attendance'), parentController.getChildAttendance);
router.get('/children/:childId/achievements', ...parentAuth, requireParentFeature('parent_certificates'), parentController.getChildAchievements);
router.get('/children/:childId/payments', ...parentAuth, requireParentFeature('parent_payments'), parentController.getChildPayments);
router.get('/children/:childId/report', ...parentAuth, requireParentFeature('parent_reports'), parentController.getChildFullReport);
router.get('/children/:childId/reports/:type', ...parentAuth, requireParentFeature('parent_reports'), parentController.exportChildReport);
router.get('/children/:childId/certificates/:certId/download', ...parentAuth, requireParentFeature('parent_certificates'), parentController.downloadChildCertificate);
router.get('/children/:childId/completed-lessons', ...parentAuth, requireParentFeature('parent_progress'), parentController.getChildRecentCompletedLessons);
router.get('/children/:childId/weekly-study-time', ...parentAuth, requireParentFeature('parent_progress'), parentController.getChildWeeklyStudyTime);
router.get('/dashboard/stats', ...parentAuth, parentController.getDashboardStats);
router.get('/activity/recent', ...parentAuth, parentController.getRecentActivity);
router.get('/events/upcoming', ...parentAuth, requireParentFeature('parent_upcoming_classes'), parentController.getUpcomingEvents);
router.get('/classes/upcoming', ...parentAuth, requireParentFeature('parent_upcoming_classes'), parentController.getUpcomingClasses);
router.get('/support/whatsapp', ...parentAuth, requireParentFeature('parent_whatsapp'), parentController.getWhatsAppSupport);
router.get('/conversations', ...parentAuth, requireParentFeature('parent_messages'), parentController.listConversations);
router.get('/conversations/:id/messages', ...parentAuth, requireParentFeature('parent_messages'), parentController.getConversationMessages);
router.post(
  '/conversations/:id/messages',
  ...parentAuth,
  requireParentFeature('parent_messages'),
  validate(sendMessageSchema),
  parentController.sendMessage
);
router.get('/profile', ...parentAuth, parentController.getProfile);
router.put('/profile', ...parentAuth, validate(updateProfileSchema), parentController.updateProfile);
router.get('/notification-settings', ...parentAuth, requireParentFeature('parent_notifications'), parentController.getNotificationSettings);
router.put(
  '/notification-settings',
  ...parentAuth,
  requireParentFeature('parent_notifications'),
  validate(updateNotificationSettingsSchema),
  parentController.updateNotificationSettings
);

export default router;
