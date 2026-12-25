import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notificationsController } from './controller.js';

const router = Router();
router.use(authenticate);
router.get('/', asyncHandler(notificationsController.list));
router.patch('/:id/read', asyncHandler(notificationsController.markRead));
export default router;
