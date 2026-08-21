import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { parsePagination } from '../../utils/helpers';
import {
  getPublicInquiryForms,
  isContactInquiryFormsEnabled,
  parseInquiryFormsJson,
  serializeInquiryForms,
  validateInquiryPayload,
  type InquiryFormDefinition,
} from '../../lib/inquiry-forms';

async function getTenantSiteContent(tenantId: string): Promise<Record<string, unknown>> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { siteContent: true },
  });
  if (!tenant?.siteContent?.trim()) return {};
  try {
    const parsed = JSON.parse(String(tenant.siteContent));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function getTenantForms(tenantId: string): Promise<InquiryFormDefinition[]> {
  const sc = await getTenantSiteContent(tenantId);
  return parseInquiryFormsJson(sc.contact_inquiry_forms_json);
}

export const inquiriesService = {
  async getAdminForms() {
    const tenantId = getTenantId();
    if (!tenantId) throw new Error('Tenant not resolved');
    return getTenantForms(tenantId);
  },

  async saveAdminForms(forms: InquiryFormDefinition[]) {
    const tenantId = getTenantId();
    if (!tenantId) throw new Error('Tenant not resolved');
    const sc = await getTenantSiteContent(tenantId);
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        siteContent: JSON.stringify({
          ...sc,
          contact_inquiry_forms_json: serializeInquiryForms(forms),
        }),
      },
    });
    return forms;
  },

  async submitInquiry(formId: string, payload: Record<string, unknown>) {
    const tenantId = getTenantId();
    if (!tenantId) throw new Error('Tenant not resolved');

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { features: true },
    });
    if (!isContactInquiryFormsEnabled(tenant?.features)) {
      throw Object.assign(new Error('Inquiry forms are not enabled for this tenant'), { statusCode: 403 });
    }

    const forms = getPublicInquiryForms(await getTenantForms(tenantId));
    const form = forms.find((f) => f.id === formId);
    if (!form) {
      throw Object.assign(new Error('Form not found'), { statusCode: 404 });
    }

    const validated = validateInquiryPayload(form, payload);
    if (!validated.ok) {
      throw Object.assign(new Error('Validation failed'), {
        statusCode: 400,
        errors: validated.errors,
      });
    }

    return prisma.inquirySubmission.create({
      data: {
        formId: form.id,
        formTitle: form.title,
        payload: JSON.stringify(validated.data),
        tenantId,
      },
    });
  },

  async listSubmissions(query: Record<string, unknown>) {
    const tenantId = getTenantId();
    if (!tenantId) throw new Error('Tenant not resolved');

    const { page, limit, skip } = parsePagination(query);
    const status = typeof query.status === 'string' ? query.status : undefined;
    const formId = typeof query.formId === 'string' ? query.formId : undefined;
    const search = typeof query.search === 'string' ? query.search.trim() : '';

    const where: {
      tenantId: string;
      status?: string;
      formId?: string;
      OR?: Array<{ formTitle?: { contains: string }; payload?: { contains: string } }>;
    } = { tenantId };

    if (status) where.status = status;
    if (formId) where.formId = formId;
    if (search) {
      where.OR = [
        { formTitle: { contains: search } },
        { payload: { contains: search } },
      ];
    }

    const [rows, total] = await Promise.all([
      prisma.inquirySubmission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.inquirySubmission.count({ where }),
    ]);

    return {
      data: rows.map((row) => ({
        ...row,
        payload: (() => {
          try {
            return JSON.parse(String(row.payload));
          } catch {
            return {};
          }
        })(),
      })),
      total,
      page,
      limit,
    };
  },

  async updateSubmissionStatus(id: string, status: string, notes?: string) {
    const tenantId = getTenantId();
    if (!tenantId) throw new Error('Tenant not resolved');

    const row = await prisma.inquirySubmission.findFirst({
      where: { id, tenantId },
    });
    if (!row) return null;

    return prisma.inquirySubmission.update({
      where: { id },
      data: {
        status,
        ...(notes !== undefined ? { notes: notes.trim() || null } : {}),
      },
    });
  },
};
