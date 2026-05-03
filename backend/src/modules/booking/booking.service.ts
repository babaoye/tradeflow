import { prisma } from '../../config/database';

export async function createBookingRequest(data: {
  businessId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  serviceType: string;
  description: string;
  preferredDate?: string;
}) {
  // 1. Create or find customer
  let customer = await prisma.customer.findFirst({
    where: { email: data.email, businessId: data.businessId },
  });

  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        businessId: data.businessId,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
      },
    });
  }

  // 2. Create Job in 'draft' or 'pending' status
  return prisma.job.create({
    data: {
      businessId: data.businessId,
      customerId: customer.id,
      title: `Booking Request: ${data.serviceType}`,
      description: data.description,
      status: 'pending',
      jobType: data.serviceType,
      scheduledStart: data.preferredDate ? new Date(data.preferredDate) : null,
    },
  });
}

export async function getBookingConfig(businessId: string) {
  const [business, config] = await Promise.all([
    prisma.business.findUnique({
      where: { id: businessId },
      select: { name: true, logoUrl: true, tradeType: true, tradeLabel: true }
    }),
    prisma.tradeConfig.findUnique({
      where: { businessId }
    })
  ]);

  if (!business) throw new Error('Business not found');

  return {
    business,
    services: config?.serviceCategories || [],
    jobTypes: config?.jobTypes || []
  };
}
