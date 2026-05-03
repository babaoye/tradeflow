import { prisma } from '../../config/database';
import { CustomReportInput } from './reports.schema';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns the first and last moment of the current month as defaults.
 */
function defaultDateRange(startDate?: string, endDate?: string) {
  const now = new Date();
  const start = startDate
    ? new Date(startDate)
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const end = endDate ? new Date(endDate) : now;
  return { start, end };
}

/**
 * Returns the start and end of today (UTC).
 */
function todayRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  return { start, end };
}

// ─── 17.1 Dashboard Summary ───────────────────────────────────────────────────

export async function getDashboardSummary(businessId: string) {
  const { start: monthStart, end: monthEnd } = defaultDateRange();
  const { start: todayStart, end: todayEnd } = todayRange();

  // Jobs today (by scheduledStart)
  const jobsTodayCount = await prisma.job.count({
    where: {
      businessId,
      scheduledStart: { gte: todayStart, lte: todayEnd },
    },
  });

  // Jobs this month (by createdAt)
  const jobsThisMonthCount = await prisma.job.count({
    where: {
      businessId,
      createdAt: { gte: monthStart, lte: monthEnd },
    },
  });

  // Revenue this month — paid or partial invoices
  const revenueResult = await prisma.invoice.aggregate({
    where: {
      businessId,
      status: { in: ['paid', 'partial'] },
      createdAt: { gte: monthStart, lte: monthEnd },
    },
    _sum: { total: true },
  });
  const revenueThisMonth = Number(revenueResult._sum.total ?? 0);

  // Outstanding invoices — sent, partial, overdue
  const outstandingResult = await prisma.invoice.aggregate({
    where: {
      businessId,
      status: { in: ['sent', 'partial', 'overdue'] },
    },
    _sum: { balanceDue: true },
    _count: { id: true },
  });
  const outstandingInvoices = Number(outstandingResult._sum.balanceDue ?? 0);
  const outstandingCount = outstandingResult._count.id;

  // Technician utilization — sum of totalMinutes per user this month
  const timeEntries = await prisma.timeEntry.groupBy({
    by: ['userId'],
    where: {
      clockIn: { gte: monthStart, lte: monthEnd },
      user: { businessId },
    },
    _sum: { totalMinutes: true },
  });

  // Fetch user names for the utilization list
  const userIds = timeEntries.map((e: any) => e.userId);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds }, businessId },
    select: { id: true, firstName: true, lastName: true },
  });

  const userMap = new Map(users.map((u: any) => [u.id, u]));

  const technicianUtilization = timeEntries.map((entry: any) => {
    const user = userMap.get(entry.userId) as any;
    return {
      userId: entry.userId,
      name: user ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() : 'Unknown',
      total_minutes: entry._sum.totalMinutes ?? 0,
    };
  });

  // Recent activity — pull last 10 audit logs with formatted summaries
  const activityLogs = await prisma.auditLog.findMany({
    where: { businessId },
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: { 
      user: { select: { firstName: true, lastName: true } },
    },
  });

  const recentActivity = activityLogs.map((log: any) => {
    let title = 'System Activity';
    let description = `${log.action} on ${log.entityType}`;
    
    if (log.entityType === 'job') {
      title = log.action === 'create' ? 'New Job Created' : 
              log.action === 'status_change' ? 'Job Status Updated' : 'Job Modified';
    } else if (log.entityType === 'invoice') {
      title = log.action === 'create' ? 'Invoiced Issued' : 'Payment Recorded';
    }

    if (log.user) {
      description = `Performed by ${log.user.firstName} ${log.user.lastName}`;
    }

    return {
      type: (log.entityType === 'job' ? 'job' : 
            log.entityType === 'invoice' ? 'payment' : 'quote') as any,
      title,
      description,
      timestamp: log.createdAt.toISOString(),
    };
  });

  return {
    jobs_today: jobsTodayCount,
    jobs_this_month: jobsThisMonthCount,
    revenue_this_month: revenueThisMonth,
    outstanding_invoices: outstandingInvoices,
    outstanding_count: outstandingCount,
    technician_utilization: technicianUtilization,
    recent_activity: recentActivity,
  };
}

// ─── 17.2 Revenue by Service ──────────────────────────────────────────────────

export async function getRevenueByService(
  businessId: string,
  startDate?: string,
  endDate?: string
) {
  const { start, end } = defaultDateRange(startDate, endDate);

  const invoices = await prisma.invoice.findMany({
    where: {
      businessId,
      status: { in: ['paid', 'partial'] },
      createdAt: { gte: start, lte: end },
    },
    select: {
      total: true,
      job: { select: { jobType: true } },
    },
  });

  // Group by jobType
  const grouped = new Map<string, { revenue: number; invoice_count: number }>();

  for (const inv of invoices) {
    const service = inv.job?.jobType ?? 'Unknown';
    const existing = grouped.get(service) ?? { revenue: 0, invoice_count: 0 };
    grouped.set(service, {
      revenue: existing.revenue + Number(inv.total ?? 0),
      invoice_count: existing.invoice_count + 1,
    });
  }

  const result = Array.from(grouped.entries()).map(([service, data]) => ({
    service,
    revenue: data.revenue,
    invoice_count: data.invoice_count,
  }));

  result.sort((a, b) => b.revenue - a.revenue);

  return result;
}

// ─── 17.3 Revenue by Technician ───────────────────────────────────────────────

export async function getRevenueByTechnician(
  businessId: string,
  startDate?: string,
  endDate?: string
) {
  const { start, end } = defaultDateRange(startDate, endDate);

  const invoices = await prisma.invoice.findMany({
    where: {
      businessId,
      status: { in: ['paid', 'partial'] },
      createdAt: { gte: start, lte: end },
    },
    select: {
      total: true,
      job: {
        select: {
          assignedTo: true,
          assignee: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
      },
    },
  });

  // Group by assignedTo user
  const grouped = new Map<
    string,
    { name: string; revenue: number; job_count: number }
  >();

  for (const inv of invoices) {
    const userId = inv.job?.assignedTo ?? 'unassigned';
    const user = inv.job?.assignee;
    const name = user
      ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim()
      : 'Unassigned';

    const existing = grouped.get(userId) ?? { name, revenue: 0, job_count: 0 };
    grouped.set(userId, {
      name: existing.name,
      revenue: existing.revenue + Number(inv.total ?? 0),
      job_count: existing.job_count + 1,
    });
  }

  const result = Array.from(grouped.entries()).map(([userId, data]) => ({
    userId,
    name: data.name,
    revenue: data.revenue,
    job_count: data.job_count,
  }));

  result.sort((a, b) => b.revenue - a.revenue);

  return result;
}

// ─── 17.4 Job Completion Rate ─────────────────────────────────────────────────

export async function getJobCompletionRate(
  businessId: string,
  startDate?: string,
  endDate?: string
) {
  const { start, end } = defaultDateRange(startDate, endDate);

  const [totalJobs, completedJobs, cancelledJobs] = await Promise.all([
    prisma.job.count({
      where: { businessId, createdAt: { gte: start, lte: end } },
    }),
    prisma.job.count({
      where: {
        businessId,
        status: 'completed',
        createdAt: { gte: start, lte: end },
      },
    }),
    prisma.job.count({
      where: {
        businessId,
        status: 'cancelled',
        createdAt: { gte: start, lte: end },
      },
    }),
  ]);

  const completionRate =
    totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 10000) / 100 : 0;
  const cancellationRate =
    totalJobs > 0 ? Math.round((cancelledJobs / totalJobs) * 10000) / 100 : 0;

  return {
    total_jobs: totalJobs,
    completed_jobs: completedJobs,
    cancelled_jobs: cancelledJobs,
    completion_rate: completionRate,
    cancellation_rate: cancellationRate,
  };
}

// ─── 17.5 Estimate Conversion Rate ───────────────────────────────────────────

export async function getEstimateConversionRate(
  businessId: string,
  startDate?: string,
  endDate?: string
) {
  const { start, end } = defaultDateRange(startDate, endDate);

  const [totalQuotes, acceptedQuotes, declinedQuotes, expiredQuotes] =
    await Promise.all([
      prisma.quote.count({
        where: { businessId, createdAt: { gte: start, lte: end } },
      }),
      prisma.quote.count({
        where: {
          businessId,
          status: 'accepted',
          createdAt: { gte: start, lte: end },
        },
      }),
      prisma.quote.count({
        where: {
          businessId,
          status: 'declined',
          createdAt: { gte: start, lte: end },
        },
      }),
      prisma.quote.count({
        where: {
          businessId,
          status: 'expired',
          createdAt: { gte: start, lte: end },
        },
      }),
    ]);

  const conversionRate =
    totalQuotes > 0
      ? Math.round((acceptedQuotes / totalQuotes) * 10000) / 100
      : 0;

  return {
    total_quotes: totalQuotes,
    accepted_quotes: acceptedQuotes,
    declined_quotes: declinedQuotes,
    expired_quotes: expiredQuotes,
    conversion_rate: conversionRate,
  };
}

// ─── 17.6 Custom Report Builder ───────────────────────────────────────────────

export async function getCustomReport(
  businessId: string,
  input: CustomReportInput
) {
  const { start, end } = defaultDateRange(input.startDate, input.endDate);
  const { entity = 'jobs', technicianId, customerId, status, jobType, groupBy } = input;

  if (entity === 'jobs') {
    const where: Record<string, unknown> = {
      businessId,
      createdAt: { gte: start, lte: end },
    };
    if (technicianId) where.assignedTo = technicianId;
    if (customerId) where.customerId = customerId;
    if (status) where.status = status;
    if (jobType) where.jobType = jobType;

    const jobs = await prisma.job.findMany({
      where,
      include: {
        customer: { select: { id: true, firstName: true, lastName: true } },
        assignee: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!groupBy) return { entity, data: jobs };

    return { entity, groupBy, data: groupJobsBy(jobs, groupBy) };
  }

  if (entity === 'invoices') {
    const where: Record<string, unknown> = {
      businessId,
      createdAt: { gte: start, lte: end },
    };
    if (customerId) where.customerId = customerId;
    if (status) where.status = status;

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        customer: { select: { id: true, firstName: true, lastName: true } },
        job: { select: { id: true, title: true, jobType: true, assignedTo: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!groupBy) return { entity, data: invoices };

    return { entity, groupBy, data: groupInvoicesBy(invoices, groupBy) };
  }

  if (entity === 'quotes') {
    const where: Record<string, unknown> = {
      businessId,
      createdAt: { gte: start, lte: end },
    };
    if (customerId) where.customerId = customerId;
    if (status) where.status = status;

    const quotes = await prisma.quote.findMany({
      where,
      include: {
        customer: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!groupBy) return { entity, data: quotes };

    return { entity, groupBy, data: groupQuotesBy(quotes, groupBy) };
  }

  return { entity, data: [] };
}

// ─── Grouping helpers ─────────────────────────────────────────────────────────

type AnyRecord = Record<string, unknown>;

function getDateGroupKey(
  date: Date | null | undefined,
  groupBy: 'day' | 'week' | 'month'
): string {
  if (!date) return 'unknown';
  const d = new Date(date);
  if (groupBy === 'day') {
    return d.toISOString().slice(0, 10);
  }
  if (groupBy === 'month') {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  // week — ISO week number
  const startOfYear = new Date(d.getFullYear(), 0, 1);
  const weekNum = Math.ceil(
    ((d.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
  );
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

function groupBy<T extends AnyRecord>(
  items: T[],
  keyFn: (item: T) => string
): Array<{ group: string; count: number; items: T[] }> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    const existing = map.get(key) ?? [];
    existing.push(item);
    map.set(key, existing);
  }
  return Array.from(map.entries()).map(([group, items]) => ({
    group,
    count: items.length,
    items,
  }));
}

function groupJobsBy(jobs: AnyRecord[], by: string) {
  if (by === 'day' || by === 'week' || by === 'month') {
    return groupBy(jobs, (j) =>
      getDateGroupKey(j.createdAt as Date | null, by)
    );
  }
  if (by === 'technician') {
    return groupBy(jobs, (j) => {
      const assignee = j.assignee as { id: string; firstName?: string; lastName?: string } | null;
      return assignee ? assignee.id : 'unassigned';
    });
  }
  if (by === 'service') {
    return groupBy(jobs, (j) => (j.jobType as string | null) ?? 'Unknown');
  }
  if (by === 'status') {
    return groupBy(jobs, (j) => (j.status as string) ?? 'unknown');
  }
  return jobs;
}

function groupInvoicesBy(invoices: AnyRecord[], by: string) {
  if (by === 'day' || by === 'week' || by === 'month') {
    return groupBy(invoices, (inv) =>
      getDateGroupKey(inv.createdAt as Date | null, by)
    );
  }
  if (by === 'technician') {
    return groupBy(invoices, (inv) => {
      const job = inv.job as { assignedTo?: string | null } | null;
      return job?.assignedTo ?? 'unassigned';
    });
  }
  if (by === 'service') {
    return groupBy(invoices, (inv) => {
      const job = inv.job as { jobType?: string | null } | null;
      return job?.jobType ?? 'Unknown';
    });
  }
  if (by === 'status') {
    return groupBy(invoices, (inv) => (inv.status as string) ?? 'unknown');
  }
  return invoices;
}

function groupQuotesBy(quotes: AnyRecord[], by: string) {
  if (by === 'day' || by === 'week' || by === 'month') {
    return groupBy(quotes, (q) =>
      getDateGroupKey(q.createdAt as Date | null, by)
    );
  }
  if (by === 'status') {
    return groupBy(quotes, (q) => (q.status as string) ?? 'unknown');
  }
  // technician/service don't apply to quotes — fall back to raw list
  return quotes;
}

// ─── 17.8 CSV / PDF Export Helpers ───────────────────────────────────────────

type ReportType =
  | 'dashboard'
  | 'revenue-by-service'
  | 'revenue-by-technician'
  | 'job-completion-rate'
  | 'estimate-conversion-rate';

/**
 * Fetch the appropriate report data for the given report type.
 */
export async function getReportData(
  businessId: string,
  report: ReportType,
  startDate?: string,
  endDate?: string
): Promise<unknown> {
  switch (report) {
    case 'dashboard':
      return getDashboardSummary(businessId);
    case 'revenue-by-service':
      return getRevenueByService(businessId, startDate, endDate);
    case 'revenue-by-technician':
      return getRevenueByTechnician(businessId, startDate, endDate);
    case 'job-completion-rate':
      return getJobCompletionRate(businessId, startDate, endDate);
    case 'estimate-conversion-rate':
      return getEstimateConversionRate(businessId, startDate, endDate);
  }
}

/**
 * Convert report data to a CSV string.
 */
export function generateCsv(report: ReportType, data: unknown): string {
  const rows: string[] = [];

  switch (report) {
    case 'dashboard': {
      const d = data as {
        jobs_today: number;
        jobs_this_month: number;
        revenue_this_month: number;
        outstanding_invoices: number;
        outstanding_count: number;
      };
      rows.push('jobs_today,jobs_this_month,revenue_this_month,outstanding_invoices,outstanding_count');
      rows.push(
        [
          d.jobs_today,
          d.jobs_this_month,
          d.revenue_this_month,
          d.outstanding_invoices,
          d.outstanding_count,
        ].join(',')
      );
      break;
    }

    case 'revenue-by-service': {
      const items = data as Array<{ service: string; revenue: number; invoice_count: number }>;
      rows.push('service,revenue,invoice_count');
      for (const item of items) {
        rows.push([csvEscape(item.service), item.revenue, item.invoice_count].join(','));
      }
      break;
    }

    case 'revenue-by-technician': {
      const items = data as Array<{ userId: string; name: string; revenue: number; job_count: number }>;
      rows.push('user_id,name,revenue,job_count');
      for (const item of items) {
        rows.push([csvEscape(item.userId), csvEscape(item.name), item.revenue, item.job_count].join(','));
      }
      break;
    }

    case 'job-completion-rate': {
      const d = data as {
        total_jobs: number;
        completed_jobs: number;
        cancelled_jobs: number;
        completion_rate: number;
        cancellation_rate: number;
      };
      rows.push('total_jobs,completed_jobs,cancelled_jobs,completion_rate,cancellation_rate');
      rows.push(
        [
          d.total_jobs,
          d.completed_jobs,
          d.cancelled_jobs,
          d.completion_rate,
          d.cancellation_rate,
        ].join(',')
      );
      break;
    }

    case 'estimate-conversion-rate': {
      const d = data as {
        total_quotes: number;
        accepted_quotes: number;
        declined_quotes: number;
        expired_quotes: number;
        conversion_rate: number;
      };
      rows.push('total_quotes,accepted_quotes,declined_quotes,expired_quotes,conversion_rate');
      rows.push(
        [
          d.total_quotes,
          d.accepted_quotes,
          d.declined_quotes,
          d.expired_quotes,
          d.conversion_rate,
        ].join(',')
      );
      break;
    }
  }

  return rows.join('\n');
}

/** Escape a CSV field value (wrap in quotes if it contains commas, quotes, or newlines). */
function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

const REPORT_LABELS: Record<ReportType, string> = {
  dashboard: 'Dashboard Summary',
  'revenue-by-service': 'Revenue by Service',
  'revenue-by-technician': 'Revenue by Technician',
  'job-completion-rate': 'Job Completion Rate',
  'estimate-conversion-rate': 'Estimate Conversion Rate',
};

/**
 * Generate a PDF buffer for the given report data using pdfkit.
 */
export async function generatePdf(
  report: ReportType,
  data: unknown,
  startDate?: string,
  endDate?: string
): Promise<Buffer> {
  // Dynamic import so the module is only loaded when needed
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const PDFDocument = require('pdfkit') as typeof import('pdfkit');

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const title = `TradeFlow Report — ${REPORT_LABELS[report]}`;
    const dateRange =
      startDate || endDate
        ? `Date range: ${startDate ?? 'start'} to ${endDate ?? 'now'}`
        : `Date range: current month`;

    // Title
    doc.fontSize(18).font('Helvetica-Bold').text(title, { align: 'left' });
    doc.moveDown(0.5);

    // Date range
    doc.fontSize(11).font('Helvetica').text(dateRange);
    doc.moveDown(1);

    // Data table
    doc.fontSize(10).font('Helvetica-Bold').text('Report Data:');
    doc.moveDown(0.5);
    doc.font('Helvetica');

    renderPdfTable(doc, report, data);

    doc.end();
  });
}

/** Render the data table section of the PDF for each report type. */
function renderPdfTable(
  doc: InstanceType<typeof import('pdfkit')>,
  report: ReportType,
  data: unknown
): void {
  switch (report) {
    case 'dashboard': {
      const d = data as {
        jobs_today: number;
        jobs_this_month: number;
        revenue_this_month: number;
        outstanding_invoices: number;
        outstanding_count: number;
      };
      const rows = [
        ['Jobs Today', String(d.jobs_today)],
        ['Jobs This Month', String(d.jobs_this_month)],
        ['Revenue This Month', `$${d.revenue_this_month.toFixed(2)}`],
        ['Outstanding Invoices', `$${d.outstanding_invoices.toFixed(2)}`],
        ['Outstanding count', String(d.outstanding_count)],
      ] as [string, string][];
      renderKeyValueRows(doc, rows);
      break;
    }

    case 'revenue-by-service': {
      const items = data as Array<{ service: string; revenue: number; invoice_count: number }>;
      renderTableRows(doc, ['Service', 'Revenue', 'Invoice Count'], items.map((i) => [
        i.service,
        `$${i.revenue.toFixed(2)}`,
        String(i.invoice_count),
      ]));
      break;
    }

    case 'revenue-by-technician': {
      const items = data as Array<{ userId: string; name: string; revenue: number; job_count: number }>;
      renderTableRows(doc, ['Name', 'Revenue', 'Job Count'], items.map((i) => [
        i.name,
        `$${i.revenue.toFixed(2)}`,
        String(i.job_count),
      ]));
      break;
    }

    case 'job-completion-rate': {
      const d = data as {
        total_jobs: number;
        completed_jobs: number;
        cancelled_jobs: number;
        completion_rate: number;
        cancellation_rate: number;
      };
      const rows = [
        ['Total Jobs', String(d.total_jobs)],
        ['Completed Jobs', String(d.completed_jobs)],
        ['Cancelled Jobs', String(d.cancelled_jobs)],
        ['Completion Rate', `${d.completion_rate}%`],
        ['Cancellation Rate', `${d.cancellation_rate}%`],
      ] as [string, string][];
      renderKeyValueRows(doc, rows);
      break;
    }

    case 'estimate-conversion-rate': {
      const d = data as {
        total_quotes: number;
        accepted_quotes: number;
        declined_quotes: number;
        expired_quotes: number;
        conversion_rate: number;
      };
      const rows = [
        ['Total Quotes', String(d.total_quotes)],
        ['Accepted Quotes', String(d.accepted_quotes)],
        ['Declined Quotes', String(d.declined_quotes)],
        ['Expired Quotes', String(d.expired_quotes)],
        ['Conversion Rate', `${d.conversion_rate}%`],
      ] as [string, string][];
      renderKeyValueRows(doc, rows);
      break;
    }
  }
}

function renderKeyValueRows(
  doc: InstanceType<typeof import('pdfkit')>,
  rows: [string, string][]
): void {
  for (const [label, value] of rows) {
    doc.text(`${label}: ${value}`);
  }
}

function renderTableRows(
  doc: InstanceType<typeof import('pdfkit')>,
  headers: string[],
  rows: string[][]
): void {
  // Header row
  doc.font('Helvetica-Bold').text(headers.join('   |   '));
  doc.font('Helvetica');
  doc.moveDown(0.3);
  for (const row of rows) {
    // Ensure we only join strings and handle the row structure safely
    doc.text(row.slice(0, headers.length).join('   |   '));
  }
}
