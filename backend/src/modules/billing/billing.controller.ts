import { Request, Response, NextFunction } from 'express';
import * as billingService from './billing.service';

export async function createCheckoutSessionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { plan } = req.body;
    const businessId = (req as any).user.businessId;
    const session = await billingService.createCheckoutSession(businessId, plan);
    res.json({ success: true, data: { url: session.url } });
  } catch (error) {
    next(error);
  }
}

export async function changePlanHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { plan } = req.body;
    const businessId = (req as any).user.businessId;
    const result = await billingService.changeSubscriptionPlan(businessId, plan);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getBillingStatusHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const result = await billingService.getBillingStatus(businessId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function webhookHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const sig = req.headers['stripe-signature'] as string;
    await billingService.handleWebhook(sig, req.body);
    res.json({ received: true });
  } catch (error) {
    res.status(400).send(`Webhook Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
