import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';
import { scheduleRecurringJob, stopRecurringJob } from '../../jobs/workers/recurring-jobs';
import { sendSms } from '../../services/sms.service';

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function createAuditLog(
  businessId: string,
  userId: string,
  action: string,
  entityId: string,
  changes?: Record<string, unknown> | null,
  ipAddress?: string
) {
  await prisma.auditLog.create({
    data: {
      businessId,
      userId,
      action,
      entityType: 'job',
      entityId,
      changes: changes ? (changes as any) : undefined,
      ipAddress: ipAddress ?? null,
    },
  });
}

async function validateCustomerBelongsToBusiness(businessId: string, customerId: string) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, businessId, isArchived: false },
  });
  if (!customer) {
    throw new HttpError('Customer not found or does not belong to this business', 400);
  }
  return customer;
}

async function validateAssigneeBelongsToBusiness(businessId: string, assignedTo: string) {
  const user = await prisma.user.findFirst({
    where: { id: assignedTo, businessId, isActive: true },
  });
  if (!user) {
    throw new HttpError('Assigned user not found or does not belong to this business', 400);
  }
  return user;
}

// ─── Job Service ──────────────────────────────────────────────────────────────

export async function createJob(
  businessId: string,
  createdBy: string,
  data: any,
  ipAddress?: string
) {
  // Validate customer belongs to business
  await validateCustomerBelongsToBusiness(businessId, data.customerId);

  // Validate assignee if provided
  if (data.assignedTo) {
    await validateAssigneeBelongsToBusiness(businessId, data.assignedTo);
  }

  const job = await prisma.job.create({
    data: {
      ...data,
      totalCost: data.totalCost != null ? Number(data.totalCost) : null,
      estimatedMargin: data.estimatedMargin != null ? Number(data.estimatedMargin) : null,
      businessId,
      createdBy,
      checklist: data.checklist || [],
    },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
      assignee: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  // Audit log
  await createAuditLog(businessId, createdBy, 'create', job.id, null, ipAddress);

  // Schedule recurring job if applicable
  if (job.isRecurring && job.recurrenceRule && job.recurrenceActive) {
    await scheduleRecurringJob(job.id, businessId, job.recurrenceRule);
  }

  return job;
}

export async function getJobs(businessId: string, filters: any = {}) {
  const where: any = { businessId };

  if (filters.status) where.status = filters.status;
  if (filters.customer_id) where.customerId = filters.customer_id;
  if (filters.assigned_to) where.assignedTo = filters.assigned_to;
  if (filters.job_type) where.jobType = { equals: filters.job_type, mode: 'insensitive' };
  if (filters.location_id) where.locationId = filters.location_id;

  if (filters.date_from || filters.date_to) {
    where.scheduledStart = {};
    if (filters.date_from) where.scheduledStart.gte = new Date(filters.date_from);
    if (filters.date_to) where.scheduledStart.lte = new Date(filters.date_to);
  }

  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: 'insensitive' } },
      { description: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  const page = Number(filters.page) || 1;
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const skip = (page - 1) * limit;

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: { scheduledStart: 'desc' },
      skip,
      take: limit,
      include: {
        customer: { select: { id: true, firstName: true, lastName: true } },
        assignee: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.job.count({ where }),
  ]);

  return {
    data: jobs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getJobById(businessId: string, jobId: string) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, businessId },
    include: {
      customer: true,
      assignee: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
      location: { select: { id: true, name: true, address: true, city: true } },
      attachments: {
        orderBy: { createdAt: 'desc' },
      },
      timeEntries: {
        orderBy: { clockIn: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
        },
      },
    },
  });

  if (!job) {
    throw new HttpError('Job not found', 404);
  }

  return job;
}

export async function updateJob(
  businessId: string,
  jobId: string,
  data: any,
  userId: string,
  ipAddress?: string
) {
  const existing = await getJobById(businessId, jobId);

  // Validate customer if being changed
  if (data.customerId && data.customerId !== existing.customerId) {
    await validateCustomerBelongsToBusiness(businessId, data.customerId);
  }

  // Validate assignee if being changed
  if (data.assignedTo && data.assignedTo !== existing.assignedTo) {
    await validateAssigneeBelongsToBusiness(businessId, data.assignedTo);
  }

  // Build changes diff for audit log
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of Object.keys(data)) {
    const existingVal = (existing as any)[key];
    const newVal = data[key];
    if (JSON.stringify(existingVal) !== JSON.stringify(newVal)) {
      changes[key] = { from: existingVal, to: newVal };
    }
  }

  const updatedJob = await prisma.job.update({
    where: { id: jobId },
    data: {
      ...data,
      updatedAt: new Date(),
    },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
      assignee: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  // Manage recurrence
  if (updatedJob.isRecurring && updatedJob.recurrenceRule && updatedJob.recurrenceActive) {
    await scheduleRecurringJob(updatedJob.id, businessId, updatedJob.recurrenceRule);
  } else {
    await stopRecurringJob(updatedJob.id);
  }

  // Audit log
  await createAuditLog(
    businessId,
    userId,
    'update',
    jobId,
    Object.keys(changes).length > 0 ? changes : null,
    ipAddress
  );

  return updatedJob;
}

export async function deleteJob(
  businessId: string,
  jobId: string,
  userId: string,
  ipAddress?: string
) {
  await getJobById(businessId, jobId);

  // Check for active time entries (no clock-out)
  const activeTimeEntries = await prisma.timeEntry.count({
    where: { jobId, clockOut: null },
  });

  if (activeTimeEntries > 0) {
    throw new HttpError(
      'Cannot delete job with active time entries. Please clock out all technicians first.',
      409
    );
  }

  // Audit log before deletion
  await createAuditLog(businessId, userId, 'delete', jobId, null, ipAddress);

  return await prisma.job.delete({
    where: { id: jobId },
  });
}

// ─── Status Transition Map ────────────────────────────────────────────────────

type JobStatusValue = 'unscheduled' | 'scheduled' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';

const VALID_TRANSITIONS: Record<JobStatusValue, JobStatusValue[]> = {
  unscheduled: ['scheduled', 'cancelled'],
  scheduled: ['unscheduled', 'in_progress', 'on_hold', 'cancelled'],
  in_progress: ['on_hold', 'completed', 'cancelled'],
  on_hold: ['in_progress', 'scheduled', 'cancelled'],
  completed: [],
  cancelled: [],
};

export async function updateJobStatus(
  businessId: string,
  jobId: string,
  status: JobStatusValue,
  userId: string,
  ipAddress?: string
) {
  const job = await getJobById(businessId, jobId);
  const currentStatus = job.status as JobStatusValue;

  // Validate the transition
  const allowedTransitions = VALID_TRANSITIONS[currentStatus];
  if (!allowedTransitions.includes(status)) {
    throw new HttpError(
      `Cannot transition job from '${currentStatus}' to '${status}'`,
      400
    );
  }

  // Build update data with side effects
  const updateData: any = { status, updatedAt: new Date() };

  if (currentStatus === 'scheduled' && status === 'in_progress') {
    // Only set actualStart if it hasn't been set before (e.g. first time starting)
    if (!job.actualStart) {
      updateData.actualStart = new Date();
    }
  } else if (currentStatus === 'on_hold' && status === 'in_progress') {
    // Resuming: We keep the original actualStart, but we could track resumedAt if needed.
    // For now, just ensure we don't accidentally wipe actualStart.
  } else if (status === 'completed') {
    updateData.actualEnd = new Date();
  }

  const updatedJob = await prisma.job.update({
    where: { id: jobId },
    data: updateData,
  });

  // SMS notification to customer for key status transitions
  if (status === 'in_progress' || status === 'completed') {
    try {
      const jobWithCustomer = await prisma.job.findUnique({
        where: { id: jobId },
        include: {
          customer: { select: { firstName: true, phone: true } },
          business: { select: { name: true } },
        },
      });
      if (jobWithCustomer?.customer.phone) {
        const msg = status === 'in_progress'
          ? `Hi ${jobWithCustomer.customer.firstName}, your technician from ${jobWithCustomer.business.name} is on the way for "${jobWithCustomer.title}". We'll see you soon!`
          : `Hi ${jobWithCustomer.customer.firstName}, your job "${jobWithCustomer.title}" with ${jobWithCustomer.business.name} has been completed. Thank you for your business!`;
        await sendSms(jobWithCustomer.customer.phone, msg);
      }
    } catch (smsErr) {
      console.error('[Job] Customer SMS notification failed:', smsErr);
    }
  }

  // Audit log
  await createAuditLog(
    businessId,
    userId,
    'status_change',
    jobId,
    { status: { from: currentStatus, to: status } },
    ipAddress
  );

  return updatedJob;
}

export async function updateJobChecklist(businessId: string, jobId: string, checklist: any) {
  await getJobById(businessId, jobId);

  return await prisma.job.update({
    where: { id: jobId },
    data: {
      checklist,
      updatedAt: new Date(),
    },
  });
}

export async function updateChecklistItem(
  businessId: string,
  jobId: string,
  itemId: string,
  completed: boolean
) {
  const job = await getJobById(businessId, jobId);

  const checklist = (job.checklist as Array<{ id: string; description: string; completed: boolean }>) ?? [];
  const itemIndex = checklist.findIndex((item) => item.id === itemId);

  if (itemIndex === -1) {
    throw new HttpError('Checklist item not found', 404);
  }

  const updatedChecklist = checklist.map((item, index) =>
    index === itemIndex ? { ...item, completed } : item
  );

  return await prisma.job.update({
    where: { id: jobId },
    data: {
      checklist: updatedChecklist,
      updatedAt: new Date(),
    },
  });
}

export async function getJobAuditLog(
  businessId: string,
  jobId: string,
  filters: { page?: number; limit?: number } = {}
) {
  // Verify the job exists and belongs to the business
  await getJobById(businessId, jobId);

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 50;
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      where: {
        businessId,
        entityType: 'job',
        entityId: jobId,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    }),
    prisma.auditLog.count({
      where: {
        businessId,
        entityType: 'job',
        entityId: jobId,
      },
    }),
  ]);

  return {
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function checkDuplicateJob(businessId: string, data: any) {
  const { customerId, title, scheduledStart } = data;

  const excludedStatuses = { notIn: ['completed', 'cancelled'] as ('completed' | 'cancelled')[] };

  // Match by customerId + title (case-insensitive)
  const titleMatches = await prisma.job.findMany({
    where: {
      businessId,
      customerId,
      title: { equals: title, mode: 'insensitive' },
      status: excludedStatuses,
    },
  });

  // Match by customerId + scheduledStart (same day, within 2 hours) if provided
  let scheduleMatches: typeof titleMatches = [];
  if (scheduledStart) {
    const targetDate = new Date(scheduledStart);
    const twoHoursBefore = new Date(targetDate.getTime() - 2 * 60 * 60 * 1000);
    const twoHoursAfter = new Date(targetDate.getTime() + 2 * 60 * 60 * 1000);

    // Also constrain to the same calendar day
    const dayStart = new Date(targetDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(targetDate);
    dayEnd.setHours(23, 59, 59, 999);

    scheduleMatches = await prisma.job.findMany({
      where: {
        businessId,
        customerId,
        status: excludedStatuses,
        scheduledStart: {
          gte: twoHoursBefore > dayStart ? twoHoursBefore : dayStart,
          lte: twoHoursAfter < dayEnd ? twoHoursAfter : dayEnd,
        },
      },
    });
  }

  // Merge and deduplicate by job id
  const seen = new Set<string>();
  const duplicates: typeof titleMatches = [];
  for (const job of [...titleMatches, ...scheduleMatches]) {
    if (!seen.has(job.id)) {
      seen.add(job.id);
      duplicates.push(job);
    }
  }

  return {
    duplicates,
    isDuplicate: duplicates.length > 0,
  };
}
