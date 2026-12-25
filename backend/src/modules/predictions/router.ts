import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { predictionsController } from './controller.js';

const trainSchema = z.object({ source: z.enum(['measurements', 'synthetic']).default('measurements') });

const router = Router();
router.use(authenticate, requireRole('admin'));
router.get('/', asyncHandler(predictionsController.list));
router.get('/summary', asyncHandler(predictionsController.summary));
router.get('/model', asyncHandler(predictionsController.model));
router.get('/bins/:id', asyncHandler(predictionsController.getByBin));
router.post('/fill', asyncHandler(predictionsController.fill));
router.post('/train', validate({ body: trainSchema }), asyncHandler(predictionsController.train));
export default router;
