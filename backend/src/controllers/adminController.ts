import { Response, NextFunction } from 'express';
import { User, Video } from '../models';
import { AuthenticatedRequest, UserRole, VideoStatus } from '../types';
import { AppError } from '../middleware/errorHandler';
import storageService from '../services/storageService';
import logger from '../utils/logger';

class AdminController {
    /**
     * GET /admin/users
     * List all users with pagination
     */
    async listUsers(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
            const offset = (page - 1) * limit;

            const { rows: users, count: total } = await User.findAndCountAll({
                attributes: { exclude: ['password'] },
                order: [['createdAt', 'DESC']],
                limit,
                offset,
            });

            res.json({
                success: true,
                data: {
                    users,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages: Math.ceil(total / limit),
                    },
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PATCH /admin/users/:id/role
     * Change a user's role
     */
    async updateUserRole(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = parseInt(req.params.id, 10);
            const { role } = req.body;

            if (!Object.values(UserRole).includes(role)) {
                throw new AppError(`Invalid role: ${role}`, 400, 'INVALID_ROLE');
            }

            const user = await User.findByPk(userId);
            if (!user) {
                throw new AppError('User not found', 404, 'USER_NOT_FOUND');
            }

            // Prevent changing own role
            if (userId === req.user!.id) {
                throw new AppError('You cannot change your own role', 400, 'CANNOT_CHANGE_OWN_ROLE');
            }

            const oldRole = user.role;
            await user.update({ role });

            logger.info('User role updated', {
                adminId: req.user!.id,
                targetUserId: userId,
                oldRole,
                newRole: role,
            });

            res.json({
                success: true,
                message: `User role updated from ${oldRole} to ${role}`,
                data: { user: user.toSafeJSON() },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /admin/storage
     * Get global storage statistics
     */
    async getStorageStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const stats = await storageService.getGlobalStorageStats();

            res.json({
                success: true,
                data: stats,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /admin/videos
     * List all videos (admin view)
     */
    async listAllVideos(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
            const offset = (page - 1) * limit;
            const status = req.query.status as VideoStatus;

            const where: any = {};
            if (status) {
                where.status = status;
            }

            const { rows: videos, count: total } = await Video.findAndCountAll({
                where,
                include: [
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'name', 'email'],
                    },
                ],
                order: [['createdAt', 'DESC']],
                limit,
                offset,
            });

            res.json({
                success: true,
                data: {
                    videos,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages: Math.ceil(total / limit),
                    },
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PATCH /admin/users/:id/status
     * Activate or deactivate a user
     */
    async updateUserStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = parseInt(req.params.id, 10);
            const { isActive } = req.body;

            const user = await User.findByPk(userId);
            if (!user) {
                throw new AppError('User not found', 404, 'USER_NOT_FOUND');
            }

            if (userId === req.user!.id) {
                throw new AppError('You cannot deactivate your own account', 400, 'CANNOT_DEACTIVATE_SELF');
            }

            await user.update({ isActive });

            logger.info('User status updated', {
                adminId: req.user!.id,
                targetUserId: userId,
                isActive,
            });

            res.json({
                success: true,
                message: `User ${isActive ? 'activated' : 'deactivated'}`,
                data: { user: user.toSafeJSON() },
            });
        } catch (error) {
            next(error);
        }
    }
}

export default new AdminController();
