import { prisma } from '../config/db.js';
import { AppError } from '../utils/errors.js';

function parseMonthYear(monthStr) {
  const now = new Date();
  if (monthStr && /^\d{4}-\d{2}$/.test(monthStr)) {
    const [y, m] = monthStr.split('-').map(Number);
    if (m >= 1 && m <= 12) return { year: y, month: m };
  }
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export async function checkBudgetAlerts(userId, categoryId, date) {
  const d = new Date(date);
  const month = d.getMonth() + 1;
  const year = d.getFullYear();

  const budget = await prisma.budget.findUnique({
    where: {
      userId_categoryId_month_year: { userId, categoryId, month, year },
    },
    include: { category: { select: { name: true } } },
  });

  if (!budget || budget.amount <= 0) return;

  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  const agg = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId,
      type: 'EXPENSE',
      date: { gte: start, lte: end },
    },
    _sum: { amount: true },
  });

  const spent = agg._sum.amount || 0;
  const pct = (spent / budget.amount) * 100;
  const catName = budget.category?.name || 'Category';

  if (pct >= 100 && !budget.alerted100) {
    await prisma.$transaction([
      prisma.notification.create({
        data: {
          userId,
          type: 'BUDGET_100',
          title: `Budget Exceeded: ${catName}`,
          message: `You have reached ${Math.round(pct)}% of your ${catName} budget for ${year}-${String(month).padStart(2, '0')}.`,
          link: '/budgets',
        },
      }),
      prisma.budget.update({
        where: { id: budget.id },
        data: { alerted100: true, alerted80: true },
      }),
    ]);
  } else if (pct >= 80 && !budget.alerted80) {
    await prisma.$transaction([
      prisma.notification.create({
        data: {
          userId,
          type: 'BUDGET_80',
          title: `Budget Warning: ${catName}`,
          message: `You have used ${Math.round(pct)}% of your ${catName} budget for ${year}-${String(month).padStart(2, '0')}.`,
          link: '/budgets',
        },
      }),
      prisma.budget.update({
        where: { id: budget.id },
        data: { alerted80: true },
      }),
    ]);
  }
}

export async function listBudgets(userId, monthStr) {
  const { year, month } = parseMonthYear(monthStr);
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  const [budgets, expenses] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, month, year },
      include: { category: { select: { id: true, name: true, color: true } } },
      orderBy: { category: { name: 'asc' } },
    }),
    prisma.transaction.groupBy({
      by: ['categoryId'],
      where: { userId, type: 'EXPENSE', date: { gte: start, lte: end } },
      _sum: { amount: true },
    }),
  ]);

  const spentMap = new Map(expenses.map((e) => [e.categoryId, e._sum.amount || 0]));

  return budgets.map((b) => {
    const spent = spentMap.get(b.categoryId) || 0;
    const percentage = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
    return {
      ...b,
      spent,
      remaining: Math.max(0, b.amount - spent),
      percentage,
    };
  });
}

export async function upsertBudget(userId, { categoryId, month, year, amount }) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId, type: 'EXPENSE' },
  });
  if (!category) {
    throw new AppError('Expense category not found', 404);
  }

  const budget = await prisma.budget.upsert({
    where: {
      userId_categoryId_month_year: { userId, categoryId, month, year },
    },
    update: { amount, alerted80: false, alerted100: false },
    create: { userId, categoryId, month, year, amount },
    include: { category: { select: { id: true, name: true, color: true } } },
  });

  await checkBudgetAlerts(userId, categoryId, new Date(year, month - 1, 15));
  return budget;
}

export async function deleteBudget(userId, id) {
  const existing = await prisma.budget.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError('Budget not found', 404);
  await prisma.budget.delete({ where: { id } });
}
