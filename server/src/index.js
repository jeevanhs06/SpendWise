import { createApp } from './app.js';
import { env } from './config/env.js';
import { startReminderScheduler } from './jobs/reminder.job.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`SpendWise API running on http://localhost:${env.PORT}`);
  startReminderScheduler();
});
