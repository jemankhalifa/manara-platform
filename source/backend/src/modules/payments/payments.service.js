"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentsService = void 0;
const stripe_1 = __importDefault(require("stripe"));
const database_1 = __importDefault(require("../../config/database"));
const tenant_context_1 = require("../../config/tenant-context");
const goals_targets_1 = require("../../lib/goals-targets");
const fawaterak_service_1 = require("../../services/fawaterak.service");
const env_1 = require("../../config/env");
const helpers_1 = require("../../utils/helpers");
const category_bundle_courses_1 = require("../categories/category-bundle-courses");
const manual_payment_methods_1 = require("../../lib/manual-payment-methods");
const platform_purchase_policy_1 = require("../../lib/platform-purchase-policy");
const student_access_policy_1 = require("../../lib/student-access-policy");
let defaultStripe = env_1.env.stripeSecretKey ? new stripe_1.default(env_1.env.stripeSecretKey) : null;
async function getStripeClientForTenant() {
    const tenantId = (0, tenant_context_1.getTenantId)();
    let secretKey = env_1.env.stripeSecretKey?.trim() || '';
    if (tenantId) {
        const row = await database_1.default.platformSetting.findFirst({
            where: { tenantId, key: 'stripeSecretKey' },
        });
        const tenantSecret = row?.value?.trim();
        if (tenantSecret)
            secretKey = tenantSecret;
    }
    if (!secretKey)
        return null;
    return new stripe_1.default(secretKey);
}
function categoryBundleUnitPrice(cat) {
    return (cat.discountPrice ?? cat.price) ?? 0;
}
/** Only set PaymentRequest.tenantId when we have a non-empty id (avoids FK errors; omits field if unset so old DBs without the column still work). */
function paymentRequestTenantScope(...candidates) {
    for (const c of candidates) {
        if (c == null)
            continue;
        const s = typeof c === 'string' ? c.trim() : '';
        if (s.length > 0)
            return { tenantId: s };
    }
    return {};
}
async function getPlatformCommissionRate() {
    const { getCommissionConfig } = await Promise.resolve().then(() => __importStar(require('../../services/commission.service')));
    const config = await getCommissionConfig();
    return config.type === 'percentage' ? config.percentage / 100 : 0.3;
}
exports.paymentsService = {
    async getCart(userId) {
        const items = await database_1.default.cartItem.findMany({
            where: { userId },
            include: {
                course: {
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        thumbnail: true,
                        price: true,
                        currency: true,
                        discountPrice: true,
                    },
                },
                chapter: {
                    include: {
                        course: true,
                    },
                },
                lesson: {
                    include: {
                        chapter: {
                            include: { course: true },
                        },
                    },
                },
                category: {
                    select: {
                        id: true,
                        name: true,
                        nameEn: true,
                        slug: true,
                        price: true,
                        discountPrice: true,
                        currency: true,
                        tenantId: true,
                        service: true,
                    },
                },
                product: {
                    select: {
                        id: true,
                        title: true,
                        titleAr: true,
                        price: true,
                        currency: true,
                        thumbnail: true,
                        type: true,
                    },
                },
            },
        });
        const finalItems = items.map((item) => {
            let price = 0;
            let title = '';
            let currency = 'USD';
            let product = null;
            if (item.courseId && item.course) {
                price = (item.course.discountPrice ?? item.course.price) * (item.quantity || 1);
                title = item.course.title;
                currency = item.course.currency;
            }
            else if (item.chapterId && item.chapter) {
                const ch = item.chapter;
                price = (ch.price ?? ch.course.price) * (item.quantity || 1);
                title = `${ch.course.title} - ${ch.title}`;
                currency = ch.course.currency;
            }
            else if (item.lessonId && item.lesson) {
                const les = item.lesson;
                const course = les.chapter?.course;
                if (course) {
                    const unit = (les.price ?? les.chapter?.price ?? course.price) ?? 0;
                    price = unit * (item.quantity || 1);
                    title = `${course.title} - ${les.title}`;
                    currency = course.currency ?? 'USD';
                }
            }
            else if (item.productId && item.product) {
                const prod = item.product;
                price = prod.price * (item.quantity || 1);
                title = prod.title;
                currency = prod.currency;
                product = prod;
            }
            else if (item.categoryId && item.category) {
                const cat = item.category;
                price = categoryBundleUnitPrice(cat) * (item.quantity || 1);
                title = cat.name;
                currency = cat.currency ?? 'USD';
            }
            return {
                ...item,
                calculatedPrice: price,
                title: title || 'Unknown',
                currency,
                product,
            };
        });
        const total = finalItems.reduce((sum, i) => sum + i.calculatedPrice, 0);
        return { items: finalItems, subtotal: total, total };
    },
    async addToCart(userId, input) {
        const { courseId: inputCourseId, chapterId, lessonId, productId, categoryId, quantity = 1 } = input;
        if (!inputCourseId && !chapterId && !lessonId && !productId && !categoryId) {
            throw new Error('Must provide courseId, chapterId, lessonId, categoryId, or productId');
        }
        // IMPORTANT:
        // - course purchases are keyed by (userId, courseId)
        // - chapter purchases are keyed by (userId, chapterId)
        // - lesson purchases are keyed by (userId, lessonId)
        // Do NOT force-populate courseId for chapter/lesson items, otherwise the (userId, courseId)
        // unique constraint will block adding multiple lessons/chapters from the same course.
        let existing = null;
        if (lessonId) {
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('lesson');
            const lesson = await database_1.default.lesson.findUnique({ where: { id: lessonId }, select: { id: true } });
            if (!lesson)
                throw new Error('Lesson not found');
            existing = await database_1.default.cartItem.findUnique({
                where: { userId_lessonId: { userId, lessonId } },
            });
        }
        else if (chapterId) {
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('chapter');
            const chapter = await database_1.default.chapter.findUnique({ where: { id: chapterId }, select: { id: true } });
            if (!chapter)
                throw new Error('Chapter not found');
            existing = await database_1.default.cartItem.findUnique({
                where: { userId_chapterId: { userId, chapterId } },
            });
        }
        else if (inputCourseId) {
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('course');
            existing = await database_1.default.cartItem.findUnique({
                where: { userId_courseId: { userId, courseId: inputCourseId } },
            });
        }
        else if (productId) {
            existing = await database_1.default.cartItem.findUnique({
                where: { userId_productId: { userId, productId } },
            });
        }
        else if (categoryId) {
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('categoryBundle');
            const category = await database_1.default.category.findUnique({ where: { id: categoryId } });
            if (!category)
                throw new Error('Category not found');
            const user = await database_1.default.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
            if (category.tenantId && user?.tenantId && category.tenantId !== user.tenantId) {
                throw new Error('Category not available for this account');
            }
            const bundle = categoryBundleUnitPrice(category);
            if (bundle <= 0)
                throw new Error('Category bundle is not priced');
            const courseList = await (0, category_bundle_courses_1.getPublishedCoursesForCategoryBundle)(category);
            if (courseList.length === 0) {
                throw new Error('This category has no published courses to purchase');
            }
            existing = await database_1.default.cartItem.findUnique({
                where: { userId_categoryId: { userId, categoryId } },
            });
        }
        if (existing) {
            return database_1.default.cartItem.update({
                where: { id: existing.id },
                data: {
                    quantity: existing.quantity + quantity,
                    ...(chapterId && { chapterId }),
                    ...(lessonId && { lessonId }),
                    ...(categoryId && { categoryId }),
                },
            });
        }
        return database_1.default.cartItem.create({
            data: {
                userId,
                courseId: inputCourseId ?? null,
                chapterId: chapterId ?? null,
                lessonId: lessonId ?? null,
                productId: productId ?? null,
                categoryId: categoryId ?? null,
                quantity,
            },
        });
    },
    async removeFromCart(userId, cartItemId) {
        const item = await database_1.default.cartItem.findFirst({
            where: { id: cartItemId, userId },
        });
        if (!item)
            return null;
        await database_1.default.cartItem.delete({ where: { id: cartItemId } });
        return true;
    },
    async applyCoupon(userId, code) {
        const coupon = await database_1.default.coupon.findFirst({
            where: { code: { equals: code.trim().toUpperCase() }, isActive: true },
            include: { courseIds: { select: { courseId: true } } },
        });
        if (!coupon)
            return { valid: false, message: 'Invalid coupon' };
        if (coupon.expiresAt && coupon.expiresAt < new Date())
            return { valid: false, message: 'Coupon expired' };
        if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses)
            return { valid: false, message: 'Coupon limit reached' };
        const cartData = await this.getCart(userId);
        const allowedCourseIds = coupon.courseIds.length > 0
            ? new Set(coupon.courseIds.map((c) => c.courseId))
            : null;
        let applicableTotal = 0;
        for (const item of cartData.items) {
            if (item.courseId && (allowedCourseIds === null || allowedCourseIds.has(item.courseId))) {
                applicableTotal += item.calculatedPrice ?? 0;
            }
            else if (item.productId) {
                applicableTotal += item.calculatedPrice ?? 0;
            }
            else if (item.categoryId && allowedCourseIds === null) {
                applicableTotal += item.calculatedPrice ?? 0;
            }
        }
        const total = applicableTotal || cartData.total;
        if (coupon.minPurchase != null && total < coupon.minPurchase) {
            return { valid: false, message: `Minimum purchase of ${coupon.minPurchase} required` };
        }
        let discount = 0;
        if (coupon.discountType === 'percentage' || coupon.discountType === 'percent') {
            discount = (total * coupon.discount) / 100;
        }
        else {
            discount = coupon.discount;
        }
        return {
            valid: true,
            coupon: { code: coupon.code, discount, discountType: coupon.discountType },
            discountedTotal: Math.max(0, total - discount),
        };
    },
    async createPaymentRequest(userId, items, opts) {
        const manualMethod = opts?.paymentMethod;
        const referenceCode = opts?.referenceCode?.trim();
        const receiptUrl = opts?.receiptUrl?.trim();
        if (manualMethod) {
            const { featureEnabled, config } = await (0, manual_payment_methods_1.getManualPaymentConfigForTenant)();
            if (!featureEnabled) {
                throw new Error('Manual payment methods are not enabled for this platform');
            }
            if (!(0, manual_payment_methods_1.isManualPaymentMethodConfigured)(manualMethod, config)) {
                throw new Error('Selected manual payment method is not configured');
            }
            if (!referenceCode) {
                throw new Error('Payment reference or transaction code is required');
            }
            if (!receiptUrl) {
                throw new Error('Payment receipt upload is required');
            }
            if (!receiptUrl.startsWith('/uploads/')) {
                throw new Error('Invalid payment receipt URL');
            }
        }
        const paymentNotes = (base = {}) => (0, manual_payment_methods_1.buildPaymentRequestNotes)(base, manualMethod, referenceCode, receiptUrl);
        const createdCourseIds = [];
        const createdProductIds = [];
        const createdChapterIds = [];
        const createdLessonIds = [];
        const createdCategoryIds = [];
        const createdGlobalPlanIds = [];
        for (const item of items) {
            if (item.courseId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('course');
                const course = await database_1.default.course.findFirst({
                    where: {
                        status: 'PUBLISHED',
                        OR: [{ id: item.courseId }, { slug: item.courseId }],
                    },
                });
                if (!course || (course.price ?? 0) <= 0)
                    continue;
                const existing = await database_1.default.paymentRequest.findFirst({
                    where: { userId, courseId: course.id, status: 'PENDING' },
                });
                if (existing)
                    continue;
                const amount = course.discountPrice ?? course.price;
                await database_1.default.paymentRequest.create({
                    data: {
                        userId,
                        courseId: course.id,
                        amount,
                        status: 'PENDING',
                        ...paymentRequestTenantScope(course.tenantId, (0, tenant_context_1.getTenantId)()),
                        notes: paymentNotes(),
                    },
                });
                createdCourseIds.push(course.id);
            }
            else if (item.productId) {
                const product = await database_1.default.product.findFirst({
                    where: { id: item.productId, status: 'active' },
                });
                if (!product || (product.price ?? 0) <= 0)
                    continue;
                const existing = await database_1.default.paymentRequest.findFirst({
                    where: { userId, productId: product.id, status: 'PENDING' },
                });
                if (existing)
                    continue;
                const amount = product.price;
                const seller = await database_1.default.user.findUnique({
                    where: { id: product.sellerId },
                    select: { tenantId: true },
                });
                await database_1.default.paymentRequest.create({
                    data: {
                        userId,
                        productId: product.id,
                        amount,
                        status: 'PENDING',
                        ...paymentRequestTenantScope(seller?.tenantId, (0, tenant_context_1.getTenantId)()),
                        notes: paymentNotes(),
                    },
                });
                createdProductIds.push(product.id);
            }
            else if (item.chapterId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('chapter');
                const chapter = await database_1.default.chapter.findUnique({
                    where: { id: item.chapterId },
                    include: { course: true },
                });
                if (!chapter?.courseId)
                    continue;
                const amount = chapter.price ?? chapter.course.price;
                if (amount <= 0)
                    continue;
                await database_1.default.paymentRequest.create({
                    data: {
                        userId,
                        amount: amount * (item.quantity ?? 1),
                        status: 'PENDING',
                        ...paymentRequestTenantScope(chapter.course.tenantId, (0, tenant_context_1.getTenantId)()),
                        notes: paymentNotes({ kind: 'chapter', chapterId: chapter.id, courseId: chapter.courseId }),
                    },
                });
                createdChapterIds.push(chapter.id);
            }
            else if (item.lessonId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('lesson');
                const lesson = await database_1.default.lesson.findUnique({
                    where: { id: item.lessonId },
                    include: { chapter: { include: { course: true } } },
                });
                if (!lesson?.chapter?.course)
                    continue;
                const course = lesson.chapter.course;
                const amount = (lesson.price ?? lesson.chapter.price ?? course.price) * (item.quantity ?? 1);
                if (amount <= 0)
                    continue;
                await database_1.default.paymentRequest.create({
                    data: {
                        userId,
                        amount,
                        status: 'PENDING',
                        ...paymentRequestTenantScope(course.tenantId, (0, tenant_context_1.getTenantId)()),
                        notes: paymentNotes({
                            kind: 'lesson',
                            lessonId: lesson.id,
                            chapterId: lesson.chapterId,
                            courseId: course.id,
                        }),
                    },
                });
                createdLessonIds.push(lesson.id);
            }
            else if (item.categoryId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('categoryBundle');
                const category = await database_1.default.category.findUnique({ where: { id: item.categoryId } });
                if (!category)
                    continue;
                const amount = categoryBundleUnitPrice(category) * (item.quantity ?? 1);
                if (amount <= 0)
                    continue;
                const courses = await (0, category_bundle_courses_1.getPublishedCoursesForCategoryBundle)(category);
                if (courses.length === 0)
                    continue;
                await database_1.default.paymentRequest.create({
                    data: {
                        userId,
                        amount,
                        status: 'PENDING',
                        ...paymentRequestTenantScope(category.tenantId, (0, tenant_context_1.getTenantId)()),
                        notes: paymentNotes({
                            kind: 'category_bundle',
                            categoryId: category.id,
                            slug: category.slug,
                            courseIds: courses.map((c) => c.id),
                        }),
                    },
                });
                createdCategoryIds.push(category.id);
            }
            else if (item.globalPlanId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('subscriptions');
                const tenantId = (0, tenant_context_1.getTenantId)();
                const plan = await database_1.default.globalPlan.findFirst({
                    where: {
                        id: item.globalPlanId,
                        isActive: true,
                        ...(tenantId ? { tenantId } : {}),
                    },
                });
                if (!plan || (plan.price ?? 0) <= 0)
                    continue;
                const existing = await database_1.default.paymentRequest.findFirst({
                    where: {
                        userId,
                        status: 'PENDING',
                        notes: { contains: `"globalPlanId":"${plan.id}"` },
                    },
                });
                if (existing)
                    continue;
                await database_1.default.paymentRequest.create({
                    data: {
                        userId,
                        amount: plan.price,
                        status: 'PENDING',
                        ...paymentRequestTenantScope(plan.tenantId, tenantId),
                        notes: paymentNotes({
                            kind: 'global_subscription',
                            globalPlanId: plan.id,
                            planName: plan.name,
                            durationDays: plan.durationDays,
                        }),
                    },
                });
                createdGlobalPlanIds.push(plan.id);
            }
        }
        if (createdCourseIds.length > 0) {
            await database_1.default.cartItem.deleteMany({
                where: { userId, courseId: { in: createdCourseIds } },
            });
        }
        if (createdProductIds.length > 0) {
            await database_1.default.cartItem.deleteMany({
                where: { userId, productId: { in: createdProductIds } },
            });
        }
        if (createdChapterIds.length > 0) {
            await database_1.default.cartItem.deleteMany({
                where: { userId, chapterId: { in: createdChapterIds } },
            });
        }
        if (createdLessonIds.length > 0) {
            await database_1.default.cartItem.deleteMany({
                where: { userId, lessonId: { in: createdLessonIds } },
            });
        }
        if (createdCategoryIds.length > 0) {
            await database_1.default.cartItem.deleteMany({
                where: { userId, categoryId: { in: createdCategoryIds } },
            });
        }
        const created = [
            ...createdCourseIds,
            ...createdProductIds,
            ...createdChapterIds,
            ...createdLessonIds,
            ...createdCategoryIds,
            ...createdGlobalPlanIds,
        ];
        if (items.length > 0 && created.length === 0) {
            throw new Error('No payment request was created. You may already have a pending request for this item.');
        }
        return { created };
    },
    async checkoutWithCoupon(userId, code, bodyItems) {
        const result = await this.applyCoupon(userId, code);
        if (!result.valid)
            throw new Error(result.message);
        if (result.discountedTotal > 0.01)
            throw new Error('Coupon does not cover full amount');
        let cart = await database_1.default.cartItem.findMany({
            where: { userId },
            include: {
                course: true,
                product: true,
                category: true,
                chapter: { include: { course: true } },
                lesson: { include: { chapter: { include: { course: true } } } },
            },
        });
        if (cart.length === 0 && bodyItems && bodyItems.length > 0) {
            const virtualCart = [];
            for (const bi of bodyItems) {
                if (bi.courseId) {
                    const course = await database_1.default.course.findUnique({
                        where: { id: bi.courseId },
                        select: { id: true, title: true, price: true, discountPrice: true },
                    });
                    if (course) {
                        virtualCart.push({
                            id: '',
                            userId,
                            courseId: course.id,
                            chapterId: null,
                            productId: null,
                            quantity: bi.quantity ?? 1,
                            createdAt: new Date(),
                            course,
                            product: null,
                        });
                    }
                }
                else if (bi.productId) {
                    const product = await database_1.default.product.findUnique({
                        where: { id: bi.productId },
                        select: { id: true, title: true, price: true },
                    });
                    if (product) {
                        virtualCart.push({
                            id: '',
                            userId,
                            courseId: null,
                            chapterId: null,
                            productId: product.id,
                            quantity: bi.quantity ?? 1,
                            createdAt: new Date(),
                            course: null,
                            product: { ...product, titleAr: product.title },
                        });
                    }
                }
                else if (bi.categoryId) {
                    const category = await database_1.default.category.findUnique({ where: { id: bi.categoryId } });
                    if (category && categoryBundleUnitPrice(category) > 0) {
                        virtualCart.push({
                            id: '',
                            userId,
                            courseId: null,
                            chapterId: null,
                            lessonId: null,
                            categoryId: category.id,
                            productId: null,
                            quantity: bi.quantity ?? 1,
                            createdAt: new Date(),
                            course: null,
                            product: null,
                            category,
                        });
                    }
                }
            }
            cart = virtualCart;
        }
        const courseItems = cart.filter((i) => i.courseId && i.course && !i.chapterId && !i.lessonId && !i.categoryId);
        const chapterItems = cart.filter((i) => i.chapterId && i.chapter);
        const lessonItems = cart.filter((i) => i.lessonId && i.lesson);
        const productItems = cart.filter((i) => i.productId && i.product);
        const categoryItems = cart.filter((i) => i.categoryId && i.category);
        if (courseItems.length > 0)
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('course');
        if (chapterItems.length > 0)
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('chapter');
        if (lessonItems.length > 0)
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('lesson');
        if (categoryItems.length > 0)
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('categoryBundle');
        if (courseItems.length === 0 &&
            chapterItems.length === 0 &&
            lessonItems.length === 0 &&
            productItems.length === 0 &&
            categoryItems.length === 0) {
            throw new Error('Cart is empty. Add courses, chapters, lessons, categories, or products first.');
        }
        const coupon = await database_1.default.coupon.findFirst({
            where: { code: code.trim().toUpperCase(), isActive: true },
        });
        if (!coupon)
            throw new Error('Invalid coupon');
        const total = cart.reduce((sum, i) => {
            if (i.courseId && i.course)
                return sum + ((i.course.discountPrice ?? i.course.price) * (i.quantity || 1));
            if (i.chapterId && i.chapter)
                return sum + ((i.chapter.price ?? i.chapter.course.price) * (i.quantity || 1));
            if (i.lessonId && i.lesson)
                return sum + (((i.lesson.price ?? i.lesson.chapter?.price ?? i.lesson.chapter?.course?.price ?? 0)) * (i.quantity || 1));
            if (i.productId && i.product)
                return sum + (i.product.price * (i.quantity || 1));
            if (i.categoryId && i.category)
                return sum + categoryBundleUnitPrice(i.category) * (i.quantity || 1);
            return sum;
        }, 0);
        let discount = 0;
        if (coupon.discountType === 'percentage' || coupon.discountType === 'percent') {
            discount = (total * coupon.discount) / 100;
        }
        else {
            discount = coupon.discount;
        }
        const orderTotal = Math.max(0, total - discount);
        const enrolledCourseIds = [];
        const accessPolicy = await (0, student_access_policy_1.getStudentAccessPolicy)((0, tenant_context_1.getTenantId)());
        const accessExpiresAt = (0, student_access_policy_1.computeAccessExpiresAt)(accessPolicy);
        await database_1.default.$transaction(async (tx) => {
            const order = await tx.order.create({
                data: {
                    userId,
                    status: 'COMPLETED',
                    subtotal: total,
                    discount,
                    tax: 0,
                    total: orderTotal,
                    currency: 'USD',
                    paymentMethod: 'coupon',
                    couponCode: coupon.code,
                },
            });
            for (const item of courseItems) {
                await tx.orderItem.create({
                    data: {
                        orderId: order.id,
                        courseId: item.courseId,
                        title: item.course.title,
                        price: item.course.discountPrice ?? item.course.price,
                        quantity: item.quantity || 1,
                    },
                });
                const existing = await tx.enrollment.findUnique({
                    where: { userId_courseId: { userId, courseId: item.courseId } },
                });
                await tx.enrollment.upsert({
                    where: { userId_courseId: { userId, courseId: item.courseId } },
                    create: { userId, courseId: item.courseId, source: 'purchase', expiresAt: accessExpiresAt },
                    update: { status: 'ACTIVE', expiresAt: accessExpiresAt },
                });
                if (!existing) {
                    enrolledCourseIds.push(item.courseId);
                }
            }
            for (const item of chapterItems) {
                const ch = item.chapter;
                await tx.orderItem.create({
                    data: {
                        orderId: order.id,
                        courseId: ch.courseId,
                        chapterId: ch.id,
                        title: `${ch.course.title} - ${ch.title}`,
                        price: ch.price ?? ch.course.price,
                        quantity: item.quantity || 1,
                    },
                });
                await tx.chapterAccess.upsert({
                    where: { userId_chapterId: { userId, chapterId: ch.id } },
                    create: { userId, chapterId: ch.id, orderId: order.id, expiresAt: accessExpiresAt },
                    update: { orderId: order.id, expiresAt: accessExpiresAt },
                });
            }
            for (const item of lessonItems) {
                const les = item.lesson;
                const ch = les.chapter;
                const course = ch.course;
                await tx.orderItem.create({
                    data: {
                        orderId: order.id,
                        courseId: ch.courseId,
                        chapterId: ch.id,
                        lessonId: les.id,
                        title: `${course.title} - ${les.title}`,
                        price: les.price ?? ch.price ?? course.price,
                        quantity: item.quantity || 1,
                    },
                });
                await tx.lessonAccess.upsert({
                    where: { userId_lessonId: { userId, lessonId: les.id } },
                    create: { userId, lessonId: les.id, orderId: order.id, expiresAt: accessExpiresAt },
                    update: { orderId: order.id, expiresAt: accessExpiresAt },
                });
            }
            for (const item of categoryItems) {
                const cat = item.category;
                const unit = categoryBundleUnitPrice(cat);
                await tx.orderItem.create({
                    data: {
                        orderId: order.id,
                        categoryId: cat.id,
                        title: `${cat.name} (category bundle)`,
                        price: unit,
                        quantity: item.quantity || 1,
                    },
                });
                const courses = await (0, category_bundle_courses_1.getPublishedCoursesForCategoryBundle)({
                    id: cat.id,
                    slug: cat.slug,
                    tenantId: cat.tenantId,
                    service: cat.service,
                });
                if (courses.length === 0) {
                    throw new Error('This category has no published courses');
                }
                for (const course of courses) {
                    const existing = await tx.enrollment.findUnique({
                        where: { userId_courseId: { userId, courseId: course.id } },
                    });
                    await tx.enrollment.upsert({
                        where: { userId_courseId: { userId, courseId: course.id } },
                        create: { userId, courseId: course.id, source: 'purchase', expiresAt: accessExpiresAt },
                        update: { status: 'ACTIVE', expiresAt: accessExpiresAt },
                    });
                    if (!existing) {
                        enrolledCourseIds.push(course.id);
                    }
                }
            }
            for (const courseId of enrolledCourseIds) {
                await tx.course.update({
                    where: { id: courseId },
                    data: { totalStudents: { increment: 1 } },
                });
            }
            for (const item of productItems) {
                const prod = item.product;
                const lineTotal = prod.price * (item.quantity || 1);
                await tx.orderItem.create({
                    data: {
                        orderId: order.id,
                        productId: prod.id,
                        title: prod.title,
                        price: prod.price,
                        quantity: item.quantity || 1,
                    },
                });
                await tx.productOrder.create({
                    data: {
                        productId: prod.id,
                        userId,
                        quantity: item.quantity || 1,
                        total: lineTotal,
                        status: 'completed',
                    },
                });
            }
            await tx.coupon.updateMany({
                where: { code: coupon.code },
                data: { usedCount: { increment: 1 } },
            });
            await tx.cartItem.deleteMany({ where: { userId } });
        });
        Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyOrderCompleted, notifyEnrollment }) => {
            notifyOrderCompleted(userId, orderTotal, 'USD', 'ar').catch(() => { });
            for (const cid of [...new Set(enrolledCourseIds)]) {
                database_1.default.course
                    .findUnique({ where: { id: cid }, select: { title: true, titleAr: true } })
                    .then((c) => {
                    if (c)
                        notifyEnrollment(userId, c.title, c.titleAr ?? undefined, 'ar').catch(() => { });
                })
                    .catch(() => { });
            }
        }).catch(() => { });
        return { success: true, enrolled: [...new Set(enrolledCourseIds)] };
    },
    async createCheckoutSession(userId, input) {
        const stripe = await getStripeClientForTenant();
        if (!stripe)
            throw new Error('Stripe is not configured');
        const { items, successUrl, cancelUrl, couponCode, currency = 'usd', paymentMethodTypes } = input;
        const stripePaymentMethods = paymentMethodTypes?.length
            ? paymentMethodTypes
            : ['card'];
        const hasSubscriptionPurchase = items.some((item) => item.type === 'GLOBAL_SUBSCRIPTION' || item.type === 'COURSE_SUBSCRIPTION' || item.globalPlanId || item.coursePlanId);
        if (hasSubscriptionPurchase) {
            await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('subscriptions');
        }
        const lineItems = [];
        const metadata = { userId };
        for (const item of items) {
            let price = 0;
            let title = '';
            let courseId = null;
            let chapterId = null;
            let lessonId = null;
            let bundleId = null;
            if (item.type === 'GLOBAL_SUBSCRIPTION' || item.globalPlanId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('subscriptions');
                const plan = await database_1.default.globalPlan.findUnique({ where: { id: item.globalPlanId } });
                if (!plan || !plan.isActive)
                    throw new Error('Global plan not found');
                price = plan.price;
                title = `Global Subscription - ${plan.name}`;
            }
            else if (item.type === 'COURSE_SUBSCRIPTION' || item.coursePlanId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('subscriptions');
                const plan = await database_1.default.coursePlan.findUnique({ where: { id: item.coursePlanId } });
                if (!plan || !plan.isActive)
                    throw new Error('Course subscription plan not found');
                price = plan.price;
                title = `Course Subscription - ${plan.name}`;
            }
            else if (item.courseId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('course');
                const course = await database_1.default.course.findUnique({
                    where: { id: item.courseId, status: 'PUBLISHED' },
                });
                if (!course)
                    throw new Error(`Course ${item.courseId} not found`);
                price = course.discountPrice ?? course.price;
                title = course.title;
                courseId = course.id;
            }
            else if (item.chapterId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('chapter');
                const chapter = await database_1.default.chapter.findUnique({
                    where: { id: item.chapterId },
                    include: { course: true },
                });
                if (!chapter)
                    throw new Error(`Chapter ${item.chapterId} not found`);
                price = chapter.price ?? chapter.course.price;
                title = `${chapter.course.title} - ${chapter.title}`;
                courseId = chapter.courseId;
                chapterId = chapter.id;
            }
            else if (item.lessonId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('lesson');
                const lesson = await database_1.default.lesson.findUnique({
                    where: { id: item.lessonId },
                    include: { chapter: { include: { course: true } } },
                });
                if (!lesson?.chapter?.courseId)
                    throw new Error(`Lesson ${item.lessonId} not found`);
                const course = lesson.chapter.course;
                price = lesson.price ?? lesson.chapter.price ?? course.price;
                title = `${course.title} - ${lesson.title}`;
                courseId = lesson.chapter.courseId;
                chapterId = lesson.chapterId;
                lessonId = lesson.id;
            }
            else if (item.bundleId) {
                const bundle = await database_1.default.bundle.findUnique({
                    where: { id: item.bundleId },
                    include: { courses: true },
                });
                if (!bundle)
                    throw new Error(`Bundle ${item.bundleId} not found`);
                price = bundle.price;
                title = bundle.title;
                bundleId = bundle.id;
            }
            else if (item.categoryId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('categoryBundle');
                const category = await database_1.default.category.findUnique({ where: { id: item.categoryId } });
                if (!category)
                    throw new Error(`Category ${item.categoryId} not found`);
                const bundle = categoryBundleUnitPrice(category);
                if (bundle <= 0)
                    throw new Error('Category bundle is not priced');
                const courses = await (0, category_bundle_courses_1.getPublishedCoursesForCategoryBundle)(category);
                if (courses.length === 0)
                    throw new Error('This category has no published courses');
                price = bundle;
                title = `Category: ${category.name}`;
            }
            else if (item.productId) {
                const product = await database_1.default.product.findUnique({
                    where: { id: item.productId, status: 'active' },
                });
                if (!product)
                    throw new Error(`Product ${item.productId} not found`);
                price = product.price;
                title = product.title;
            }
            if (price > 0) {
                lineItems.push({
                    price_data: {
                        currency: currency.toLowerCase(),
                        product_data: { name: title },
                        unit_amount: Math.round(price * 100),
                    },
                    quantity: item.quantity ?? 1,
                });
            }
        }
        if (lineItems.length === 0)
            throw new Error('No valid items to checkout');
        const sessionParams = {
            mode: 'payment',
            payment_method_types: stripePaymentMethods,
            line_items: lineItems,
            success_url: successUrl,
            cancel_url: cancelUrl,
            client_reference_id: userId,
            metadata: {
                userId,
                items: JSON.stringify(items),
                couponCode: couponCode ?? '',
            },
        };
        const session = await stripe.checkout.sessions.create(sessionParams);
        return {
            sessionId: session.id,
            url: session.url,
        };
    },
    async handleWebhook(rawBody, signature) {
        if (!defaultStripe || !env_1.env.stripeWebhookSecret)
            throw new Error('Stripe webhook not configured');
        const event = defaultStripe.webhooks.constructEvent(rawBody, signature, env_1.env.stripeWebhookSecret);
        if (event.type === 'checkout.session.completed') {
            const session = event.data.object;
            await this.fulfillOrder(session);
        }
        return { received: true };
    },
    async fulfillOrder(session) {
        const userId = session.client_reference_id || session.metadata?.userId;
        if (!userId)
            throw new Error('No user in session');
        const items = session.metadata?.items
            ? JSON.parse(session.metadata.items)
            : [];
        const couponCode = session.metadata?.couponCode || undefined;
        const amountTotal = (session.amount_total ?? 0) / 100;
        const commissionRate = await getPlatformCommissionRate();
        const accessPolicy = await (0, student_access_policy_1.getStudentAccessPolicy)((0, tenant_context_1.getTenantId)());
        const accessExpiresAt = (0, student_access_policy_1.computeAccessExpiresAt)(accessPolicy);
        const order = await database_1.default.order.create({
            data: {
                userId,
                status: 'COMPLETED',
                subtotal: amountTotal,
                discount: 0,
                tax: 0,
                total: amountTotal,
                currency: session.currency?.toUpperCase() ?? 'USD',
                paymentMethod: 'stripe',
                stripeSessionId: session.id,
                couponCode: couponCode || null,
            },
        });
        const orderItems = [];
        for (const item of items) {
            if (item.type === 'GLOBAL_SUBSCRIPTION' || item.globalPlanId) {
                const plan = await database_1.default.globalPlan.findUnique({ where: { id: item.globalPlanId } });
                if (plan) {
                    const start = new Date();
                    await database_1.default.globalSubscription.create({
                        data: {
                            studentId: userId,
                            planId: plan.id,
                            tenantId: plan.tenantId ?? (0, tenant_context_1.getTenantId)() ?? undefined,
                            startDate: start,
                            endDate: (0, student_access_policy_1.computeSubscriptionEndDate)(accessPolicy, plan.durationDays, start),
                            status: 'ACTIVE',
                        },
                    });
                    orderItems.push({
                        title: `Global Subscription - ${plan.name}`,
                        price: plan.price,
                        quantity: 1,
                    });
                }
            }
            else if (item.type === 'COURSE_SUBSCRIPTION' || item.coursePlanId) {
                const plan = await database_1.default.coursePlan.findUnique({ where: { id: item.coursePlanId } });
                if (plan) {
                    const start = new Date();
                    await database_1.default.courseSubscription.create({
                        data: {
                            studentId: userId,
                            courseId: plan.courseId,
                            planId: plan.id,
                            tenantId: plan.tenantId ?? (0, tenant_context_1.getTenantId)() ?? undefined,
                            startDate: start,
                            endDate: (0, student_access_policy_1.computeSubscriptionEndDate)(accessPolicy, plan.durationDays, start),
                            status: 'ACTIVE',
                        },
                    });
                    orderItems.push({
                        courseId: plan.courseId,
                        title: `Course Subscription - ${plan.name}`,
                        price: plan.price,
                        quantity: 1,
                    });
                }
            }
            else if (item.courseId) {
                const course = await database_1.default.course.findUnique({ where: { id: item.courseId } });
                if (course) {
                    orderItems.push({
                        courseId: course.id,
                        title: course.title,
                        price: course.discountPrice ?? course.price,
                        quantity: item.quantity ?? 1,
                    });
                }
            }
            else if (item.chapterId) {
                const chapter = await database_1.default.chapter.findUnique({
                    where: { id: item.chapterId },
                    include: { course: true },
                });
                if (chapter) {
                    orderItems.push({
                        courseId: chapter.courseId,
                        chapterId: chapter.id,
                        title: `${chapter.course.title} - ${chapter.title}`,
                        price: chapter.price ?? chapter.course.price,
                        quantity: item.quantity ?? 1,
                    });
                }
            }
            else if (item.lessonId) {
                await (0, platform_purchase_policy_1.assertPurchaseModeEnabled)('lesson');
                const lesson = await database_1.default.lesson.findUnique({
                    where: { id: item.lessonId },
                    include: { chapter: { include: { course: true } } },
                });
                if (lesson?.chapter?.courseId) {
                    const course = lesson.chapter.course;
                    orderItems.push({
                        courseId: lesson.chapter.courseId,
                        chapterId: lesson.chapterId,
                        lessonId: lesson.id,
                        title: `${course.title} - ${lesson.title}`,
                        price: lesson.price ?? lesson.chapter.price ?? course.price,
                        quantity: item.quantity ?? 1,
                    });
                }
            }
            else if (item.bundleId) {
                const bundle = await database_1.default.bundle.findUnique({
                    where: { id: item.bundleId },
                    include: { courses: true },
                });
                if (bundle) {
                    orderItems.push({
                        bundleId: bundle.id,
                        title: bundle.title,
                        price: bundle.price,
                        quantity: item.quantity ?? 1,
                    });
                }
            }
            else if (item.categoryId) {
                const category = await database_1.default.category.findUnique({ where: { id: item.categoryId } });
                if (category) {
                    const bundle = categoryBundleUnitPrice(category);
                    const courseRows = await (0, category_bundle_courses_1.getPublishedCoursesForCategoryBundle)(category);
                    if (courseRows.length === 0) {
                        throw new Error('This category has no published courses');
                    }
                    orderItems.push({
                        categoryId: category.id,
                        title: `${category.name} (category bundle)`,
                        price: bundle,
                        quantity: item.quantity ?? 1,
                    });
                }
            }
            else if (item.productId) {
                const product = await database_1.default.product.findUnique({
                    where: { id: item.productId },
                });
                if (product) {
                    orderItems.push({
                        productId: product.id,
                        title: product.title,
                        price: product.price,
                        quantity: item.quantity ?? 1,
                    });
                }
            }
        }
        for (const oi of orderItems) {
            await database_1.default.orderItem.create({
                data: {
                    orderId: order.id,
                    courseId: oi.courseId ?? null,
                    chapterId: oi.chapterId ?? null,
                    lessonId: oi.lessonId ?? null,
                    bundleId: oi.bundleId ?? null,
                    categoryId: oi.categoryId ?? null,
                    productId: oi.productId ?? null,
                    title: oi.title,
                    price: oi.price,
                    quantity: oi.quantity ?? 1,
                },
            });
        }
        const chapterIds = [...new Set(orderItems.filter((o) => o.chapterId && !o.lessonId).map((o) => o.chapterId))];
        for (const chapterId of chapterIds) {
            await database_1.default.chapterAccess.upsert({
                where: { userId_chapterId: { userId, chapterId } },
                create: { userId, chapterId, orderId: order.id, expiresAt: accessExpiresAt },
                update: { orderId: order.id, expiresAt: accessExpiresAt },
            });
        }
        const lessonIds = [...new Set(orderItems.filter((o) => o.lessonId).map((o) => o.lessonId))];
        for (const lessonId of lessonIds) {
            await database_1.default.lessonAccess.upsert({
                where: { userId_lessonId: { userId, lessonId } },
                create: { userId, lessonId, orderId: order.id, expiresAt: accessExpiresAt },
                update: { orderId: order.id, expiresAt: accessExpiresAt },
            });
        }
        for (const oi of orderItems.filter((o) => o.productId)) {
            const product = await database_1.default.product.findUnique({
                where: { id: oi.productId },
                select: { type: true, fileUrl: true },
            });
            if (product) {
                await database_1.default.productOrder.create({
                    data: {
                        productId: oi.productId,
                        userId,
                        quantity: oi.quantity ?? 1,
                        total: oi.price * (oi.quantity ?? 1),
                        status: 'completed',
                    },
                });
            }
        }
        // IMPORTANT: Chapter purchases should NOT enroll the student in the full course.
        // Only enroll for explicit course items (courseId set AND no chapterId) + bundles.
        const courseIds = [
            ...new Set(orderItems.filter((o) => o.courseId && !o.chapterId && !o.lessonId).map((o) => o.courseId)),
        ];
        const bundleCourseIds = await database_1.default.bundleCourse.findMany({
            where: { bundleId: { in: orderItems.filter((o) => o.bundleId).map((o) => o.bundleId) } },
            select: { courseId: true },
        });
        const categoryBundleCourseIds = [];
        for (const oi of orderItems.filter((o) => o.categoryId)) {
            const cat = await database_1.default.category.findUnique({ where: { id: oi.categoryId } });
            if (!cat)
                continue;
            const cs = await (0, category_bundle_courses_1.getPublishedCoursesForCategoryBundle)(cat);
            categoryBundleCourseIds.push(...cs.map((c) => c.id));
        }
        const allCourseIds = [
            ...new Set([...courseIds, ...bundleCourseIds.map((b) => b.courseId), ...categoryBundleCourseIds]),
        ];
        const categoryBundleCourseIdSet = new Set(categoryBundleCourseIds);
        const newEnrollments = [];
        for (const courseId of allCourseIds) {
            const existing = await database_1.default.enrollment.findUnique({
                where: { userId_courseId: { userId, courseId } },
            });
            const enrollmentSource = categoryBundleCourseIdSet.has(courseId) ? 'category_bundle' : 'purchase';
            const course = await database_1.default.course.findUnique({ where: { id: courseId }, select: { title: true, titleAr: true } });
            await database_1.default.enrollment.upsert({
                where: { userId_courseId: { userId, courseId } },
                create: { userId, courseId, source: enrollmentSource, expiresAt: accessExpiresAt },
                update: { status: 'ACTIVE', source: enrollmentSource, expiresAt: accessExpiresAt },
            });
            if (!existing && course) {
                newEnrollments.push({ courseId, title: course.title, titleAr: course.titleAr ?? undefined });
                await database_1.default.course.update({
                    where: { id: courseId },
                    data: { totalStudents: { increment: 1 } },
                });
            }
            else if (enrollmentSource === 'category_bundle' && existing && existing.source !== 'category_bundle') {
                await database_1.default.enrollment.update({
                    where: { userId_courseId: { userId, courseId } },
                    data: { source: 'category_bundle' },
                });
            }
        }
        Promise.resolve().then(() => __importStar(require('../../services/notification.service'))).then(({ notifyOrderCompleted, notifyEnrollment }) => {
            notifyOrderCompleted(userId, amountTotal, session.currency?.toUpperCase() ?? 'USD', 'ar').catch(() => { });
            for (const e of newEnrollments) {
                notifyEnrollment(userId, e.title, e.titleAr, 'ar').catch(() => { });
            }
        }).catch(() => { });
        await database_1.default.cartItem.deleteMany({ where: { userId } });
        if (couponCode) {
            await database_1.default.coupon.updateMany({
                where: { code: couponCode },
                data: { usedCount: { increment: 1 } },
            });
        }
        return order;
    },
    async getMyOrders(userId, query) {
        const { page, limit, skip } = (0, helpers_1.parsePagination)(query);
        const [orders, paymentRequests] = await Promise.all([
            database_1.default.order.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                include: {
                    items: {
                        include: {
                            course: { select: { id: true, title: true, slug: true } },
                            product: { select: { id: true, title: true, titleAr: true, type: true, fileUrl: true } },
                        },
                    },
                },
            }),
            database_1.default.paymentRequest.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                include: {
                    course: { select: { id: true, title: true, slug: true } },
                    product: { select: { id: true, title: true, titleAr: true, type: true, fileUrl: true } },
                },
            }),
        ]);
        const orderRows = orders.map((o) => ({
            ...o,
            source: 'order',
        }));
        const prRows = paymentRequests.map((p) => ({
            id: p.id,
            userId: p.userId,
            status: p.status,
            total: Number(p.amount),
            currency: 'USD',
            createdAt: p.createdAt,
            items: [
                {
                    id: p.id,
                    title: p.course?.title ?? p.product?.title ?? p.product?.titleAr ?? 'Item',
                    price: Number(p.amount),
                    quantity: 1,
                    course: p.course ? { id: p.course.id, title: p.course.title, slug: p.course.slug } : null,
                    product: p.product ?? null,
                },
            ],
            source: 'payment_request',
        }));
        const combined = [...orderRows, ...prRows].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        const total = combined.length;
        const paginated = combined.slice(skip, skip + limit);
        return { data: paginated, total, page, limit };
    },
    async getOrderById(orderId, userId, userRole) {
        const order = await database_1.default.order.findUnique({
            where: { id: orderId },
            include: {
                items: {
                    include: {
                        course: { select: { id: true, title: true, slug: true } },
                        bundle: { select: { id: true, title: true } },
                        product: { select: { id: true, title: true, titleAr: true, type: true, fileUrl: true } },
                    },
                },
            },
        });
        if (order) {
            if (order.userId !== userId && userRole !== 'ADMIN')
                return null;
            return order;
        }
        const pr = await database_1.default.paymentRequest.findUnique({
            where: { id: orderId },
            include: {
                course: { select: { id: true, title: true, slug: true } },
                product: { select: { id: true, title: true, titleAr: true, type: true, fileUrl: true } },
            },
        });
        if (!pr || pr.userId !== userId)
            return null;
        return {
            id: pr.id,
            status: pr.status,
            total: Number(pr.amount),
            currency: 'USD',
            createdAt: pr.createdAt,
            items: [
                {
                    id: pr.id,
                    title: pr.course?.title ?? pr.product?.title ?? pr.product?.titleAr ?? 'Item',
                    price: Number(pr.amount),
                    quantity: 1,
                    course: pr.course,
                    product: pr.product,
                },
            ],
        };
    },
    async getOrderBySessionId(sessionId, userId) {
        const order = await database_1.default.order.findFirst({
            where: { stripeSessionId: sessionId, userId },
            include: {
                items: {
                    include: {
                        course: { select: { id: true, title: true, slug: true } },
                        bundle: { select: { id: true, title: true } },
                        product: { select: { id: true, title: true, titleAr: true, type: true, fileUrl: true } },
                    },
                },
            },
        });
        return order;
    },
    /** Goals Targets live checkout via Fawaterak (Fawry / Vodafone Cash). */
    async createFawaterakCheckout(userId, input) {
        const gtTenant = await (0, goals_targets_1.getCurrentGoalsTargetsTenant)();
        if (!gtTenant || !(0, goals_targets_1.isGoalsTargetsLivePaymentsEnabled)(gtTenant.features)) {
            throw new Error('Fawaterak checkout is only available for Goals Targets with live payments enabled');
        }
        const cartItems = [];
        for (const item of input.items) {
            if (item.globalPlanId) {
                const plan = await database_1.default.globalPlan.findFirst({
                    where: { id: item.globalPlanId, tenantId: gtTenant.id, isActive: true },
                });
                if (!plan)
                    throw new Error('Global plan not found');
                cartItems.push({
                    name: `Goals Targets — ${plan.name}`,
                    price: plan.price,
                    quantity: item.quantity ?? 1,
                });
            }
            else if (item.courseId) {
                const course = await database_1.default.course.findFirst({
                    where: { id: item.courseId, status: 'PUBLISHED', tenantId: gtTenant.id },
                });
                if (!course)
                    throw new Error('Course not found');
                cartItems.push({
                    name: course.title,
                    price: course.discountPrice ?? course.price,
                    quantity: item.quantity ?? 1,
                });
            }
        }
        if (cartItems.length === 0)
            throw new Error('No valid items for Fawaterak checkout');
        return (0, fawaterak_service_1.createFawaterakInvoiceLink)({
            customer: {
                firstName: input.customer.firstName,
                lastName: input.customer.lastName || '.',
                email: input.customer.email,
                phone: input.customer.phone,
            },
            cartItems,
            currency: 'EGP',
            successUrl: input.successUrl,
            failUrl: input.failUrl,
            paymentMethod: input.paymentMethod,
        });
    },
};
//# sourceMappingURL=payments.service.js.map