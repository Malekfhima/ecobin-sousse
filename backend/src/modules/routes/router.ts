import { Router } from 'express';
import { z } from 'zod';
import { routesController } from './controller.js';
import { validate } from '../../middlewares/validate.js';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';

const router = Router();
router.post('/optimize', authenticate, requireRole('admin'), routesController.optimize);
router.get('/today', authenticate, routesController.today);
router.get('/', authenticate, routesController.list);
router.get('/:id', authenticate, routesController.get);
router.patch('/:id/start', authenticate, routesController.start);
router.patch('/:id/finish', authenticate, routesController.finish);
router.patch('/:id/stops/:binId/collect', authenticate, routesController.collect);
export default router;