import { Router } from 'express';
import { body } from 'express-validator';
import authController from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

// Apply rate limiting to all auth routes
router.use(authLimiter);

// POST /auth/register
router.post(
    '/register',
    validate([
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters')
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
            .withMessage('Password must contain uppercase, lowercase, and number'),
        body('name').optional().trim().isLength({ min: 1, max: 100 }),
        body('role').optional().isIn(['uploader', 'viewer']).withMessage('Role must be uploader or viewer'),
    ]),
    authController.register.bind(authController)
);

// POST /auth/login
router.post(
    '/login',
    validate([
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('password').notEmpty().withMessage('Password is required'),
    ]),
    authController.login.bind(authController)
);

// POST /auth/logout
router.post('/logout', authenticate, authController.logout.bind(authController));

// POST /auth/refresh
router.post(
    '/refresh',
    validate([
        body('refreshToken').notEmpty().withMessage('Refresh token is required'),
    ]),
    authController.refreshToken.bind(authController)
);

// POST /auth/forgot-password
router.post(
    '/forgot-password',
    validate([
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    ]),
    authController.forgotPassword.bind(authController)
);

// POST /auth/reset-password
router.post(
    '/reset-password',
    validate([
        body('token').notEmpty().withMessage('Reset token is required'),
        body('newPassword')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters'),
    ]),
    authController.resetPassword.bind(authController)
);

// GET /auth/me
router.get('/me', authenticate, authController.getProfile.bind(authController));

export default router;
