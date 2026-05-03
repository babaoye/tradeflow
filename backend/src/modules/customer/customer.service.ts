import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';
import crypto from 'crypto';

// ─── Customer Service ─────────────────────────────────────────────────────────

export async function createCustomer(businessId: string, data: any) {
  // Generate a random portal token
  const portalToken = crypto.randomBytes(16).toString('hex');
  
  const customer = await prisma.customer.create({
    data: {
      ...data,
      businessId,
      portalToken,
      tags: data.tags || [],
    },
  });

  // Audit Log
  await prisma.auditLog.create({
    data: {
      businessId,
      action: 'create',
      entityType: 'customer',
      entityId: customer.id,
      userId: data.createdBy || 'system', // Best effort to track creator
    },
  });

  return customer;
}

export async function getCustomers(businessId: string, filters: any = {}) {
  const where: any = { businessId };

  // Archived filter — default to active only
  if (filters.isArchived === 'true') {
    where.isArchived = true;
  } else if (filters.isArchived === 'false' || !filters.isArchived) {
    where.isArchived = false;
  }
  // if isArchived is undefined and no explicit value, show active only (default)

  if (filters.search) {
    where.OR = [
      { firstName: { contains: filters.search, mode: 'insensitive' } },
      { lastName: { contains: filters.search, mode: 'insensitive' } },
      { email: { contains: filters.search, mode: 'insensitive' } },
      { phone: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  if (filters.hasBalance === 'true') {
    where.outstandingBalance = { gt: 0 };
  }

  if (filters.tag) {
    where.tags = { array_contains: filters.tag };
  }

  return await prisma.customer.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getCustomerById(businessId: string, customerId: string) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, businessId },
    include: {
      jobs: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      invoices: {
        where: { status: { not: 'paid' } }
      }
    }
  });

  if (!customer) {
    throw new HttpError('Customer not found', 404);
  }

  return customer;
}

export async function updateCustomer(businessId: string, customerId: string, data: any) {
  // Verify existence
  await getCustomerById(businessId, customerId);

  return await prisma.customer.update({
    where: { id: customerId },
    data: {
      ...data,
      updatedAt: new Date(),
    },
  });
}

export async function deleteCustomer(businessId: string, customerId: string) {
  // We use soft delete by setting isArchived and ensuring it exists
  await getCustomerById(businessId, customerId);

  return await prisma.customer.update({
    where: { id: customerId },
    data: { isArchived: true, updatedAt: new Date() },
  });
}

export async function checkDuplicates(businessId: string, data: any) {
  const { firstName, lastName, email, phone } = data;
  
  const orConditions: any[] = [];
  if (email) orConditions.push({ email });
  if (phone) orConditions.push({ phone });
  if (firstName && lastName) {
    orConditions.push({
      firstName: { equals: firstName, mode: 'insensitive' },
      lastName: { equals: lastName, mode: 'insensitive' }
    });
  }

  if (orConditions.length === 0) return [];

  return await prisma.customer.findMany({
    where: {
      businessId,
      isArchived: false,
      OR: orConditions,
    },
  });
}

export async function mergeCustomers(businessId: string, primaryId: string, secondaryId: string) {
  if (primaryId === secondaryId) throw new HttpError('Cannot merge customer into themselves', 400);

  // Run in transaction
  return await prisma.$transaction(async (tx: any) => {
    // Verify both exist
    const primary = await tx.customer.findFirst({ where: { id: primaryId, businessId }});
    const secondary = await tx.customer.findFirst({ where: { id: secondaryId, businessId }});

    if (!primary || !secondary) {
      throw new HttpError('One or both customers not found', 404);
    }

    // Move Jobs
    await tx.job.updateMany({
      where: { customerId: secondaryId },
      data: { customerId: primaryId }
    });

    // Move Quotes
    await tx.quote.updateMany({
      where: { customerId: secondaryId },
      data: { customerId: primaryId }
    });

    // Move Invoices
    await tx.invoice.updateMany({
      where: { customerId: secondaryId },
      data: { customerId: primaryId }
    });

    // Combine outstanding balances
    const newBalance = Number(primary.outstandingBalance) + Number(secondary.outstandingBalance);

    // Update primary customer balance and tags
    const combinedTags = Array.from(new Set([
      ...(Array.isArray(primary.tags) ? primary.tags : []),
      ...(Array.isArray(secondary.tags) ? secondary.tags : [])
    ]));

    await tx.customer.update({
      where: { id: primaryId },
      data: {
        outstandingBalance: newBalance,
        tags: combinedTags,
      }
    });

    // Archive or completely delete secondary customer
    // Soft deleting is safer
    await tx.customer.update({
      where: { id: secondaryId },
      data: {
        isArchived: true,
        notes: `Merged into customer ${primaryId}. Previous notes: ${secondary.notes || ''}`
      }
    });

    // Audit log for merge
    await tx.auditLog.create({
      data: {
        businessId,
        action: 'merge',
        entityType: 'customer',
        entityId: primaryId,
        changes: { mergedFrom: secondaryId },
        userId: 'system', // Transacton context
      }
    });

    return { success: true, primaryCustomerId: primaryId };
  });
}
