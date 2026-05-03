import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';
import * as gpsController from './gps.controller';

export const gpsRouter = Router();

// Apply authentication to all GPS routes
gpsRouter.use(authenticate);

// GPS endpoints
gpsRouter.post('/location', gpsController.postLocationHandler);
gpsRouter.get('/technicians', requireRole('admin', 'dispatcher'), gpsController.getTechniciansHandler);
gpsRouter.get('/history/:userId', requireRole('admin', 'dispatcher'), gpsController.getGpsHistoryHandler);
gpsRouter.post('/optimize-route', requireRole('admin', 'dispatcher', 'technician'), gpsController.optimizeRouteHandler);
gpsRouter.post('/notify-eta', requireRole('admin', 'dispatcher', 'technician'), gpsController.notifyEtaHandler);
