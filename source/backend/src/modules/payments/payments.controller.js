"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentsController = void 0;
const client_1 = require("@prisma/client");
const apiResponse_1 = require("../../utils/apiResponse");
const payments_service_1 = require("./payments.service");
exports.paymentsController = {
    async createCheckoutSession(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const result = await payments_service_1.paymentsService.createCheckoutSession(req.user.id, req.body);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Checkout failed';
            return apiResponse_1.ApiResponse.badRequest(res, message);
        }
    },
    async createFawaterakCheckout(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const result = await payments_service_1.paymentsService.createFawaterakCheckout(req.user.id, req.body);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Fawaterak checkout failed';
            return apiResponse_1.ApiResponse.badRequest(res, message);
        }
    },
    async webhook(req, res) {
        try {
            const signature = req.headers['stripe-signature'];
            if (!signature)
                return apiResponse_1.ApiResponse.badRequest(res, 'Missing stripe-signature header');
            const rawBody = req.rawBody ?? (Buffer.isBuffer(req.body) ? req.body : null);
            if (!rawBody)
                return apiResponse_1.ApiResponse.badRequest(res, 'Raw body required for webhook verification. Use express.raw() for this route.');
            await payments_service_1.paymentsService.handleWebhook(rawBody, signature);
            return apiResponse_1.ApiResponse.success(res, { received: true });
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Webhook failed';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async getMyOrders(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const { page, limit, total, data } = await payments_service_1.paymentsService.getMyOrders(req.user.id, req.query);
            return apiResponse_1.ApiResponse.paginated(res, data, total, page, limit);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get orders', 500);
        }
    },
    async getOrderById(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const order = await payments_service_1.paymentsService.getOrderById(id, req.user.id, req.user.role);
            if (!order)
                return apiResponse_1.ApiResponse.notFound(res, 'Order not found');
            return apiResponse_1.ApiResponse.success(res, order);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get order', 500);
        }
    },
    async getOrderBySessionId(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const sessionId = req.query.session_id;
            if (!sessionId)
                return apiResponse_1.ApiResponse.badRequest(res, 'session_id required');
            const order = await payments_service_1.paymentsService.getOrderBySessionId(sessionId, req.user.id);
            if (!order)
                return apiResponse_1.ApiResponse.notFound(res, 'Order not found');
            return apiResponse_1.ApiResponse.success(res, order);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get order', 500);
        }
    },
    async getCart(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const cart = await payments_service_1.paymentsService.getCart(req.user.id);
            return apiResponse_1.ApiResponse.success(res, cart);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to get cart', 500);
        }
    },
    async addToCart(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const item = await payments_service_1.paymentsService.addToCart(req.user.id, req.body);
            return apiResponse_1.ApiResponse.created(res, item, 'Item added to cart');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to add to cart';
            return apiResponse_1.ApiResponse.badRequest(res, message);
        }
    },
    async removeFromCart(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const result = await payments_service_1.paymentsService.removeFromCart(req.user.id, id);
            if (!result)
                return apiResponse_1.ApiResponse.notFound(res, 'Cart item not found');
            return apiResponse_1.ApiResponse.success(res, null, 'Item removed from cart');
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to remove from cart', 500);
        }
    },
    async applyCoupon(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const result = await payments_service_1.paymentsService.applyCoupon(req.user.id, req.body.code);
            if (!result.valid)
                return apiResponse_1.ApiResponse.badRequest(res, result.message);
            return apiResponse_1.ApiResponse.success(res, result);
        }
        catch (err) {
            return apiResponse_1.ApiResponse.error(res, 'Failed to apply coupon', 500);
        }
    },
    async createPaymentRequest(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const { items } = req.body;
            if (!Array.isArray(items) || items.length === 0) {
                return apiResponse_1.ApiResponse.badRequest(res, 'Items required');
            }
            const mappedItems = items
                .filter((i) => i && typeof i === 'object')
                .map((i) => ({
                courseId: typeof i.courseId === 'string' ? i.courseId : undefined,
                chapterId: typeof i.chapterId === 'string' ? i.chapterId : undefined,
                lessonId: typeof i.lessonId === 'string' ? i.lessonId : undefined,
                categoryId: typeof i.categoryId === 'string' ? i.categoryId : undefined,
                productId: typeof i.productId === 'string' ? i.productId : undefined,
                globalPlanId: typeof i.globalPlanId === 'string' ? i.globalPlanId : undefined,
                quantity: typeof i.quantity === 'number' && i.quantity > 0 ? i.quantity : undefined,
            }))
                .filter((x) => x.courseId || x.productId || x.chapterId || x.lessonId || x.categoryId || x.globalPlanId);
            if (mappedItems.length === 0)
                return apiResponse_1.ApiResponse.badRequest(res, 'Valid items (course, product, chapter, lesson, category, or global plan) required');
            const paymentMethod = typeof req.body.paymentMethod === 'string' &&
                ['instapay', 'vodafone_cash', 'bank_transfer'].includes(req.body.paymentMethod)
                ? req.body.paymentMethod
                : undefined;
            const referenceCode = typeof req.body.referenceCode === 'string' ? req.body.referenceCode.trim() : undefined;
            const receiptUrl = typeof req.body.receiptUrl === 'string' ? req.body.receiptUrl.trim() : undefined;
            const result = await payments_service_1.paymentsService.createPaymentRequest(req.user.id, mappedItems, {
                paymentMethod,
                referenceCode,
                receiptUrl,
            });
            return apiResponse_1.ApiResponse.success(res, result, 'Request submitted. Awaiting admin approval.');
        }
        catch (err) {
            console.error('[createPaymentRequest]', err);
            const message = err instanceof Error ? err.message : 'Failed to create payment request';
            if (message.includes('Manual payment') ||
                message.includes('not configured') ||
                message.includes('reference') ||
                message.includes('receipt') ||
                message.includes('No payment request was created')) {
                return apiResponse_1.ApiResponse.badRequest(res, message);
            }
            const errStr = err instanceof Error ? err.message : String(err);
            const missingTenantIdCol = (err instanceof client_1.Prisma.PrismaClientKnownRequestError && err.code === 'P2022') ||
                (errStr.includes('Unknown column') && errStr.includes('tenantId'));
            if (missingTenantIdCol) {
                return apiResponse_1.ApiResponse.error(res, 'Database is missing the PaymentRequest.tenantId column. On the API server run: cd backend && npx prisma migrate deploy (or apply the SQL in prisma/migrations/20260511140000_payment_request_tenant/migration.sql).', 500);
            }
            return apiResponse_1.ApiResponse.error(res, 'Failed to create payment request', 500);
        }
    },
    async uploadPaymentReceipt(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            if (!req.file?.filename)
                return apiResponse_1.ApiResponse.badRequest(res, 'No file provided');
            const mime = (req.file.mimetype || '').toLowerCase();
            const isImage = mime.startsWith('image/');
            const isPdf = mime === 'application/pdf' || req.file.originalname?.toLowerCase().endsWith('.pdf');
            if (!isImage && !isPdf) {
                return apiResponse_1.ApiResponse.badRequest(res, 'Receipt must be an image or PDF');
            }
            const url = `/uploads/${req.file.filename}`;
            return apiResponse_1.ApiResponse.success(res, {
                url,
                mimeType: mime,
                kind: isPdf ? 'pdf' : 'image',
            });
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Upload failed';
            return apiResponse_1.ApiResponse.error(res, message, 400);
        }
    },
    async checkoutWithCoupon(req, res) {
        try {
            if (!req.user)
                return apiResponse_1.ApiResponse.unauthorized(res);
            const { code, items: bodyItems } = req.body;
            if (!code || typeof code !== 'string')
                return apiResponse_1.ApiResponse.badRequest(res, 'Coupon code required');
            const result = await payments_service_1.paymentsService.checkoutWithCoupon(req.user.id, code, bodyItems);
            return apiResponse_1.ApiResponse.success(res, result, 'Purchase completed with coupon');
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Coupon checkout failed';
            return apiResponse_1.ApiResponse.badRequest(res, message);
        }
    },
};
