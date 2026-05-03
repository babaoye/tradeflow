import { client } from './client';

export interface Invoice {
  id: string;
  businessId: string;
  customerId: string;
  jobId?: string;
  invoiceNumber: string;
  status: 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'cancelled';
  lineItems: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }>;
  subtotal: number;
  taxAmount?: number;
  total: number;
  amountPaid: number;
  balanceDue: number;
  dueDate?: string;
  template: 'modern' | 'traditional' | 'compact';
  notes?: string;
  sentAt?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;

  customer?: { id: string; firstName: string; lastName: string; address?: string };
  job?: { id: string; title: string };
}

export const invoicesApi = {
  getInvoices: (filters?: Record<string, any>) => {
    const params = new URLSearchParams();
    if (filters?.search) params.append('search', filters.search);
    if (filters?.status) params.append('status', filters.status);
    const qs = params.toString();
    return client.get<{ success: boolean; data: Invoice[] }>(`/invoices${qs ? `?${qs}` : ''}`);
  },
    
  getInvoiceById: (id: string) =>
    client.get<{ success: boolean; data: Invoice }>(`/invoices/${id}`),
    
  createInvoice: (data: Partial<Invoice>) =>
    client.post<{ success: boolean; data: Invoice }>('/invoices', data),
    
  updateInvoice: (id: string, data: Partial<Invoice>) =>
    client.put<{ success: boolean; data: Invoice }>(`/invoices/${id}`, data),
    
  deleteInvoice: (id: string) =>
    client.delete<{ success: boolean }>(`/invoices/${id}`),

  sendInvoice: (id: string) =>
    client.post<{ success: boolean }>(`/invoices/${id}/send`),

  recordPayment: (id: string, paymentData: { amount: number; paymentMethod?: string; notes?: string }) =>
    client.post<{ success: boolean; data: Invoice }>(`/invoices/${id}/payment`, paymentData),

  generateFromJob: (jobId: string) =>
    client.post<{ success: boolean; data: Invoice }>(`/invoices/generate/${jobId}`),

  createPaymentIntent: (id: string) =>
    client.post<{ success: boolean; data: { clientSecret: string } }>(`/invoices/${id}/stripe-intent`),
};
