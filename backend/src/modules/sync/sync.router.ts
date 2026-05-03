import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as syncController from './sync.controller';

export const syncRouter = Router();

syncRouter.use(authenticate);

syncRouter.get('/pull', syncController.pullHandler);
syncRouter.post('/push', syncController.pushHandler);
