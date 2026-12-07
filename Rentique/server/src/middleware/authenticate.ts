import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, type UserRole } from '../models/User.model.js';
import { ListerProfile } from '../models/ListerProfile.model.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  email: string;
  listerProfileId?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid Authorization header');
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;

    const user = await User.findById(decoded.sub).select('role email status').lean();
    if (!user) {
      throw new UnauthorizedError('User account no longer exists');
    }
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenError('Account is suspended');
    }

    const listerProfile = await ListerProfile.findOne({ user_id: user._id }).select('_id').lean();

    req.user = {
      id: String(user._id),
      role: user.role,
      email: user.email,
      listerProfileId: listerProfile ? String(listerProfile._id) : undefined,
    };

    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError || err instanceof jwt.TokenExpiredError) {
      next(new UnauthorizedError('Invalid or expired access token'));
      return;
    }
    next(err);
  }
}

export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    next();
    return;
  }
  try {
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    const user = await User.findById(decoded.sub).select('role email status').lean();
    if (user && user.status !== 'SUSPENDED') {
      const listerProfile = await ListerProfile.findOne({ user_id: user._id }).select('_id').lean();
      req.user = {
        id: String(user._id),
        role: user.role,
        email: user.email,
        listerProfileId: listerProfile ? String(listerProfile._id) : undefined,
      };
    }
  } catch {
    // Ignore invalid optional token for public routes
  }
  next();
}
