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
  const prevStart = new Date(year, month - 2, 1, 0, 0, 0, 0);
  const prevEnd = new Date(year, month - 1, 0, 23, 59, 59, 999);
  return {
    monthKey: `${year}-${String(month).padStart(2, '0')}`,
    start,
    end,
    prevStart,
    prevEnd,
  };
}

export async function getMonthlyReport(userId, monthStr) {
  const { monthKey, start, end, prevStart, prevEnd } = getMonthBounds(monthStr);

  const [currentTxs, prevTxs] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId, date: { gte: start, lte: end } },
      include: { category: { select: { id: true, name: true, color: true } } },
      orderBy: { amount: 'desc' },
    }),
    prisma.transaction.findMany({
      where: { userId, date: { gte: prevStart, lte: prevEnd } },
      select: { amount: true, type: true },
    }),
  ]);

  let totalIncome = 0;
  let totalExpense = 0;
  const catMap = new Map();
  const expenses = [];

  for (const tx of currentTxs) {
    if (tx.type === 'INCOME') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      expenses.push(tx);
      const prev = catMap.get(tx.categoryId) || {
        categoryId: tx.categoryId,
        name: tx.category?.name || 'Other',
        color: tx.category?.color || '#64748b',
        total: 0,
        count: 0,
      };
      prev.total += tx.amount;
      prev.count += 1;
      catMap.set(tx.categoryId, prev);
    }
  }

  const categoryBreakdown = Array.from(catMap.values())
    .sort((a, b) => b.total - a.total)
    .map((c) => ({
      ...c,
      percentage: totalExpense > 0 ? Math.round((c.total / totalExpense) * 100) : 0,
    }));

  const top5Expenses = expenses.slice(0, 5);

  let prevIncome = 0;
  let prevExpense = 0;
  for (const tx of prevTxs) {
    if (tx.type === 'INCOME') prevIncome += tx.amount;
    else prevExpense += tx.amount;
  }

  const pctChange = (curr, prev) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return Math.round(((curr - prev) / prev) * 100);
  };

  return {
    month: monthKey,
    summary: {
      totalIncome,
      totalExpense,
      savings: totalIncome - totalExpense,
      savingsRate: totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0,
    },
    monthOverMonth: {
      prevIncome,
      prevExpense,
      incomeChangePct: pctChange(totalIncome, prevIncome),
      expenseChangePct: pctChange(totalExpense, prevExpense),
    },
    categoryBreakdown,
    top5Expenses,
  };
}

export async function exportMonthlyReportCsv(userId, monthStr) {
  const report = await getMonthlyReport(userId, monthStr);
  const lines = [
    `SpendWise Monthly Report,${report.month}`,
    `Total Income,${report.summary.totalIncome.toFixed(2)}`,
    `Total Expenses,${report.summary.totalExpense.toFixed(2)}`,
    `Net Savings,${report.summary.savings.toFixed(2)}`,
    `Savings Rate,${report.summary.savingsRate}%`,
    '',
    'Category Breakdown',
    'Category,Transactions,Total,Share (%)',
    ...report.categoryBreakdown.map(
      (c) => `"${c.name}",${c.count},${c.total.toFixed(2)},${c.percentage}%`
    ),
    '',
    'Top 5 Expenses',
    'Date,Category,Amount,Notes',
    ...report.top5Expenses.map(
      (e) =>
        `${e.date.toISOString().slice(0, 10)},"${e.category?.name || ''}",${e.amount.toFixed(2)},"${(e.notes || '').replace(/"/g, '""')}"`
    ),
  ];
  return lines.join('\n');
}
