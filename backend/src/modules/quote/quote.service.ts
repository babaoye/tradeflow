import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';
import { sendEmail } from '../../services/email.service';
import { sendSms } from '../../services/sms.service';

// Utility to generate Quote Number
function generateQuoteNumber() {
  return `QT-${Date.now().toString().slice(-6)}`;
}

export async function createQuote(businessId: string, createdBy: string, data: any) {
  // Process options to calculate margins per option
  const processedOptions = (data.options || []).map((opt: any) => {
     const totalCost = (opt.lineItems || []).reduce((acc: number, item: any) => 
       acc + (Number(item.costPrice || 0) * Number(item.quantity || 1)), 0);
     return {
       ...opt,
       totalCost,
       estimatedMargin: Number(opt.total || 0) - totalCost
     };
  });

  return await prisma.quote.create({
    data: {
      ...data,
      lineItems: { options: processedOptions }, // Store tiered options in JSON field
      total: processedOptions[0]?.total || 0, // Default total to first option
      quoteNumber: generateQuoteNumber(),
      businessId,
      createdBy,
    },
  });
}

export async function getQuotes(businessId: string, filters: any = {}) {
  const where: any = { businessId };
  
  if (filters.status) where.status = filters.status;
  if (filters.customerId) where.customerId = filters.customerId;

  return await prisma.quote.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
    }
  });
}

export async function getQuoteById(businessId: string, quoteId: string) {
  const quote = await prisma.quote.findFirst({
    where: { id: quoteId, businessId },
    include: {
      customer: true,
      creator: { select: { id: true, firstName: true, lastName: true } }
    }
  });

  if (!quote) throw new HttpError('Quote not found', 404);
  return quote;
}

export async function updateQuote(businessId: string, quoteId: string, data: any) {
  await getQuoteById(businessId, quoteId);

  let updateData = { ...data };
  if (data.options) {
    const processedOptions = data.options.map((opt: any) => {
      const totalCost = (opt.lineItems || []).reduce((acc: number, item: any) => 
        acc + (Number(item.costPrice || 0) * Number(item.quantity || 1)), 0);
      return {
        ...opt,
        totalCost,
        estimatedMargin: Number(opt.total || 0) - totalCost
      };
    });
    updateData.lineItems = { options: processedOptions };
    updateData.total = processedOptions[0]?.total || 0;
    delete updateData.options;
  }

  return await prisma.quote.update({
    where: { id: quoteId },
    data: {
      ...updateData,
      updatedAt: new Date(),
    },
  });
}

export async function deleteQuote(businessId: string, quoteId: string) {
  await getQuoteById(businessId, quoteId);
  return await prisma.quote.delete({ where: { id: quoteId } });
}

export async function sendQuote(businessId: string, quoteId: string) {
  const quote = await getQuoteById(businessId, quoteId);
  const business = await prisma.business.findUnique({ where: { id: businessId } });
  
  const portalUrl = `${process.env.CLIENT_URL}/portal/quote/${quote.id}`;
  const message = `Hi ${quote.customer.firstName}, your quote ${quote.quoteNumber} from ${business?.name} is ready. View it here: ${portalUrl}`;

  // 1. Send SMS if phone exists
  if (quote.customer.phone) {
    try {
      await sendSms(quote.customer.phone, message);
    } catch (e) {
      console.error('[Quote] Failed to send SMS', e);
    }
  }

  // 2. Send Email if email exists
  if (quote.customer.email) {
    try {
      await sendEmail({
        to: quote.customer.email,
        subject: `New Quote: ${quote.quoteNumber} from ${business?.name}`,
        html: `
          <h1>Quote Ready</h1>
          <p>${message}</p>
          <a href="${portalUrl}" style="padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 8px;">View Quote Options</a>
        `,
        provider: 'smtp'
      });
    } catch (e) {
      console.error('[Quote] Failed to send Email', e);
    }
  }
  
  return await prisma.quote.update({
    where: { id: quoteId },
    data: {
      status: 'sent',
      sentAt: new Date(),
      updatedAt: new Date()
    }
  });
}

export async function convertToJob(businessId: string, quoteId: string, userId: string, scheduleData: any) {
  const quote = await getQuoteById(businessId, quoteId);
  
  // Find the selected option if provided, otherwise default to first
  const options = (quote.lineItems as any).options || [];
  const selectedOption = options.find((opt: any) => opt.name === scheduleData.optionName) || options[0];

  return await prisma.$transaction(async (tx: any) => {
    // 1. Mark quote as accepted
    await tx.quote.update({
      where: { id: quoteId },
      data: { 
        status: 'accepted', 
        acceptedAt: new Date(),
        selectedOptionId: scheduleData.optionName || options[0]?.name 
      }
    });

    // 2. Create the Job based on selected Package
    const job = await tx.job.create({
      data: {
        businessId,
        customerId: quote.customerId,
        quoteId: quote.id,
        title: quote.title || `Job from ${selectedOption?.name} - ${quote.quoteNumber}`,
        description: quote.notes || `Package: ${selectedOption?.name}`,
        status: scheduleData.scheduledStart ? 'scheduled' : 'unscheduled',
        scheduledStart: scheduleData.scheduledStart,
        scheduledEnd: scheduleData.scheduledEnd,
        assignedTo: scheduleData.assignedTo,
        createdBy: userId,
        address: quote.customer.address,
        city: quote.customer.city,
        state: quote.customer.state,
        postalCode: quote.customer.postalCode,
        totalCost: selectedOption?.totalCost || 0,
        estimatedMargin: selectedOption?.estimatedMargin || 0,
      }
    });

    return job;
  });
}
