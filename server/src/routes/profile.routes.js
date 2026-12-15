import { Router } from 'express';
import * as profileController from '../controllers/profile.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.put('/', profileController.updateProfile);
router.put('/password', profileController.changePassword);
router.delete('/', profileController.deleteAccount);

export default router;
