import { Router } from 'express';
import { reportsController } from './controller.js';
import { validate } from '../../middlewares/validate.js';
import { reportCreateSchema, reportUpdateSchema } from './schemas.js';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { upload } from '../../middlewares/upload.js';

const router = Router();
router.post('/', authenticate, upload.single('photo'), validate(reportCreateSchema), reportsController.create);
router.get('/mine', authenticate, reportsController.mine);
router.get('/', authenticate, requireRole('admin'), reportsController.list);
router.patch('/:id', authenticate, requireRole('admin'), validate(reportUpdateSchema), reportsController.update);
export default router;