import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';

// ─── Profile Service ──────────────────────────────────────────────────────────

export async function getProfile(businessId: string) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
  });

  if (!business) {
    throw new HttpError('Business not found', 404);
  }

  return business;
}

export async function updateProfile(businessId: string, data: Record<string, unknown>) {
  const updatedBusiness = await prisma.business.update({
    where: { id: businessId },
    data: {
      ...data,
      updatedAt: new Date(),
    },
  });

  return updatedBusiness;
}

// ─── Trade Config Service ─────────────────────────────────────────────────────

export async function getTradeConfig(businessId: string) {
  const config = await prisma.tradeConfig.findUnique({
    where: { businessId },
  });

  if (!config) {
    throw new HttpError('Trade configuration not found', 404);
  }

  return config;
}

export async function updateTradeConfig(businessId: string, data: Record<string, unknown>) {
  const updatedConfig = await prisma.tradeConfig.update({
    where: { businessId },
    data: {
      ...data,
      updatedAt: new Date(),
    },
  });

  return updatedConfig;
}