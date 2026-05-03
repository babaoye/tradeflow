import { Request, Response, NextFunction } from 'express';
import * as portalService from './portal.service';

export async function getPortalHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = req.params;
    const data = await portalService.getPortalData(token);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function acceptQuoteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, quoteId } = req.body;
    const result = await portalService.acceptQuote(token, quoteId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function declineQuoteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, quoteId, reason } = req.body;
    const result = await portalService.declineQuote(token, quoteId, reason);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function createPaymentIntentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, invoiceId } = req.body;
    const result = await portalService.createPaymentIntent(token, invoiceId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function sendMessageHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, content } = req.body;
    const result = await portalService.sendPortalMessage(token, content);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
