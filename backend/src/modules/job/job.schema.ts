import { z } from 'zod';

// ─── Create Job ───────────────────────────────────────────────────────────────

export const createJobSchema = z.object({
  customerId: z.string().uuid('Invalid customer ID'),
  quoteId: z.string().uuid('Invalid quote ID').optional().nullable(),
  assignedTo: z.string().uuid('Invalid user ID').optional().nullable(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  jobType: z.string().optional(),
  status: z
    .enum(['unscheduled', 'scheduled', 'in_progress', 'on_hold', 'completed', 'cancelled'])
    .optional(),
  scheduledStart: z.string().datetime().optional().nullable(),
  scheduledEnd: z.string().datetime().optional().nullable(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  checklist: z
    .array(
      z.object({
        id: z.string(),
        description: z.string(),
        completed: z.boolean().default(false),
      })
    )
    .optional(),
  notes: z.string().optional(),
  internalNotes: z.string().optional(),
  isRecurring: z.boolean().optional(),
  recurrenceRule: z.string().optional(),
  recurrenceActive: z.boolean().optional(),
  totalCost: z.number().optional().nullable(),
  estimatedMargin: z.number().optional().nullable(),
  locationId: z.string().uuid().optional().nullable(),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;

// ─── Update Job ───────────────────────────────────────────────────────────────

export const updateJobSchema = createJobSchema.partial().extend({
  actualStart: z.string().datetime().optional().nullable(),
  actualEnd: z.string().datetime().optional().nullable(),
});

export type UpdateJobInput = z.infer<typeof updateJobSchema>;

// ─── Update Job Status ────────────────────────────────────────────────────────

export const updateJobStatusSchema = z.object({
  status: z.enum(['unscheduled', 'scheduled', 'in_progress', 'on_hold', 'completed', 'cancelled']),
});

// ─── Update Job Checklist ─────────────────────────────────────────────────────

export const updateJobChecklistSchema = z.object({
  checklist: z.array(
    z.object({
      id: z.string(),
      description: z.string(),
      completed: z.boolean(),
    })
  ),
});

// ─── Update Checklist Item ────────────────────────────────────────────────────

export const updateChecklistItemSchema = z.object({
  completed: z.boolean(),
});

export type UpdateChecklistItemInput = z.infer<typeof updateChecklistItemSchema>;

// ─── Check Duplicate Job ──────────────────────────────────────────────────────

export const checkDuplicateJobSchema = z.object({
  customerId: z.string().uuid(),
  title: z.string().min(1),
  scheduledStart: z.string().datetime().optional(),
});

export type CheckDuplicateJobInput = z.infer<typeof checkDuplicateJobSchema>;

// ─── Audit Log Query ──────────────────────────────────────────────────────────

export const auditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;

// ─── List Jobs Query ──────────────────────────────────────────────────────────

export const listJobsQuerySchema = z.object({
  status: z
    .enum(['unscheduled', 'scheduled', 'in_progress', 'on_hold', 'completed', 'cancelled'])
    .optional(),
  assigned_to: z.string().uuid().optional(),
  customer_id: z.string().uuid().optional(),
  job_type: z.string().optional(),
  date_from: z.string().datetime().optional(),
  date_to: z.string().datetime().optional(),
  search: z.string().optional(),
  location_id: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;
