import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { binsController } from './controller.js';
import { binQuerySchema, binSchema, binUpdateSchema, historyQuerySchema, nearestQuerySchema } from './schemas.js';

const router = Router();
const admin = [authenticate, requireRole('admin')];

router.get('/', validate({ query: binQuerySchema }), asyncHandler(binsController.list));
router.get('/nearest', validate({ query: nearestQuerySchema }), asyncHandler(binsController.nearest));
router.get('/:id', asyncHandler(binsController.get));
router.get('/:id/history', validate({ query: historyQuerySchema }), asyncHandler(binsController.history));
router.post('/', admin, validate({ body: binSchema }), asyncHandler(binsController.create));
router.put('/:id', admin, validate({ body: binUpdateSchema }), asyncHandler(binsController.update));
router.delete('/:id', admin, asyncHandler(binsController.remove));

export default router;
