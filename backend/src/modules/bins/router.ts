import { Router } from 'express';
import { z } from 'zod';
import { binsController } from './controller.js';
import { validate } from '../../middlewares/validate.js';
import { binSchema, binUpdateSchema, binQuerySchema } from './schemas.js';
import { authenticate, optionalAuth } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';

const router = Router();

router.get('/', optionalAuth, validate({ query: binQuerySchema }), binsController.list);
router.get('/nearest', validate({ query: z.object({ lat: z.coerce.number(), lng: z.coerce.number(), limit: z.coerce.number().optional() }) }), binsController.nearest);
router.get('/:id', optionalAuth, binsController.get);
router.get('/:id/history', optionalAuth, binsController.history);
router.post('/', authenticate, requireRole('admin'), validate({ body: binSchema }), binsController.create);
router.put('/:id', authenticate, requireRole('admin'), validate({ body: binUpdateSchema }), binsController.update);
router.delete('/:id', authenticate, requireRole('admin'), binsController.remove);

export default router;