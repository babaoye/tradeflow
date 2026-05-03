import { Request, Response, NextFunction } from 'express';
import { createQuoteSchema, updateQuoteSchema, convertQuoteToJobSchema } from './quote.schema';
import * as quoteService from './quote.service';

export async function createQuoteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;
    const data = createQuoteSchema.parse(req.body);

    const quote = await quoteService.createQuote(businessId, userId, data);
    res.status(201).json({ success: true, data: quote });
  } catch (error) {
    next(error);
  }
}

export async function getQuotesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const filters = req.query;

    const quotes = await quoteService.getQuotes(businessId, filters);
    res.json({ success: true, data: quotes });
  } catch (error) {
    next(error);
  }
}

export async function getQuoteByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { quoteId } = req.params;

    const quote = await quoteService.getQuoteById(businessId, quoteId);
    res.json({ success: true, data: quote });
  } catch (error) {
    next(error);
  }
}

export async function updateQuoteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { quoteId } = req.params;
    const data = updateQuoteSchema.parse(req.body);

    const updatedQuote = await quoteService.updateQuote(businessId, quoteId, data);
    res.json({ success: true, data: updatedQuote });
  } catch (error) {
    next(error);
  }
}

export async function deleteQuoteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { quoteId } = req.params;

    await quoteService.deleteQuote(businessId, quoteId);
    res.json({ success: true, message: 'Quote deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function sendQuoteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { quoteId } = req.params;

    const quote = await quoteService.sendQuote(businessId, quoteId);
    res.json({ success: true, data: quote, message: 'Quote sent successfully' });
  } catch (error) {
    next(error);
  }
}

export async function convertQuoteToJobHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;
    const { quoteId } = req.params;
    const scheduleData = convertQuoteToJobSchema.parse(req.body);

    const job = await quoteService.convertToJob(businessId, quoteId, userId, scheduleData);
    res.status(201).json({ success: true, data: job, message: 'Quote converted to job' });
  } catch (error) {
    next(error);
  }
}
