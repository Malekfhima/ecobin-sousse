import { Router } from 'express';
import { scheduleController } from './controller.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();
router.get('/', asyncHandler(scheduleController.list));
export default router;