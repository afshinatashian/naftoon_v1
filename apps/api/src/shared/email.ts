import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

/**
 * Email service.
 * - Development: logs emails to console (or uses Mailtrap if configured)
 * - Production: sends via SMTP (SendGrid, etc.)
 */

let transporter: nodemailer.Transporter;

function getTransporter(): nodemailer.Transporter {
  if (transporter) return transporter;

  if (env.SMTP_HOST && env.SMTP_USER) {
    // Real SMTP transport (Mailtrap in dev, SendGrid in prod)
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT || 587,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  } else {
    // Fallback: log to console in development
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return transporter;
}

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send an email. Fails silently in development (logs the error).
 * In production, errors should be caught and handled by the caller.
 */
export async function sendEmail(options: SendEmailOptions): Promise<boolean> {
  try {
    const transport = getTransporter();
    const result = await transport.sendMail({
      from: `"Naftoon" <${env.EMAIL_FROM}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    // In dev with jsonTransport, log the email content
    if (!env.SMTP_HOST) {
      logger.info('Email sent (dev mode — not actually delivered)', {
        to: options.to,
        subject: options.subject,
      });
    } else {
      logger.info(`Email sent to ${options.to}: ${options.subject}`);
    }

    return true;
  } catch (error) {
    logger.error('Failed to send email', { error, to: options.to });
    return false;
  }
}
