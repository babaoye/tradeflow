import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';
import * as teamController from './team.controller';

export const teamRouter = Router();

teamRouter.use(authenticate);

// 18.0 — Get team members
teamRouter.get('/', teamController.getTeamHandler);

// 18.1 — Invite member (sends real email)
teamRouter.post('/invite', requireRole('admin'), teamController.inviteHandler);

// 18.3 — Update member role
teamRouter.patch('/:userId/role', requireRole('admin'), teamController.updateRoleHandler);

// 18.4 — Availability (working hours)
teamRouter.get('/:userId/availability', teamController.getAvailabilityHandler);
teamRouter.put('/:userId/availability', requireRole('admin'), teamController.updateAvailabilityHandler);

// 18.6 — Technician performance report
teamRouter.get('/performance', requireRole('admin', 'dispatcher'), teamController.getTechnicianPerformanceHandler);
