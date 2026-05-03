import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as invoiceController from './invoice.controller';

export const invoiceRouter = Router();

invoiceRouter.use(authenticate);

invoiceRouter.post('/', invoiceController.createInvoiceHandler);
invoiceRouter.get('/', invoiceController.getInvoicesHandler);
invoiceRouter.get('/:invoiceId', invoiceController.getInvoiceByIdHandler);
invoiceRouter.put('/:invoiceId', invoiceController.updateInvoiceHandler);
invoiceRouter.delete('/:invoiceId', invoiceController.deleteInvoiceHandler);
invoiceRouter.post('/:invoiceId/send', invoiceController.sendInvoiceHandler);
invoiceRouter.post('/:invoiceId/payment', invoiceController.recordPaymentHandler);
invoiceRouter.post('/generate/job/:jobId', invoiceController.generateAutoInvoiceHandler);
invoiceRouter.post('/:invoiceId/stripe-payment-intent', invoiceController.createStripePaymentIntentHandler);
