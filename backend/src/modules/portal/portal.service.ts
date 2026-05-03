import { prisma } from '../../config/database';

export async function getPortalData(token: string) {
  const customer = await prisma.customer.findUnique({
    where: { portalToken: token },
    include: {
      jobs: { orderBy: { createdAt: 'desc' }, take: 5 },
      quotes: { where: { status: { not: 'draft' } }, orderBy: { createdAt: 'desc' } },
      invoices: { where: { status: { not: 'draft' } }, orderBy: { createdAt: 'desc' } },
    },
  });
  
  if (!customer) throw new Error('Invalid portal token');
  
  // Return business info too
  const business = await prisma.business.findUnique({
    where: { id: customer.businessId },
    select: { name: true, logoUrl: true, phone: true, email: true },
  });

  return { customer, business };
}

export async function acceptQuote(token: string, quoteId: string) {
  const customer = await prisma.customer.findUnique({ where: { portalToken: token } });
  if (!customer) throw new Error('Invalid portal token');

  return prisma.quote.update({
    where: { id: quoteId, customerId: customer.id },
    data: { status: 'accepted', acceptedAt: new Date() },
  });
}

export async function declineQuote(token: string, quoteId: string, reason?: string) {
  const customer = await prisma.customer.findUnique({ where: { portalToken: token } });
  if (!customer) throw new Error('Invalid portal token');

  return prisma.quote.update({
    where: { id: quoteId, customerId: customer.id },
    data: { status: 'declined', notes: reason ? `Declined: ${reason}` : 'Declined via portal' },
  });
}

export async function createPaymentIntent(token: string, invoiceId: string) {
  const customer = await prisma.customer.findUnique({ where: { portalToken: token } });
  if (!customer) throw new Error('Invalid portal token');

  const invoice = await prisma.invoice.findUnique({ 
    where: { id: invoiceId, customerId: customer.id } 
  });
  if (!invoice) throw new Error('Invoice not found');

  // Reuse existing logic from billing service would be better, but let's keep it self-contained for remediation
  const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(Number(invoice.balanceDue) * 100),
    currency: 'usd',
    metadata: { invoiceId: invoice.id, businessId: invoice.businessId, customerId: customer.id },
  });

  return { clientSecret: paymentIntent.client_secret };
}

export async function sendPortalMessage(token: string, content: string) {
  const customer = await prisma.customer.findUnique({ where: { portalToken: token } });
  if (!customer) throw new Error('Invalid portal token');

  return prisma.message.create({
    data: {
      content,
      senderId: customer.id, // In this system, senderId can be Customer ID or User ID
      senderType: 'customer',
      recipientId: customer.businessId, // For now, send to business (simplified)
      businessId: customer.businessId,
    }
  });
}
