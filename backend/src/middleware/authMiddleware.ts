import type { NextFunction, Request, Response } from 'express';
import { adminAuth, isFirebaseAdminConfigured } from '../config/firebaseAdmin';
import { AppError } from './errorHandler';

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  name: string | null;
  picture: string | null;
  emailVerified: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  if (!isFirebaseAdminConfigured || !adminAuth) {
    next(
      new AppError(
        503,
        'Firebase Admin SDK is not configured on the server.',
        'SERVICE_UNAVAILABLE',
      ),
    );
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(
      new AppError(
        401,
        'Missing or malformed Authorization header. Expected "Bearer <idToken>".',
        'UNAUTHORIZED',
      ),
    );
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    next(new AppError(401, 'Authentication token is empty.', 'UNAUTHORIZED'));
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken, true);
    req.user = {
      uid: decoded.uid,
      email: decoded.email ?? null,
      name: typeof decoded.name === 'string' ? decoded.name : null,
      picture: typeof decoded.picture === 'string' ? decoded.picture : null,
      emailVerified: Boolean(decoded.email_verified),
    };
    next();
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/id-token-expired') {
      next(new AppError(401, 'Firebase ID token has expired. Please sign in again.', 'TOKEN_EXPIRED'));
      return;
    }
    if (code === 'auth/id-token-revoked') {
      next(new AppError(401, 'Firebase ID token has been revoked.', 'TOKEN_REVOKED'));
      return;
    }
    next(new AppError(401, 'Invalid or unverifiable Firebase ID token.', 'INVALID_TOKEN'));
  }
}
