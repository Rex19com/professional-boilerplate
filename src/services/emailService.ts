import { createLogger } from '../utils/logger';
import { InternalError } from '../utils/errors';

const logger = createLogger('EmailService');

const SENDGRID_URL = 'https://api.sendgrid.com/v3/mail/send';

export class EmailService {
  static async sendVerificationEmail(email: string, token: string) {
    const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .button { display: inline-block; padding: 12px 24px; background-color: #007bff;
                    color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { margin-top: 30px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>Welcome to Our App!</h2>
          <p>Thank you for registering. Please verify your email address by clicking the button below:</p>
          <a href="${verificationLink}" class="button">Verify Email Address</a>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; font-size: 12px;">${verificationLink}</p>
          <p><strong>This link will expire in 24 hours.</strong></p>
          <p>If you didn't create an account, please ignore this email.</p>
          <div class="footer"><p>This is an automated message. Please do not reply.</p></div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Verify Your Email Address',
      html,
      text: `Welcome! Verify your email by opening this link (valid for 24 hours): ${verificationLink}`,
    });
  }

  static async sendPasswordResetEmail(email: string, token: string) {
    // Link matches the Angular route /auth/reset-password
    const resetLink = `${process.env.FRONTEND_URL}/auth/reset-password?token=${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .button { display: inline-block; padding: 12px 24px; background-color: #dc3545;
                    color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .warning { background-color: #fff3cd; border-left: 4px solid #ffc107;
                     padding: 10px; margin: 20px 0; }
          .footer { margin-top: 30px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>Password Reset Request</h2>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <a href="${resetLink}" class="button">Reset Password</a>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; font-size: 12px;">${resetLink}</p>
          <div class="warning"><strong>This link will expire in 1 hour.</strong></div>
          <p>If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>
          <div class="footer">
            <p>This is an automated message. Please do not reply.</p>
            <p>If you have concerns about your account security, please contact support.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Reset Your Password',
      html,
      text: `Reset your password by opening this link (valid for 1 hour): ${resetLink}`,
    });
  }

  private static async sendEmail(options: {
    to: string;
    subject: string;
    html: string;
    text: string;
  }) {
    console.log('SENDGRID DEBUG: sendEmail called for', options.to);

    try {
      const apiKey = process.env.SENDGRID_API_KEY;
      const fromEmail = process.env.EMAIL_FROM;
      const fromName = process.env.EMAIL_FROM_NAME || 'My App';

      if (!apiKey) {
        throw new Error('SENDGRID_API_KEY is not set');
      }
      if (!fromEmail) {
        throw new Error('EMAIL_FROM is not set');
      }

      const response = await fetch(SENDGRID_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: options.to }] }],
          from: { email: fromEmail, name: fromName },
          subject: options.subject,
          content: [
            { type: 'text/plain', value: options.text },
            { type: 'text/html', value: options.html },
          ],
        }),
      });

      // SendGrid answers 202 Accepted with an empty body when it queues the email.
      if (!response.ok) {
        const body = await response.text();
        throw new Error(`SendGrid API error ${response.status}: ${body}`);
      }

      console.log('SENDGRID OK:', response.status);
      logger.info('Email sent successfully', {
        to: options.to,
        subject: options.subject,
      });
    } catch (error) {
      console.error('SENDGRID ERROR:', error);
      logger.error('Failed to send email', {
        to: options.to,
        subject: options.subject,
        error: error instanceof Error ? error.message : error,
      });
      throw new InternalError('Failed to send email');
    }
  }
}
