import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { sendBillReminderEmail } from './email.service.js';

export function parseReminderDays(reminderDaysStr = '7,3,1') {
  return String(reminderDaysStr)
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export function isWithinQuietHours(now, startStr, endStr) {
  if (!startStr || !endStr) return false;
  const [sh, sm] = startStr.split(':').map(Number);
  const [eh, em] = endStr.split(':').map(Number);
  if ([sh, sm, eh, em].some((v) => Number.isNaN(v))) return false;

  const currentMins = now.getHours() * 60 + now.getMinutes();
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;

  if (startMins <= endMins) {
    return currentMins >= startMins && currentMins < endMins;
  }
  // Overnight quiet hours (e.g. 22:00 to 07:00)
  return currentMins >= startMins || currentMins < endMins;
}

export function evaluateReminderForBill({ dueDate, today = new Date(), reminderDays = [7, 3, 1] }) {
  const todayStart = new Date(today);
  todayStart.setHours(0, 0, 0, 0);
  const dueStart = new Date(dueDate);
  dueStart.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((dueStart - todayStart) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { shouldNotify: true, reminderType: 'OVERDUE', diffDays, status: 'OVERDUE' };
  }
  if (diffDays === 0) {
    return { shouldNotify: true, reminderType: 'DUE_TODAY', diffDays: 0, status: 'DUE_SOON' };
  }
  if (reminderDays.includes(diffDays)) {
    return {
      shouldNotify: true,
      reminderType: `BEFORE_${diffDays}`,
      diffDays,
      status: 'DUE_SOON',
    };
  }
  return { shouldNotify: false, reminderType: null, diffDays, status: 'UPCOMING' };
}

export function buildDedupKey(billInstanceId, today = new Date(), reminderType) {
  const dateKey = today.toISOString().slice(0, 10);
  return `bill:${billInstanceId}:${dateKey}:${reminderType}`;
}

function formatMoney(amount, currency = 'INR') {
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export async function runDailyReminders(now = new Date(), filterUserId = null) {
  const unpaidInstances = await prisma.billInstance.findMany({
    where: {
      status: { not: 'PAID' },
      ...(filterUserId ? { userId: filterUserId } : {}),
    },
    include: {
      recurringBill: true,
      user: {
        include: { notificationSetting: true },
      },
    },
  });

  let sentCount = 0;

  for (const inst of unpaidInstances) {
    const user = inst.user;
    const settings = user.notificationSetting || {
      emailEnabled: true,
      inAppEnabled: true,
      reminderDays: '7,3,1',
      quietHoursStart: null,
      quietHoursEnd: null,
    };

    const reminderDays = parseReminderDays(settings.reminderDays);
    const evalResult = evaluateReminderForBill({
      dueDate: inst.dueDate,
      today: now,
      reminderDays,
    });

    // Keep BillInstance status updated
    if (evalResult.status !== inst.status) {
      await prisma.billInstance.update({
        where: { id: inst.id },
        data: { status: evalResult.status },
      });
    }

    if (!evalResult.shouldNotify) continue;
    if (!filterUserId && isWithinQuietHours(now, settings.quietHoursStart, settings.quietHoursEnd)) {
      continue;
    }

    const dedupKey = buildDedupKey(inst.id, now, evalResult.reminderType);
    const alreadySent = await prisma.notification.findFirst({
      where: { dedupKey },
    });
    if (alreadySent) continue;

    const amountFormatted = formatMoney(inst.amount, user.currency);
    const dueDateStr = new Date(inst.dueDate).toLocaleDateString();
    const isOverdue = evalResult.reminderType === 'OVERDUE';
    const title = isOverdue
      ? `Overdue: ${inst.recurringBill.name}`
      : evalResult.reminderType === 'DUE_TODAY'
        ? `Due Today: ${inst.recurringBill.name}`
        : `Upcoming Bill: ${inst.recurringBill.name}`;

    const message = isOverdue
      ? `${inst.recurringBill.name} (${amountFormatted}) was due on ${dueDateStr} (${Math.abs(evalResult.diffDays)} day(s) overdue).`
      : evalResult.reminderType === 'DUE_TODAY'
        ? `${inst.recurringBill.name} (${amountFormatted}) is due today (${dueDateStr}).`
        : `${inst.recurringBill.name} (${amountFormatted}) is due in ${evalResult.diffDays} day(s) on ${dueDateStr}.`;

    const link = `/bills?pay=${inst.id}`;

    if (settings.inAppEnabled) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: isOverdue ? 'BILL_OVERDUE' : 'BILL_REMINDER',
          title,
          message,
          link,
          billInstanceId: inst.id,
          dedupKey,
        },
      });
    }

    if (settings.emailEnabled) {
      await sendBillReminderEmail({
        to: user.email,
        name: user.name,
        billName: inst.recurringBill.name,
        amountFormatted,
        dueDateStr,
        statusLabel: isOverdue ? 'OVERDUE' : evalResult.reminderType === 'DUE_TODAY' ? 'DUE TODAY' : 'UPCOMING',
        markPaidUrl: `${env.CLIENT_URL}${link}`,
      });
    }

    await prisma.billInstance.update({
      where: { id: inst.id },
      data: {
        lastReminderSentAt: now,
        lastReminderType: evalResult.reminderType,
      },
    });

    sentCount += 1;
  }

  return { checked: unpaidInstances.length, sent: sentCount };
}
