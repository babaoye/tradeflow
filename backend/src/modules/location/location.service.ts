import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';

export async function getLocations(businessId: string) {
  return prisma.location.findMany({
    where: { businessId },
    include: {
      _count: { select: { users: true, jobs: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function getLocationById(businessId: string, locationId: string) {
  const location = await prisma.location.findFirst({
    where: { id: locationId, businessId },
    include: {
      users: {
        where: { isActive: true },
        select: { id: true, firstName: true, lastName: true, role: true, email: true },
      },
      _count: { select: { jobs: true } },
    },
  });
  if (!location) throw new HttpError('Location not found', 404);
  return location;
}

export async function createLocation(businessId: string, data: {
  name: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
  latitude?: number;
  longitude?: number;
}) {
  return prisma.location.create({
    data: { ...data, businessId },
  });
}

export async function updateLocation(businessId: string, locationId: string, data: {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
  latitude?: number;
  longitude?: number;
  isActive?: boolean;
}) {
  const existing = await prisma.location.findFirst({ where: { id: locationId, businessId } });
  if (!existing) throw new HttpError('Location not found', 404);

  return prisma.location.update({
    where: { id: locationId },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteLocation(businessId: string, locationId: string) {
  const existing = await prisma.location.findFirst({ where: { id: locationId, businessId } });
  if (!existing) throw new HttpError('Location not found', 404);

  // Unassign users and jobs from this location before deleting
  await Promise.all([
    prisma.user.updateMany({ where: { locationId }, data: { locationId: null } }),
    prisma.job.updateMany({ where: { locationId }, data: { locationId: null } }),
  ]);

  return prisma.location.delete({ where: { id: locationId } });
}

export async function assignUserToLocation(businessId: string, locationId: string, userId: string) {
  const [location, user] = await Promise.all([
    prisma.location.findFirst({ where: { id: locationId, businessId } }),
    prisma.user.findFirst({ where: { id: userId, businessId } }),
  ]);
  if (!location) throw new HttpError('Location not found', 404);
  if (!user) throw new HttpError('User not found', 404);

  return prisma.user.update({ where: { id: userId }, data: { locationId } });
}

export async function removeUserFromLocation(businessId: string, userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, businessId } });
  if (!user) throw new HttpError('User not found', 404);
  return prisma.user.update({ where: { id: userId }, data: { locationId: null } });
}

export async function getJobsByLocation(businessId: string, locationId: string, filters: {
  status?: string;
  startDate?: string;
  endDate?: string;
} = {}) {
  const location = await prisma.location.findFirst({ where: { id: locationId, businessId } });
  if (!location) throw new HttpError('Location not found', 404);

  const where: any = { businessId, locationId };
  if (filters.status) where.status = filters.status;
  if (filters.startDate || filters.endDate) {
    where.scheduledStart = {};
    if (filters.startDate) where.scheduledStart.gte = new Date(filters.startDate);
    if (filters.endDate) where.scheduledStart.lte = new Date(filters.endDate);
  }

  return prisma.job.findMany({
    where,
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
      assignee: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { scheduledStart: 'asc' },
  });
}
