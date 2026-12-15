import { z } from 'zod';

export const updateNotificationSettingsSchema = z.object({
  emailEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  reminderDays: z
    .string()
    .regex(/^\d+(\s*,\s*\d+)*$/, 'Reminder days must be comma-separated numbers like 7,3,1')
    .optional(),
  quietHoursStart: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM 24h format')
    .nullable()
    .optional()
    .or(z.literal('')),
  quietHoursEnd: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM 24h format')
    .nullable()
    .optional()
    .or(z.literal('')),
});
