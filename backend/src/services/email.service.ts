import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { env } from '../config/env';

const resend = new Resend(env.RESEND_API_KEY || 're_dummy_key_to_prevent_boot_crash');

const smtpTransporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

export async function sendEmail({
  to,
  subject,
  html,
  provider = 'resend',
  attachments,
}: {
  to: string;
  subject: string;
  html: string;
  provider?: 'resend' | 'smtp' | 'sendgrid';
  attachments?: Array<{ filename: string; content: string | Buffer; contentType: string }>;
}) {
  try {
    if (provider === 'smtp') {
      await smtpTransporter.sendMail({
        from: `"TradeFlow" <${env.SMTP_USER}>`,
        to,
        subject,
        html,
        attachments: attachments?.map((a) => ({
          filename: a.filename,
          content: a.content,
          contentType: a.contentType,
        })),
      });
      console.log(`[Email] Sent to ${to} via SMTP`);
    } else if (provider === 'resend' && env.RESEND_API_KEY) {
      await resend.emails.send({
        from: 'TradeFlow <notifications@tradeflow.com>',
        to,
        subject,
        html,
        attachments: attachments?.map((a) => ({
          filename: a.filename,
          content: Buffer.isBuffer(a.content)
            ? a.content.toString('base64')
            : Buffer.from(a.content).toString('base64'),
        })),
      });
      console.log(`[Email] Sent to ${to} via Resend`);
    } else {
      console.warn(`[Email] No valid provider configured or key missing for ${provider}`);
    }
  } catch (error) {
    console.error(`[Email] Failed to send email via ${provider}:`, error);
    throw error;
  }
}
