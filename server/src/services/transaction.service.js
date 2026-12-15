import { prisma } from '../config/db.js';
import { AppError } from '../utils/errors.js';
import { checkBudgetAlerts } from './budget.service.js';

function buildTransactionWhere(userId, query) {
  const where = { userId };

  if (query.type) where.type = query.type;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.paymentMethod) where.paymentMethod = query.paymentMethod;

  if (query.startDate || query.endDate) {
    where.date = {};
    if (query.startDate) where.date.gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      where.date.lte = end;
    }
  }

  if (query.q) {
    where.OR = [
      { notes: { contains: query.q } },
      { category: { name: { contains: query.q } } },
    ];
  }

  return where;
}

export async function listTransactions(userId, query) {
  const where = buildTransactionWhere(userId, query);
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, color: true, icon: true, type: true } },
      },
      orderBy: [{ [query.sortBy]: query.sortOrder }, { createdAt: 'desc' }],
      skip,
      take: query.limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function exportTransactionsCsv(userId, query) {
  const where = buildTransactionWhere(userId, query);
  const items = await prisma.transaction.findMany({
    where,
    include: {
      category: { select: { name: true } },
    },
    orderBy: [{ [query.sortBy]: query.sortOrder }, { createdAt: 'desc' }],
  });

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = ['Date', 'Type', 'Category', 'Amount', 'Payment Method', 'Notes'].join(',');
  const rows = items.map((t) =>
    [
      t.date.toISOString().slice(0, 10),
      t.type,
      t.category?.name || '',
      t.amount.toFixed(2),
      t.paymentMethod,
      t.notes || '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [header, ...rows].join('\n');
}

export async function createTransaction(userId, data) {
  const category = await prisma.category.findFirst({
    where: { id: data.categoryId, userId },
  });

  if (!category) {
    throw new AppError('Selected category does not exist', 404);
  }

  if (category.type !== data.type) {
    throw new AppError(`Category "${category.name}" is for ${category.type.toLowerCase()}s`, 400);
  }

  const tx = await prisma.transaction.create({
    data: {
      userId,
      categoryId: data.categoryId,
      amount: data.amount,
      type: data.type,
      date: data.date,
      paymentMethod: data.paymentMethod,
      notes: data.notes || null,
    },
    include: {
      category: { select: { id: true, name: true, color: true, icon: true, type: true } },
    },
  });

  if (data.type === 'EXPENSE') {
    await checkBudgetAlerts(userId, data.categoryId, data.date);
  }
  return tx;
}

export async function updateTransaction(userId, id, data) {
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new AppError('Transaction not found', 404);
  }

  const category = await prisma.category.findFirst({
    where: { id: data.categoryId, userId },
  });

  if (!category) {
    throw new AppError('Selected category does not exist', 404);
  }

  if (category.type !== data.type) {
    throw new AppError(`Category "${category.name}" is for ${category.type.toLowerCase()}s`, 400);
  }

  return prisma.transaction.update({
    where: { id },
    data: {
      categoryId: data.categoryId,
      amount: data.amount,
      type: data.type,
      date: data.date,
      paymentMethod: data.paymentMethod,
      notes: data.notes || null,
    },
    include: {
      category: { select: { id: true, name: true, color: true, icon: true, type: true } },
    },
  });
}

export async function deleteTransaction(userId, id) {
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new AppError('Transaction not found', 404);
  }

  await prisma.transaction.delete({ where: { id } });
}
