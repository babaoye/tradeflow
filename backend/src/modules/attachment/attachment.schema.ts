import { z } from 'zod';

export const uploadAttachmentSchema = z.object({
  jobId: z.string().uuid(),
  fileType: z.enum(['photo', 'video', 'document']),
});

export const getJobAttachmentsSchema = z.object({
  jobId: z.string().uuid(),
});
