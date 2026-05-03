import { Request, Response, NextFunction } from 'express';
import {
  createJobSchema,
  updateJobSchema,
  updateJobStatusSchema,
  updateJobChecklistSchema,
  updateChecklistItemSchema,
  checkDuplicateJobSchema,
  listJobsQuerySchema,
  auditLogQuerySchema,
} from './job.schema';
import * as jobService from './job.service';

// ─── Job Controller ───────────────────────────────────────────────────────────

export async function createJobHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;
    const data = createJobSchema.parse(req.body);
    const ipAddress = req.ip || req.socket?.remoteAddress;

    const job = await jobService.createJob(businessId, userId, data, ipAddress);
    res.status(201).json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
}

export async function getJobsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const filters = listJobsQuerySchema.parse(req.query);

    const result = await jobService.getJobs(businessId, filters);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getJobByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { jobId } = req.params;

    const job = await jobService.getJobById(businessId, jobId);
    res.json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
}

export async function updateJobHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;
    const { jobId } = req.params;
    const data = updateJobSchema.parse(req.body);
    const ipAddress = req.ip || req.socket?.remoteAddress;

    const updatedJob = await jobService.updateJob(businessId, jobId, data, userId, ipAddress);
    res.json({ success: true, data: updatedJob });
  } catch (error) {
    next(error);
  }
}

export async function deleteJobHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;
    const { jobId } = req.params;
    const ipAddress = req.ip || req.socket?.remoteAddress;

    await jobService.deleteJob(businessId, jobId, userId, ipAddress);
    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function updateJobStatusHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;
    const { jobId } = req.params;
    const { status } = updateJobStatusSchema.parse(req.body);
    const ipAddress = req.ip || req.socket?.remoteAddress;

    const updatedJob = await jobService.updateJobStatus(businessId, jobId, status, userId, ipAddress);
    res.json({ success: true, data: updatedJob });
  } catch (error) {
    next(error);
  }
}

export async function updateJobChecklistHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { jobId } = req.params;
    const { checklist } = updateJobChecklistSchema.parse(req.body);

    const updatedJob = await jobService.updateJobChecklist(businessId, jobId, checklist);
    res.json({ success: true, data: updatedJob });
  } catch (error) {
    next(error);
  }
}

export async function updateChecklistItemHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { jobId, itemId } = req.params;
    const { completed } = updateChecklistItemSchema.parse(req.body);

    const updatedJob = await jobService.updateChecklistItem(businessId, jobId, itemId, completed);
    res.json({ success: true, data: updatedJob });
  } catch (error) {
    next(error);
  }
}

export async function checkDuplicateJobHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const data = checkDuplicateJobSchema.parse(req.body);

    const result = await jobService.checkDuplicateJob(businessId, data);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getJobAuditLogHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { jobId } = req.params;
    const filters = auditLogQuerySchema.parse(req.query);

    const result = await jobService.getJobAuditLog(businessId, jobId, filters);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}
