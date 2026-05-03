import { Request, Response, NextFunction } from 'express';
import * as bookingService from './booking.service';

export async function createBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await bookingService.createBookingRequest(req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getBookingConfigHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = req.query;
    if (!businessId) throw new Error('Business ID is required');
    const result = await bookingService.getBookingConfig(businessId as string);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
