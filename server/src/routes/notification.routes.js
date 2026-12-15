import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updateNotificationSettingsSchema } from '../validators/notification.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/', notificationController.list);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:id/read', notificationController.markRead);
router.delete('/', notificationController.clearAll);
router.get('/settings', notificationController.getSettings);
router.put(
  '/settings',
  validate(updateNotificationSettingsSchema),
  notificationController.updateSettings
);
router.post('/run-reminders', notificationController.runRemindersNow);

export default router;
