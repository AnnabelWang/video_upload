import nodemailer from 'nodemailer';
import config from '../config';
import logger from '../utils/logger';

class EmailService {
    private transporter: nodemailer.Transporter;

    constructor() {
        this.transporter = nodemailer.createTransport({
            host: config.smtp.host,
            port: config.smtp.port,
            secure: config.smtp.port === 465,
            auth: {
                user: config.smtp.user,
                pass: config.smtp.pass,
            },
        });
    }

    /**
     * Send a password reset email
     */
    async sendPasswordResetEmail(to: string, resetToken: string): Promise<void> {
        const resetUrl = `${config.frontendUrl}/reset-password?token=${resetToken}`;

        try {
            await this.transporter.sendMail({
                from: `"Video Upload Platform" <${config.smtp.from}>`,
                to,
                subject: 'Password Reset Request',
                html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #6366f1;">Password Reset</h2>
            <p>You requested a password reset. Click the button below to set a new password:</p>
            <a href="${resetUrl}" 
               style="display: inline-block; padding: 12px 24px; background: #6366f1; color: white; text-decoration: none; border-radius: 8px; margin: 16px 0;">
              Reset Password
            </a>
            <p style="color: #666; font-size: 14px;">
              This link expires in 1 hour. If you did not request this, please ignore this email.
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
            <p style="color: #999; font-size: 12px;">Video Upload Platform</p>
          </div>
        `,
            });
            logger.info('Password reset email sent', { to });
        } catch (error: any) {
            logger.error('Failed to send password reset email', { to, error: error.message });
            // Don't throw — don't reveal email delivery failures to the user
        }
    }

    /**
     * Send a welcome email after registration
     */
    async sendWelcomeEmail(to: string, name: string): Promise<void> {
        try {
            await this.transporter.sendMail({
                from: `"Video Upload Platform" <${config.smtp.from}>`,
                to,
                subject: 'Welcome to Video Upload Platform',
                html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #6366f1;">Welcome, ${name}!</h2>
            <p>Your account has been created successfully. You can now log in and start uploading videos.</p>
            <a href="${config.frontendUrl}/login"
               style="display: inline-block; padding: 12px 24px; background: #6366f1; color: white; text-decoration: none; border-radius: 8px; margin: 16px 0;">
              Go to Dashboard
            </a>
          </div>
        `,
            });
            logger.info('Welcome email sent', { to });
        } catch (error: any) {
            logger.error('Failed to send welcome email', { to, error: error.message });
        }
    }
}

export default new EmailService();
