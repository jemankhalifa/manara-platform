import { Router } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { assignmentsController } from "./assignments.controller";

const router = Router();
const studentAuth = [authenticate, authorize("STUDENT")];

const submitSchema = z
  .object({
    content: z.string().optional(),
    fileUrl: z.string().url().optional(),
  })
  .refine((data) => Boolean(data.content?.trim()) || Boolean(data.fileUrl), {
    message: "Content or file is required",
  });

router.get(
  "/student",
  ...studentAuth,
  assignmentsController.listStudentAssignments,
);
router.get(
  "/student/reminders",
  ...studentAuth,
  assignmentsController.getStudentReminders,
);
router.post(
  "/course/:id/submit",
  ...studentAuth,
  validate(submitSchema),
  assignmentsController.submitCourseAssignment,
);
router.post(
  "/teacher/:id/submit",
  ...studentAuth,
  validate(submitSchema),
  assignmentsController.submitTeacherAssignment,
);

export default router;
