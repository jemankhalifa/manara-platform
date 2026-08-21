import { Router } from 'express';
import { authenticate, authorizeSuperAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { uploadFile } from '../../middleware/upload';
import { superAdminController } from './super-admin.controller';
import {
  createTenantAdminSchema,
  createTenantSchema,
  updatePlatformPurchasePolicySchema,
  updatePlatformSessionSecuritySchema,
  updateTenantPaymentSettingsSchema,
  updateTenantSchema,
} from './super-admin.validation';

const router = Router();
const auth = [authenticate, authorizeSuperAdmin];

router.post('/upload-logo', ...auth, uploadFile, superAdminController.uploadLogo);

router.get('/dashboard', ...auth, superAdminController.getDashboardStats);

router.get('/tenants', ...auth, superAdminController.listTenants);
router.get('/tenants/:id', ...auth, superAdminController.getTenant);
router.get('/tenants/:id/export-handoff', ...auth, superAdminController.exportTenantHandoff);
router.get('/tenants/:id/purchase-policy', ...auth, superAdminController.getTenantPurchasePolicy);
router.put(
  '/tenants/:id/purchase-policy',
  ...auth,
  validate(updatePlatformPurchasePolicySchema),
  superAdminController.updateTenantPurchasePolicy
);
router.get('/tenants/:id/session-security', ...auth, superAdminController.getTenantSessionSecurity);
router.put(
  '/tenants/:id/session-security',
  ...auth,
  validate(updatePlatformSessionSecuritySchema),
  superAdminController.updateTenantSessionSecurity
);
router.get('/tenants/:id/config', ...auth, superAdminController.getTenantConfig);
router.get('/tenants/:id/payment-settings', ...auth, superAdminController.getTenantPaymentSettings);
router.post('/tenants', ...auth, validate(createTenantSchema), superAdminController.createTenant);
router.put('/tenants/:id', ...auth, validate(updateTenantSchema), superAdminController.updateTenant);
router.put('/tenants/:id/payment-settings', ...auth, validate(updateTenantPaymentSettingsSchema), superAdminController.updateTenantPaymentSettings);
router.post('/tenants/:id/admins', ...auth, validate(createTenantAdminSchema), superAdminController.createTenantAdmin);
router.put('/tenants/:id/toggle-status', ...auth, superAdminController.toggleTenantStatus);
router.delete('/tenants/:id', ...auth, superAdminController.deleteTenant);

router.get('/tenants/:id/site-content', ...auth, superAdminController.getSiteContent);
router.put('/tenants/:id/site-content', ...auth, superAdminController.updateSiteContent);
router.post('/tenants/:id/generate-content', ...auth, superAdminController.generateAIContent);
router.post('/tenants/:id/generate-courses', ...auth, superAdminController.generateAICourses);

router.post('/tenants/:id/set-default', ...auth, superAdminController.setDefaultTenant);

router.get('/tenants/:id/custom-domain', ...auth, superAdminController.getCustomDomainInfo);
router.post('/tenants/:id/custom-domain', ...auth, superAdminController.addCustomDomain);
router.post('/tenants/:id/custom-domain/verify', ...auth, superAdminController.verifyCustomDomain);
router.delete('/tenants/:id/custom-domain', ...auth, superAdminController.removeCustomDomain);

router.get('/tenants/:id/categories', ...auth, superAdminController.getTenantCategories);
router.post('/tenants/:id/categories', ...auth, superAdminController.addTenantCategory);
router.put('/tenants/:id/categories/:categoryId', ...auth, superAdminController.updateTenantCategory);
router.delete('/tenants/:id/categories/:categoryId', ...auth, superAdminController.deleteTenantCategory);

export default router;
