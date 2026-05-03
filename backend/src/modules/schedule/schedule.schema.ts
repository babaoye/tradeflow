import { z } from 'zod';

// ─── Get Schedule Query ───────────────────────────────────────────────────────

export const getScheduleQuerySchema = z.object({
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  technicianId: z.string().uuid('Invalid technician ID').optional(),
});

export type GetScheduleQuery = z.infer<typeof getScheduleQuerySchema>;

// ─── Conflict Detection ───────────────────────────────────────────────────────

export const checkConflictSchema = z.object({
  technicianId: z.string().uuid('Invalid technician ID'),
  scheduledStart: z.string().min(1, 'Start time is required'),
  scheduledEnd: z.string().min(1, 'End time is required'),
  excludeJobId: z.string().uuid('Invalid job ID').optional(),
});

export type CheckConflictInput = z.infer<typeof checkConflictSchema>;

// ─── Clock In/Out ─────────────────────────────────────────────────────────────

export const clockInSchema = z.object({
  jobId: z.string().uuid('Invalid job ID'),
  latitude: z.number().min(-90).max(90, 'Invalid latitude'),
  longitude: z.number().min(-180).max(180, 'Invalid longitude'),
});

export type ClockInInput = z.infer<typeof clockInSchema>;

export const clockOutSchema = z.object({
  timeEntryId: z.string().uuid('Invalid time entry ID'),
  latitude: z.number().min(-90).max(90, 'Invalid latitude'),
  longitude: z.number().min(-180).max(180, 'Invalid longitude'),
  breakMinutes: z.number().min(0).optional(),
});

export type ClockOutInput = z.infer<typeof clockOutSchema>;