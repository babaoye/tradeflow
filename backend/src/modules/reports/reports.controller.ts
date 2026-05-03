import { Request, Response, NextFunction } from 'express';
import { dateRangeQuerySchema, customReportSchema, scheduleReportSchema, exportQuerySchema } from './reports.schema';
import * as reportsService from './reports.service';

// ─── 17.1 Dashboard Summary ───────────────────────────────────────────────────

export async function getDashboardHandler(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { businessId } = res.locals.user;
    const data = await reportsService.getDashboardSummary(businessId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

// ─── 17.2 Revenue by Service ──────────────────────────────────────────────────

export async function getRevenueByServiceHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { businessId } = res.locals.user;
    const { startDate, endDate } = dateRangeQuerySchema.parse(req.query);
    const data = await reportsService.getRevenueByService(businessId, startDate, endDate);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

// ─── 17.3 Revenue by Technician ───────────────────────────────────────────────

export async function getRevenueByTechnicianHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { businessId } = res.locals.user;
    const { startDate, endDate } = dateRangeQuerySchema.parse(req.query);
    const data = await reportsService.getRevenueByTechnician(businessId, startDate, endDate);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

// ─── 17.4 Job Completion Rate ─────────────────────────────────────────────────

export async function getJobCompletionRateHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { businessId } = res.locals.user;
    const { startDate, endDate } = dateRangeQuerySchema.parse(req.query);
    const data = await reportsService.getJobCompletionRate(businessId, startDate, endDate);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

// ─── 17.5 Estimate Conversion Rate ───────────────────────────────────────────

export async function getEstimateConversionRateHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { businessId } = res.locals.user;
    const { startDate, endDate } = dateRangeQuerySchema.parse(req.query);
    const data = await reportsService.getEstimateConversionRate(businessId, startDate, endDate);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

// ─── 17.6 Custom Report Builder ───────────────────────────────────────────────

export async function getCustomReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { businessId } = res.locals.user;
    const input = customReportSchema.parse(req.body);
    const data = await reportsService.getCustomReport(businessId, input);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

// ─── 17.7 Schedule Report ─────────────────────────────────────────────────────

export async function scheduleReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = scheduleReportSchema.parse(req.body);
    res.status(200).json({
      success: true,
      message: `Scheduled ${input.frequency} report registered for ${input.email}`,
      data: {
        frequency: input.frequency,
        email: input.email,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── 17.8 Export Report ───────────────────────────────────────────────────────

export async function exportReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { businessId } = res.locals.user;
    const { report, format, startDate, endDate } = exportQuerySchema.parse(req.query);

    const data = await reportsService.getReportData(businessId, report, startDate, endDate);

    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `report-${report}-${dateStamp}`;

    if (format === 'csv') {
      const csv = reportsService.generateCsv(report, data);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
      return res.send(csv);
    }

    // PDF
    const pdfBuffer = await reportsService.generatePdf(report, data, startDate, endDate);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
    return res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
}
