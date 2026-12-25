import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { driversController } from './controller.js';
import { driverCreateSchema, driverUpdateSchema, truckIssueSchema } from './schemas.js';

const router = Router();
router.use(authenticate);
router.post(
  '/me/truck-issues',
  requireRole('driver'),
  validate({ body: truckIssueSchema }),
  asyncHandler(driversController.reportTruckIssue)
);

router.use(requireRole('admin'));
router.get('/', asyncHandler(driversController.list));
router.get('/:id', asyncHandler(driversController.get));
router.post('/', validate({ body: driverCreateSchema }), asyncHandler(driversController.create));
router.put('/:id', validate({ body: driverUpdateSchema }), asyncHandler(driversController.update));
router.delete('/:id', asyncHandler(driversController.remove));
export default router;
