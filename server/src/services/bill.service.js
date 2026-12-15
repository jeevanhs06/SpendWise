import { prisma } from '../config/db.js';
import { AppError } from '../utils/errors.js';

const BILL_TYPE_TO_CATEGORY = {
  EMI: 'EMI',
  CREDIT_CARD: 'Credit Card',
  ELECTRICITY: 'Utilities',
  WATER: 'Utilities',
  GAS: 'Utilities',
  INTERNET_MOBILE: 'Utilities',
  RENT: 'Rent',
  INSURANCE: 'Insurance',
  SUBSCRIPTION: 'Entertainment',
  CUSTOM: 'Other',
};

export function computeStatusFromDueDate(dueDate, reminderLeadDays = 3, currentStatus = 'UPCOMING') {
  if (currentStatus === 'PAID') return 'PAID';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'OVERDUE';
  if (diffDays <= reminderLeadDays) return 'DUE_SOON';
  return 'UPCOMING';
}

export function addCycleToDate(date, frequency, preferredDay) {
  const base = new Date(date);
  const monthsToAdd = frequency === 'YEARLY' ? 12 : frequency === 'QUARTERLY' ? 3 : 1;
  const targetYear = base.getFullYear();
  const targetMonth = base.getMonth() + monthsToAdd;

  const day = preferredDay || base.getDate();
  // Clamp day to last day of target month
  const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(day, lastDayOfMonth);

  return new Date(targetYear, targetMonth, clampedDay, 9, 0, 0, 0);
}

export function getInitialDueDate({ startDate, dueDay, exactDueDate, ccDueDate }) {
  if (exactDueDate) return new Date(exactDueDate);
  const start = new Date(startDate);
  const day = dueDay || ccDueDate || start.getDate();
  const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const candidate = new Date(start.getFullYear(), start.getMonth(), Math.min(day, lastDay), 9, 0, 0, 0);

  if (candidate < start) {
    return addCycleToDate(candidate, 'MONTHLY', day);
  }
  return candidate;
}

async function resolveCategoryId(userId, billType, providedCategoryId) {
  if (providedCategoryId) {
    const cat = await prisma.category.findFirst({ where: { id: providedCategoryId, userId } });
    if (cat) return cat.id;
  }
  const targetName = BILL_TYPE_TO_CATEGORY[billType] || 'Other';
  const cat = await prisma.category.findFirst({
    where: { userId, type: 'EXPENSE', name: targetName },
  });
  if (cat) return cat.id;

  const fallback = await prisma.category.findFirst({
    where: { userId, type: 'EXPENSE' },
  });
  return fallback?.id || null;
}

export async function syncBillStatuses(userId) {
  const unpaid = await prisma.billInstance.findMany({
    where: { userId, status: { not: 'PAID' } },
    include: { recurringBill: { select: { reminderLeadDays: true } } },
  });

  const updates = [];
  for (const inst of unpaid) {
    const nextStatus = computeStatusFromDueDate(
      inst.dueDate,
      inst.recurringBill?.reminderLeadDays ?? 3,
      inst.status
    );
    if (nextStatus !== inst.status) {
      updates.push(
        prisma.billInstance.update({
          where: { id: inst.id },
          data: { status: nextStatus },
        })
      );
    }
  }

  if (updates.length > 0) {
    await prisma.$transaction(updates);
  }
}

export async function listRecurringBills(userId) {
  await syncBillStatuses(userId);

  return prisma.recurringBill.findMany({
    where: { userId },
    include: {
      category: { select: { id: true, name: true, color: true } },
      instances: {
        orderBy: { dueDate: 'desc' },
        take: 5,
      },
    },
    orderBy: [{ isCompleted: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function listBillInstances(userId, query = {}) {
  await syncBillStatuses(userId);

  const where = { userId };
  if (query.status) where.status = query.status;
  if (query.recurringBillId) where.recurringBillId = query.recurringBillId;

  if (query.month && /^\d{4}-\d{2}$/.test(query.month)) {
    const [y, m] = query.month.split('-').map(Number);
    const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
    const end = new Date(y, m, 0, 23, 59, 59, 999);
    where.dueDate = { gte: start, lte: end };
  }

  return prisma.billInstance.findMany({
    where,
    include: {
      recurringBill: {
        select: {
          id: true,
          name: true,
          billType: true,
          isVariableAmount: true,
          frequency: true,
          loanName: true,
          totalTenure: true,
          installmentsPaid: true,
          cardName: true,
          cardLast4: true,
          minimumDue: true,
          totalDue: true,
        },
      },
    },
    orderBy: { dueDate: 'asc' },
  });
}

export async function createRecurringBill(userId, data) {
  const categoryId = await resolveCategoryId(userId, data.billType, data.categoryId);
  const initialDueDate = getInitialDueDate(data);
  const effectiveAmount =
    data.billType === 'CREDIT_CARD' && data.totalDue ? data.totalDue : data.amount;

  const initialStatus = computeStatusFromDueDate(
    initialDueDate,
    data.reminderLeadDays ?? 3,
    'UPCOMING'
  );

  return prisma.$transaction(async (tx) => {
    const bill = await tx.recurringBill.create({
      data: {
        userId,
        categoryId,
        name: data.name,
        billType: data.billType,
        amount: effectiveAmount,
        isVariableAmount: Boolean(data.isVariableAmount),
        dueDay: data.dueDay ?? data.ccDueDate ?? null,
        exactDueDate: data.exactDueDate ?? null,
        frequency: data.frequency || 'MONTHLY',
        startDate: data.startDate,
        endDate: data.endDate ?? null,
        reminderLeadDays: data.reminderLeadDays ?? 3,
        notes: data.notes || null,
        loanName: data.loanName || null,
        totalTenure: data.totalTenure ?? null,
        installmentsPaid: data.installmentsPaid ?? 0,
        principal: data.principal ?? null,
        interestRate: data.interestRate ?? null,
        cardName: data.cardName || null,
        cardLast4: data.cardLast4 || null,
        statementDate: data.statementDate ?? null,
        ccDueDate: data.ccDueDate ?? null,
        minimumDue: data.minimumDue ?? null,
        totalDue: data.totalDue ?? null,
      },
    });

    const instance = await tx.billInstance.create({
      data: {
        userId,
        recurringBillId: bill.id,
        dueDate: initialDueDate,
        amount: effectiveAmount,
        status: initialStatus,
      },
    });

    return { ...bill, instances: [instance] };
  });
}

export async function updateRecurringBill(userId, id, data) {
  const existing = await prisma.recurringBill.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new AppError('Recurring bill not found', 404);
  }

  const categoryId = data.categoryId
    ? await resolveCategoryId(userId, data.billType || existing.billType, data.categoryId)
    : existing.categoryId;

  return prisma.recurringBill.update({
    where: { id },
    data: {
      ...data,
      categoryId,
      cardLast4: data.cardLast4 === '' ? null : data.cardLast4,
    },
    include: {
      category: { select: { id: true, name: true, color: true } },
      instances: { orderBy: { dueDate: 'desc' }, take: 5 },
    },
  });
}

export async function deleteRecurringBill(userId, id) {
  const existing = await prisma.recurringBill.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new AppError('Recurring bill not found', 404);
  }
  await prisma.recurringBill.delete({ where: { id } });
}

export async function markBillInstancePaid(userId, instanceId, payload = {}) {
  const instance = await prisma.billInstance.findFirst({
    where: { id: instanceId, userId },
    include: { recurringBill: true },
  });

  if (!instance) {
    throw new AppError('Bill occurrence not found', 404);
  }

  if (instance.status === 'PAID') {
    throw new AppError('This bill is already marked as paid', 400);
  }

  const bill = instance.recurringBill;
  const paidAmount = payload.paidAmount || instance.amount || bill.amount;
  const paidDate = payload.paidDate ? new Date(payload.paidDate) : new Date();
  const categoryId = await resolveCategoryId(userId, bill.billType, bill.categoryId);

  return prisma.$transaction(async (tx) => {
    // 1. Auto-log Expense Transaction
    const transaction = await tx.transaction.create({
      data: {
        userId,
        categoryId,
        amount: paidAmount,
        type: 'EXPENSE',
        date: paidDate,
        paymentMethod: payload.paymentMethod || 'BANK',
        notes: payload.notes || `Bill payment: ${bill.name}`,
        billInstanceId: instance.id,
      },
    });

    // 2. Mark current instance as PAID
    const updatedInstance = await tx.billInstance.update({
      where: { id: instance.id },
      data: {
        status: 'PAID',
        paidAt: paidDate,
        paidAmount,
        transactionId: transaction.id,
      },
    });

    // 3. Handle EMI progress & next cycle generation
    let nextInstallmentsPaid = bill.installmentsPaid || 0;
    let isCompleted = bill.isCompleted;

    if (bill.billType === 'EMI') {
      nextInstallmentsPaid += 1;
      if (bill.totalTenure && nextInstallmentsPaid >= bill.totalTenure) {
        isCompleted = true;
      }
    }

    const preferredDay = bill.dueDay || bill.ccDueDate || new Date(instance.dueDate).getDate();
    const nextDueDate = addCycleToDate(instance.dueDate, bill.frequency, preferredDay);

    if (bill.endDate && nextDueDate > new Date(bill.endDate)) {
      isCompleted = true;
    }

    await tx.recurringBill.update({
      where: { id: bill.id },
      data: {
        installmentsPaid: nextInstallmentsPaid,
        isCompleted,
        isActive: !isCompleted,
      },
    });

    let nextInstance = null;
    if (!isCompleted) {
      const nextStatus = computeStatusFromDueDate(
        nextDueDate,
        bill.reminderLeadDays ?? 3,
        'UPCOMING'
      );
      nextInstance = await tx.billInstance.create({
        data: {
          userId,
          recurringBillId: bill.id,
          dueDate: nextDueDate,
          amount: bill.amount,
          status: nextStatus,
        },
      });
    }

    return {
      paidInstance: updatedInstance,
      transaction,
      nextInstance,
      isCompleted,
    };
  });
}
