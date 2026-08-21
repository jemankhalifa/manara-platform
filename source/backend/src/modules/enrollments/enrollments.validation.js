"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listEnrollmentsAdminQuerySchema = exports.assignSchema = exports.enrollSchema = void 0;
const zod_1 = require("zod");
const enrollmentStatusEnum = zod_1.z.enum(['ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED']);
exports.enrollSchema = zod_1.z.object({
    courseId: zod_1.z.string().min(1, 'Course ID is required'),
    source: zod_1.z.enum(['purchase', 'teacher_assigned', 'admin', 'free']).optional(),
    assignedBy: zod_1.z.string().uuid().optional(),
});
exports.assignSchema = zod_1.z
    .object({
    studentId: zod_1.z.string().uuid('Invalid student ID').optional(),
    email: zod_1.z.string().email('Invalid email').optional(),
    courseId: zod_1.z.string().uuid('Invalid course ID'),
})
    .refine((d) => Boolean(d.studentId || d.email?.trim()), {
    message: 'Student ID or email is required',
});
exports.listEnrollmentsAdminQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().min(1).optional(),
    limit: zod_1.z.coerce.number().min(1).max(100).optional(),
    search: zod_1.z.string().optional(),
    status: enrollmentStatusEnum.optional(),
});
