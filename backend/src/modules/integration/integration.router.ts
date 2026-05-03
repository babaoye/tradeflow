import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as c from './integration.controller';

export const integrationRouter = Router();

// QB callback is public (Intuit redirects here with no auth header)
integrationRouter.get('/quickbooks/callback', c.quickbooksCallbackHandler);

integrationRouter.use(authenticate);

// 21.1 — QB OAuth
integrationRouter.get('/quickbooks/connect', c.quickbooksConnectHandler);

// 21.2 — Customer sync
integrationRouter.post('/quickbooks/customers/:customerId/sync', c.quickbooksSyncCustomerHandler);

// 21.4 — Invoice push
integrationRouter.post('/quickbooks/invoices/:invoiceId/push', c.quickbooksPushInvoiceHandler);

// 21.3 — Payment sync
integrationRouter.post('/quickbooks/invoices/:invoiceId/sync-payment', c.quickbooksSyncPaymentHandler);

// 22.2 — API key management
integrationRouter.get('/api-keys', c.listApiKeysHandler);
integrationRouter.post('/api-keys', c.createApiKeyHandler);
integrationRouter.delete('/api-keys/:keyId', c.deleteApiKeyHandler);

// 22.3 — Zapier outbound trigger
integrationRouter.post('/zapier/trigger', c.zapierWebhookHandler);
