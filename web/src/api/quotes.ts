import { client } from './client';

export interface QuoteOption {
  name: string;
  description?: string;
  isRecommended?: boolean;
  lineItems: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    costPrice?: number;
    amount: number;
  }>;
  total: number;
  totalCost?: number;
  estimatedMargin?: number;
}

export interface Quote {
  id: string;
  businessId: string;
  customerId: string;
  quoteNumber: string;
  title: string;
  status: 'draft' | 'sent' | 'accepted' | 'declined' | 'expired';
  lineItems: { options: QuoteOption[] }; // Multi-option storage
  total: number;
  notes?: string;
  expiryDate?: string;
  sentAt?: string;
  acceptedAt?: string;
  customer?: { id: string; firstName: string; lastName: string };
}

export const quotesApi = {
  getQuotes: (filters?: Record<string, any>) => {
    const params = new URLSearchParams();
    if (filters?.search) params.append('search', filters.search);
    if (filters?.status) params.append('status', filters.status);
    const qs = params.toString();
    return client.get<{ success: boolean; data: Quote[] }>(`/quotes${qs ? `?${qs}` : ''}`);
  },
    
  getQuoteById: (id: string) =>
    client.get<{ success: boolean; data: Quote }>(`/quotes/${id}`),
    
  createQuote: (data: Partial<Quote>) =>
    client.post<{ success: boolean; data: Quote }>('/quotes', data),
    
  updateQuote: (id: string, data: Partial<Quote>) =>
    client.put<{ success: boolean; data: Quote }>(`/quotes/${id}`, data),
    
  deleteQuote: (id: string) =>
    client.delete<{ success: boolean }>(`/quotes/${id}`),

  convertToJob: (id: string) =>
    client.post<{ success: boolean; data: any }>(`/quotes/${id}/convert`),
    
  sendQuote: (id: string) =>
    client.post<{ success: boolean }>(`/quotes/${id}/send`),
};
