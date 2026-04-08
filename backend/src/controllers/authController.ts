import { Request, Response, NextFunction } from 'express';
import { Op } from 'sequelize';
import { User, RefreshToken } from '../models';
import { signAccessToken, signRefreshToken, verifyRefreshToken, signResetToken, verifyResetToken } from '../utils/jwt';
import { AuthenticatedRequest, UserRole } from '../types';
import { AppError } from '../middleware/errorHandler';
import emailService from '../services/emailService';
import logger from '../utils/logger';

class AuthController {
    /**
     * POST /auth/register
     * Register a new user with email and password
     */
    async register(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password, name, role } = req.body;

            // Check if email already exists
            const existingUser = await User.findOne({ where: { email } });
            if (existingUser) {
                throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');
            }

            // Create user (password is auto-hashed by model hook)
            const user = await User.create({
                email,
                password,
                name: name || email.split('@')[0],
                role: role || UserRole.VIEWER,
            });

            // Generate tokens
            const accessToken = signAccessToken({
                id: user.id,
                email: user.email,
                role: user.role,
            });
            const refreshToken = signRefreshToken({ id: user.id });

            // Store refresh token
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
            await RefreshToken.create({
                userId: user.id,
                token: refreshToken,
                expiresAt,
            });

            // Send welcome email (non-blocking)
            emailService.sendWelcomeEmail(user.email, user.name);

            logger.info('User registered', { userId: user.id, email: user.email });

            res.status(201).json({
                success: true,
                message: 'Registration successful',
                data: {
                    user: user.toSafeJSON(),
                    accessToken,
                    refreshToken,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /auth/login
     * Login with email and password, return JWT tokens
     */
    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password } = req.body;

            // Find user
            const user = await User.findOne({ where: { email } });
            if (!user) {
                throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
            }

            if (!user.isActive) {
                throw new AppError('Account is deactivated', 403, 'ACCOUNT_DEACTIVATED');
            }

            // Verify password
            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
            }

            // Generate tokens
            const accessToken = signAccessToken({
                id: user.id,
                email: user.email,
                role: user.role,
            });
            const refreshToken = signRefreshToken({ id: user.id });

            // Store refresh token (revoke old ones)
            await RefreshToken.update(
                { revoked: true },
                { where: { userId: user.id, revoked: false } }
            );

            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            await RefreshToken.create({
                userId: user.id,
                token: refreshToken,
                expiresAt,
            });

            logger.info('User logged in', { userId: user.id, email: user.email });

            res.json({
                success: true,
                message: 'Login successful',
                data: {
                    user: user.toSafeJSON(),
                    accessToken,
                    refreshToken,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /auth/logout
     * Revoke the refresh token
     */
    async logout(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const { refreshToken } = req.body;

            if (refreshToken) {
                await RefreshToken.update(
                    { revoked: true },
                    { where: { token: refreshToken } }
                );
            }

            // Revoke all tokens for this user if no specific token provided
            if (req.user && !refreshToken) {
                await RefreshToken.update(
                    { revoked: true },
                    { where: { userId: req.user.id, revoked: false } }
                );
            }

            logger.info('User logged out', { userId: req.user?.id });

            res.json({
                success: true,
                message: 'Logged out successfully',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /auth/refresh
     * Issue a new access token using a valid refresh token
     */
    async refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { refreshToken } = req.body;

            if (!refreshToken) {
                throw new AppError('Refresh token is required', 400, 'MISSING_TOKEN');
            }

            // Verify the refresh token
            const decoded = verifyRefreshToken(refreshToken);

            // Check if token exists and is not revoked
            const storedToken = await RefreshToken.findOne({
                where: {
                    token: refreshToken,
                    userId: decoded.id,
                    revoked: false,
                    expiresAt: { [Op.gt]: new Date() },
                },
            });

            if (!storedToken) {
                throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
            }

            // Get user
            const user = await User.findByPk(decoded.id);
            if (!user || !user.isActive) {
                throw new AppError('User not found or deactivated', 401, 'USER_NOT_FOUND');
            }

            // Generate new access token
            const accessToken = signAccessToken({
                id: user.id,
                email: user.email,
                role: user.role,
            });

            res.json({
                success: true,
                data: { accessToken },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /auth/forgot-password
     * Send a password reset email
     */
    async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email } = req.body;

            const user = await User.findOne({ where: { email } });

            // Always return success (don't reveal if email exists)
            if (user) {
                const resetToken = signResetToken({ id: user.id, email: user.email });
                await emailService.sendPasswordResetEmail(email, resetToken);
            }

            res.json({
                success: true,
                message: 'If the email exists, a password reset link has been sent.',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /auth/reset-password
     * Reset password with token
     */
    async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { token, newPassword } = req.body;

            const decoded = verifyResetToken(token);
            const user = await User.findByPk(decoded.id);

            if (!user) {
                throw new AppError('Invalid reset token', 400, 'INVALID_TOKEN');
            }

            user.password = newPassword;
            await user.save(); // Hook will re-hash

            // Revoke all refresh tokens
            await RefreshToken.update(
                { revoked: true },
                { where: { userId: user.id } }
            );

            logger.info('Password reset', { userId: user.id });

            res.json({
                success: true,
                message: 'Password reset successfully. Please log in with your new password.',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /auth/me
     * Get the current authenticated user's profile
     */
    async getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const user = await User.findByPk(req.user!.id);
            if (!user) {
                throw new AppError('User not found', 404, 'USER_NOT_FOUND');
            }

            res.json({
                success: true,
                data: { user: user.toSafeJSON() },
            });
        } catch (error) {
            next(error);
        }
    }
}

export default new AuthController();
