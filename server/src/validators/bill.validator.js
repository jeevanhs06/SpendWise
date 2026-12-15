import { z } from 'zod';

export const BILL_TYPES = [
  'EMI',
  'CREDIT_CARD',
  'ELECTRICITY',
  'WATER',
  'GAS',
  'INTERNET_MOBILE',
  'RENT',
  'INSURANCE',
  'SUBSCRIPTION',
  'CUSTOM',
];

export const BILL_FREQUENCIES = ['MONTHLY', 'QUARTERLY', 'YEARLY'];

export const createBillSchema = z.object({
  name: z.string().trim().min(1, 'Bill name is required').max(100),
  billType: z.enum(BILL_TYPES),
  categoryId: z.string().optional().nullable(),
  amount: z.coerce.number().min(0, 'Amount cannot be negative'),
  isVariableAmount: z.boolean().optional().default(false),
  dueDay: z.coerce.number().int().min(1).max(31).optional().nullable(),
  exactDueDate: z.coerce.date().optional().nullable(),
  frequency: z.enum(BILL_FREQUENCIES).optional().default('MONTHLY'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional().nullable(),
  reminderLeadDays: z.coerce.number().int().min(0).max(30).optional().default(3),
  notes: z.string().trim().max(400).optional().nullable(),

  // EMI extras
  loanName: z.string().trim().max(100).optional().nullable(),
  totalTenure: z.coerce.number().int().min(1).max(600).optional().nullable(),
  installmentsPaid: z.coerce.number().int().min(0).max(600).optional().default(0),
  principal: z.coerce.number().min(0).optional().nullable(),
  interestRate: z.coerce.number().min(0).max(100).optional().nullable(),

  // Credit Card extras
  cardName: z.string().trim().max(80).optional().nullable(),
  cardLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Last 4 digits must be 4 numbers')
    .optional()
    .nullable()
    .or(z.literal('')),
  statementDate: z.coerce.number().int().min(1).max(31).optional().nullable(),
  ccDueDate: z.coerce.number().int().min(1).max(31).optional().nullable(),
  minimumDue: z.coerce.number().min(0).optional().nullable(),
  totalDue: z.coerce.number().min(0).optional().nullable(),
});

export const updateBillSchema = createBillSchema.partial();

export const payBillSchema = z.object({
  paidAmount: z.coerce.number().positive('Paid amount must be greater than 0').optional(),
  paymentMethod: z.enum(['CASH', 'UPI', 'CARD', 'BANK']).optional().default('BANK'),
  paidDate: z.coerce.date().optional(),
  notes: z.string().trim().max(300).optional().nullable(),
});
