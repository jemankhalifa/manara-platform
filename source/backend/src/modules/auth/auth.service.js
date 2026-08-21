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
exports.authService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const uuid_1 = require("uuid");
const database_1 = __importDefault(require("../../config/database"));
const env_1 = require("../../config/env");
const registration_restrictions_1 = require("../../config/registration-restrictions");
const tenant_context_1 = require("../../config/tenant-context");
const tmcedu_1 = require("../../lib/tmcedu");
const drmohamed_waleed_1 = require("../../lib/drmohamed-waleed");
const email_service_1 = require("../../services/email.service");
const student_grade_1 = require("../../lib/student-grade");
const platform_session_security_1 = require("../../lib/platform-session-security");
const access_codes_feature_1 = require("../../lib/access-codes-feature");
const access_code_enrollments_1 = require("../categories/access-code-enrollments");
const goals_targets_trial_service_1 = require("../../services/goals-targets-trial.service");
const student_profile_xp_1 = require("../../lib/student-profile-xp");
const gamification_engine_service_1 = require("../gamification/gamification-engine.service");
const SALT_ROUNDS = 10;
function normalizeAccessCode(code) {
    return code.trim().toUpperCase().replace(/\s+/g, '');
}
function sanitizeUser(user) {
    const result = {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        phone: user.phone,
        city: user.city,
        country: user.country,
        bio: user.bio,
        role: user.role,
        status: user.status,
        emailVerified: user.emailVerified,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
        tenantId: user.tenantId,
    };
    if (user.role === 'INSTRUCTOR' && user.instructorProfile) {
        result.verified = user.instructorProfile.verified;
    }
    else if (user.role === 'TEACHER' && user.teacherProfile) {
        result.verified = user.teacherProfile.verified;
    }
    if (user.role === 'STUDENT' && user.studentProfile) {
        result.parentPhone = user.studentProfile.parentPhone ?? null;
    }
    return result;
}
function generateTokens(userId, sessionVersion) {
    const accessToken = jsonwebtoken_1.default.sign({ userId, ...(typeof sessionVersion === 'number' ? { sv: sessionVersion } : {}) }, env_1.env.jwtSecret, { expiresIn: env_1.env.jwtExpiresIn });
    const refreshToken = jsonwebtoken_1.default.sign({ userId, jti: (0, uuid_1.v4)(), ...(typeof sessionVersion === 'number' ? { sv: sessionVersion } : {}) }, env_1.env.jwtRefreshSecret, { expiresIn: env_1.env.jwtRefreshExpiresIn });
    return {
        accessToken,
        refreshToken,
        expiresIn: env_1.env.jwtExpiresIn,
    };
}
async function storeRefreshToken(userId, token) {
    const decoded = jsonwebtoken_1.default.decode(token);
    const expiresAt = decoded?.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await database_1.default.refreshToken.create({
        data: {
            token,
            userId,
            expiresAt,
        },
    });
}
exports.authService = {
    async register(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (tenantId) {
            const registrationEnabled = await (0, access_codes_feature_1.isRegistrationEnabledForTenant)(tenantId);
            if (!registrationEnabled) {
                throw Object.assign(new Error('Registration is currently disabled'), { statusCode: 403 });
            }
        }
        const emailLower = input.email?.toLowerCase();
        const phoneTrimmed = input.phone?.trim();
        if (emailLower) {
            const existing = await database_1.default.user.findFirst({ where: { email: emailLower } });
            if (existing)
                throw new Error('Email already registered');
        }
        if (phoneTrimmed) {
            const existing = await database_1.default.user.findFirst({ where: { phone: phoneTrimmed } });
            if (existing)
                throw new Error('Phone number already registered');
        }
        const role = input.role;
        if (tenantId && role !== 'STUDENT') {
            const tenant = await database_1.default.tenant.findUnique({
                where: { id: tenantId },
                select: { subdomain: true },
            });
            if (tenant && (0, registration_restrictions_1.isStudentOnlyRegistrationSubdomain)(tenant.subdomain)) {
                throw new Error('This platform only accepts student registration');
            }
        }
        const hashedPassword = await bcryptjs_1.default.hash(input.password, SALT_ROUNDS);
        const isTeacherOrInstructor = role === 'TEACHER' || role === 'INSTRUCTOR';
        const isStudent = role === 'STUDENT';
        const tmceduTenant = tenantId ? await (0, tmcedu_1.getCurrentTmceduTenant)() : null;
        let studentGrade;
        if (isStudent && tmceduTenant) {
            const normalized = (0, student_grade_1.normalizeStudentGradeInput)(input.grade);
            if (!normalized) {
                throw Object.assign(new Error('School grade is required'), { statusCode: 400 });
            }
            studentGrade = normalized;
        }
        const drMohamedTenant = tenantId ? await (0, drmohamed_waleed_1.getCurrentDrMohamedWaleedTenant)() : null;
        let studentParentPhone = (0, drmohamed_waleed_1.normalizeParentPhoneInput)(input.parentPhone);
        if (isStudent && drMohamedTenant && !studentParentPhone) {
            throw Object.assign(new Error('Parent phone number is required'), { statusCode: 400 });
        }
        if (!isStudent)
            studentParentPhone = null;
        const singleDeviceOnRegister = isStudent && tenantId ? await (0, platform_session_security_1.isSingleDeviceSessionEnabled)(tenantId) : false;
        const user = await database_1.default.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                    email: emailLower || `phone_${phoneTrimmed}@placeholder.local`,
                    password: hashedPassword,
                    name: input.name,
                    phone: phoneTrimmed || undefined,
                    role,
                    status: isTeacherOrInstructor ? 'PENDING_REVIEW' : 'ACTIVE',
                    ...(singleDeviceOnRegister ? { sessionVersion: 1 } : {}),
                },
            });
            switch (role) {
                case 'INSTRUCTOR':
                    await tx.instructorProfile.create({ data: { userId: newUser.id } });
                    break;
                case 'TEACHER':
                    await tx.teacherProfile.create({ data: { userId: newUser.id } });
                    break;
                case 'STUDENT':
                    await tx.studentProfile.create({
                        data: {
                            userId: newUser.id,
                            ...(studentGrade ? { grade: studentGrade } : {}),
                            ...(studentParentPhone ? { parentPhone: studentParentPhone } : {}),
                        },
                    });
                    break;
                case 'PARENT':
                    await tx.parentProfile.create({ data: { userId: newUser.id } });
                    if (input.childContact) {
                        const child = await tx.user.findFirst({
                            where: {
                                OR: [
                                    { email: input.childContact.toLowerCase() },
                                    { phone: input.childContact },
                                ],
                                role: 'STUDENT',
                            },
                        });
                        if (child) {
                            await tx.parentChild.create({
                                data: { parentId: newUser.id, childId: child.id },
                            });
                        }
                    }
                    break;
            }
            return newUser;
        });
        const tokens = generateTokens(user.id, singleDeviceOnRegister ? 1 : undefined);
        await storeRefreshToken(user.id, tokens.refreshToken);
        const fullUser = await database_1.default.user.findUniqueOrThrow({
            where: { id: user.id },
            select: {
                id: true, email: true, name: true, avatar: true, phone: true,
                city: true, country: true, bio: true, role: true, status: true,
                emailVerified: true, lastLoginAt: true, createdAt: true, tenantId: true,
                instructorProfile: { select: { verified: true } },
                teacherProfile: { select: { verified: true } },
            },
        });
        if (fullUser.role === 'STUDENT') {
            (0, student_profile_xp_1.checkStudentProfileXp)(fullUser.id, fullUser.tenantId).catch(() => { });
        }
        return {
            user: sanitizeUser(fullUser),
            tokens,
        };
    },
    async lookupStudent(emailOrPhone) {
        const q = emailOrPhone?.trim();
        if (!q)
            return null;
        const isEmail = q.includes('@');
        const { getTenantId } = await Promise.resolve().then(() => __importStar(require('../../config/tenant-context')));
        const tenantId = getTenantId();
        const user = await database_1.default.user.findFirst({
            where: {
                ...(isEmail ? { email: q.toLowerCase() } : { phone: q }),
                role: 'STUDENT',
                ...(tenantId ? { tenantId } : {}),
            },
            select: { id: true, name: true, email: true },
        });
        return user;
    },
    async login(input) {
        const identifier = input.email?.toLowerCase() || input.phone?.trim();
        if (!identifier)
            throw new Error('Email or phone is required');
        let user;
        if (input.phone) {
            user = await database_1.default.user.findFirst({ where: { phone: input.phone.trim() } });
        }
        else {
            const { findLoginUserByEmail } = await Promise.resolve().then(() => __importStar(require('../../lib/platform-access')));
            user = await findLoginUserByEmail(identifier);
        }
        if (!user)
            throw new Error('Invalid credentials');
        const allowedStatuses = ['ACTIVE'];
        if (user.role === 'TEACHER' || user.role === 'INSTRUCTOR')
            allowedStatuses.push('PENDING_REVIEW');
        if (user.role === 'ADMIN')
            allowedStatuses.push(user.status);
        if (!allowedStatuses.includes(user.status))
            throw new Error('Account is not active');
        const valid = await bcryptjs_1.default.compare(input.password, user.password);
        if (!valid)
            throw new Error('Invalid credentials');
        const hadPriorLogin = Boolean(user.lastLoginAt);
        // Students (when enabled per tenant): rotate sessionVersion to enforce single-device session.
        let nextSessionVersion = undefined;
        const enforceSingleDevice = user.role === 'STUDENT' && (await (0, platform_session_security_1.isSingleDeviceSessionEnabled)(user.tenantId));
        if (enforceSingleDevice) {
            const updated = await database_1.default.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date(), sessionVersion: { increment: 1 } },
                select: { sessionVersion: true },
            });
            nextSessionVersion = updated.sessionVersion;
            await (0, goals_targets_trial_service_1.maybeStartTrialOnFirstLogin)(user.id, hadPriorLogin).catch(() => { });
            await database_1.default.refreshToken.deleteMany({ where: { userId: user.id } });
        }
        else if (user.role === 'STUDENT') {
            await database_1.default.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date() },
            });
            await (0, goals_targets_trial_service_1.maybeStartTrialOnFirstLogin)(user.id, hadPriorLogin).catch(() => { });
        }
        else {
            await database_1.default.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date() },
            });
        }
        const tokens = generateTokens(user.id, nextSessionVersion);
        await storeRefreshToken(user.id, tokens.refreshToken);
        const fullUser = await database_1.default.user.findUniqueOrThrow({
            where: { id: user.id },
            select: {
                id: true, email: true, name: true, avatar: true, phone: true,
                city: true, country: true, bio: true, role: true, status: true,
                emailVerified: true, lastLoginAt: true, createdAt: true, tenantId: true,
                instructorProfile: { select: { verified: true } },
                teacherProfile: { select: { verified: true } },
            },
        });
        if (fullUser.role === 'STUDENT') {
            Promise.resolve().then(() => __importStar(require('../gamification/gamification-engine.service'))).then(({ triggerGamificationEvent }) => {
                triggerGamificationEvent(fullUser.id, 'DAILY_LOGIN', { tenantId: fullUser.tenantId });
            }).catch(() => { });
            database_1.default.activityLog.create({
                data: {
                    userId: fullUser.id,
                    action: 'LOGIN',
                    entity: 'User',
                    entityId: fullUser.id,
                    tenantId: fullUser.tenantId || null,
                    details: JSON.stringify({ method: 'password' }),
                },
            }).catch(() => { });
        }
        return {
            user: sanitizeUser(fullUser),
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        };
    },
    async loginWithCode(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId) {
            throw Object.assign(new Error('Tenant context required'), { statusCode: 400 });
        }
        const enabled = await (0, access_codes_feature_1.isAccessCodesEnabledForTenant)(tenantId);
        if (!enabled) {
            throw Object.assign(new Error('Access code login is not enabled'), { statusCode: 403 });
        }
        const normalizedCode = normalizeAccessCode(input.code);
        if (!normalizedCode) {
            throw new Error('Invalid access code');
        }
        const accessCode = await database_1.default.accessLoginCode.findFirst({
            where: { code: normalizedCode, tenantId },
        });
        if (!accessCode || !accessCode.isActive) {
            throw new Error('Invalid access code');
        }
        if (accessCode.expiresAt && accessCode.expiresAt < new Date()) {
            throw new Error('Access code has expired');
        }
        if (accessCode.maxUses != null && accessCode.usedCount >= accessCode.maxUses) {
            throw new Error('Access code has reached maximum uses');
        }
        let userId = accessCode.userId;
        if (!userId) {
            const singleDeviceOnRegister = await (0, platform_session_security_1.isSingleDeviceSessionEnabled)(tenantId);
            const randomPassword = await bcryptjs_1.default.hash((0, uuid_1.v4)(), SALT_ROUNDS);
            const created = await database_1.default.$transaction(async (tx) => {
                const fresh = await tx.accessLoginCode.findUniqueOrThrow({ where: { id: accessCode.id } });
                if (fresh.maxUses != null && fresh.usedCount >= fresh.maxUses) {
                    throw new Error('Access code has reached maximum uses');
                }
                const newUser = await tx.user.create({
                    data: {
                        email: `access_${(0, uuid_1.v4)()}@placeholder.local`,
                        password: randomPassword,
                        name: fresh.label?.trim() || 'Student',
                        role: 'STUDENT',
                        status: 'ACTIVE',
                        ...(singleDeviceOnRegister ? { sessionVersion: 1 } : {}),
                    },
                });
                await tx.studentProfile.create({ data: { userId: newUser.id } });
                await tx.accessLoginCode.update({
                    where: { id: fresh.id },
                    data: { userId: newUser.id, usedCount: { increment: 1 } },
                });
                await (0, access_code_enrollments_1.enrollUserFromAccessLoginCode)(tx, newUser.id, fresh.id);
                return newUser.id;
            });
            userId = created;
        }
        else {
            await database_1.default.accessLoginCode.update({
                where: { id: accessCode.id },
                data: { usedCount: { increment: 1 } },
            });
        }
        const user = await database_1.default.user.findUniqueOrThrow({ where: { id: userId } });
        if (user.status !== 'ACTIVE') {
            throw new Error('Account is not active');
        }
        const hadPriorLogin = Boolean(user.lastLoginAt);
        let nextSessionVersion;
        const enforceSingleDevice = user.role === 'STUDENT' && (await (0, platform_session_security_1.isSingleDeviceSessionEnabled)(user.tenantId));
        if (enforceSingleDevice) {
            const updated = await database_1.default.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date(), sessionVersion: { increment: 1 } },
                select: { sessionVersion: true },
            });
            nextSessionVersion = updated.sessionVersion;
            await (0, goals_targets_trial_service_1.maybeStartTrialOnFirstLogin)(user.id, hadPriorLogin).catch(() => { });
            await database_1.default.refreshToken.deleteMany({ where: { userId: user.id } });
        }
        else if (user.role === 'STUDENT') {
            await database_1.default.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date() },
            });
            await (0, goals_targets_trial_service_1.maybeStartTrialOnFirstLogin)(user.id, hadPriorLogin).catch(() => { });
        }
        else {
            await database_1.default.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date() },
            });
        }
        const tokens = generateTokens(user.id, nextSessionVersion);
        await storeRefreshToken(user.id, tokens.refreshToken);
        const fullUser = await database_1.default.user.findUniqueOrThrow({
            where: { id: user.id },
            select: {
                id: true, email: true, name: true, avatar: true, phone: true,
                city: true, country: true, bio: true, role: true, status: true,
                emailVerified: true, lastLoginAt: true, createdAt: true, tenantId: true,
                instructorProfile: { select: { verified: true } },
                teacherProfile: { select: { verified: true } },
            },
        });
        if (fullUser.role === 'STUDENT') {
            (0, student_profile_xp_1.checkStudentProfileXp)(fullUser.id, fullUser.tenantId).catch(() => { });
            Promise.resolve().then(() => __importStar(require('../gamification/gamification-engine.service'))).then(({ triggerGamificationEvent }) => {
                triggerGamificationEvent(fullUser.id, 'DAILY_LOGIN', { tenantId: fullUser.tenantId });
            }).catch(() => { });
            database_1.default.activityLog.create({
                data: {
                    userId: fullUser.id,
                    action: 'LOGIN',
                    entity: 'User',
                    entityId: fullUser.id,
                    tenantId: fullUser.tenantId || null,
                    details: JSON.stringify({ method: 'code' }),
                },
            }).catch(() => { });
        }
        return {
            user: sanitizeUser(fullUser),
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        };
    },
    async refresh(input) {
        const decoded = jsonwebtoken_1.default.verify(input.refreshToken, env_1.env.jwtRefreshSecret);
        const stored = await database_1.default.refreshToken.findUnique({
            where: { token: input.refreshToken },
            include: { user: true },
        });
        if (!stored || stored.expiresAt < new Date() || stored.userId !== decoded.userId) {
            throw new Error('Invalid or expired refresh token');
        }
        const enforceSingleDevice = stored.user.role === 'STUDENT' &&
            (await (0, platform_session_security_1.isSingleDeviceSessionEnabled)(stored.user.tenantId));
        if (enforceSingleDevice) {
            if (typeof decoded.sv !== 'number' || decoded.sv !== stored.user.sessionVersion) {
                throw new Error('Invalid or expired refresh token');
            }
        }
        await database_1.default.refreshToken.delete({
            where: { id: stored.id },
        });
        const tokens = generateTokens(decoded.userId, enforceSingleDevice ? stored.user.sessionVersion : undefined);
        await storeRefreshToken(decoded.userId, tokens.refreshToken);
        return tokens;
    },
    async forgotPassword(input, requestHost) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId)
            return;
        const tenant = await database_1.default.tenant.findUnique({
            where: { id: tenantId },
            select: { id: true, subdomain: true, name: true, customDomain: true },
        });
        if (!tenant || !(0, tmcedu_1.isTmceduTenantRecord)(tenant)) {
            return;
        }
        const email = input.email.trim().toLowerCase();
        const user = await database_1.default.user.findFirst({
            where: { tenantId, email, status: 'ACTIVE' },
            select: { id: true, email: true, name: true },
        });
        if (!user)
            return;
        const token = jsonwebtoken_1.default.sign({ sub: user.id, tid: tenantId, purpose: 'password_reset' }, env_1.env.jwtSecret, { expiresIn: '1h' });
        const protocol = process.env.BASE_PROTOCOL || 'https';
        const host = (requestHost || `${tenant.subdomain}.e.anmka.com`).replace(/:\d+$/, '');
        const resetUrl = `${protocol}://${host}/reset-password?token=${encodeURIComponent(token)}`;
        const subject = 'Reset your password — TmcMakers.com';
        const text = [
            `Hello ${user.name || ''},`,
            '',
            'We received a request to reset your password.',
            `Open this link to choose a new password (valid for 1 hour):`,
            resetUrl,
            '',
            'If you did not request this, you can ignore this email.',
        ].join('\n');
        const html = `
      <p>Hello ${user.name || ''},</p>
      <p>We received a request to reset your password.</p>
      <p><a href="${resetUrl}">Reset your password</a> (link valid for 1 hour)</p>
      <p>If you did not request this, you can ignore this email.</p>
    `;
        const result = await (0, email_service_1.sendTenantEmail)(tenantId, {
            to: user.email,
            subject,
            text,
            html,
        });
        if (!result.sent) {
            throw Object.assign(new Error(result.error || 'Failed to send reset email'), { statusCode: 500 });
        }
    },
    async resetPasswordWithToken(input) {
        const tenantId = (0, tenant_context_1.getTenantId)();
        if (!tenantId) {
            throw Object.assign(new Error('Invalid reset link'), { statusCode: 400 });
        }
        const tenant = await database_1.default.tenant.findUnique({
            where: { id: tenantId },
            select: { id: true, subdomain: true, name: true, customDomain: true },
        });
        if (!tenant || !(0, tmcedu_1.isTmceduTenantRecord)(tenant)) {
            throw Object.assign(new Error('Password reset is not available'), { statusCode: 403 });
        }
        let payload;
        try {
            payload = jsonwebtoken_1.default.verify(input.token, env_1.env.jwtSecret);
        }
        catch {
            throw Object.assign(new Error('Invalid or expired reset link'), { statusCode: 400 });
        }
        if (payload.purpose !== 'password_reset' || payload.tid !== tenantId || !payload.sub) {
            throw Object.assign(new Error('Invalid reset link'), { statusCode: 400 });
        }
        const user = await database_1.default.user.findFirst({
            where: { id: payload.sub, tenantId, status: 'ACTIVE' },
            select: { id: true },
        });
        if (!user) {
            throw Object.assign(new Error('Invalid reset link'), { statusCode: 400 });
        }
        const hashedPassword = await bcryptjs_1.default.hash(input.newPassword, SALT_ROUNDS);
        await database_1.default.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                sessionVersion: { increment: 1 },
            },
        });
        await database_1.default.refreshToken.deleteMany({ where: { userId: user.id } });
    },
    async logout(input) {
        await database_1.default.refreshToken.deleteMany({
            where: { token: input.refreshToken },
        });
    },
    async getMe(userId) {
        const user = await database_1.default.user.findUniqueOrThrow({
            where: { id: userId },
            select: {
                id: true, email: true, name: true, avatar: true, phone: true,
                city: true, country: true, bio: true, role: true, status: true,
                emailVerified: true, lastLoginAt: true, createdAt: true, tenantId: true,
                instructorProfile: { select: { verified: true } },
                teacherProfile: { select: { verified: true } },
                studentProfile: { select: { parentPhone: true } },
            },
        });
        return sanitizeUser(user);
    },
    async updateMe(userId, input) {
        const user = await database_1.default.user.update({
            where: { id: userId },
            data: {
                ...(input.name !== undefined && { name: input.name }),
                ...(input.phone !== undefined && { phone: input.phone }),
                ...(input.city !== undefined && { city: input.city }),
                ...(input.country !== undefined && { country: input.country }),
                ...(input.bio !== undefined && { bio: input.bio }),
                ...(input.avatar !== undefined && input.avatar !== '' && { avatar: input.avatar }),
            },
            select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
                phone: true,
                city: true,
                country: true,
                bio: true,
                role: true,
                status: true,
                emailVerified: true,
                lastLoginAt: true,
                createdAt: true,
                tenantId: true,
            },
        });
        if (input.parentPhone !== undefined && user.role === 'STUDENT') {
            const normalizedParentPhone = (0, drmohamed_waleed_1.normalizeParentPhoneInput)(input.parentPhone);
            await database_1.default.studentProfile.upsert({
                where: { userId },
                create: { userId, parentPhone: normalizedParentPhone },
                update: { parentPhone: normalizedParentPhone },
            });
        }
        const updated = sanitizeUser(user);
        (0, student_profile_xp_1.checkStudentProfileXp)(userId, user.tenantId).catch(() => { });
        return updated;
    },
    async changePassword(userId, input) {
        const user = await database_1.default.user.findUniqueOrThrow({
            where: { id: userId },
            select: { password: true },
        });
        const valid = await bcryptjs_1.default.compare(input.currentPassword, user.password);
        if (!valid) {
            throw new Error('Current password is incorrect');
        }
        const hashedPassword = await bcryptjs_1.default.hash(input.newPassword, SALT_ROUNDS);
        await database_1.default.user.update({
            where: { id: userId },
            data: { password: hashedPassword },
        });
        const profile = await database_1.default.user.findUnique({
            where: { id: userId },
            select: { tenantId: true },
        });
        if (profile?.tenantId) {
            (0, gamification_engine_service_1.triggerGamificationAction)(userId, 'UPLOAD_PASSWORD', { tenantId: profile.tenantId });
        }
    },
    async uploadAvatar(userId, filename) {
        const avatarPath = `uploads/${filename}`;
        const user = await database_1.default.user.update({
            where: { id: userId },
            data: { avatar: avatarPath },
            select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
                phone: true,
                city: true,
                country: true,
                bio: true,
                role: true,
                status: true,
                emailVerified: true,
                lastLoginAt: true,
                createdAt: true,
                tenantId: true,
            },
        });
        (0, student_profile_xp_1.checkStudentProfileXp)(userId, user.tenantId).catch(() => { });
        (0, gamification_engine_service_1.triggerGamificationAction)(userId, 'UPLOAD_PHOTO', { tenantId: user.tenantId ?? undefined });
        return sanitizeUser(user);
    },
};
