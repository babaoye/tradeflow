import { Request, Response, NextFunction } from 'express';
import * as qbService from './quickbooks.service';
import axios from 'axios';
import { prisma } from '../../config/database';
import crypto from 'crypto';

// ─── 21.1 QuickBooks OAuth2 ───────────────────────────────────────────────────

export async function quickbooksConnectHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const url = qbService.getAuthorizationUrl(businessId);
    res.json({ success: true, data: { authUrl: url } });
  } catch (error) {
    next(error);
  }
}

export async function quickbooksCallbackHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { code, realmId, state: businessId } = req.query as Record<string, string>;
    if (!code || !realmId || !businessId) {
      return res.status(400).json({ success: false, message: 'Missing OAuth parameters' });
    }
    await qbService.exchangeCodeForTokens(code, realmId, businessId);
    res.redirect(`${process.env.CLIENT_URL}/settings/integrations?qb=connected`);
  } catch (error) {
    next(error);
  }
}

export async function quickbooksSyncCustomerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { customerId } = req.params;
    const result = await qbService.syncCustomer(businessId, customerId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function quickbooksPushInvoiceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { invoiceId } = req.params;
    const { qbCustomerId } = req.body;
    const result = await qbService.pushInvoice(businessId, invoiceId, qbCustomerId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function quickbooksSyncPaymentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { invoiceId } = req.params;
    const { qbCustomerId, qbInvoiceId } = req.body;
    const result = await qbService.syncPayment(businessId, invoiceId, qbCustomerId, qbInvoiceId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

// ─── 22.2 API Key Management ──────────────────────────────────────────────────

export async function listApiKeysHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const keys = await (prisma as any).notification.findMany({
      where: { businessId, type: 'api_key' },
      select: { id: true, title: true, createdAt: true, data: true },
    });
    // Mask the actual key — only show prefix
    const masked = keys.map((k: any) => ({
      id: k.id,
      name: k.title,
      prefix: (k.data?.key as string)?.slice(0, 12) + '••••••••',
      createdAt: k.createdAt,
    }));
    res.json({ success: true, data: masked });
  } catch (error) {
    next(error);
  }
}

export async function createApiKeyHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Key name is required' });

    const rawKey = `tf_live_${crypto.randomBytes(24).toString('hex')}`;
    const hashedKey = crypto.createHash('sha256').update(rawKey).digest('hex');

    await (prisma as any).notification.create({
      data: {
        businessId,
        type: 'api_key',
        title: name,
        body: 'API Key',
        data: { key: hashedKey, prefix: rawKey.slice(0, 12) },
      },
    });

    // Return the raw key ONCE — it cannot be retrieved again
    res.status(201).json({ success: true, data: { name, key: rawKey, message: 'Store this key securely — it will not be shown again.' } });
  } catch (error) {
    next(error);
  }
}

export async function deleteApiKeyHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { keyId } = req.params;
    const record = await (prisma as any).notification.findFirst({ where: { id: keyId, businessId, type: 'api_key' } });
    if (!record) return res.status(404).json({ success: false, message: 'API key not found' });
    await (prisma as any).notification.delete({ where: { id: keyId } });
    res.json({ success: true, message: 'API key revoked' });
  } catch (error) {
    next(error);
  }
}

// ─── 22.3 Zapier outbound webhook trigger ────────────────────────────────────

export async function zapierWebhookHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { event, payload, webhookUrl } = req.body;

    if (!webhookUrl || !event) {
      return res.status(400).json({ success: false, message: 'webhookUrl and event are required' });
    }

    const body = {
      event,
      businessId,
      timestamp: new Date().toISOString(),
      data: payload ?? {},
    };

    const response = await axios.post(webhookUrl, body, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 10_000,
    });

    console.log(`[Zapier] Triggered event "${event}" → ${webhookUrl} (status ${response.status})`);
    res.json({ success: true, data: { event, status: response.status } });
  } catch (error: any) {
    console.error('[Zapier] Webhook delivery failed:', error.message);
    next(error);
  }
}
