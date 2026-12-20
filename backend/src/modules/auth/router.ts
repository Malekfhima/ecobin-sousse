import { Router } from 'express';
import { authController } from './controller.js';
import { validate } from '../../middlewares/validate.js';
import { loginSchema, registerSchema, changePasswordSchema, adminSetPasswordSchema, adminCreateUserSchema } from './schemas.js';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';

const router = Router();
router.post('/login', validate(loginSchema), authController.login);
router.post('/register', validate(registerSchema), authController.register);
router.get('/me', authenticate, authController.me);
router.post('/change-password', authenticate, validate(changePasswordSchema), authController.changePassword);
router.get('/users', authenticate, requireRole('admin'), authController.listUsers);
router.post('/users', authenticate, requireRole('admin'), validate(adminCreateUserSchema), authController.createUser);
router.put('/users/:id/password', authenticate, requireRole('admin'), validate(adminSetPasswordSchema), authController.adminSetPassword);
export default router;