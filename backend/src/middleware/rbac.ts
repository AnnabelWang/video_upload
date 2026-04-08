import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types';

/**
 * Role-Based Access Control Middleware Factory
 * Creates middleware that checks if the authenticated user has any of the allowed roles.
 *
 * @example
 * router.post('/upload', authenticate, requireRole('uploader', 'admin'), uploadHandler);
 */
export function requireRole(...allowedRoles: UserRole[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: 'Authentication required.',
            });
            return;
        }

        if (!allowedRoles.includes(req.user.role)) {
            res.status(403).json({
                success: false,
                message: 'Insufficient permissions. Required role(s): ' + allowedRoles.join(', '),
            });
            return;
        }

        next();
    };
}

/**
 * Middleware that allows the owner of a resource or an admin to proceed.
 * Requires a userId comparison function or param name.
 */
export function requireOwnerOrAdmin(userIdParam: string = 'userId') {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: 'Authentication required.',
            });
            return;
        }

        // Admin can access anything
        if (req.user.role === UserRole.ADMIN) {
            next();
            return;
        }

        const resourceUserId = parseInt(req.params[userIdParam] || req.body[userIdParam], 10);
        if (req.user.id !== resourceUserId) {
            res.status(403).json({
                success: false,
                message: 'Access denied. You can only access your own resources.',
            });
            return;
        }

        next();
    };
}
