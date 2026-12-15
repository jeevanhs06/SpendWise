import { Router } from 'express';
import * as budgetController from '../controllers/budget.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', budgetController.list);
router.post('/', budgetController.upsert);
router.delete('/:id', budgetController.remove);

export default router;
