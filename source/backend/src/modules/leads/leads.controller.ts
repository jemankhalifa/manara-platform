import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/apiResponse';
import { isBrochureEnabledForTenant } from '../../lib/brochure-feature';
import { leadsService } from './leads.service';

export const leadsController = {
  async submitBrochureLead(req: Request, res: Response) {
    try {
      if (!(await isBrochureEnabledForTenant())) {
        return ApiResponse.forbidden(res, 'Brochure module is not enabled for this tenant.');
      }
      const { name, email, whatsapp, courseId, courseSlug, courseTitle, source } = req.body;
      if (!name || !email || !whatsapp) {
        return ApiResponse.badRequest(res, 'Name, email, and whatsapp are required');
      }

      const lead = await leadsService.submitBrochureLead({
        name,
        email,
        whatsapp,
        courseId,
        courseSlug,
        courseTitle,
        source,
      });
      return ApiResponse.created(res, lead, 'Brochure lead captured');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to submit brochure lead', 500);
    }
  },

  async submitInstructorApplication(req: Request, res: Response) {
    try {
      const {
        name,
        email,
        phone,
        specialization,
        experienceYears,
        portfolioUrl,
        message,
        source,
      } = req.body;
      if (!name || !email || !phone || !specialization || !message) {
        return ApiResponse.badRequest(
          res,
          'Name, email, phone, specialization, and message are required'
        );
      }

      const application = await leadsService.submitInstructorApplication({
        name,
        email,
        phone,
        specialization,
        experienceYears,
        portfolioUrl,
        message,
        source,
      });
      return ApiResponse.created(res, application, 'Instructor application submitted');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to submit instructor application', 500);
    }
  },

  async submitConsultationLead(req: Request, res: Response) {
    try {
      const {
        name,
        email,
        phone,
        company,
        jobTitle,
        interest,
        contactPref,
        message,
        source,
      } = req.body;
      if (!name || !email || !phone || !message) {
        return ApiResponse.badRequest(
          res,
          'Name, email, phone, and message are required'
        );
      }

      const lead = await leadsService.submitConsultationLead({
        name,
        email,
        phone,
        company,
        jobTitle,
        interest,
        contactPref,
        message,
        source,
      });
      return ApiResponse.created(res, lead, 'Consultation request submitted');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to submit consultation request', 500);
    }
  },
};

