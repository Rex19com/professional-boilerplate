import { config } from '../config/env';
import { createLogger } from '../utils/logger';
import { InternalError } from '../utils/errors';

const logger = createLogger('EmailService');

export class EmailService {
  static async sendVerificationEmail(email: string, token: string) {
    const verificationLink = `${config.frontendUrl}/verify-email?token=${token}`;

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
    });
  }

  static async sendPasswordResetEmail(email: string, token: string) {
    // Link matches the Angular route /auth/reset-password
    const resetLink = `${config.frontendUrl}/auth/reset-password?token=${token}`;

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
          <div class="warning"><strong>⚠️ This link will expire in 1 hour.</strong></div>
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
    });
  }

  private static async sendEmail(options: { to: string; subject: string; html: string }) {
    console.log('MAILJET DEBUG: sendEmail called for', options.to); // DEBUG

    try {
      const auth = Buffer.from(
        `${config.email.apiKey}:${config.email.secretKey}`,
      ).toString('base64');

      const response = await fetch('https://api.mailjet.com/v3.1/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          Messages: [
            {
              From: { Email: config.email.from, Name: config.email.fromName },
              To: [{ Email: options.to }],
              Subject: options.subject,
              HTMLPart: options.html,
            },
          ],
        }),
      });

      const body = await response.text();
      console.log('MAILJET RESPONSE:', response.status, body); // DEBUG

      if (!response.ok) {
        throw new Error(`Mailjet API error ${response.status}: ${body}`);
      }

      logger.info('Email sent successfully', {
        to: options.to,
        subject: options.subject,
        response: body,
      });
    } catch (error) {
      console.error('MAILJET ERROR:', error); // DEBUG
      logger.error('Failed to send email', {
        to: options.to,
        subject: options.subject,
        error,
      });
      throw new InternalError('Failed to send email');
    }
  }
}