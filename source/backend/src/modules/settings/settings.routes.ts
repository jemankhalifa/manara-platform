import { Router, Request, Response } from 'express';
import prisma from '../../config/database';
import { ApiResponse } from '../../utils/apiResponse';
import { getTenantId } from '../../config/tenant-context';
import { getCurrentGoalsTargetsTenant, isGoalsTargetsLivePaymentsEnabled } from '../../lib/goals-targets';
import { getCurrentMathapexTenant } from '../../lib/mathapex';
import { getPublicManualPaymentMethods } from '../../lib/manual-payment-methods';

const router = Router();

/** Merge platform defaults (tenantId null) with tenant overrides. */
async function mergePlatformSettings(
  filter: { group?: string; key?: string | { in: string[] } }
): Promise<Record<string, string>> {
  const tenantId = getTenantId();
  const globalRows = await prisma.platformSetting.findMany({
    where: { ...filter, tenantId: null },
  });
  const tenantRows = tenantId
    ? await prisma.platformSetting.findMany({
        where: { ...filter, tenantId },
      })
    : [];
  const result: Record<string, string> = {};
  for (const s of globalRows) result[s.key] = s.value;
  for (const s of tenantRows) result[s.key] = s.value;
  return result;
}

async function mergePlatformSettingValue(
  key: string
): Promise<string | undefined> {
  const merged = await mergePlatformSettings({ key });
  return merged[key];
}

/** Public endpoint - no auth required. Returns branding settings for the frontend. */
router.get('/branding', async (_req: Request, res: Response) => {
  try {
    const result = await mergePlatformSettings({ group: 'branding' });
    return ApiResponse.success(res, result);
  } catch (error) {
    console.error('Failed to get branding settings:', error);
    return ApiResponse.error(res, 'Failed to get settings', 500);
  }
});

/** Public endpoint - returns currency and other display settings from general. */
router.get('/public', async (_req: Request, res: Response) => {
  try {
    const result = await mergePlatformSettings({ group: 'general' });
    const currency = result.currency || result.currency_code || 'EGP';
    return ApiResponse.success(res, { currency, ...result });
  } catch (error) {
    console.error('Failed to get public settings:', error);
    return ApiResponse.error(res, 'Failed to get settings', 500);
  }
});

/** Public endpoint - returns all active categories with full hierarchy (unlimited depth) for the current tenant. Optional ?service=platform or ?service=store */
router.get('/categories', async (req: Request, res: Response) => {
  try {
    const service = req.query.service as string | undefined;
    const tenantId = getTenantId();
    const where: Record<string, unknown> = { status: 'active' };
    if (service) where.service = service;
    if (tenantId) where.tenantId = tenantId;

    const flat = await prisma.category.findMany({
      where,
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        name: true,
        nameEn: true,
        slug: true,
        service: true,
        icon: true,
        position: true,
        parentId: true,
      },
    });

    type TreeNode = {
      id: string;
      name: string;
      nameEn: string | null;
      slug: string;
      service: string;
      icon: string | null;
      position: number;
      children: TreeNode[];
    };

    const byParentId = new Map<string | null, typeof flat>();
    for (const row of flat) {
      const pid = row.parentId ?? null;
      const list = byParentId.get(pid);
      if (list) list.push(row);
      else byParentId.set(pid, [row]);
    }

    function buildTree(parentId: string | null): TreeNode[] {
      const rows = byParentId.get(parentId) ?? [];
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        nameEn: r.nameEn,
        slug: r.slug,
        service: r.service,
        icon: r.icon,
        position: r.position,
        children: buildTree(r.id),
      }));
    }

    const categories = buildTree(null);

    return ApiResponse.success(res, categories);
  } catch (error) {
    console.error('Failed to get categories:', error);
    return ApiResponse.error(res, 'Failed to get categories', 500);
  }
});

/** Public endpoint - returns store_enabled status */
router.get('/store-status', async (_req: Request, res: Response) => {
  try {
    const tenantId = getTenantId();
    const mergedValue = await mergePlatformSettingValue('store_enabled');
    if (mergedValue !== undefined) {
      return ApiResponse.success(res, { enabled: mergedValue === 'true' });
    }
    if (tenantId) {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { features: true },
      });
      if (tenant?.features) {
        try {
          const features = JSON.parse(tenant.features) as { store?: boolean };
          if (features.store === true) {
            return ApiResponse.success(res, { enabled: true });
          }
        } catch {
          /* ignore malformed JSON */
        }
      }
    }
    return ApiResponse.success(res, { enabled: false });
  } catch (error) {
    return ApiResponse.error(res, 'Failed to get store status', 500);
  }
});

/** Public endpoint - returns instructors/teachers feature enabled. Defaults to true when not set. */
router.get('/instructors-status', async (_req: Request, res: Response) => {
  try {
    const mergedValue = await mergePlatformSettingValue('instructors_enabled');
    const enabled = mergedValue !== undefined ? mergedValue === 'true' : true;
    return ApiResponse.success(res, { enabled });
  } catch (error) {
    return ApiResponse.error(res, 'Failed to get instructors status', 500);
  }
});

/** Public endpoint - returns chat (messages + communities) enabled. Defaults to true. */
router.get('/chat-status', async (_req: Request, res: Response) => {
  try {
    const mergedValue = await mergePlatformSettingValue('chat_enabled');
    const enabled = mergedValue !== undefined ? mergedValue === 'true' : true;
    return ApiResponse.success(res, { enabled });
  } catch (error) {
    console.error('Failed to get chat status:', error);
    return ApiResponse.error(res, 'Failed to get chat status', 500);
  }
});

/** Public endpoint - returns AI chatbot enabled (tenant admin setting). Defaults to false. */
router.get('/ai-status', async (_req: Request, res: Response) => {
  try {
    const gtTenant = await getCurrentGoalsTargetsTenant();
    if (gtTenant) {
      try {
        const features = JSON.parse(gtTenant.features || '{}') as Record<string, unknown>;
        if (features.ai_chat === true) {
          return ApiResponse.success(res, { enabled: true });
        }
      } catch {
        /* fall through */
      }
    }
    const mergedValue = await mergePlatformSettingValue('ai_enabled');
    const enabled = mergedValue === 'true';
    return ApiResponse.success(res, { enabled });
  } catch (error) {
    console.error('Failed to get AI status:', error);
    return ApiResponse.error(res, 'Failed to get AI status', 500);
  }
});

/** Public endpoint - returns video watermark (student phone) enabled. Defaults to false. */
router.get('/video-watermark-status', async (_req: Request, res: Response) => {
  try {
    const mathapex = await getCurrentMathapexTenant();
    if (mathapex) {
      return ApiResponse.success(res, { enabled: true });
    }
    const mergedValue = await mergePlatformSettingValue('video_watermark_enabled');
    const enabled = mergedValue !== undefined ? mergedValue === 'true' : false;
    return ApiResponse.success(res, { enabled });
  } catch (error) {
    console.error('Failed to get video watermark status:', error);
    return ApiResponse.error(res, 'Failed to get video watermark status', 500);
  }
});

/** Public endpoint - returns enabled payment methods for checkout */
router.get('/payment-methods', async (_req: Request, res: Response) => {
  try {
    const keys = ['stripe_enabled', 'paypal_enabled', 'tap_enabled', 'fawaterak_enabled', 'admin_approval_enabled', 'coupon_enabled'];
    const merged = await mergePlatformSettings({ key: { in: keys } });
    const result: Record<string, boolean> = {};
    for (const key of keys) {
      if (merged[key] !== undefined) result[key] = merged[key] === 'true';
    }

    const gtTenant = await getCurrentGoalsTargetsTenant();
    const gtLivePayments = gtTenant ? isGoalsTargetsLivePaymentsEnabled(gtTenant.features) : false;
    const manualPaymentMethods = await getPublicManualPaymentMethods();

    return ApiResponse.success(res, {
      stripe: gtLivePayments ? result.stripe_enabled === true : result.stripe_enabled !== false,
      paypal: result.paypal_enabled === true,
      tap: result.tap_enabled !== false,
      fawaterak: gtLivePayments ? result.fawaterak_enabled === true : result.fawaterak_enabled === true,
      adminApproval: gtLivePayments
        ? result.admin_approval_enabled === true
        : result.admin_approval_enabled !== false,
      coupon: result.coupon_enabled !== false,
      goalsTargetsLivePayments: gtLivePayments,
      manualPaymentMethods,
    });
  } catch (error) {
    console.error('Failed to get payment methods:', error);
    return ApiResponse.error(res, 'Failed to get payment methods', 500);
  }
});

/** Public endpoint - returns appearance (colors, font, button style) for frontend theming */
router.get('/appearance', async (_req: Request, res: Response) => {
  try {
    const result = await mergePlatformSettings({ group: 'appearance' });
    return ApiResponse.success(res, {
      primary_color: result.primary_color || '#2563EB',
      secondary_color: result.secondary_color || '#f65404',
      font: result.font || 'Cairo',
      button_style: result.button_style || 'rounded-xl',
    });
  } catch (error) {
    console.error('Failed to get appearance settings:', error);
    return ApiResponse.error(res, 'Failed to get settings', 500);
  }
});

/** Public endpoint - returns support contact info */
router.get('/support-info', async (_req: Request, res: Response) => {
  try {
    const keys = ['support_email', 'support_phone', 'platform_name'];
    const result = await mergePlatformSettings({ key: { in: keys } });
    if (!result.support_email) result.support_email = 'support@platform.com';
    if (!result.support_phone) result.support_phone = '+1 (555) 000-0000';
    return ApiResponse.success(res, result);
  } catch (error) {
    return ApiResponse.error(res, 'Failed to get support info', 500);
  }
});

export default router;
