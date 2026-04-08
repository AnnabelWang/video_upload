import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

/**
 * Custom application error class
 */
export class AppError extends Error {
    public statusCode: number;
    public code: string;
    public isOperational: boolean;

    constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * Global error handler middleware
 */
export function errorHandler(
    err: Error | AppError,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    const statusCode = (err as AppError).statusCode || 500;
    const code = (err as AppError).code || 'INTERNAL_ERROR';
    const isOperational = (err as AppError).isOperational || false;

    // Log error
    if (statusCode >= 500) {
        logger.error('Server error', {
            error: err.message,
            stack: err.stack,
            path: req.path,
            method: req.method,
            ip: req.ip,
        });
    } else {
        logger.warn('Client error', {
            error: err.message,
            statusCode,
            path: req.path,
            method: req.method,
        });
    }

    // Don't leak internal errors in production
    const message = isOperational || process.env.NODE_ENV !== 'production'
        ? err.message
        : 'An unexpected error occurred';

    res.status(statusCode).json({
        success: false,
        message,
        code,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(req: Request, res: Response): void {
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.path} not found`,
        code: 'NOT_FOUND',
    });
}
