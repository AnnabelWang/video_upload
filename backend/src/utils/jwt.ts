import jwt from 'jsonwebtoken';
import config from '../config';
import { JwtPayload } from '../types';

/**
 * Sign an access token
 */
export function signAccessToken(payload: JwtPayload): string {
    return jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn as string,
    });
}

/**
 * Sign a refresh token
 */
export function signRefreshToken(payload: { id: number }): string {
    return jwt.sign(payload, config.jwt.refreshSecret, {
        expiresIn: config.jwt.refreshExpiresIn as string,
    });
}

/**
 * Verify an access token
 */
export function verifyAccessToken(token: string): JwtPayload {
    return jwt.verify(token, config.jwt.secret) as JwtPayload;
}

/**
 * Verify a refresh token
 */
export function verifyRefreshToken(token: string): { id: number } {
    return jwt.verify(token, config.jwt.refreshSecret) as { id: number };
}

/**
 * Sign a password reset token (short-lived)
 */
export function signResetToken(payload: { id: number; email: string }): string {
    return jwt.sign(payload, config.jwt.secret, { expiresIn: '1h' });
}

/**
 * Verify a password reset token
 */
export function verifyResetToken(token: string): { id: number; email: string } {
    return jwt.verify(token, config.jwt.secret) as { id: number; email: string };
}
