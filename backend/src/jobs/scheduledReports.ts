import { Job } from 'bull';
import Bull from 'bull';
import nodemailer from 'nodemailer';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { getDashboardSummary } from '../modules/reports/reports.service';

// ─── Bull Queue ───────────────────────────────────────────────────────────────

export const scheduledReportQueue = new Bull('scheduled-reports', env.REDIS_URL);

scheduledReportQueue.process(processScheduledReports);

export async function setupScheduledReportsSchedule() {
  await scheduledReportQueue.add({}, {
    repeat: { cron: '0 7 * * *' }, // Daily at 7:00 AM UTC
    jobId: 'daily-scheduled-reports',
  });
  console.log('[ScheduledReports] Daily report delivery scheduled at 07:00 UTC');
}

// ─── Scheduled Report Processor ───────────────────────────────────────────────

/**
 * Processes the daily scheduled report job.
 * For each business, fetches the dashboard summary and emails all admin users.
 */
export async function processScheduledReports(_job: Job): Promise<void> {
  console.log('[ScheduledReports] Starting daily report run');

  if (!env.SENDGRID_API_KEY) {
    console.warn('[ScheduledReports] SENDGRID_API_KEY not configured — skipping email delivery');
    return;
  }

  const businesses = await prisma.business.findMany({
    select: { id: true, name: true },
  });

  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

  const transporter = nodemailer.createTransport({
    host: 'smtp.sendgrid.net',
    port: 587,
    auth: {
      user: 'apikey',
      pass: env.SENDGRID_API_KEY,
    },
  });

  for (const business of businesses) {
    try {
      const admins = await prisma.user.findMany({
        where: {
          businessId: business.id,
          role: 'admin',
          isActive: true,
          email: { not: '' },
        },
        select: { id: true, email: true, firstName: true, lastName: true },
      });

      if (admins.length === 0) {
        console.log(`[ScheduledReports] No admin users for business ${business.id} — skipping`);
        continue;
      }

      const summary = await getDashboardSummary(business.id);
      const subject = `TradeFlow Daily Summary — ${dateLabel}`;
      const html = buildEmailHtml(business.name, dateLabel, summary);

      for (const admin of admins) {
        try {
          await transporter.sendMail({
            from: 'noreply@tradeflow.app',
            to: admin.email,
            subject,
            html,
          });
          console.log(`[ScheduledReports] Sent daily summary to ${admin.email} (business: ${business.id})`);
        } catch (emailErr) {
          console.error(`[ScheduledReports] Failed to send email to ${admin.email}:`, emailErr);
        }
      }
    } catch (err) {
      console.error(`[ScheduledReports] Error processing business ${business.id}:`, err);
    }
  }

  console.log('[ScheduledReports] Daily report run complete');
}

// ─── Email Template ───────────────────────────────────────────────────────────

interface DashboardSummary {
  jobs_today: number;
  jobs_this_month: number;
  revenue_this_month: number;
  outstanding_invoices: number;
  outstanding_count: number;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailHtml(businessName: string, dateLabel: string, summary: DashboardSummary): string {
  const revenueFormatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(summary.revenue_this_month);
  const outstandingFormatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(summary.outstanding_invoices);

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>TradeFlow Daily Summary</title></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;">
        <tr><td style="background-color:#1d4ed8;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:22px;">TradeFlow</h1>
          <p style="margin:4px 0 0;color:#bfdbfe;font-size:14px;">Daily Summary Report</p>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="margin:0 0 8px;color:#374151;font-size:16px;">Hello, here is your daily summary for <strong>${escapeHtml(businessName)}</strong>.</p>
          <p style="margin:0 0 24px;color:#6b7280;font-size:14px;">${escapeHtml(dateLabel)}</p>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="50%" style="padding:0 8px 16px 0;">
                <div style="background-color:#eff6ff;border-radius:8px;padding:20px;">
                  <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">JOBS TODAY</p>
                  <p style="margin:0;color:#1d4ed8;font-size:28px;font-weight:700;">${summary.jobs_today}</p>
                </div>
              </td>
              <td width="50%" style="padding:0 0 16px 8px;">
                <div style="background-color:#f0fdf4;border-radius:8px;padding:20px;">
                  <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">JOBS THIS MONTH</p>
                  <p style="margin:0;color:#16a34a;font-size:28px;font-weight:700;">${summary.jobs_this_month}</p>
                </div>
              </td>
            </tr>
            <tr>
              <td width="50%" style="padding:0 8px 0 0;">
                <div style="background-color:#fefce8;border-radius:8px;padding:20px;">
                  <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">REVENUE THIS MONTH</p>
                  <p style="margin:0;color:#ca8a04;font-size:24px;font-weight:700;">${revenueFormatted}</p>
                </div>
              </td>
              <td width="50%" style="padding:0 0 0 8px;">
                <div style="background-color:#fef2f2;border-radius:8px;padding:20px;">
                  <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">OUTSTANDING INVOICES</p>
                  <p style="margin:0;color:#dc2626;font-size:24px;font-weight:700;">${outstandingFormatted}</p>
                  <p style="margin:4px 0 0;color:#9ca3af;font-size:12px;">${summary.outstanding_count} invoice${summary.outstanding_count !== 1 ? 's' : ''}</p>
                </div>
              </td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="background-color:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:12px;text-align:center;">&copy; ${new Date().getFullYear()} TradeFlow. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
