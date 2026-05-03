import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './authenticate';
import { HttpError } from './errorHandler';

/**
 * Middleware factory that restricts access to users with specific roles.
 * Usage: requireRole('admin') or requireRole('admin', 'dispatcher')
 */
export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new HttpError('Authentication required', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new HttpError(
          `Access denied. Required role: ${roles.join(' or ')}`,
          403
        )
      );
    }

    next();
  };
}
