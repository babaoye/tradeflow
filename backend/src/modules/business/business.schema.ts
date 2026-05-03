import { z } from 'zod';

// ─── Update Business Profile ──────────────────────────────────────────────────

export const updateBusinessProfileSchema = z.object({
  name: z.string().min(1, 'Business name is required'),
  email: z.string().email('Invalid email address').optional(),
  phone: z.string().min(1, 'Phone number is required').optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  postalCode: z.string().optional(),
  logoUrl: z.string().optional(),
  taxNumber: z.string().optional(),
  paymentTerms: z.string().optional(),
});

export type UpdateBusinessProfileInput = z.infer<typeof updateBusinessProfileSchema>;

// ─── Update Trade Config ──────────────────────────────────────────────────────

export const updateTradeConfigSchema = z.object({
  jobTypes: z.array(z.string()).optional(),
  serviceCategories: z.array(z.string()).optional(),
  checklistTemplates: z.array(z.string()).optional(),
  invoiceLineItems: z.array(
    z.object({
      description: z.string(),
      unit: z.enum(['hour', 'flat', 'unit', 'day']),
      defaultRate: z.number().optional(),
    })
  ).optional(),
});

export type UpdateTradeConfigInput = z.infer<typeof updateTradeConfigSchema>;
