import prisma from '../../config/database';

export const leadsService = {
  async submitBrochureLead(input: {
    name: string;
    email: string;
    whatsapp: string;
    courseId?: string;
    courseSlug?: string;
    courseTitle?: string;
    source?: string;
  }) {
    return prisma.brochureLead.create({
      data: {
        name: input.name,
        email: input.email,
        whatsapp: input.whatsapp,
        courseId: input.courseId || null,
        courseSlug: input.courseSlug || null,
        courseTitle: input.courseTitle || null,
        source: input.source || 'brochure_download',
      },
    });
  },

  async submitInstructorApplication(input: {
    name: string;
    email: string;
    phone: string;
    specialization: string;
    experienceYears?: string;
    portfolioUrl?: string;
    message: string;
    source?: string;
  }) {
    return prisma.instructorApplication.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        specialization: input.specialization,
        experienceYears: input.experienceYears || null,
        portfolioUrl: input.portfolioUrl || null,
        message: input.message,
        source: input.source || 'instructors_page',
      },
    });
  },

  async submitConsultationLead(input: {
    name: string;
    email: string;
    phone: string;
    company?: string;
    jobTitle?: string;
    interest?: string;
    contactPref?: string;
    message: string;
    source?: string;
  }) {
    return prisma.consultationLead.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company || null,
        jobTitle: input.jobTitle || null,
        interest: input.interest || null,
        contactPref: input.contactPref || null,
        message: input.message,
        source: input.source || 'free_consultation',
      },
    });
  },
};

