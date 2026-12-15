import { Router } from 'express';
import * as reportController from '../controllers/report.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/monthly', reportController.monthly);
router.get('/monthly/csv', reportController.monthlyCsv);

export default router;
