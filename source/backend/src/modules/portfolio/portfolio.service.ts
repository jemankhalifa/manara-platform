import prisma from '../../config/database';
import { parsePagination } from '../../utils/helpers';
import { getTenantId } from '../../config/tenant-context';
import { triggerGamificationAction } from '../gamification/gamification-engine.service';

export interface CreateProjectInput {
  title: string;
  titleAr?: string;
  description?: string;
  descriptionAr?: string;
  projectUrl?: string;
  repoUrl?: string;
  imageUrl?: string;
  technologies?: string;
  isPublic?: boolean;
}

export interface UpdateProjectInput extends Partial<CreateProjectInput> {
  status?: string;
}

export const portfolioService = {
  async listMyProjects(studentId: string) {
    return prisma.studentProject.findMany({
      where: { studentId },
      orderBy: { updatedAt: 'desc' },
    });
  },

  async listAdmin(query: Record<string, unknown>, filters?: { status?: string; search?: string }) {
    const { page, limit, skip } = parsePagination(query);
    const tenantId = getTenantId();
    const where: Record<string, unknown> = {};
    if (tenantId) where.tenantId = tenantId;
    if (filters?.status) where.status = filters.status;
    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search } },
        { titleAr: { contains: filters.search } },
        { student: { name: { contains: filters.search } } },
        { student: { email: { contains: filters.search } } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.studentProject.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          student: { select: { id: true, name: true, email: true, avatar: true } },
        },
      }),
      prisma.studentProject.count({ where }),
    ]);

    return { data, total, page, limit };
  },

  async create(studentId: string, input: CreateProjectInput) {
    const tenantId = getTenantId();
    const project = await prisma.studentProject.create({
      data: {
        studentId,
        tenantId: tenantId ?? null,
        title: input.title,
        titleAr: input.titleAr ?? null,
        description: input.description ?? null,
        descriptionAr: input.descriptionAr ?? null,
        projectUrl: input.projectUrl ?? null,
        repoUrl: input.repoUrl ?? null,
        imageUrl: input.imageUrl ?? null,
        technologies: input.technologies ?? null,
        isPublic: input.isPublic ?? true,
        status: 'pending',
      },
    });

    triggerGamificationAction(studentId, 'SUBMIT_PROJECT', {
      tenantId: tenantId ?? undefined,
      referenceId: project.id,
      referenceType: 'project',
    });

    if (input.imageUrl) {
      triggerGamificationAction(studentId, 'UPLOAD_PROJECT_PRESENTATION', {
        tenantId: tenantId ?? undefined,
        referenceId: project.id,
        referenceType: 'project',
      });
    }

    return project;
  },

  async updateOwn(studentId: string, id: string, input: UpdateProjectInput) {
    const existing = await prisma.studentProject.findFirst({ where: { id, studentId } });
    if (!existing) return null;
    const { status: _status, ...rest } = input;
    const project = await prisma.studentProject.update({
      where: { id },
      data: {
        ...rest,
        status: existing.status === 'approved' ? 'approved' : 'pending',
      },
    });

    const tenantId = getTenantId() ?? existing.tenantId;
    if (input.imageUrl && !existing.imageUrl) {
      triggerGamificationAction(studentId, 'UPLOAD_PROJECT_PRESENTATION', {
        tenantId: tenantId ?? undefined,
        referenceId: project.id,
        referenceType: 'project',
      });
    }

    return project;
  },

  async updateAdmin(id: string, input: UpdateProjectInput) {
    const tenantId = getTenantId();
    const existing = await prisma.studentProject.findFirst({
      where: tenantId ? { id, tenantId } : { id },
    });
    if (!existing) return null;
    return prisma.studentProject.update({ where: { id }, data: input });
  },

  async deleteOwn(studentId: string, id: string) {
    const existing = await prisma.studentProject.findFirst({ where: { id, studentId } });
    if (!existing) return null;
    await prisma.studentProject.delete({ where: { id } });
    return true;
  },

  async deleteAdmin(id: string) {
    const tenantId = getTenantId();
    const existing = await prisma.studentProject.findFirst({
      where: tenantId ? { id, tenantId } : { id },
    });
    if (!existing) return null;
    await prisma.studentProject.delete({ where: { id } });
    return true;
  },
};
