import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { routesController } from './controller.js';
import { optimizeSchema } from './schemas.js';

const router = Router();
router.use(authenticate, requireRole('admin', 'driver'));
router.post('/optimize', requireRole('admin'), validate({ body: optimizeSchema }), asyncHandler(routesController.optimize));
router.get('/today', asyncHandler(routesController.today));
router.get('/', asyncHandler(routesController.list));
router.get('/:id', asyncHandler(routesController.get));
router.patch('/:id/start', asyncHandler(routesController.start));
router.patch('/:id/finish', asyncHandler(routesController.finish));
router.patch('/:id/stops/:binId/collect', asyncHandler(routesController.collect));
export default router;
