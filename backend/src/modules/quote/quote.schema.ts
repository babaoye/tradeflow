import { z } from 'zod';

export const quoteOptionSchema = z.object({
  name: z.string().min(1, 'Option Name (e.g. Good) is required'),
  description: z.string().optional(),
  isRecommended: z.boolean().optional().default(false),
  lineItems: z.array(
    z.object({
      id: z.string(),
      description: z.string(),
      quantity: z.number(),
      unitPrice: z.number(),
      costPrice: z.number().optional(),
      amount: z.number()
    })
  ).default([]),
  total: z.number(),
  totalCost: z.number().optional(),
  estimatedMargin: z.number().optional(),
});

export const createQuoteSchema = z.object({
  customerId: z.string().uuid(),
  title: z.string().optional(),
  status: z.enum(['draft', 'sent', 'accepted', 'declined', 'expired']).optional(),
  // Multi-option support
  options: z.array(quoteOptionSchema).min(1, 'At least one package option is required').default([]),
  // Selected option (when accepted)
  selectedOptionId: z.string().optional().nullable(),
  subtotal: z.number().optional(),
  taxRate: z.number().optional(),
  taxAmount: z.number().optional(),
  total: z.number().optional(),
  notes: z.string().optional(),
  expiryDate: z.string().datetime().optional().nullable(),
});

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;

export const updateQuoteSchema = createQuoteSchema.partial().extend({
  status: z.enum(['draft', 'sent', 'accepted', 'declined', 'expired']).optional(),
  sentAt: z.string().datetime().optional().nullable(),
  acceptedAt: z.string().datetime().optional().nullable(),
  declinedAt: z.string().datetime().optional().nullable(),
});

export type UpdateQuoteInput = z.infer<typeof updateQuoteSchema>;

export const convertQuoteToJobSchema = z.object({
  scheduledStart: z.string().datetime().optional().nullable(),
  scheduledEnd: z.string().datetime().optional().nullable(),
  assignedTo: z.string().uuid().optional().nullable(),
});
