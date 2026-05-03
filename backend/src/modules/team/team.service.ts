import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';
import { sendEmail } from '../../services/email.service';
import { env } from '../../config/env';
import crypto from 'crypto';

export async function getTeam(businessId: string) {
  return prisma.user.findMany({
    where: { businessId },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
  });
}

// ─── 18.1 Invite — sends a real email with a set-password link ────────────────

export async function inviteUser(businessId: string, email: string, role: any, inviterName: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new HttpError('A user with this email already exists', 409);

  // Generate a secure one-time invite token (used as the initial reset token)
  const inviteToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(inviteToken).digest('hex');
  const expiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const user = await prisma.user.create({
    data: {
      businessId,
      email,
      role,
      passwordHash: hashedToken, // placeholder — user sets password via invite link
      resetToken: hashedToken,
      resetTokenExpiry: expiry,
      isActive: false, // activated when they set their password
    },
  });

  const inviteUrl = `${env.CORS_ORIGIN}/accept-invite?token=${inviteToken}`;

  await sendEmail({
    to: email,
    subject: `You've been invited to join TradeFlow`,
    html: `
      <div style="font-family:sans-serif;padding:20px;color:#333;">
        <h2>You've been invited!</h2>
        <p><strong>${inviterName}</strong> has invited you to join their team on TradeFlow as a <strong>${role}</strong>.</p>
        <p>Click the button below to set your password and get started:</p>
        <a href="${inviteUrl}" style="background-color:#4F46E5;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin:20px 0;">Accept Invitation</a>
        <p style="color:#888;font-size:13px;">This link expires in 7 days. If you did not expect this invitation, you can safely ignore this email.</p>
      </div>
    `,
    provider: 'smtp',
  });

  return { id: user.id, email: user.email, role: user.role };
}

// ─── 18.3 Update member role ──────────────────────────────────────────────────

export async function updateMemberRole(businessId: string, userId: string, role: any) {
  const user = await prisma.user.findFirst({ where: { id: userId, businessId } });
  if (!user) throw new HttpError('Team member not found', 404);
  return prisma.user.update({ where: { id: userId }, data: { role } });
}

// ─── 18.4 Availability — working hours & time-off ────────────────────────────

// Working hours are stored as a JSON blob on a lightweight key in the DB.
// We use the Notification model's `data` field as a per-user settings store
// until a dedicated UserAvailability model is added in a migration.
// For now we persist to a dedicated availability record via a raw upsert pattern.

export async function getAvailability(businessId: string, userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, businessId } });
  if (!user) throw new HttpError('Team member not found', 404);

  // Return default Mon–Fri 08:00–17:00 if not yet configured
  const defaultHours = ['monday','tuesday','wednesday','thursday','friday'].reduce((acc, day) => {
    acc[day] = { enabled: true, start: '08:00', end: '17:00' };
    return acc;
  }, {} as Record<string, { enabled: boolean; start: string; end: string }>);
  ['saturday','sunday'].forEach((d) => { defaultHours[d] = { enabled: false, start: '08:00', end: '17:00' }; });

  // Check for a stored availability notification record
  const stored = await (prisma as any).notification.findFirst({
    where: { businessId, userId, type: 'availability_config' },
    orderBy: { createdAt: 'desc' },
  });

  return {
    userId,
    workingHours: stored?.data ?? defaultHours,
  };
}

export async function updateAvailability(
  businessId: string,
  userId: string,
  workingHours: Record<string, { enabled: boolean; start: string; end: string }>
) {
  const user = await prisma.user.findFirst({ where: { id: userId, businessId } });
  if (!user) throw new HttpError('Team member not found', 404);

  // Upsert via notification record (type = availability_config)
  const existing = await (prisma as any).notification.findFirst({
    where: { businessId, userId, type: 'availability_config' },
  });

  if (existing) {
    await (prisma as any).notification.update({
      where: { id: existing.id },
      data: { data: workingHours, updatedAt: new Date() },
    });
  } else {
    await (prisma as any).notification.create({
      data: {
        businessId,
        userId,
        type: 'availability_config',
        title: 'Working Hours',
        body: 'Availability configuration',
        data: workingHours,
      },
    });
  }

  return { userId, workingHours };
}

// ─── 18.6 Technician performance report ──────────────────────────────────────

export async function getTechnicianPerformance(
  businessId: string,
  startDate?: string,
  endDate?: string
) {
  const now = new Date();
  const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
  const end = endDate ? new Date(endDate) : now;

  const technicians = await prisma.user.findMany({
    where: { businessId, role: 'technician', isActive: true },
    select: { id: true, firstName: true, lastName: true, email: true },
  });

  const results = await Promise.all(
    technicians.map(async (tech) => {
      const [jobsCompleted, jobsAssigned, timeEntries, invoices] = await Promise.all([
        prisma.job.count({
          where: { businessId, assignedTo: tech.id, status: 'completed', updatedAt: { gte: start, lte: end } },
        }),
        prisma.job.count({
          where: { businessId, assignedTo: tech.id, createdAt: { gte: start, lte: end } },
        }),
        prisma.timeEntry.aggregate({
          where: { userId: tech.id, clockIn: { gte: start, lte: end }, clockOut: { not: null } },
          _sum: { totalMinutes: true },
          _count: { id: true },
        }),
        prisma.invoice.aggregate({
          where: {
            businessId,
            status: { in: ['paid', 'partial'] },
            createdAt: { gte: start, lte: end },
            job: { assignedTo: tech.id },
          },
          _sum: { total: true },
        }),
      ]);

      const totalMinutes = timeEntries._sum.totalMinutes ?? 0;
      const completionRate = jobsAssigned > 0
        ? Math.round((jobsCompleted / jobsAssigned) * 10000) / 100
        : 0;

      return {
        userId: tech.id,
        name: `${tech.firstName ?? ''} ${tech.lastName ?? ''}`.trim(),
        email: tech.email,
        jobs_assigned: jobsAssigned,
        jobs_completed: jobsCompleted,
        completion_rate: completionRate,
        total_hours: Math.round((totalMinutes / 60) * 10) / 10,
        clock_in_count: timeEntries._count.id,
        revenue_generated: Number(invoices._sum.total ?? 0),
      };
    })
  );

  results.sort((a, b) => b.revenue_generated - a.revenue_generated);
  return results;
}
