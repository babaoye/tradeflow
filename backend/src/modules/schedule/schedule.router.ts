import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as scheduleController from './schedule.controller';

export const scheduleRouter = Router();

// Apply authentication to all schedule routes
scheduleRouter.use(authenticate);

// Schedule endpoints
scheduleRouter.get('/', scheduleController.getScheduleHandler);
scheduleRouter.post('/check-conflict', scheduleController.checkConflictHandler);

// Technicians live locations
scheduleRouter.get('/technicians-locations', scheduleController.getTechniciansLiveLocationsHandler);

// GPS history
scheduleRouter.get('/gps-history', scheduleController.getGPSHistoryHandler);

// Time entry endpoints
scheduleRouter.post('/clock-in', scheduleController.clockInHandler);
scheduleRouter.post('/clock-out', scheduleController.clockOutHandler);
scheduleRouter.get('/timesheet', scheduleController.getTimesheetHandler);