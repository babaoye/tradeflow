import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/authenticate';
import { getSchedule, checkConflict, getTechniciansLiveLocations, getGPSHistory, clockIn, clockOut, getTimesheet } from './schedule.service';
import { getScheduleQuerySchema, checkConflictSchema, clockInSchema, clockOutSchema } from './schedule.schema';

// ─── Schedule Handlers ────────────────────────────────────────────────────────

export async function getScheduleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { startDate, endDate, technicianId } = getScheduleQuerySchema.parse(req.query);

    const jobs = await getSchedule(businessId, startDate, endDate, technicianId);

    res.json({
      success: true,
      data: jobs,
    });
  } catch (error) {
    next(error);
  }
}

export async function checkConflictHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { technicianId, scheduledStart, scheduledEnd, excludeJobId } = checkConflictSchema.parse(req.body);

    const hasConflict = await checkConflict(
      businessId,
      technicianId,
      scheduledStart,
      scheduledEnd,
      excludeJobId
    );

    res.json({
      success: true,
      data: { hasConflict },
    });
  } catch (error) {
    next(error);
  }
}

export async function getTechniciansLiveLocationsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;

    const locations = await getTechniciansLiveLocations(businessId);

    res.json({
      success: true,
      data: locations,
    });
  } catch (error) {
    next(error);
  }
}

export async function getGPSHistoryHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { userId, startDate, endDate } = req.query;

    if (!userId || !startDate || !endDate) {
      throw new Error('Missing required query parameters');
    }

    const history = await getGPSHistory(businessId, userId as string, startDate as string, endDate as string);

    res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Time Entry Handlers ──────────────────────────────────────────────────────

export async function clockInHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const { businessId } = res.locals.user;
    const { jobId, latitude, longitude } = clockInSchema.parse(req.body);

    const timeEntry = await clockIn(userId, businessId, jobId, latitude, longitude);

    res.status(201).json({
      success: true,
      data: timeEntry,
      message: 'Clocked in successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function clockOutHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const { timeEntryId, latitude, longitude, breakMinutes } = clockOutSchema.parse(req.body);

    const timeEntry = await clockOut(userId, timeEntryId, latitude, longitude, breakMinutes);

    res.json({
      success: true,
      data: timeEntry,
      message: 'Clocked out successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function getTimesheetHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { startDate, endDate, userId } = req.query;

    if (!startDate || !endDate) {
      throw new Error('Missing required query parameters');
    }

    const timesheet = await getTimesheet(businessId, startDate as string, endDate as string, userId as string);

    res.json({
      success: true,
      data: timesheet,
    });
  } catch (error) {
    next(error);
  }
}