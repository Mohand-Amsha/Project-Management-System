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

const buildInviteMessage = (invite: InviteEmail) => {
  const org = escapeHtml(invite.organizationName);
  const inviter = escapeHtml(invite.invitedByName);
  const url = escapeHtml(invite.inviteUrl);

  const subject = `${invite.invitedByName} invited you to ${invite.organizationName} on ProjectFlow`;

  const text = [
    `${invite.invitedByName} invited you to join ${invite.organizationName} on ProjectFlow.`,
    "",
    "Create your account with this link:",
    invite.inviteUrl,
    "",
    `The link works for ${invite.expiresInDays} days. If you were not expecting this invitation, you can ignore this email.`,
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 16px;font-size:20px;font-weight:bold;">ProjectFlow</p>
                <p style="margin:0 0 8px;font-size:16px;"><strong>${inviter}</strong> invited you to join <strong>${org}</strong>.</p>
                <p style="margin:0 0 24px;font-size:14px;color:#52525b;">Create your account to start working with the team.</p>
                <p style="margin:0 0 24px;">
                  <a href="${url}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;font-weight:bold;">Accept invitation</a>
                </p>
                <p style="margin:0 0 4px;font-size:12px;color:#71717a;">Or paste this link into your browser:</p>
                <p style="margin:0 0 24px;font-size:12px;word-break:break-all;"><a href="${url}" style="color:#4f46e5;">${url}</a></p>
                <p style="margin:0;font-size:12px;color:#71717a;">The link works for ${invite.expiresInDays} days. If you were not expecting this invitation, you can ignore this email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
};

/**
 * Sends the invitation email.
 * Returns true when the mail server accepted the message, false when email is not set up or sending failed.
 * It never throws: the invitation is already saved, and the admin can always copy the link by hand.
 */
export const sendInviteEmail = async (invite: InviteEmail): Promise<boolean> => {
  if (!isEmailConfigured()) {
    console.log(
      `📧 [email not configured] ${invite.invitedByName} invited ${invite.to} to ${invite.organizationName}: ${invite.inviteUrl}`
    );
    return false;
  }

  try {
    const { subject, text, html } = buildInviteMessage(invite);
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER || "ProjectFlow <no-reply@localhost>",
      to: invite.to,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    // Log the reason only: never the password or the invite link
    console.error(`Could not send invite email to ${invite.to}:`, err instanceof Error ? err.message : err);
    return false;
  }
};