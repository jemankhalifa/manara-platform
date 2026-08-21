import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import prisma, { BYPASS_TENANT } from '../config/database';
import { ApiResponse } from '../utils/apiResponse';
import { shouldEnforceSingleDeviceForUser } from '../lib/platform-session-security';
import { userAllowedOnPlatform } from '../lib/platform-access';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    name: string;
    tenantId?: string | null;
  };
}

function getBearerToken(req: Request): string | null {
  // Some proxies strip Authorization; clients also send X-Authorization as fallback.
  const raw =
    (typeof req.headers.authorization === 'string' && req.headers.authorization) ||
    (typeof req.headers['x-authorization'] === 'string' && req.headers['x-authorization']) ||
    null;
  if (!raw?.startsWith('Bearer ')) return null;
  const token = raw.slice('Bearer '.length).trim();
  return token || null;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = getBearerToken(req);
    if (!token) {
      return ApiResponse.unauthorized(res, 'No token provided');
    }
    const decoded = jwt.verify(token, env.jwtSecret) as any;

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

    // Students (when enabled per tenant): enforce single active device via sessionVersion
    if (await shouldEnforceSingleDeviceForUser(user)) {
      const sv = typeof decoded?.sv === 'number' ? decoded.sv : null;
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
  } catch (error) {
    return ApiResponse.unauthorized(res, 'Invalid or expired token');
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return ApiResponse.unauthorized(res);
    }
    if (req.user.role === 'SUPER_ADMIN') {
      return next();
    }
    if (!roles.includes(req.user.role)) {
      return ApiResponse.forbidden(res, 'Insufficient permissions');
    }
    next();
  };
};

export const authorizeSuperAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return ApiResponse.unauthorized(res);
  }
  if (req.user.role !== 'SUPER_ADMIN') {
    return ApiResponse.forbidden(res, 'Super admin access required');
  }
  next();
};

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  try {
    const token = getBearerToken(req);
    if (token) {
      const decoded = jwt.verify(token, env.jwtSecret) as any;
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true, name: true, tenantId: true },
      });
      if (user) {
        req.user = {
          id: user.id,
          email: user.email,
          role: user.role,
          name: user.name,
          tenantId: user.tenantId,
        };
      }
    }
  } catch {}
  next();
};
