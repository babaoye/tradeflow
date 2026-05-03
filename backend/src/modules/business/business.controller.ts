import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../../middleware/errorHandler';
import { getMe } from '../auth/auth.service';
import { getTradeConfig, updateTradeConfig } from './business.service';

// ─── Profile Handlers ─────────────────────────────────────────────────────────

export async function getProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = res.locals.user.id;
    const result = await getMe(userId);
    
    res.json({
      success: true,
      data: {
        business: result.business,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = res.locals.user.id;
    const { businessId } = res.locals.user;
    const data = req.body;

    // Validate input against schema
    const { updateBusinessProfileSchema } = await import('./business.schema');
    const parsed = updateBusinessProfileSchema.parse(data);

    // Update business profile
    const { prisma } = await import('../../config/database');
    const updatedBusiness = await prisma.business.update({
      where: { id: businessId },
      data: {
        ...parsed,
        updatedAt: new Date(),
      },
    });

    res.json({
      success: true,
      data: updatedBusiness,
      message: 'Business profile updated successfully',
    });
  } catch (error) {
    next(error);
  }
}

// ─── Trade Config Handlers ────────────────────────────────────────────────────

export async function getTradeConfigHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = res.locals.user.id;
    const { businessId } = res.locals.user;

    const { prisma } = await import('../../config/database');
    const tradeConfig = await prisma.tradeConfig.findUnique({
      where: { businessId },
    });

    if (!tradeConfig) {
      throw new HttpError('Trade configuration not found', 404);
    }

    res.json({
      success: true,
      data: tradeConfig,
    });
  } catch (error) {
    next(error);
  }
}

export async function getBookingConfigHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { prisma } = await import('../../config/database');
    const config = await prisma.tradeConfig.findUnique({ where: { businessId } });
    res.json({ success: true, data: config });
  } catch (error) {
    next(error);
  }
}

export async function updateBookingConfigHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { prisma } = await import('../../config/database');
    const updated = await prisma.tradeConfig.update({
      where: { businessId },
      data: { updatedAt: new Date() },
    });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function updateTradeConfigHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = res.locals.user.id;
    const { businessId } = res.locals.user;
    const data = req.body;

    // Validate input against schema
    const { updateTradeConfigSchema } = await import('./business.schema');
    const parsed = updateTradeConfigSchema.parse(data);

    // Update trade config
    const { prisma } = await import('../../config/database');
    const updatedConfig = await prisma.tradeConfig.update({
      where: { businessId },
      data: {
        ...parsed,
        updatedAt: new Date(),
      },
    });

    res.json({
      success: true,
      data: updatedConfig,
      message: 'Trade configuration updated successfully',
    });
  } catch (error) {
    next(error);
  }
}