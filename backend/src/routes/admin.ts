import { Router } from 'express';
import { body, param } from 'express-validator';
import adminController from '../controllers/adminController';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import { UserRole } from '../types';

const router = Router();

// All admin routes require authentication + admin role
router.use(authenticate);
router.use(requireRole(UserRole.ADMIN));

// GET /admin/users
router.get('/users', adminController.listUsers.bind(adminController));

// PATCH /admin/users/:id/role
router.patch(
    '/users/:id/role',
    validate([
        param('id').isInt({ min: 1 }).withMessage('Valid user ID is required'),
        body('role')
            .isIn(Object.values(UserRole))
            .withMessage(`Role must be one of: ${Object.values(UserRole).join(', ')}`),
    ]),
    adminController.updateUserRole.bind(adminController)
);

// PATCH /admin/users/:id/status
router.patch(
    '/users/:id/status',
    validate([
        param('id').isInt({ min: 1 }).withMessage('Valid user ID is required'),
        body('isActive').isBoolean().withMessage('isActive must be a boolean'),
    ]),
    adminController.updateUserStatus.bind(adminController)
);

// GET /admin/storage
router.get('/storage', adminController.getStorageStats.bind(adminController));

// GET /admin/videos
router.get('/videos', adminController.listAllVideos.bind(adminController));

export default router;
