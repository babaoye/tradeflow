import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';

// ─── Schedule Service ─────────────────────────────────────────────────────────

export async function getSchedule(
  businessId: string,
  startDate: string,
  endDate: string,
  technicianId?: string
) {
  const where: any = {
    businessId,
    scheduledStart: {
      gte: new Date(startDate),
      lte: new Date(endDate),
    },
    status: {
      in: ['scheduled', 'in_progress', 'on_hold'],
    },
  };

  if (technicianId) {
    where.assignedTo = technicianId;
  }

  const jobs = await prisma.job.findMany({
    where,
    include: {
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          email: true,
        },
      },
      assignedToUser: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
        },
      },
    },
    orderBy: {
      scheduledStart: 'asc',
    },
  });

  return jobs;
}

export async function checkConflict(
  businessId: string,
  technicianId: string,
  scheduledStart: string,
  scheduledEnd: string,
  excludeJobId?: string
) {
  const where: any = {
    businessId,
    assignedTo: technicianId,
    status: {
      in: ['scheduled', 'in_progress', 'on_hold'],
    },
    scheduledStart: {
      lte: new Date(scheduledEnd),
    },
    scheduledEnd: {
      gte: new Date(scheduledStart),
    },
  };

  if (excludeJobId) {
    where.id = { not: excludeJobId };
  }

  const conflictingJobs = await prisma.job.findMany({
    where,
  });

  return conflictingJobs.length > 0;
}

export async function getTechniciansLiveLocations(businessId: string) {
  const technicians = await prisma.user.findMany({
    where: {
      businessId,
      isActive: true,
      role: 'technician',
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
    },
  });

  const locations = await prisma.gpsLocation.findMany({
    where: {
      businessId,
      userId: { in: technicians.map((t) => t.id) },
    },
    orderBy: {
      recordedAt: 'desc',
    },
    distinct: ['userId'],
  });

  return technicians.map((tech) => {
    const location = locations.find((l) => l.userId === tech.id);
    return {
      ...tech,
      latitude: location?.latitude,
      longitude: location?.longitude,
      recordedAt: location?.recordedAt,
    };
  });
}

export async function getGPSHistory(businessId: string, userId: string, startDate: string, endDate: string) {
  const locations = await prisma.gpsLocation.findMany({
    where: {
      businessId,
      userId,
      recordedAt: {
        gte: new Date(startDate),
        lte: new Date(endDate),
      },
    },
    orderBy: {
      recordedAt: 'asc',
    },
  });

  return locations;
}

// ─── Time Entry Service ───────────────────────────────────────────────────────

export async function clockIn(
  userId: string,
  businessId: string,
  jobId: string,
  latitude: number,
  longitude: number
) {
  // Check if there's an existing open time entry for this job
  const existingEntry = await prisma.timeEntry.findFirst({
    where: {
      userId,
      jobId,
      clockOut: null,
    },
  });

  if (existingEntry) {
    throw new HttpError('You are already clocked in to this job', 400);
  }

  const timeEntry = await prisma.timeEntry.create({
    data: {
      userId,
      businessId,
      jobId,
      clockIn: new Date(),
      clockInLat: latitude,
      clockInLng: longitude,
      geofenceVerified: true, // For now, assume GPS check-in is verified
    },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },
    },
  });

  return timeEntry;
}

export async function clockOut(
  userId: string,
  timeEntryId: string,
  latitude: number,
  longitude: number,
  breakMinutes = 0
) {
  const timeEntry = await prisma.timeEntry.findUnique({
    where: { id: timeEntryId },
  });

  if (!timeEntry) {
    throw new HttpError('Time entry not found', 404);
  }

  if (timeEntry.userId !== userId) {
    throw new HttpError('You can only clock out your own time entries', 403);
  }

  if (timeEntry.clockOut) {
    throw new HttpError('This time entry is already closed', 400);
  }

  const clockOutTime = new Date();
  const clockInTime = new Date(timeEntry.clockIn);
  const totalMinutes = Math.round((clockOutTime.getTime() - clockInTime.getTime()) / 60000) - breakMinutes;

  // Sum all completed entries for this user today to detect overtime (threshold: 480 min / 8 hrs)
  const todayStart = new Date(clockOutTime);
  todayStart.setHours(0, 0, 0, 0);
  const todayEntries = await prisma.timeEntry.aggregate({
    where: {
      userId,
      id: { not: timeEntryId },
      clockOut: { not: null },
      clockIn: { gte: todayStart },
    },
    _sum: { totalMinutes: true },
  });
  const previousMinutes = todayEntries._sum.totalMinutes ?? 0;
  const isOvertime = previousMinutes + (totalMinutes > 0 ? totalMinutes : 0) > 480;

  const updatedEntry = await prisma.timeEntry.update({
    where: { id: timeEntryId },
    data: {
      clockOut: clockOutTime,
      clockOutLat: latitude,
      clockOutLng: longitude,
      breakMinutes,
      totalMinutes: totalMinutes > 0 ? totalMinutes : 0,
      isOvertime,
      geofenceVerified: true,
    },
    include: {
      job: {
        select: {
          id: true,
          title: true,
        },
      },
    },
  });

  return updatedEntry;
}

export async function getTimesheet(
  businessId: string,
  startDate: string,
  endDate: string,
  userId?: string
) {
  const where: any = {
    businessId,
    clockIn: {
      gte: new Date(startDate),
      lte: new Date(endDate),
    },
  };

  if (userId) {
    where.userId = userId;
  }

  const timeEntries = await prisma.timeEntry.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
        },
      },
      job: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },
    },
    orderBy: {
      clockIn: 'desc',
    },
  });

  return timeEntries;
}