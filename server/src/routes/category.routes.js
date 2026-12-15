import { Router } from 'express';
import * as categoryController from '../controllers/category.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createCategorySchema } from '../validators/transaction.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/', categoryController.list);
router.post('/', validate(createCategorySchema), categoryController.create);
router.delete('/:id', categoryController.remove);

export default router;
