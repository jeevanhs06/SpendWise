import cron from 'node-cron';
import { env } from '../config/env.js';
import { runDailyReminders } from '../services/reminder.service.js';

export function startReminderScheduler() {
  if (env.NODE_ENV === 'test') return null;

  const task = cron.schedule(env.REMINDER_CRON, async () => {
    try {
      const result = await runDailyReminders(new Date());
      console.log(
        `[Reminder Cron] Checked ${result.checked} unpaid bills, sent ${result.sent} reminders.`
      );
    } catch (err) {
      console.error('[Reminder Cron] Failed:', err);
    }
  });

  console.log(`[Reminder Cron] Scheduled with "${env.REMINDER_CRON}"`);
  return task;
}
