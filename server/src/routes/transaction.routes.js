import { Router } from 'express';
import * as transactionController from '../controllers/transaction.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  transactionBodySchema,
  transactionQuerySchema,
} from '../validators/transaction.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/', validate(transactionQuerySchema, 'query'), transactionController.list);
router.get('/export', validate(transactionQuerySchema, 'query'), transactionController.exportCsv);
router.post('/', validate(transactionBodySchema), transactionController.create);
router.put('/:id', validate(transactionBodySchema), transactionController.update);
router.delete('/:id', transactionController.remove);

export default router;
