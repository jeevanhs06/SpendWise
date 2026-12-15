import bcrypt from 'bcryptjs';
import { prisma } from '../src/config/db.js';
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } from '../src/utils/defaults.js';

async function main() {
  const email = 'demo@spendwise.app';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Demo user already exists:', email);
    return;
  }

  const passwordHash = await bcrypt.hash('DemoPass123!', 12);

  const user = await prisma.user.create({
    data: {
      name: 'Aarav Sharma',
      email,
      passwordHash,
      currency: 'INR',
      notificationSetting: {
        create: {
          emailEnabled: true,
          inAppEnabled: true,
          reminderDays: '7,3,1',
        },
      },
    },
  });

  await prisma.category.createMany({
    data: [
      ...DEFAULT_EXPENSE_CATEGORIES.map((c) => ({
        userId: user.id,
        name: c.name,
        type: 'EXPENSE',
        icon: c.icon,
        color: c.color,
        isDefault: true,
      })),
      ...DEFAULT_INCOME_CATEGORIES.map((c) => ({
        userId: user.id,
        name: c.name,
        type: 'INCOME',
        icon: c.icon,
        color: c.color,
        isDefault: true,
      })),
    ],
  });

  const cats = await prisma.category.findMany({ where: { userId: user.id } });
  const catByName = Object.fromEntries(cats.map((c) => [`${c.type}:${c.name}`, c.id]));

  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  // Sample 6 months of income and expenses
  const txs = [];
  for (let i = 5; i >= 0; i -= 1) {
    const dt = new Date(y, m - i, 1);
    txs.push(
      {
        userId: user.id,
        categoryId: catByName['INCOME:Salary'],
        amount: 95000,
        type: 'INCOME',
        date: new Date(dt.getFullYear(), dt.getMonth(), 1),
        paymentMethod: 'BANK',
        notes: 'Monthly Salary',
      },
      {
        userId: user.id,
        categoryId: catByName['EXPENSE:Rent'],
        amount: 22000,
        type: 'EXPENSE',
        date: new Date(dt.getFullYear(), dt.getMonth(), 5),
        paymentMethod: 'BANK',
        notes: 'Apartment Rent',
      },
      {
        userId: user.id,
        categoryId: catByName['EXPENSE:Food'],
        amount: 7500 + i * 350,
        type: 'EXPENSE',
        date: new Date(dt.getFullYear(), dt.getMonth(), 10),
        paymentMethod: 'UPI',
        notes: 'Groceries & Dining',
      },
      {
        userId: user.id,
        categoryId: catByName['EXPENSE:Transport'],
        amount: 3200,
        type: 'EXPENSE',
        date: new Date(dt.getFullYear(), dt.getMonth(), 12),
        paymentMethod: 'UPI',
        notes: 'Metro & Fuel',
      }
    );
  }

  await prisma.transaction.createMany({ data: txs });

  // Sample Recurring Bills (EMI, Credit Card, Subscription)
  const inTwoDays = new Date(now);
  inTwoDays.setDate(now.getDate() + 2);

  const emiBill = await prisma.recurringBill.create({
    data: {
      userId: user.id,
      categoryId: catByName['EXPENSE:EMI'],
      name: 'Car Loan EMI',
      billType: 'EMI',
      amount: 14500,
      dueDay: inTwoDays.getDate(),
      frequency: 'MONTHLY',
      startDate: new Date(y - 1, m, 5),
      reminderLeadDays: 3,
      loanName: 'HDFC Auto Loan',
      totalTenure: 48,
      installmentsPaid: 14,
      principal: 550000,
      interestRate: 8.75,
    },
  });

  await prisma.billInstance.create({
    data: {
      userId: user.id,
      recurringBillId: emiBill.id,
      dueDate: inTwoDays,
      amount: 14500,
      status: 'DUE_SOON',
    },
  });

  const ccBill = await prisma.recurringBill.create({
    data: {
      userId: user.id,
      categoryId: catByName['EXPENSE:Credit Card'],
      name: 'ICICI Amazon Pay Card',
      billType: 'CREDIT_CARD',
      amount: 12800,
      isVariableAmount: true,
      dueDay: 20,
      frequency: 'MONTHLY',
      startDate: new Date(y, m, 1),
      reminderLeadDays: 5,
      cardName: 'ICICI Amazon Pay',
      cardLast4: '4821',
      statementDate: 2,
      ccDueDate: 20,
      minimumDue: 1280,
      totalDue: 12800,
    },
  });

  await prisma.billInstance.create({
    data: {
      userId: user.id,
      recurringBillId: ccBill.id,
      dueDate: new Date(y, m, 20),
      amount: 12800,
      status: 'UPCOMING',
    },
  });

  // Sample Budgets for current month
  await prisma.budget.createMany({
    data: [
      {
        userId: user.id,
        categoryId: catByName['EXPENSE:Food'],
        month: m + 1,
        year: y,
        amount: 9000,
        alerted80: true,
      },
      {
        userId: user.id,
        categoryId: catByName['EXPENSE:Shopping'],
        month: m + 1,
        year: y,
        amount: 8000,
      },
    ],
  });

  console.log('Seeded demo user:', email, '(password: DemoPass123!)');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
