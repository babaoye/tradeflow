import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';
import { sendEmail } from '../../services/email.service';
import { sendSms } from '../../services/sms.service';
// Import stripe if in environment, mocked for now
import Stripe from 'stripe';
import { env } from '../../config/env';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_mock', {
  apiVersion: '2023-10-16' as any,
});

function generateInvoiceNumber() {
  return `INV-${Date.now().toString().slice(-6)}`;
}

export async function createInvoice(businessId: string, createdBy: string, data: any) {
  const total = Number(data.total || 0);
  return await prisma.invoice.create({
    data: {
      ...data,
      invoiceNumber: generateInvoiceNumber(),
      businessId,
      createdBy,
      balanceDue: total,
    },
  });
}

export async function getInvoices(businessId: string, filters: any = {}) {
  const where: any = { businessId };
  if (filters.status) where.status = filters.status;
  if (filters.customerId) where.customerId = filters.customerId;

  return await prisma.invoice.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
    }
  });
}

export async function getInvoiceById(businessId: string, invoiceId: string) {
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, businessId },
    include: { customer: true, job: true }
  });

  if (!invoice) throw new HttpError('Invoice not found', 404);
  return invoice;
}

export async function updateInvoice(businessId: string, invoiceId: string, data: any) {
  const invoice = await getInvoiceById(businessId, invoiceId);

  // Recalculate balance if total changes
  let balanceDue = Number(invoice.balanceDue);
  if (data.total !== undefined) {
    balanceDue = Number(data.total) - Number(invoice.amountPaid);
  }

  let newStatus = data.status || invoice.status;
  if (balanceDue <= 0 && invoice.status !== 'cancelled') {
    newStatus = 'paid';
    balanceDue = 0;
  }

  return await prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      ...data,
      balanceDue,
      status: newStatus,
      updatedAt: new Date(),
    },
  });
}

export async function deleteInvoice(businessId: string, invoiceId: string) {
  await getInvoiceById(businessId, invoiceId);
  return await prisma.invoice.delete({ where: { id: invoiceId } });
}

export async function sendInvoice(businessId: string, invoiceId: string) {
  const invoice = await getInvoiceById(businessId, invoiceId);
  const business = await prisma.business.findUnique({ where: { id: businessId } });
  
  const portalUrl = `${process.env.CLIENT_URL}/portal/invoice/${invoice.id}`;
  const message = `Hi ${invoice.customer.firstName}, your invoice ${invoice.invoiceNumber} from ${business?.name} is ready for review. Balance Due: $${Number(invoice.balanceDue).toLocaleString()}. Pay online here: ${portalUrl}`;

  // 1. Send SMS
  if (invoice.customer.phone) {
    try {
      await sendSms(invoice.customer.phone, message);
    } catch (e) {
      console.error('[Invoice] SMS failed', e);
    }
  }

  // 2. Send Email
  if (invoice.customer.email) {
    try {
      await sendEmail({
        to: invoice.customer.email,
        subject: `Invoice ${invoice.invoiceNumber} from ${business?.name}`,
        html: `
          <h1>Invoice Ready</h1>
          <p>${message}</p>
          <a href="${portalUrl}" style="padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 8px;">Pay Invoice Online</a>
        `,
        provider: 'smtp'
      });
    } catch (e) {
      console.error('[Invoice] Email failed', e);
    }
  }

  return await prisma.invoice.update({
    where: { id: invoiceId },
    data: { status: 'sent', sentAt: new Date(), updatedAt: new Date() }
  });
}

export async function recordPayment(businessId: string, invoiceId: string, paymentData: any) {
  const invoice = await getInvoiceById(businessId, invoiceId);
  
  const paymentAmount = Number(paymentData.amount);
  const newAmountPaid = Number(invoice.amountPaid) + paymentAmount;
  let newBalanceDue = Number(invoice.total || 0) - newAmountPaid;
  
  if (newBalanceDue < 0) newBalanceDue = 0;

  let newStatus = invoice.status;
  if (newBalanceDue === 0) newStatus = 'paid';
  else if (newAmountPaid > 0) newStatus = 'partial';

  const updated = await prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      amountPaid: newAmountPaid,
      balanceDue: newBalanceDue,
      status: newStatus as any,
      paidAt: newBalanceDue === 0 ? new Date() : invoice.paidAt,
      updatedAt: new Date(),
    }
  });

  // SMS payment confirmation when fully paid
  if (newBalanceDue === 0 && invoice.customer.phone) {
    try {
      const business = await prisma.business.findUnique({ where: { id: businessId }, select: { name: true } });
      const amountFormatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(newAmountPaid);
      await sendSms(
        invoice.customer.phone,
        `Hi ${invoice.customer.firstName}, your payment of ${amountFormatted} for invoice ${invoice.invoiceNumber} from ${business?.name} has been received. Thank you!`
      );
    } catch (smsErr) {
      console.error('[Invoice] Payment confirmation SMS failed:', smsErr);
    }
  }

  return updated;
}

export async function generateFromJob(businessId: string, createdBy: string, jobId: string) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, businessId },
    include: { quote: true, timeEntries: true }
  });

  if (!job) throw new HttpError('Job not found', 404);

  // 1. Pull line items from Quote
  let lineItems = job.quote ? (job.quote.lineItems as any).options?.find((o: any) => o.name === job.quote?.selectedOptionId)?.lineItems || [] : [];
  
  // 2. Pull labor from TimeEntries (Reconciliation)
  const totalMinutes = job.timeEntries.reduce((acc: number, entry: any) => acc + (entry.totalMinutes || 0), 0);
  if (totalMinutes > 0) {
     const hours = Math.ceil(totalMinutes / 60);
     lineItems.push({
       id: `labor-${Date.now()}`,
       description: `Labor: ${job.title} (${totalMinutes} mins)`,
       quantity: hours,
       unitPrice: 85, // Default labor rate if not configured
       amount: hours * 85
     });
  }

  const subtotal = lineItems.reduce((acc: number, item: any) => acc + (Number(item.unitPrice) * Number(item.quantity)), 0);
  const total = subtotal; // Simplified (plus tax)

  return await prisma.invoice.create({
    data: {
      businessId,
      customerId: job.customerId,
      jobId: job.id,
      createdBy,
      invoiceNumber: generateInvoiceNumber(),
      status: 'draft',
      lineItems: lineItems as any,
      subtotal,
      total,
      balanceDue: total,
    }
  });
}

export async function createStripePaymentIntent(businessId: string, invoiceId: string) {
  const invoice = await getInvoiceById(businessId, invoiceId);
  const amountToCharge = Number(invoice.balanceDue) * 100; // Stripe expects cents
  
  if (amountToCharge <= 0) {
    throw new HttpError('No balance due on this invoice', 400);
  }

  // Create payment intent
  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountToCharge,
    currency: 'usd',
    metadata: {
      invoiceId: invoice.id,
      businessId: businessId
    }
  });

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { stripePaymentIntentId: paymentIntent.id }
  });

  return { clientSecret: paymentIntent.client_secret };
}
