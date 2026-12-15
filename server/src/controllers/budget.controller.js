import { z } from 'zod';
import * as budgetService from '../services/budget.service.js';
import { AppError } from '../utils/errors.js';

const upsertBudgetSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100),
  amount: z.coerce.number().positive('Budget amount must be greater than 0'),
});

export async function list(req, res, next) {
  try {
    const items = await budgetService.listBudgets(req.user.id, req.query.month);
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
}

export async function upsert(req, res, next) {
  try {
    const parsed = upsertBudgetSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError(parsed.error.issues[0].message, 400));
    }
    const budget = await budgetService.upsertBudget(req.user.id, parsed.data);
    res.status(201).json({ success: true, data: budget });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await budgetService.deleteBudget(req.user.id, req.params.id);
    res.json({ success: true, message: 'Budget deleted' });
  } catch (err) {
    next(err);
  }
}
