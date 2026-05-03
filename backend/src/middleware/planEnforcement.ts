import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { HttpError } from './errorHandler';

export const checkPlanLimit = (resource: 'users' | 'customers' | 'jobs') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const businessId = (req as any).user.businessId;
    const business = await prisma.business.findUnique({ 
      where: { id: businessId },
      include: { _count: { select: { users: true, customers: true, jobs: true } } }
    }) as any;

    if (!business) return next(new HttpError('Business not found', 404));

    const limits: Record<string, Record<string, number>> = {
      solo: { users: 1, customers: 500, jobs: 1000 },
      small_team: { users: 5, customers: 5000, jobs: 10000 },
      growing_team: { users: 10, customers: 999999, jobs: 999999 },
    };

    const currentPlan = business.subscriptionPlan.toLowerCase();
    const limit = limits[currentPlan]?.[resource];

    if (limit !== undefined) {
      const count = (business as any)._count[resource];
      if (count >= limit) {
        return next(new HttpError(`Plan limit reached for ${resource}. Please upgrade your plan.`, 403));
      }
    }

    next();
  };
};
