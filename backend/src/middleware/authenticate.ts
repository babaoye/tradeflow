import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { HttpError } from './errorHandler';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    businessId: string;
    email: string;
    role: string;
  };
}

export function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new HttpError('No token provided', 401);
    }

    const token = authHeader.slice(7); // Remove "Bearer " prefix

    const payload = verifyAccessToken(token);

    req.user = {
      id: payload.id as string,
      businessId: payload.businessId as string,
      email: payload.email as string,
      role: payload.role as string,
    };

    next();
  } catch (err) {
    if (err instanceof HttpError) {
      next(err);
    } else {
      next(new HttpError('Invalid or expired token', 401));
    }
  }
}
