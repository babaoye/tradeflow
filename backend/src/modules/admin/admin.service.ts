import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export async function getAllBusinesses() {
  return prisma.business.findMany({
    include: {
      _count: {
        select: { users: true, jobs: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
}

export async function getPlatformStats() {
  const [businessCount, userCount, jobCount] = await Promise.all([
    prisma.business.count(),
    prisma.user.count(),
    prisma.job.count()
  ]);

  return {
    totalBusinesses: businessCount,
    totalUsers: userCount,
    totalJobs: jobCount,
    systemStatus: 'healthy',
    lastUpdate: new Date().toISOString()
  };
}

export async function getBusinessAuditLogs(businessId: string, query: { search?: string; entityType?: string; page?: number; limit?: number }) {
  const { search, entityType, page = 1, limit = 20 } = query;
  const skip = (page - 1) * limit;

  const where: any = {
    businessId,
    ...(entityType && { entityType }),
    ...(search && {
      OR: [
        { action: { contains: search, mode: 'insensitive' } },
        { entityId: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    data: logs,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    }
  };
}

export const adminService = { getAllBusinesses, getPlatformStats, getBusinessAuditLogs };
