import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';
import * as reportsController from './reports.controller';

export const reportsRouter = Router();

// All report routes require authentication and admin/dispatcher role
reportsRouter.use(authenticate);
reportsRouter.use(requireRole('admin', 'dispatcher'));

// 17.1 — Dashboard summary
reportsRouter.get('/dashboard', reportsController.getDashboardHandler);

// 17.2 — Revenue by service
reportsRouter.get('/revenue-by-service', reportsController.getRevenueByServiceHandler);

// 17.3 — Revenue by technician
reportsRouter.get('/revenue-by-technician', reportsController.getRevenueByTechnicianHandler);

// 17.4 — Job completion rate
reportsRouter.get('/job-completion-rate', reportsController.getJobCompletionRateHandler);

// 17.5 — Estimate conversion rate
reportsRouter.get('/estimate-conversion-rate', reportsController.getEstimateConversionRateHandler);

// 17.6 — Custom report builder
reportsRouter.post('/custom', reportsController.getCustomReportHandler);

// 17.7 — Schedule report subscription
reportsRouter.post('/schedule', reportsController.scheduleReportHandler);

// 17.8 — Export report (CSV or PDF)
reportsRouter.get('/export', reportsController.exportReportHandler);
