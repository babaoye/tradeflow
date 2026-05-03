import { Request, Response, NextFunction } from 'express';
import * as attachmentService from './attachment.service';
import { uploadAttachmentSchema } from './attachment.schema';
import { uploadToS3 } from './s3.service';
import { env } from '../../config/env';
import path from 'path';

export async function uploadAttachmentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const data = uploadAttachmentSchema.parse(req.body);

    let fileUrl: string;

    if (env.AWS_S3_BUCKET && env.AWS_ACCESS_KEY_ID) {
      // Upload to S3
      const ext = path.extname(req.file.originalname);
      const key = `attachments/${businessId}/${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
      fileUrl = await uploadToS3(req.file, key);
    } else {
      // Fallback to local filesystem
      fileUrl = `/uploads/${req.file.filename}`;
    }

    const attachment = await attachmentService.createAttachment(businessId, userId, {
      jobId: data.jobId,
      fileType: data.fileType as 'photo' | 'video' | 'document',
      fileUrl,
      fileName: req.file.originalname,
      fileSize: req.file.size,
    });

    res.status(201).json({ success: true, data: attachment });
  } catch (error) {
    next(error);
  }
}

export async function getJobAttachmentsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { jobId } = req.params;

    const attachments = await attachmentService.getAttachmentsByJob(businessId, jobId);
    res.json({ success: true, data: attachments });
  } catch (error) {
    next(error);
  }
}

export async function deleteAttachmentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { attachmentId } = req.params;

    await attachmentService.deleteAttachment(businessId, attachmentId);
    res.json({ success: true, message: 'Attachment deleted successfully' });
  } catch (error) {
    next(error);
  }
}
