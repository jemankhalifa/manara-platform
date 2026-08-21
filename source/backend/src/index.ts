import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env } from './config/env';
import prisma from './config/database';

// Middleware imports
import { authenticate, authorize, optionalAuth } from './middleware/auth';
import { validate, validateQuery } from './middleware/validate';
import { uploadFile } from './middleware/upload';
import { resolveTenant } from './middleware/tenant';

// Route imports
import { adminController } from './modules/admin/admin.controller';
import { commissionConfigSchema } from './modules/admin/admin.validation';
import authRoutes from './modules/auth/auth.routes';
import coursesRoutes from './modules/courses/courses.routes';
import chaptersRoutes from './modules/chapters/chapters.routes';
import lessonsRoutes from './modules/lessons/lessons.routes';
import enrollmentsRoutes from './modules/enrollments/enrollments.routes';
import billingRoutes from './modules/billing/billing.routes';
import paymentsRoutes from './modules/payments/payments.routes';
import teacherRoutes from './modules/teacher/teacher.routes';
import instructorRoutes from './modules/instructor/instructor.routes';
import adminRoutes from './modules/admin/admin.routes';
import studentReportRoutes from './modules/student-report/student-report.routes';
import messagesRoutes from './modules/messages/messages.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import reviewsRoutes from './modules/reviews/reviews.routes';
import certificatesRoutes from './modules/certificates/certificates.routes';
import parentRoutes from './modules/parent/parent.routes';
import usersRoutes from './modules/users/users.routes';
import marketplaceRoutes from './modules/marketplace/marketplace.routes';
import videoRoutes from './modules/video/video.routes';
import reportsRoutes from './modules/reports/reports.routes';
import settingsRoutes from './modules/settings/settings.routes';
import assignmentsRoutes from './modules/assignments/assignments.routes';
import communityRoutes from './modules/community/community.routes';
import courseDiscussionsRoutes from './modules/course-discussions/course-discussions.routes';
import superAdminRoutes from './modules/super-admin/super-admin.routes';
import { tenantConfigController } from './modules/settings/tenant-config.controller';
import subscriptionsRoutes from './modules/subscriptions/subscriptions.routes';
import scormRoutes from './modules/scorm/scorm.routes';
import aiRoutes from './modules/ai/ai.routes';
import categoriesPublicRoutes from './modules/categories/categories.routes';
import { courseLevelsPublicRoutes } from './modules/course-levels/course-levels.routes';
import leadsRoutes from './modules/leads/leads.routes';
import { freeWorkshopPublicRoutes } from './modules/free-workshop/free-workshop.routes';
import { eventsWorkshopsPublicRoutes } from './modules/events-workshops/events-workshops.routes';
import {
  gamificationAdminRoutes,
  gamificationStudentRoutes,
  gamificationInstructorRoutes,
} from './modules/gamification/gamification.routes';
import { gamificationController } from './modules/gamification/gamification.controller';
import { publicLeaderboardQuerySchema } from './modules/gamification/gamification.validation';
import inquiriesRoutes from './modules/inquiries/inquiries.routes';
import portfolioRoutes from './modules/portfolio/portfolio.routes';
import { startGoalsTargetsScheduledJobs } from './jobs/goals-targets-jobs';
import { startSubscriptionExpiryJobs } from './jobs/subscription-expiry-jobs';

const app = express();

// Security
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 1000 : 5000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.headers['x-real-ip'] as string || req.ip || 'unknown',
});
app.set('trust proxy', 1);
app.use('/api/', limiter);

// CORS - allow base domain, tenant subdomains, and verified custom domains
const baseDomain = process.env.BASE_DOMAIN || 'e.anmka.com';
const customDomainCache = new Map<string, boolean>();
const CACHE_TTL = 5 * 60 * 1000;

async function isAllowedOrigin(origin: string): Promise<boolean> {
  if (origin === `https://${baseDomain}`) return true;
  if (origin.endsWith(`.${baseDomain}`) && origin.startsWith('https://')) return true;

  const host = origin.replace(/^https?:\/\//, '');
  const cacheKey = host;
  const cached = customDomainCache.get(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const tenant = await prisma.tenant.findFirst({
      where: { customDomain: host, domainStatus: 'active', status: 'ACTIVE' },
      select: { id: true },
    });
    const allowed = !!tenant;
    customDomainCache.set(cacheKey, allowed);
    setTimeout(() => customDomainCache.delete(cacheKey), CACHE_TTL);
    return allowed;
  } catch {
    return false;
  }
}

app.use(cors({
  origin: env.nodeEnv === 'production'
    ? (origin, callback) => {
        if (!origin) return callback(null, true);
        isAllowedOrigin(origin).then(allowed => {
          callback(null, allowed ? origin : false);
        });
      }
    : true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Authorization', 'X-Tenant-Host'],
}));

// Stripe webhook needs raw body - must be before express.json()
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files (uploads)
app.use(
  '/uploads',
  express.static(path.join(__dirname, '..', 'uploads'), {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.m3u8')) {
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
        res.setHeader('Cache-Control', 'public, max-age=60');
      } else if (filePath.endsWith('.ts')) {
        res.setHeader('Content-Type', 'video/mp2t');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  })
);

// Multi-tenant resolution (before all API routes)
app.use('/api', resolveTenant);

// Tenant config endpoint (public, used by frontend)
app.get('/api/tenant/config', tenantConfigController.getConfig);
// Alias for clients/nginx that route all /api/* to Express (see e.anmka.com vhost)
app.get('/api/v1/tenant/config', tenantConfigController.getConfig);
app.get('/api/content/faq', adminController.listPublicFaqContent);
app.get('/api/content/trainers', adminController.listPublicTrainerContent);
app.get('/api/content/trainers/:slug', adminController.getPublicTrainerBySlug);
app.get('/api/content/blog', adminController.listPublicBlogContent);
app.get('/api/content/blog/:slug', adminController.getPublicBlogBySlug);
app.get('/api/content/pages/nav', adminController.listPublicNavPages);
app.get('/api/content/pages/:slug', adminController.getPublicPageBySlug);
app.get('/api/content/books', adminController.listPublicMathApexBooks);
app.get('/api/content/tests', adminController.listPublicMathApexTests);
app.get('/api/content/tests/:id', adminController.getPublicMathApexTest);
app.post('/api/content/tests/:id/submit', optionalAuth, adminController.submitPublicMathApexTest);
app.get('/api/recommendations', optionalAuth, adminController.listPublicRecommendations);
app.post('/api/recommendations/start-trial', authenticate, adminController.startRecommendationTrial);
app.get(
  '/api/public/student-leaderboard',
  validateQuery(publicLeaderboardQuerySchema),
  gamificationController.getPublicLeaderboard,
);

// Super Admin routes (tenant middleware marks these as super-admin context)
app.use('/api/super-admin', superAdminRoutes);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/chapters', chaptersRoutes);
app.use('/api/lessons', lessonsRoutes);
app.use('/api/enrollments', enrollmentsRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/instructor', instructorRoutes);
app.use('/api/instructor', gamificationInstructorRoutes);
app.use('/api/student-report', studentReportRoutes);
// Admin - explicit routes before admin router (avoids 404 on param route conflicts)
const adminAuth = [authenticate, authorize('ADMIN')];
app.get('/api/admin/courses/:id/chapters', ...adminAuth, adminController.getCourseChapters);
app.get('/api/admin/courses/:id/content', ...adminAuth, adminController.getCourseChapters);
app.get('/api/admin/courses/:id/analytics', ...adminAuth, adminController.getCourseAnalytics);
app.post('/api/admin/courses/:id/content', ...adminAuth, adminController.syncCourseContent);
app.get('/api/admin/question-bank', ...adminAuth, adminController.listQuestionBank);
app.post('/api/admin/question-bank', ...adminAuth, adminController.createQuestionBankItem);
app.get('/api/admin/comprehensive-exams', ...adminAuth, adminController.listComprehensiveExams);
app.get('/api/admin/comprehensive-exams/results', ...adminAuth, adminController.getComprehensiveExamResults);
app.post('/api/admin/comprehensive-exams', ...adminAuth, adminController.createComprehensiveExam);
app.post('/api/admin/coupons/bulk', ...adminAuth, adminController.bulkCreateCoupons);
app.get('/api/admin/payment-requests', ...adminAuth, adminController.listPaymentRequests);
app.post('/api/admin/payment-requests/:id/approve', ...adminAuth, adminController.approvePaymentRequest);
app.post('/api/admin/payment-requests/:id/reject', ...adminAuth, adminController.rejectPaymentRequest);
app.put('/api/admin/store/orders/:id/status', ...adminAuth, adminController.updateStoreOrderStatus);
app.delete('/api/admin/store/orders/:id', ...adminAuth, adminController.deleteStoreOrder);
app.get('/api/admin/certificates/templates', ...adminAuth, adminController.listCertificateTemplates);
app.post('/api/admin/certificates/templates', ...adminAuth, adminController.createCertificateTemplate);
app.put('/api/admin/certificates/templates/:id', ...adminAuth, adminController.updateCertificateTemplate);
app.delete('/api/admin/certificates/templates/:id', ...adminAuth, adminController.deleteCertificateTemplate);
app.get('/api/admin/reviews', ...adminAuth, adminController.listReviews);
app.post('/api/admin/reviews/:id/approve', ...adminAuth, adminController.approveReview);
app.post('/api/admin/reviews/:id/reject', ...adminAuth, adminController.rejectReview);
app.put('/api/admin/reviews/:id/show-on-homepage', ...adminAuth, adminController.setReviewShowOnHomepage);
app.post('/api/admin/files', ...adminAuth, uploadFile, adminController.uploadFile);
app.put('/api/admin/users/:id/commission-config', ...adminAuth, validate(commissionConfigSchema), adminController.setUserCommissionConfig);
app.use('/api/admin', adminRoutes);
app.use('/api/admin', gamificationAdminRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/parent', parentRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/marketplace', marketplaceRoutes);
app.use('/api/video', videoRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/categories', categoriesPublicRoutes);
app.use('/api/course-levels', courseLevelsPublicRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/free-workshop', freeWorkshopPublicRoutes);
app.use('/api/events', eventsWorkshopsPublicRoutes);
app.use('/api/gamification', gamificationStudentRoutes);
app.use('/api/inquiries', inquiriesRoutes);
app.use('/api/assignments', assignmentsRoutes);
app.use('/api/community', communityRoutes);
app.use('/api', courseDiscussionsRoutes);
app.use('/api/subscriptions', subscriptionsRoutes);
app.use('/api/scorm', scormRoutes);
app.use('/api/ai', aiRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(env.nodeEnv === 'development' && { stack: err.stack }),
  });
});

// Start server
const start = async () => {
  try {
    await prisma.$connect();
    console.log('Database connected successfully');

    const server = http.createServer(app);

    // Initialize WebSocket server for real-time messages
    // Lazy import to avoid circular dependencies at module load time
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { initWebSocketServer } = require('./realtime/websocket') as typeof import('./realtime/websocket');
    initWebSocketServer(server);

    startGoalsTargetsScheduledJobs();
    startSubscriptionExpiryJobs();

    server.listen(env.port, '0.0.0.0', () => {
      console.log(`Server running on port ${env.port} (accessible from network)`);
      console.log(`Environment: ${env.nodeEnv}`);
      console.log(`Frontend URL: ${env.frontendUrl}`);
      console.log('WebSocket server for /api/messages/ws initialized');
      console.log('Goals Targets scheduled jobs started');
      console.log('Subscription expiry reminder jobs started');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

start();

export default app;
