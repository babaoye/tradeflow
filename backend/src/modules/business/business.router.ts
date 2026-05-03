import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { getProfileHandler, updateProfileHandler, getTradeConfigHandler, updateTradeConfigHandler, getBookingConfigHandler, updateBookingConfigHandler } from './business.controller';

export const businessRouter = Router();

businessRouter.use(authenticate);

businessRouter.get('/profile', getProfileHandler);
businessRouter.put('/profile', updateProfileHandler);

businessRouter.get('/trade-config', getTradeConfigHandler);
businessRouter.put('/trade-config', updateTradeConfigHandler);

businessRouter.get('/booking-config', getBookingConfigHandler);
businessRouter.put('/booking-config', updateBookingConfigHandler);