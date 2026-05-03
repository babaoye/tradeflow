import axios from 'axios';
import { env } from '../../config/env';
import { prisma } from '../../config/database';

const QB_BASE = 'https://quickbooks.api.intuit.com/v3/company';
const QB_AUTH_URL = 'https://appcenter.intuit.com/connect/oauth2';
const QB_TOKEN_URL = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';
const SCOPES = 'com.intuit.quickbooks.accounting';

// ─── OAuth2 helpers ───────────────────────────────────────────────────────────

export function getAuthorizationUrl(businessId: string): string {
  const params = new URLSearchParams({
    client_id: env.QB_CLIENT_ID,
    redirect_uri: env.QB_REDIRECT_URI,
    response_type: 'code',
    scope: SCOPES,
    state: businessId,
  });
  return `${QB_AUTH_URL}?${params.toString()}`;
}

export async function exchangeCodeForTokens(code: string, realmId: string, businessId: string) {
  const credentials = Buffer.from(`${env.QB_CLIENT_ID}:${env.QB_CLIENT_SECRET}`).toString('base64');

  const { data } = await axios.post(
    QB_TOKEN_URL,
    new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: env.QB_REDIRECT_URI }),
    { headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/x-www-form-urlencoded' } }
  );

  await prisma.business.update({
    where: { id: businessId },
    data: {
      // Store QB tokens in a JSON metadata field — extend schema if needed
      // For now we use the existing stripeCustomerId pattern and store in a notification record
    } as any,
  });

  // Persist tokens via notification record (type = qb_tokens) until schema migration
  const existing = await (prisma as any).notification.findFirst({
    where: { businessId, type: 'qb_tokens' },
  });
  const tokenData = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    realmId,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  if (existing) {
    await (prisma as any).notification.update({ where: { id: existing.id }, data: { data: tokenData } });
  } else {
    await (prisma as any).notification.create({
      data: { businessId, type: 'qb_tokens', title: 'QuickBooks Tokens', body: '', data: tokenData },
    });
  }

  return tokenData;
}

async function getTokens(businessId: string) {
  const record = await (prisma as any).notification.findFirst({
    where: { businessId, type: 'qb_tokens' },
  });
  if (!record?.data) throw new Error('QuickBooks not connected for this business');
  const tokens = record.data as { accessToken: string; refreshToken: string; realmId: string; expiresAt: number };

  // Refresh if expired
  if (Date.now() > tokens.expiresAt - 60_000) {
    const credentials = Buffer.from(`${env.QB_CLIENT_ID}:${env.QB_CLIENT_SECRET}`).toString('base64');
    const { data } = await axios.post(
      QB_TOKEN_URL,
      new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tokens.refreshToken }),
      { headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
    tokens.accessToken = data.access_token;
    tokens.expiresAt = Date.now() + data.expires_in * 1000;
    await (prisma as any).notification.update({ where: { id: record.id }, data: { data: tokens } });
  }

  return tokens;
}

// ─── 21.2 Customer sync ───────────────────────────────────────────────────────

export async function syncCustomer(businessId: string, customerId: string) {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new Error('Customer not found');

  const { accessToken, realmId } = await getTokens(businessId);

  const qbPayload = {
    FullyQualifiedName: `${customer.firstName} ${customer.lastName ?? ''}`.trim(),
    DisplayName: `${customer.firstName} ${customer.lastName ?? ''}`.trim(),
    PrimaryEmailAddr: customer.email ? { Address: customer.email } : undefined,
    PrimaryPhone: customer.phone ? { FreeFormNumber: customer.phone } : undefined,
    BillAddr: customer.address
      ? { Line1: customer.address, City: customer.city ?? '', CountrySubDivisionCode: customer.state ?? '', PostalCode: customer.postalCode ?? '' }
      : undefined,
  };

  const { data } = await axios.post(
    `${QB_BASE}/${realmId}/customer`,
    qbPayload,
    { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json', 'Content-Type': 'application/json' } }
  );

  const qbId = data.Customer?.Id;
  console.log(`[QuickBooks] Customer ${customerId} synced → QB ID ${qbId}`);
  return { qbId, status: 'synced' };
}

// ─── 21.4 Invoice push ────────────────────────────────────────────────────────

export async function pushInvoice(businessId: string, invoiceId: string, qbCustomerId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { lineItems: true } as any,
  });
  if (!invoice) throw new Error('Invoice not found');

  const { accessToken, realmId } = await getTokens(businessId);

  const lineItems = (invoice as any).lineItems ?? [];
  const qbPayload = {
    Line: lineItems.map((item: any, idx: number) => ({
      Id: String(idx + 1),
      Amount: Number(item.amount ?? item.total ?? 0),
      DetailType: 'SalesItemLineDetail',
      SalesItemLineDetail: {
        ItemRef: { value: '1', name: item.description },
        UnitPrice: Number(item.unitPrice ?? 0),
        Qty: Number(item.quantity ?? 1),
      },
    })),
    CustomerRef: { value: qbCustomerId },
    DueDate: invoice.dueDate ? invoice.dueDate.toISOString().slice(0, 10) : undefined,
  };

  const { data } = await axios.post(
    `${QB_BASE}/${realmId}/invoice`,
    qbPayload,
    { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json', 'Content-Type': 'application/json' } }
  );

  const qbInvoiceId = data.Invoice?.Id;
  console.log(`[QuickBooks] Invoice ${invoiceId} pushed → QB ID ${qbInvoiceId}`);
  return { qbInvoiceId, status: 'pushed' };
}

// ─── 21.3 Payment sync ────────────────────────────────────────────────────────

export async function syncPayment(businessId: string, invoiceId: string, qbCustomerId: string, qbInvoiceId: string) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice || !invoice.paidAt) throw new Error('Invoice not found or not paid');

  const { accessToken, realmId } = await getTokens(businessId);

  const qbPayload = {
    TotalAmt: Number(invoice.amountPaid),
    CustomerRef: { value: qbCustomerId },
    TxnDate: invoice.paidAt.toISOString().slice(0, 10),
    Line: [{ Amount: Number(invoice.amountPaid), LinkedTxn: [{ TxnId: qbInvoiceId, TxnType: 'Invoice' }] }],
  };

  const { data } = await axios.post(
    `${QB_BASE}/${realmId}/payment`,
    qbPayload,
    { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json', 'Content-Type': 'application/json' } }
  );

  console.log(`[QuickBooks] Payment for invoice ${invoiceId} synced → QB Payment ID ${data.Payment?.Id}`);
  return { qbPaymentId: data.Payment?.Id, status: 'synced' };
}
