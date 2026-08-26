import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface UserPayload {
  uid: number;
  deviceId: string;
}

export interface AdminPayload {
  adminId: number;
  username: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UserPayload;
      admin?: AdminPayload;
    }
  }
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function unauthorized(res: Response): void {
  res.status(401).json({ error: 'unauthorized' });
}

/** Require a valid user JWT ({ uid, deviceId }); attaches it to req.user. */
export function userAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) return unauthorized(res);
  try {
    const payload = jwt.verify(token, config.JWT_SECRET) as Partial<UserPayload>;
    if (typeof payload.uid !== 'number' || typeof payload.deviceId !== 'string') {
      return unauthorized(res);
    }
    req.user = { uid: payload.uid, deviceId: payload.deviceId };
    next();
  } catch {
    unauthorized(res);
  }
}

/** Require a valid admin JWT ({ adminId, username }); attaches it to req.admin. */
export function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) return unauthorized(res);
  try {
    const payload = jwt.verify(token, config.JWT_SECRET) as Partial<AdminPayload>;
    if (typeof payload.adminId !== 'number' || typeof payload.username !== 'string') {
      return unauthorized(res);
    }
    req.admin = { adminId: payload.adminId, username: payload.username };
    next();
  } catch {
    unauthorized(res);
  }
}
