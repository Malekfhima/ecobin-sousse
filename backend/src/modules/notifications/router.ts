import { Router } from 'express';
import { notificationsController } from './controller.js';
import { authenticate } from '../../middlewares/auth.js';
const router = Router();
router.get('/', authenticate, notificationsController.list);
router.patch('/:id/read', authenticate, notificationsController.markRead);
export default router;