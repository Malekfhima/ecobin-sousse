import { Router } from 'express';
import { z } from 'zod';
import { alertsController } from './controller.js';
import { validate } from '../../middlewares/validate.js';
import { alertUpdateSchema, alertAssignSchema } from './schemas.js';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';

const router = Router();
router.get('/', authenticate, alertsController.list);
router.patch('/:id', authenticate, requireRole('admin'), validate(alertUpdateSchema), alertsController.update);
router.post('/:id/assign', authenticate, requireRole('admin'), validate(alertAssignSchema), alertsController.assign);
export default router;