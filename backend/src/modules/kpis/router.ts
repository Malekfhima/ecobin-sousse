import { Router } from 'express';
import { kpisController } from './controller.js';
import { authenticate } from '../../middlewares/auth.js';
const router = Router();
router.get('/summary', authenticate, kpisController.summary);
export default router;