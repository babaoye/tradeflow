import { Router, raw } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as billingController from './billing.controller';

export const billingRouter = Router();

// Webhook needs raw body for signature verification
billingRouter.post('/webhook', raw({ type: 'application/json' }), billingController.webhookHandler);

billingRouter.use(authenticate);
billingRouter.get('/status', billingController.getBillingStatusHandler);
billingRouter.post('/create-checkout-session', billingController.createCheckoutSessionHandler);
billingRouter.post('/change-plan', billingController.changePlanHandler);
