import { client } from './client';

export interface Customer {
  id: string;
  businessId: string;
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  notes?: string;
  tags: string[];
  outstandingBalance: number;
  seasonalActive: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export const customersApi = {
  getCustomers: (query?: string) =>
    client.get<{ success: boolean; data: Customer[] }>(query ? `/customers${query}` : '/customers'),
    
  getCustomerById: (id: string) =>
    client.get<{ success: boolean; data: Customer & { jobs: any[], invoices: any[] } }>(`/customers/${id}`),
    
  createCustomer: (data: Partial<Customer>) =>
    client.post<{ success: boolean; data: Customer }>('/customers', data),
    
  updateCustomer: (id: string, data: Partial<Customer>) =>
    client.put<{ success: boolean; data: Customer }>(`/customers/${id}`, data),
    
  deleteCustomer: (id: string) =>
    client.delete<{ success: boolean }>(`/customers/${id}`),
    
  checkDuplicate: (data: any) =>
    client.post<{ success: boolean; data: Customer[] }>('/customers/check-duplicate', data),
    
  mergeCustomers: (primaryId: string, secondaryId: string) =>
    client.post<{ success: boolean }>('/customers/merge', { primaryCustomerId: primaryId, secondaryCustomerId: secondaryId }),
};
