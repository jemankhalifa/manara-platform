import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { isCourseFieldEnabledForTenant } from '../../lib/course-field-controls';

const DEFAULT_LEVELS = [
  { slug: 'beginner', name: 'Beginner', nameAr: 'مبتدئ', position: 0 },
  { slug: 'intermediate', name: 'Intermediate', nameAr: 'متوسط', position: 1 },
  { slug: 'advanced', name: 'Advanced', nameAr: 'متقدم', position: 2 },
] as const;

async function assertCourseLevelEnabled() {
  const enabled = await isCourseFieldEnabledForTenant('level');
  if (!enabled) {
    throw Object.assign(new Error('Course level is disabled for this platform'), {
      statusCode: 403,
    });
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\w\u0600-\u06FF-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function ensureUniqueSlug(baseSlug: string, excludeId?: string) {
  const tenantId = getTenantId();
  let slug = baseSlug;
  let counter = 1;
  while (true) {
    const existing = await prisma.courseLevel.findFirst({
      where: {
        slug,
        ...(tenantId ? { tenantId } : { tenantId: null }),
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return slug;
    slug = `${baseSlug}-${counter++}`;
  }
}

async function seedDefaultLevelsIfEmpty() {
  const tenantId = getTenantId();
  const where = tenantId ? { tenantId } : { tenantId: null };
  const count = await prisma.courseLevel.count({ where });
  if (count > 0) return;

  await prisma.courseLevel.createMany({
    data: DEFAULT_LEVELS.map((level) => ({
      ...level,
      tenantId: tenantId ?? null,
      status: 'active',
    })),
  });
}

export const courseLevelsService = {
  async listPublic() {
    const enabled = await isCourseFieldEnabledForTenant('level');
    if (!enabled) return [];

    await seedDefaultLevelsIfEmpty();
    const tenantId = getTenantId();
    return prisma.courseLevel.findMany({
      where: {
        status: 'active',
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        slug: true,
        name: true,
        nameAr: true,
        position: true,
      },
    });
  },

  async listAdmin() {
    await assertCourseLevelEnabled();
    await seedDefaultLevelsIfEmpty();
    const tenantId = getTenantId();
    return prisma.courseLevel.findMany({
      where: tenantId ? { tenantId } : { tenantId: null },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
  },

  async getById(id: string) {
    await assertCourseLevelEnabled();
    const tenantId = getTenantId();
    return prisma.courseLevel.findFirst({
      where: {
        id,
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
    });
  },

  async create(data: {
    name: string;
    nameAr?: string | null;
    slug?: string;
    position?: number;
    status?: string;
  }) {
    await assertCourseLevelEnabled();
    const tenantId = getTenantId();
    const baseSlug = (data.slug?.trim() || slugify(data.name)).slice(0, 80);
    if (!baseSlug) {
      throw Object.assign(new Error('Invalid slug'), { statusCode: 400 });
    }
    const slug = await ensureUniqueSlug(baseSlug);

    return prisma.courseLevel.create({
      data: {
        name: data.name.trim(),
        nameAr: data.nameAr?.trim() || null,
        slug,
        position: data.position ?? 0,
        status: data.status || 'active',
        tenantId: tenantId ?? null,
      },
    });
  },

  async update(
    id: string,
    data: Partial<{
      name: string;
      nameAr: string | null;
      slug: string;
      position: number;
      status: string;
    }>
  ) {
    await assertCourseLevelEnabled();
    const existing = await this.getById(id);
    if (!existing) return null;

    const payload: typeof data = { ...data };
    if (typeof payload.name === 'string') payload.name = payload.name.trim();
    if (typeof payload.nameAr === 'string') payload.nameAr = payload.nameAr.trim() || null;
    if (typeof payload.slug === 'string') {
      payload.slug = await ensureUniqueSlug(payload.slug.trim(), id);
    }

    return prisma.courseLevel.update({
      where: { id },
      data: payload,
    });
  },

  async delete(id: string) {
    await assertCourseLevelEnabled();
    const existing = await this.getById(id);
    if (!existing) return null;

    const tenantId = getTenantId();
    const inUse = await prisma.course.count({
      where: {
        level: existing.slug,
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
    });
    if (inUse > 0) {
      throw Object.assign(
        new Error(`Cannot delete level: ${inUse} course(s) still use it`),
        { statusCode: 409 }
      );
    }

    await prisma.courseLevel.delete({ where: { id } });
    return existing;
  },

  async isValidLevelSlug(slug: string | null | undefined): Promise<boolean> {
    if (!slug?.trim()) return false;
    const enabled = await isCourseFieldEnabledForTenant('level');
    if (!enabled) return true;

    await seedDefaultLevelsIfEmpty();
    const tenantId = getTenantId();
    const row = await prisma.courseLevel.findFirst({
      where: {
        slug: slug.trim(),
        status: 'active',
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
      select: { id: true },
    });
    return Boolean(row);
  },
};
