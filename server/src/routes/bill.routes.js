import { Router } from 'express';
import * as billController from '../controllers/bill.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createBillSchema,
  payBillSchema,
  updateBillSchema,
} from '../validators/bill.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/', billController.listBills);
router.get('/instances', billController.listInstances);
router.post('/', validate(createBillSchema), billController.createBill);
router.put('/:id', validate(updateBillSchema), billController.updateBill);
router.delete('/:id', billController.deleteBill);
router.post('/instances/:instanceId/pay', validate(payBillSchema), billController.payInstance);

export default router;
