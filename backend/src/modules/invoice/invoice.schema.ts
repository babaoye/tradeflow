import { z } from 'zod';

export const createInvoiceSchema = z.object({
  customerId: z.string().uuid(),
  jobId: z.string().uuid().optional().nullable(),
  status: z.enum(['draft', 'sent', 'partial', 'paid', 'overdue', 'cancelled']).optional(),
  lineItems: z.array(
    z.object({
      id: z.string(),
      description: z.string(),
      quantity: z.number(),
      unitPrice: z.number(),
      amount: z.number()
    })
  ).default([]),
  subtotal: z.number().optional(),
  taxRate: z.number().optional(),
  taxAmount: z.number().optional(),
  total: z.number().optional(),
  dueDate: z.string().datetime().optional().nullable(),
  template: z.string().optional().default('modern'),
  notes: z.string().optional(),
});

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;

export const updateInvoiceSchema = createInvoiceSchema.partial().extend({
  status: z.enum(['draft', 'sent', 'partial', 'paid', 'overdue', 'cancelled']).optional(),
});

export type UpdateInvoiceInput = z.infer<typeof updateInvoiceSchema>;

export const recordPaymentSchema = z.object({
  amount: z.number().positive(),
  paymentMethod: z.string().optional(),
  notes: z.string().optional()
});
