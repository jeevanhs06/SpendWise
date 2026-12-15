import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  } else {
    // Development fallback: JSON transport logs email payload instead of failing
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();
  const info = await mailer.sendMail({
    from: env.SMTP_FROM,
    to,
    subject,
    html,
    text,
  });

  if (!env.SMTP_HOST && env.NODE_ENV !== 'test') {
    console.log(`[Email Dev Preview] To: ${to} | Subject: ${subject}`);
    if (text) console.log(text);
  }

  return info;
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const subject = 'Reset your SpendWise password';
  const text = `Hi ${name},\n\nYou requested a password reset for your SpendWise account.\nClick the link below to set a new password (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, please ignore this email.`;

  const html = `
  <!DOCTYPE html>
  <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f8fafc; padding:24px; color:#0f172a;">
      <div style="max-width:520px; margin:0 auto; background:#ffffff; border-radius:12px; padding:32px; border:1px solid #e2e8f0;">
        <h2 style="margin:0 0 12px; color:#4f46e5;">SpendWise</h2>
        <p style="margin:0 0 16px;">Hi ${name},</p>
        <p style="margin:0 0 24px; color:#475569;">We received a request to reset your password. Click the button below to choose a new password. This link expires in 1 hour.</p>
        <a href="${resetUrl}" style="display:inline-block; background:#4f46e5; color:#ffffff; text-decoration:none; padding:12px 24px; border-radius:8px; font-weight:600;">Reset Password</a>
        <p style="margin:24px 0 0; font-size:12px; color:#64748b;">If the button doesn't work, copy and paste this URL:<br/>${resetUrl}</p>
      </div>
    </body>
  </html>`;

  return sendEmail({ to, subject, html, text });
}

export async function sendBillReminderEmail({
  to,
  name,
  billName,
  amountFormatted,
  dueDateStr,
  statusLabel,
  markPaidUrl,
}) {
  const isOverdue = statusLabel === 'OVERDUE';
  const subject = isOverdue
    ? `Overdue Bill Alert: ${billName} (${amountFormatted})`
    : `Payment Reminder: ${billName} due ${dueDateStr}`;

  const text = `Hi ${name},\n\nThis is a reminder for your bill "${billName}" of ${amountFormatted} due on ${dueDateStr} (${statusLabel}).\n\nMark as Paid: ${markPaidUrl}\n\n— SpendWise`;

  const badgeColor = isOverdue ? '#e11d48' : '#4f46e5';
  const html = `
  <!DOCTYPE html>
  <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f8fafc; padding:24px; color:#0f172a; margin:0;">
      <div style="max-width:540px; margin:0 auto; background:#ffffff; border-radius:14px; padding:28px; border:1px solid #e2e8f0;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <h2 style="margin:0; color:#4f46e5; font-size:20px;">SpendWise</h2>
          <span style="background:${badgeColor}; color:#fff; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:700;">${statusLabel}</span>
        </div>
        <p style="margin:0 0 12px;">Hi ${name},</p>
        <p style="margin:0 0 20px; color:#475569;">Here is a payment reminder for your upcoming or overdue bill:</p>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:16px; margin-bottom:24px;">
          <p style="margin:0 0 6px; font-size:16px; font-weight:700; color:#0f172a;">${billName}</p>
          <p style="margin:0 0 4px; font-size:14px; color:#334155;"><strong>Amount:</strong> ${amountFormatted}</p>
          <p style="margin:0; font-size:14px; color:#334155;"><strong>Due Date:</strong> ${dueDateStr}</p>
        </div>
        <a href="${markPaidUrl}" style="display:inline-block; background:#10b981; color:#ffffff; text-decoration:none; padding:12px 22px; border-radius:8px; font-weight:600; font-size:14px;">Mark as Paid</a>
        <p style="margin:24px 0 0; font-size:12px; color:#64748b;">You can manage your reminder preferences anytime in SpendWise Settings.</p>
      </div>
    </body>
  </html>`;

  return sendEmail({ to, subject, html, text });
}
