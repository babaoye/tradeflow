import { client } from './client';

export interface Customer {
  id: string;
  businessId: string;
  firstName: string;
  lastName?: string;
  email?: string;
  mobilePhone?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  notes?: string;
  tags: string[];
  totalBilled?: number;
  outstandingBalance: number;
  seasonalActive: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  jobs?: any[];
  invoices?: any[];
}

export const customersApi = {
  getCustomers: (search?: string) => 
    client.get<{ success: boolean; data: Customer[] }>(search ? `/customers?search=${encodeURIComponent(search)}` : '/customers'),
    
  getCustomerById: (id: string) =>
    client.get<{ success: boolean; data: Customer }>(`/customers/${id}`),
    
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
