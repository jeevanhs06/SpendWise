import { prisma } from '../config/db.js';
import { AppError } from '../utils/errors.js';

export async function listNotifications(userId) {
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return { items, unreadCount };
}

export async function markAsRead(userId, id) {
  const notif = await prisma.notification.findFirst({ where: { id, userId } });
  if (!notif) throw new AppError('Notification not found', 404);

  return prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
}

export async function markAllAsRead(userId) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}

export async function clearAllNotifications(userId) {
  await prisma.notification.deleteMany({ where: { userId } });
}

export async function getSettings(userId) {
  return prisma.notificationSetting.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      emailEnabled: true,
      inAppEnabled: true,
      reminderDays: '7,3,1',
    },
  });
}

export async function updateSettings(userId, data) {
  const payload = {
    ...data,
    quietHoursStart: data.quietHoursStart === '' ? null : data.quietHoursStart,
    quietHoursEnd: data.quietHoursEnd === '' ? null : data.quietHoursEnd,
  };

  return prisma.notificationSetting.upsert({
    where: { userId },
    update: payload,
    create: {
      userId,
      emailEnabled: payload.emailEnabled ?? true,
      inAppEnabled: payload.inAppEnabled ?? true,
      reminderDays: payload.reminderDays ?? '7,3,1',
      quietHoursStart: payload.quietHoursStart ?? null,
      quietHoursEnd: payload.quietHoursEnd ?? null,
    },
  });
}
