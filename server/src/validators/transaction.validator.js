import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(40),
  type: z.enum(['EXPENSE', 'INCOME']).default('EXPENSE'),
  icon: z.string().trim().max(30).optional().default('tag'),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex code')
    .optional()
    .default('#6366f1'),
});

export const transactionBodySchema = z.object({
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  type: z.enum(['INCOME', 'EXPENSE']),
  categoryId: z.string().min(1, 'Category is required'),
  date: z.coerce.date({ invalid_type_error: 'Valid date is required' }),
  paymentMethod: z.enum(['CASH', 'UPI', 'CARD', 'BANK']).default('UPI'),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const transactionQuerySchema = z.object({
  q: z.string().trim().optional(),
  type: z.enum(['INCOME', 'EXPENSE']).optional(),
  categoryId: z.string().optional(),
  paymentMethod: z.enum(['CASH', 'UPI', 'CARD', 'BANK']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sortBy: z.enum(['date', 'amount']).optional().default('date'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(15),
});
