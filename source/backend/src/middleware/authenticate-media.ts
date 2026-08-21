import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import prisma, { BYPASS_TENANT } from '../config/database';
import { ApiResponse } from '../utils/apiResponse';
import { shouldEnforceSingleDeviceForUser } from '../lib/platform-session-security';
import { userAllowedOnPlatform } from '../lib/platform-access';
import { AuthRequest } from './auth';

function readBearerToken(req: AuthRequest): string | null {
  const authHeader =
    (typeof req.headers.authorization === 'string' && req.headers.authorization) ||
    (typeof req.headers['x-authorization'] === 'string' && req.headers['x-authorization']) ||
    null;
  if (authHeader?.startsWith('Bearer ')) return authHeader.slice('Bearer '.length).trim() || null;
  const queryToken = req.query.token ?? req.query.access_token;
  if (typeof queryToken === 'string' && queryToken.trim()) return queryToken.trim();
  return null;
}

/** Auth for media streams — accepts Bearer header or `?token=` (required for HTML5 video). */
export const authenticateMedia = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = readBearerToken(req);
    if (!token) {
      return ApiResponse.unauthorized(res, 'No token provided');
    }

    const decoded = jwt.verify(token, env.jwtSecret) as { userId?: string; sv?: number };
    if (!decoded?.userId) {
      return ApiResponse.unauthorized(res, 'Invalid or expired token');
    }

    let user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, name: true, status: true, tenantId: true, sessionVersion: true },
    });

    if (!user) {
      user = await prisma.user.findFirst({
        where: { id: decoded.userId, ...BYPASS_TENANT },
        select: { id: true, email: true, role: true, name: true, status: true, tenantId: true, sessionVersion: true },
      });
    }

    const allowedStatuses = ['ACTIVE'];
    if (user?.role === 'TEACHER' || user?.role === 'INSTRUCTOR') allowedStatuses.push('PENDING_REVIEW');
    if (!user || !allowedStatuses.includes(user.status)) {
      return ApiResponse.unauthorized(res, 'Invalid or expired token');
    }

    if (await shouldEnforceSingleDeviceForUser(user)) {
      const sv = typeof decoded.sv === 'number' ? decoded.sv : null;
      if (sv === null || sv !== user.sessionVersion) {
        return ApiResponse.unauthorized(res, 'Invalid or expired token');
      }
    }

    if (user.role !== 'SUPER_ADMIN') {
      const allowed = await userAllowedOnPlatform(user, req);
      if (!allowed) {
        return ApiResponse.forbidden(res, 'Access denied for this platform');
      }
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      tenantId: user.tenantId,
    };
    next();
  } catch {
    return ApiResponse.unauthorized(res, 'Invalid or expired token');
  }
};
