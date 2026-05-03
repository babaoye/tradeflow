import { Request, Response, NextFunction } from 'express';
import { createInvoiceSchema, updateInvoiceSchema, recordPaymentSchema } from './invoice.schema';
import * as invoiceService from './invoice.service';

export async function createInvoiceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;
    const data = createInvoiceSchema.parse(req.body);

    const invoice = await invoiceService.createInvoice(businessId, userId, data);
    res.status(201).json({ success: true, data: invoice });
  } catch (error) {
    next(error);
  }
}

export async function getInvoicesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const filters = req.query;

    const invoices = await invoiceService.getInvoices(businessId, filters);
    res.json({ success: true, data: invoices });
  } catch (error) {
    next(error);
  }
}

export async function getInvoiceByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { invoiceId } = req.params;

    const invoice = await invoiceService.getInvoiceById(businessId, invoiceId);
    res.json({ success: true, data: invoice });
  } catch (error) {
    next(error);
  }
}

export async function updateInvoiceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { invoiceId } = req.params;
    const data = updateInvoiceSchema.parse(req.body);

    const updatedInvoice = await invoiceService.updateInvoice(businessId, invoiceId, data);
    res.json({ success: true, data: updatedInvoice });
  } catch (error) {
    next(error);
  }
}

export async function deleteInvoiceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { invoiceId } = req.params;

    await invoiceService.deleteInvoice(businessId, invoiceId);
    res.json({ success: true, message: 'Invoice deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function sendInvoiceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { invoiceId } = req.params;

    const invoice = await invoiceService.sendInvoice(businessId, invoiceId);
    res.json({ success: true, data: invoice, message: 'Invoice sent successfully' });
  } catch (error) {
    next(error);
  }
}

export async function recordPaymentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { invoiceId } = req.params;
    const data = recordPaymentSchema.parse(req.body);

    const invoice = await invoiceService.recordPayment(businessId, invoiceId, data);
    res.json({ success: true, data: invoice, message: 'Payment recorded successfully' });
  } catch (error) {
    next(error);
  }
}

export async function generateAutoInvoiceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId, id: userId } = res.locals.user;
    const { jobId } = req.params;

    const invoice = await invoiceService.generateFromJob(businessId, userId, jobId);
    res.status(201).json({ success: true, data: invoice, message: 'Invoice generated from job' });
  } catch (error) {
    next(error);
  }
}

export async function createStripePaymentIntentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { invoiceId } = req.params;

    const intent = await invoiceService.createStripePaymentIntent(businessId, invoiceId);
    res.json({ success: true, data: intent });
  } catch (error) {
    next(error);
  }
}
