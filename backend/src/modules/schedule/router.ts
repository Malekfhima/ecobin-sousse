import { Router } from 'express';
import { scheduleController } from './controller.js';
import { optionalAuth } from '../../middlewares/auth.js';
const router = Router();
router.get('/', optionalAuth, scheduleController.list);
export default router;