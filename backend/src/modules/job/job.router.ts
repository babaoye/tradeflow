import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as jobController from './job.controller';

export const jobRouter = Router();

// All job routes require authentication
jobRouter.use(authenticate);

jobRouter.post('/', jobController.createJobHandler);
jobRouter.get('/', jobController.getJobsHandler);
jobRouter.post('/check-duplicate', jobController.checkDuplicateJobHandler);
jobRouter.get('/:jobId', jobController.getJobByIdHandler);
jobRouter.put('/:jobId', jobController.updateJobHandler);
jobRouter.delete('/:jobId', jobController.deleteJobHandler);
jobRouter.patch('/:jobId/status', jobController.updateJobStatusHandler);
jobRouter.patch('/:jobId/checklist', jobController.updateJobChecklistHandler);
jobRouter.patch('/:jobId/checklist/:itemId', jobController.updateChecklistItemHandler);
jobRouter.get('/:jobId/audit-log', jobController.getJobAuditLogHandler);
