import { prisma } from '../config/db.js';

function getMonthBounds(monthStr) {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;

  if (monthStr && /^\d{4}-\d{2}$/.test(monthStr)) {
    const [y, m] = monthStr.split('-').map(Number);
    if (m >= 1 && m <= 12) {
      year = y;
      month = m;
    }
  }

  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { year, month, start, end, monthKey: `${year}-${String(month).padStart(2, '0')}` };
}

export async function getDashboardSummary(userId, monthStr) {
  const { year, month, start, end, monthKey } = getMonthBounds(monthStr);

  // 6-month window ending at selected month
  const sixMonthsStart = new Date(year, month - 6, 1, 0, 0, 0, 0);

  const [monthTransactions, trendTransactions, billInstances, recentTransactions] =
    await Promise.all([
      prisma.transaction.findMany({
        where: { userId, date: { gte: start, lte: end } },
        include: {
          category: { select: { id: true, name: true, color: true, icon: true } },
        },
      }),
      prisma.transaction.findMany({
        where: { userId, date: { gte: sixMonthsStart, lte: end } },
        select: { amount: true, type: true, date: true },
      }),
      prisma.billInstance.findMany({
        where: { userId, dueDate: { gte: start, lte: end } },
        include: {
          recurringBill: {
            select: { id: true, name: true, billType: true },
          },
        },
        orderBy: { dueDate: 'asc' },
      }),
      prisma.transaction.findMany({
        where: { userId, date: { gte: start, lte: end } },
        include: {
          category: { select: { id: true, name: true, color: true, icon: true } },
        },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: 6,
      }),
    ]);

  let totalIncome = 0;
  let totalExpense = 0;
  const categoryMap = new Map();

  for (const tx of monthTransactions) {
    if (tx.type === 'INCOME') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      const catId = tx.categoryId;
      const prev = categoryMap.get(catId) || {
        categoryId: catId,
        name: tx.category?.name || 'Other',
        color: tx.category?.color || '#64748b',
        total: 0,
      };
      prev.total += tx.amount;
      categoryMap.set(catId, prev);
    }
  }

  const categoryBreakdown = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);

  // Build 6-month trend buckets
  const monthBuckets = [];
  const bucketLookup = new Map();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(year, month - 1 - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    const entry = { month: key, label, income: 0, expense: 0 };
    monthBuckets.push(entry);
    bucketLookup.set(key, entry);
  }

  for (const tx of trendTransactions) {
    const d = new Date(tx.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = bucketLookup.get(key);
    if (bucket) {
      if (tx.type === 'INCOME') bucket.income += tx.amount;
      else bucket.expense += tx.amount;
    }
  }

  const unpaidBills = billInstances.filter((b) => b.status !== 'PAID');
  const upcomingDuesTotal = unpaidBills.reduce((sum, b) => sum + b.amount, 0);

  return {
    month: monthKey,
    summary: {
      totalIncome,
      totalExpense,
      savings: totalIncome - totalExpense,
      upcomingDuesTotal,
      upcomingDuesCount: unpaidBills.length,
    },
    categoryBreakdown,
    sixMonthTrend: monthBuckets,
    upcomingPayments: billInstances,
    recentTransactions,
  };
}
