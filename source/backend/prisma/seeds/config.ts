import path from 'path';

/** How many records to create for each main model (unless constrained by relationships). */
export const SEED_COUNT = 50;

/** Demo tenant subdomain — isolated from production tenants. */
export const DEMO_TENANT_SUBDOMAIN = process.env.SEED_TENANT_SUBDOMAIN || 'demo-academy';
export const DEMO_TENANT_SLUG = process.env.SEED_TENANT_SLUG || 'demo-academy';
export const DEMO_TENANT_NAME = process.env.SEED_TENANT_NAME || 'Demo Academy';

/** Default password for all seeded demo accounts. */
export const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'DemoSeed2026!';

/** Super admin (global, tenantId null). */
export const SUPER_ADMIN_EMAIL = process.env.SEED_SUPER_ADMIN_EMAIL || 'superadmin@demo-seed.local';
export const SUPER_ADMIN_PASSWORD = process.env.SEED_SUPER_ADMIN_PASSWORD || 'SuperAdmin2026!';

export const UPLOAD_DIR = path.resolve(
  process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'),
);

/** Max concurrent image downloads. */
export const IMAGE_DOWNLOAD_CONCURRENCY = 5;

export interface SeedConfig {
  count: number;
  tenantSubdomain: string;
  tenantSlug: string;
  tenantName: string;
  demoPassword: string;
  superAdminEmail: string;
  superAdminPassword: string;
  uploadDir: string;
  wipe: boolean;
  force: boolean;
  skipImages: boolean;
}

export function loadConfig(): SeedConfig {
  const wipe = process.env.SEED_WIPE_DEMO === '1' || process.env.SEED_WIPE_DEMO === 'true';
  const force = process.env.SEED_FORCE === '1' || process.env.SEED_FORCE === 'true';
  const skipImages = process.env.SEED_SKIP_IMAGES === '1' || process.env.SEED_SKIP_IMAGES === 'true';

  return {
    count: Number(process.env.SEED_COUNT) || SEED_COUNT,
    tenantSubdomain: DEMO_TENANT_SUBDOMAIN,
    tenantSlug: DEMO_TENANT_SLUG,
    tenantName: DEMO_TENANT_NAME,
    demoPassword: DEMO_PASSWORD,
    superAdminEmail: SUPER_ADMIN_EMAIL,
    superAdminPassword: SUPER_ADMIN_PASSWORD,
    uploadDir: UPLOAD_DIR,
    wipe,
    force,
    skipImages,
  };
}
