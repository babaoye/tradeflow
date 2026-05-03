import Bull from 'bull';
import { env } from '../../config/env';
import { prisma } from '../../config/database';
import { sendEmail } from '../../services/email.service';
import { sendSms } from '../../services/sms.service';

export const paymentReminderQueue = new Bull('bridge-payment-reminders', env.REDIS_URL);

paymentReminderQueue.process(async () => {
  console.log('[PaymentReminder] Running daily check for overdue invoices...');

  const now = new Date();

  // Find all sent/partial invoices past their due date with a balance remaining
  const overdueInvoices = await prisma.invoice.findMany({
    where: {
      status: { in: ['sent', 'partial'] },
      dueDate: { lt: now },
      balanceDue: { gt: 0 },
    },
    include: {
      customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
      business: { select: { name: true } },
    },
  });

  console.log(`[PaymentReminder] Found ${overdueInvoices.length} overdue invoice(s)`);

  for (const invoice of overdueInvoices) {
    const customerName = `${invoice.customer.firstName} ${invoice.customer.lastName ?? ''}`.trim();
    const balanceFormatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(invoice.balanceDue));
    const portalUrl = `${env.CLIENT_URL}/portal/${invoice.customerId}`;
    const dueDateFormatted = invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';

    // Mark as overdue in DB
    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { status: 'overdue', updatedAt: now },
    });

    // Send SMS reminder
    if (invoice.customer.phone) {
      try {
        await sendSms(
          invoice.customer.phone,
          `Hi ${invoice.customer.firstName}, a friendly reminder that invoice ${invoice.invoiceNumber} from ${invoice.business.name} for ${balanceFormatted} was due on ${dueDateFormatted}. Pay online: ${portalUrl}`
        );
      } catch (err) {
        console.error(`[PaymentReminder] SMS failed for invoice ${invoice.invoiceNumber}:`, err);
      }
    }

    // Send email reminder
    if (invoice.customer.email) {
      try {
        await sendEmail({
          to: invoice.customer.email,
          subject: `Payment Reminder — Invoice ${invoice.invoiceNumber} from ${invoice.business.name}`,
          html: `
            <div style="font-family:sans-serif;padding:20px;color:#333;">
              <h2>Payment Reminder</h2>
              <p>Hi ${customerName},</p>
              <p>This is a friendly reminder that invoice <strong>${invoice.invoiceNumber}</strong> from <strong>${invoice.business.name}</strong> for <strong>${balanceFormatted}</strong> was due on <strong>${dueDateFormatted}</strong>.</p>
              <p>Please arrange payment at your earliest convenience.</p>
              <a href="${portalUrl}" style="background:#2563eb;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin:16px 0;">Pay Now</a>
              <p style="color:#888;font-size:13px;">If you have already paid, please disregard this message.</p>
            </div>
          `,
          provider: 'smtp',
        });
      } catch (err) {
        console.error(`[PaymentReminder] Email failed for invoice ${invoice.invoiceNumber}:`, err);
      }
    }

    console.log(`[PaymentReminder] Reminder sent for invoice ${invoice.invoiceNumber} to ${customerName}`);
  }

  console.log('[PaymentReminder] Daily check complete');
});

// Schedule to run daily at 9:00 AM
export async function setupPaymentReminderSchedule() {
  await paymentReminderQueue.add({}, {
    repeat: { cron: '0 9 * * *' },
    jobId: 'daily-payment-reminder',
  });
}
