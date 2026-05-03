import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';
import * as c from './location.controller';

export const locationRouter = Router();

locationRouter.use(authenticate);

locationRouter.get('/', c.getLocationsHandler);
locationRouter.get('/:locationId', c.getLocationByIdHandler);
locationRouter.post('/', requireRole('admin'), c.createLocationHandler);
locationRouter.put('/:locationId', requireRole('admin'), c.updateLocationHandler);
locationRouter.delete('/:locationId', requireRole('admin'), c.deleteLocationHandler);

// Assign / remove a user from a location
locationRouter.post('/:locationId/users', requireRole('admin'), c.assignUserHandler);
locationRouter.delete('/:locationId/users/:userId', requireRole('admin'), c.removeUserHandler);

// Jobs filtered by location
locationRouter.get('/:locationId/jobs', c.getJobsByLocationHandler);
