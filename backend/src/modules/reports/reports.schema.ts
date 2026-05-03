import { z } from 'zod';

// ─── Shared date range query ──────────────────────────────────────────────────

export const dateRangeQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;

// ─── 17.1 Dashboard ───────────────────────────────────────────────────────────

// No additional params beyond date range for dashboard

// ─── 17.6 Custom Report Builder ───────────────────────────────────────────────

export const customReportSchema = z.object({
  entity: z.enum(['jobs', 'invoices', 'quotes']).optional().default('jobs'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  technicianId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  status: z.string().optional(),
  jobType: z.string().optional(),
  groupBy: z
    .enum(['day', 'week', 'month', 'technician', 'service', 'status'])
    .optional(),
});

export type CustomReportInput = z.infer<typeof customReportSchema>;

// ─── 17.7 Schedule Report ─────────────────────────────────────────────────────

export const scheduleReportSchema = z.object({
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  email: z.string().email(),
});

export type ScheduleReportInput = z.infer<typeof scheduleReportSchema>;

// ─── 17.8 Export Report ───────────────────────────────────────────────────────

export const exportQuerySchema = z.object({
  report: z.enum([
    'dashboard',
    'revenue-by-service',
    'revenue-by-technician',
    'job-completion-rate',
    'estimate-conversion-rate',
  ]),
  format: z.enum(['csv', 'pdf']),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type ExportQuery = z.infer<typeof exportQuerySchema>;
