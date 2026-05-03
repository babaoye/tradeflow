import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';
import fs from 'fs';
import path from 'path';

export async function createAttachment(businessId: string, userId: string, data: { jobId: string, fileType: "photo" | "video" | "document", fileUrl: string, fileName?: string, fileSize?: number }) {
  // Verify job exists and belongs to business
  const job = await prisma.job.findFirst({
    where: { id: data.jobId, businessId }
  });

  if (!job) throw new HttpError('Job not found', 404);

  return await prisma.jobAttachment.create({
    data: {
      jobId: data.jobId,
      uploadedBy: userId,
      fileType: data.fileType,
      fileUrl: data.fileUrl,
      fileName: data.fileName,
      fileSize: data.fileSize,
    }
  });
}

export async function getAttachmentsByJob(businessId: string, jobId: string) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, businessId }
  });

  if (!job) throw new HttpError('Job not found', 404);

  return await prisma.jobAttachment.findMany({
    where: { jobId },
    orderBy: { createdAt: 'desc' }
  });
}

export async function deleteAttachment(businessId: string, attachmentId: string) {
  const attachment = await prisma.jobAttachment.findFirst({
    where: { id: attachmentId },
    include: { job: true }
  });

  if (!attachment || attachment.job.businessId !== businessId) {
    throw new HttpError('Attachment not found', 404);
  }

  // Physical deletion from local filesystem
  const filename = attachment.fileUrl.split('/').pop();
  if (filename) {
    const filePath = path.join(process.cwd(), 'uploads', filename);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (err) {
      console.error(`Failed to delete physical file: ${filePath}`, err);
      // We still delete the DB record to avoid hanging references
    }
  }
  
  return await prisma.jobAttachment.delete({
    where: { id: attachmentId }
  });
}
