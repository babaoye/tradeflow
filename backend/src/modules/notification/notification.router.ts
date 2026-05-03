import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as notificationController from './notification.controller';

export const notificationRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get('/', notificationController.getNotificationsHandler);
notificationRouter.post('/save-token', notificationController.savePushTokenHandler);
notificationRouter.get('/settings', notificationController.getNotificationSettingsHandler);
notificationRouter.put('/settings', notificationController.updateNotificationSettingsHandler);
