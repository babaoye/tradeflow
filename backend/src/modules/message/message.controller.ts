import { Request, Response, NextFunction } from 'express';
import * as messageService from './message.service';

export async function getHistoryHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { recipientId } = req.params;
    const senderId = (req as any).user.userId;
    const businessId = (req as any).user.businessId;

    const history = await messageService.getChatHistory(businessId, recipientId, senderId);
    res.json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
}

export async function sendMessageHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const senderId = (req as any).user.userId;
    const { recipientId, body, jobId } = req.body;

    const result = await messageService.createMessage({
      businessId,
      senderId,
      senderType: 'business', // Assuming internal app usage for this router
      recipientId,
      recipientType: 'customer', // Defaulting to customer for now
      body,
      jobId,
    });

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
