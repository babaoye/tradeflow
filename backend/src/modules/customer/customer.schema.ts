import { z } from 'zod';

// ─── Create Customer ──────────────────────────────────────────────────────────

export const createCustomerSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  seasonalActive: z.boolean().optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

// ─── Update Customer ──────────────────────────────────────────────────────────

export const updateCustomerSchema = createCustomerSchema.partial().extend({
  isArchived: z.boolean().optional(),
});

export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;

// ─── Duplicate Check ──────────────────────────────────────────────────────────

export const checkDuplicateSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
});

// ─── Merge Customer ──────────────────────────────────────────────────────────

export const mergeCustomerSchema = z.object({
  primaryCustomerId: z.string().uuid('Invalid primary customer ID'),
  secondaryCustomerId: z.string().uuid('Invalid secondary customer ID'),
});
