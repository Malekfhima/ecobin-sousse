import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { kpisController } from './controller.js';

const summaryQuery = z.object({ days: z.coerce.number().int().min(1).max(365).default(30) });

const router = Router();
router.get(
  '/summary',
  authenticate,
  requireRole('admin'),
  validate({ query: summaryQuery }),
  asyncHandler(kpisController.summary)
);
export default router;
