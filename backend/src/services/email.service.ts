import nodemailer, { Transporter } from "nodemailer";

export interface InviteEmail {
  to: string;
  inviteUrl: string;
  organizationName: string;
  invitedByName: string;
  /** How long the link works, shown in the email */
  expiresInDays: number;
}

/**
 * Email is optional. It is switched on by setting SMTP_HOST (see .env.example).
 * Without it, the invite link is only printed in the log and shown on the Team page.
 */
export const isEmailConfigured = (): boolean => !!process.env.SMTP_HOST;

let cached: { key: string; transporter: Transporter } | null = null;

const getTransporter = (): Transporter => {
  const host = process.env.SMTP_HOST!;
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === "true"; // true for port 465, false for 587 (STARTTLS)
  const user = process.env.SMTP_USER;
  const key = `${host}:${port}:${secure}:${user ?? ""}`;

  if (!cached || cached.key !== key) {
    cached = {
      key,
      transporter: nodemailer.createTransport({
        host,
        port,
        secure,
        auth: user ? { user, pass: process.env.SMTP_PASS } : undefined,
        // Never keep a request waiting for a slow mail server
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
      }),
    };
  }
  return cached.transporter;
};

/** Names typed by users end up inside HTML, so special characters must be escaped. */
const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** The same frame for every email: brand, a heading line, a button, the plain link and a footer note. */
const layout = (parts: { heading: string; intro: string; buttonLabel: string; url: string; footer: string }) => {
  const url = escapeHtml(parts.url);
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 16px;font-size:20px;font-weight:bold;">ProjectFlow</p>
                <p style="margin:0 0 8px;font-size:16px;">${parts.heading}</p>
                <p style="margin:0 0 24px;font-size:14px;color:#52525b;">${parts.intro}</p>
                <p style="margin:0 0 24px;">
                  <a href="${url}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;font-weight:bold;">${parts.buttonLabel}</a>
                </p>
                <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Or paste this link into your browser:</p>
                <p style="margin:0 0 24px;font-size:12px;word-break:break-all;"><a href="${url}" style="color:#4f46e5;">${url}</a></p>
                <p style="margin:0;font-size:12px;color:#71717a;">${parts.footer}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

interface Message {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Hands a message to the mail server.
 * Returns true when it was accepted, false when email is not set up or sending failed. Never throws.
 * `unconfiguredLog` is printed instead when there is no SMTP_HOST (handy while developing).
 */
const deliver = async (message: Message, unconfiguredLog: string): Promise<boolean> => {
  if (!isEmailConfigured()) {
    console.log(unconfiguredLog);
    return false;
  }

  try {
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER || "ProjectFlow <no-reply@localhost>",
      ...message,
    });
    return true;
  } catch (err) {
    // Log the reason only: never the password or a secret link
    console.error(`Could not send email to ${message.to}:`, err instanceof Error ? err.message : err);
    return false;
  }
};

/**
 * Sends the invitation email.
 * Returns true when the mail server accepted the message, false when email is not set up or sending failed.
 * It never throws: the invitation is already saved, and the admin can always copy the link by hand.
 */
export const sendInviteEmail = async (invite: InviteEmail): Promise<boolean> => {
  const org = escapeHtml(invite.organizationName);
  const inviter = escapeHtml(invite.invitedByName);
  const footer = `The link works for ${invite.expiresInDays} days. If you were not expecting this invitation, you can ignore this email.`;

  return deliver(
    {
      to: invite.to,
      subject: `${invite.invitedByName} invited you to ${invite.organizationName} on ProjectFlow`,
      text: [
        `${invite.invitedByName} invited you to join ${invite.organizationName} on ProjectFlow.`,
        "",
        "Create your account with this link:",
        invite.inviteUrl,
        "",
        footer,
      ].join("\n"),
      html: layout({
        heading: `<strong>${inviter}</strong> invited you to join <strong>${org}</strong>.`,
        intro: "Create your account to start working with the team.",
        buttonLabel: "Accept invitation",
        url: invite.inviteUrl,
        footer,
      }),
    },
    `📧 [email not configured] ${invite.invitedByName} invited ${invite.to} to ${invite.organizationName}: ${invite.inviteUrl}`
  );
};

export interface PasswordResetEmail {
  to: string;
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}

/** Sends the "choose a new password" email. Returns true when the mail server accepted it. Never throws. */
export const sendPasswordResetEmail = async (reset: PasswordResetEmail): Promise<boolean> => {
  const footer = `The link works for ${reset.expiresInMinutes} minutes and only once. If you did not ask to reset your password, you can ignore this email: your password stays the same.`;

  return deliver(
    {
      to: reset.to,
      subject: "Reset your ProjectFlow password",
      text: [
        `Hi ${reset.name},`,
        "",
        "We got a request to reset your ProjectFlow password. Choose a new one with this link:",
        reset.resetUrl,
        "",
        footer,
      ].join("\n"),
      html: layout({
        heading: `Hi <strong>${escapeHtml(reset.name)}</strong>,`,
        intro: "We got a request to reset your ProjectFlow password. Click the button to choose a new one.",
        buttonLabel: "Choose a new password",
        url: reset.resetUrl,
        footer,
      }),
    },
    `📧 [email not configured] password reset link for ${reset.to}: ${reset.resetUrl}`
  );
};