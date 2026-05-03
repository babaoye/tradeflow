import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as messageController from './message.controller';

export const messageRouter = Router();

messageRouter.use(authenticate);

messageRouter.get('/history/:recipientId', messageController.getHistoryHandler);
messageRouter.post('/', messageController.sendMessageHandler);
