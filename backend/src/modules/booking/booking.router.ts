import { Router } from 'express';
import * as bookingController from './booking.controller';

export const bookingRouter = Router();

// Public routes for the widget
bookingRouter.get('/', bookingController.getBookingConfigHandler);
bookingRouter.post('/', bookingController.createBookingHandler);
