import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { anomaliesController } from './controller.js';

const querySchema = z.object({
  status: z.enum(['OPEN', 'RESOLVED', 'DISMISSED']).optional(),
  bin_id: z.string().optional(),
});
const updateSchema = z.object({ status: z.enum(['RESOLVED', 'DISMISSED']) });

const router = Router();
router.use(authenticate, requireRole('admin'));
router.get('/', validate({ query: querySchema }), asyncHandler(anomaliesController.list));
router.get('/:id', asyncHandler(anomaliesController.get));
router.patch('/:id', validate({ body: updateSchema }), asyncHandler(anomaliesController.update));
export default router;
