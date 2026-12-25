import { Router } from 'express';
import { authController } from './controller.js';
import { validate } from '../../middlewares/validate.js';
import { loginSchema, registerSchema, changePasswordSchema, adminSetPasswordSchema, adminCreateUserSchema, forgotPasswordSchema, resetPasswordSchema } from './schemas.js';
import { authenticate } from '../../middlewares/auth.js';
import { requireRole } from '../../middlewares/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();
router.post('/login', validate(loginSchema), asyncHandler(authController.login));
router.post('/register', validate(registerSchema), asyncHandler(authController.register));
router.post('/forgot-password', validate(forgotPasswordSchema), asyncHandler(authController.forgotPassword));
router.post('/reset-password', validate(resetPasswordSchema), asyncHandler(authController.resetPassword));
router.get('/me', authenticate, asyncHandler(authController.me));
router.post('/change-password', authenticate, validate(changePasswordSchema), asyncHandler(authController.changePassword));
router.get('/users', authenticate, requireRole('admin'), asyncHandler(authController.listUsers));
router.post('/users', authenticate, requireRole('admin'), validate(adminCreateUserSchema), asyncHandler(authController.createUser));
router.put('/users/:id/password', authenticate, requireRole('admin'), validate(adminSetPasswordSchema), asyncHandler(authController.adminSetPassword));
export default router;