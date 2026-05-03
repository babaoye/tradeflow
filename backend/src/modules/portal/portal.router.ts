import { Router } from 'express';
import * as portalController from './portal.controller';

export const portalRouter = Router();

// Public routes (no authentication middleware)
portalRouter.get('/:token', portalController.getPortalHandler);
portalRouter.post('/accept-quote', portalController.acceptQuoteHandler);
portalRouter.post('/decline-quote', portalController.declineQuoteHandler);
portalRouter.post('/checkout', portalController.createPaymentIntentHandler);
portalRouter.post('/message', portalController.sendMessageHandler);
