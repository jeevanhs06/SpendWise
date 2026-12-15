import * as notificationService from '../services/notification.service.js';
import { runDailyReminders } from '../services/reminder.service.js';

export async function list(req, res, next) {
  try {
    const data = await notificationService.listNotifications(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markRead(req, res, next) {
  try {
    const data = await notificationService.markAsRead(req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req, res, next) {
  try {
    await notificationService.markAllAsRead(req.user.id);
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
}

export async function clearAll(req, res, next) {
  try {
    await notificationService.clearAllNotifications(req.user.id);
    res.json({ success: true, message: 'All notifications cleared' });
  } catch (err) {
    next(err);
  }
}

export async function getSettings(req, res, next) {
  try {
    const data = await notificationService.getSettings(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const data = await notificationService.updateSettings(req.user.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function runRemindersNow(req, res, next) {
  try {
    const result = await runDailyReminders(new Date(), req.user.id);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
