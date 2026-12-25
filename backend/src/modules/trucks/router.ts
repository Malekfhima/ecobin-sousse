import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { trucksController } from './controller.js';
import { truckCreateSchema, truckUpdateSchema } from './schemas.js';

const router = Router();
router.use(authenticate, requireRole('admin'));
router.get('/', asyncHandler(trucksController.list));
router.get('/:id', asyncHandler(trucksController.get));
router.post('/', validate({ body: truckCreateSchema }), asyncHandler(trucksController.create));
router.put('/:id', validate({ body: truckUpdateSchema }), asyncHandler(trucksController.update));
router.delete('/:id', asyncHandler(trucksController.remove));
export default router;
