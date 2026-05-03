import { prisma } from '../../config/database';

export async function createMessage(data: any) {
  return prisma.message.create({
    data: {
      businessId: data.businessId,
      jobId: data.jobId,
      senderType: data.senderType,
      senderId: data.senderId,
      recipientType: data.recipientType,
      recipientId: data.recipientId,
      body: data.body,
    },
  });
}

export async function getChatHistory(businessId: string, recipientId: string, senderId: string) {
  return prisma.message.findMany({
    where: {
      businessId,
      OR: [
        { senderId, recipientId },
        { senderId: recipientId, recipientId: senderId },
      ],
    },
    orderBy: { createdAt: 'asc' },
  });
}
