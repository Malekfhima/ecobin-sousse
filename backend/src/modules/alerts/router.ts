import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { alertsController } from './controller.js';
import { alertAssignSchema, alertQuerySchema, alertUpdateSchema } from './schemas.js';

const router = Router();
router.use(authenticate);
router.get('/', requireRole('admin', 'driver'), validate({ query: alertQuerySchema }), asyncHandler(alertsController.list));
router.patch('/:id', requireRole('admin'), validate(alertUpdateSchema), asyncHandler(alertsController.update));
router.post('/:id/assign', requireRole('admin'), validate(alertAssignSchema), asyncHandler(alertsController.assign));
router.post('/:id/acknowledge', requireRole('driver'), asyncHandler(alertsController.acknowledge));
export default router;
