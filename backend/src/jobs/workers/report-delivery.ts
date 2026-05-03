import Bull from 'bull';
import { env } from '../../config/env';
import { getReportData, generateCsv, generatePdf } from '../../modules/reports/reports.service';
import { sendEmail } from '../../services/email.service';

export const reportDeliveryQueue = new Bull('bridge-report-delivery', env.REDIS_URL);

type ReportType =
  | 'dashboard'
  | 'revenue-by-service'
  | 'revenue-by-technician'
  | 'job-completion-rate'
  | 'estimate-conversion-rate';

reportDeliveryQueue.process(async (job) => {
  const { businessId, email, report, format, startDate, endDate } = job.data as {
    businessId: string;
    email: string;
    report: ReportType;
    format: 'csv' | 'pdf';
    startDate?: string;
    endDate?: string;
  };

  console.log(`[ReportDelivery] Generating ${format} report "${report}" for business ${businessId}...`);

  const data = await getReportData(businessId, report, startDate, endDate);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `report-${report}-${dateStamp}.${format}`;

  let attachmentContent: string | Buffer;
  let contentType: string;

  if (format === 'csv') {
    attachmentContent = generateCsv(report, data);
    contentType = 'text/csv';
  } else {
    attachmentContent = await generatePdf(report, data, startDate, endDate);
    contentType = 'application/pdf';
  }

  await sendEmail({
    to: email,
    subject: `TradeFlow Report — ${report} (${dateStamp})`,
    html: `<p>Please find your scheduled <strong>${report}</strong> report attached as <em>${filename}</em>.</p><p>Generated on ${dateStamp}.</p>`,
    provider: 'smtp',
    attachments: [{ filename, content: attachmentContent, contentType }],
  });

  console.log(`[ReportDelivery] Successfully sent report "${report}" to ${email}`);
});
