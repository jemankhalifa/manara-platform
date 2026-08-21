import { z } from 'zod';

export const createCheckoutSessionSchema = z.object({
  items: z.array(
    z.object({
      type: z.enum(['COURSE', 'GLOBAL_SUBSCRIPTION', 'COURSE_SUBSCRIPTION']).optional(),
      courseId: z.string().uuid().optional(),
      chapterId: z.string().uuid().optional(),
      lessonId: z.string().uuid().optional(),
      categoryId: z.string().uuid().optional(),
      bundleId: z.string().uuid().optional(),
      productId: z.string().uuid().optional(),
      globalPlanId: z.string().uuid().optional(),
      coursePlanId: z.string().uuid().optional(),
      quantity: z.number().int().min(1).optional(),
    })
  ).min(1, 'At least one item required'),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
  couponCode: z.string().optional(),
  currency: z.string().length(3).optional(),
});

export const addToCartSchema = z.object({
  courseId: z.string().uuid().optional(),
  chapterId: z.string().uuid().optional(),
  lessonId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  productId: z.string().uuid().optional(),
  quantity: z.number().int().min(1).optional(),
}).refine((data) => data.courseId || data.chapterId || data.lessonId || data.productId || data.categoryId, {
  message: 'Must provide courseId, chapterId, lessonId, categoryId, or productId',
});

export const applyCouponSchema = z.object({
  code: z.string().min(1, 'Coupon code is required'),
});

export const checkoutCouponSchema = z.object({
  code: z.string().min(1, 'Coupon code is required'),
  items: z.array(
    z.object({
      courseId: z.string().optional(),
      chapterId: z.string().optional(),
      lessonId: z.string().optional(),
      categoryId: z.string().optional(),
      productId: z.string().optional(),
      quantity: z.number().int().min(1).optional(),
    }).refine((d) => d.courseId || d.chapterId || d.lessonId || d.productId || d.categoryId || (d as { globalPlanId?: string }).globalPlanId, { message: 'courseId, chapterId, lessonId, categoryId, productId or globalPlanId required' })
  ).optional(),
});

export const createPaymentRequestSchema = z.object({
  items: z
    .array(
      z
        .object({
          courseId: z.string().min(1).optional(),
          chapterId: z.string().min(1).optional(),
          lessonId: z.string().min(1).optional(),
          categoryId: z.string().min(1).optional(),
          productId: z.string().min(1).optional(),
          globalPlanId: z.string().uuid().optional(),
          quantity: z.number().int().min(1).optional(),
        })
        .refine((d) => d.courseId || d.chapterId || d.lessonId || d.productId || d.categoryId || d.globalPlanId, {
          message: 'courseId, chapterId, lessonId, categoryId, productId or globalPlanId required',
        })
    )
    .min(1, 'At least one item required'),
  paymentMethod: z.enum(['instapay', 'vodafone_cash', 'bank_transfer']).optional(),
  referenceCode: z.string().max(120).optional(),
  receiptUrl: z.string().max(500).optional(),
});

export const createFawaterakCheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        globalPlanId: z.string().uuid().optional(),
        courseId: z.string().uuid().optional(),
        quantity: z.number().int().min(1).optional(),
      })
    )
    .min(1),
  paymentMethod: z.enum(['fawry', 'vodafone_cash']),
  customer: z.object({
    firstName: z.string().min(1),
    lastName: z.string().optional(),
    email: z.string().email(),
    phone: z.string().optional(),
  }),
  successUrl: z.string().url(),
  failUrl: z.string().url(),
});

export type CreateCheckoutSessionInput = z.infer<typeof createCheckoutSessionSchema>;
export type AddToCartInput = z.infer<typeof addToCartSchema>;
