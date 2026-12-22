import type { AddressInfo } from "net";
import { simpleParser, type ParsedMail } from "mailparser";
import { SMTPServer } from "smtp-server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Invite, Organization, User } from "../src/models/index.js";
import { sendInviteEmail, type InviteEmail } from "../src/services/email.service.js";
import { createInvite } from "../src/services/member.service.js";
import { oid } from "./helpers.js";

const invite: InviteEmail = {
  to: "newbie@example.com",
  inviteUrl: "http://localhost:3000/accept-invite?token=abc123",
  organizationName: "Acme",
  invitedByName: "Sara",
  expiresInDays: 7,
};

// A tiny mail server that keeps every message it receives
const inbox: ParsedMail[] = [];
let smtp: SMTPServer;
let smtpPort = 0;

beforeAll(async () => {
  smtp = new SMTPServer({
    authOptional: true,
    disabledCommands: ["STARTTLS"],
    onData(stream, _session, callback) {
      simpleParser(stream).then((mail) => {
        inbox.push(mail);
        callback();
      });
    },
  });
  await new Promise<void>((resolve) => smtp.listen(0, "127.0.0.1", resolve));
  smtpPort = (smtp.server.address() as AddressInfo).port;
});

afterAll(() => {
  smtp.close();
});

const useMailServer = (port: number) => {
  process.env.SMTP_HOST = "127.0.0.1";
  process.env.SMTP_PORT = String(port);
  process.env.SMTP_SECURE = "false";
  process.env.MAIL_FROM = "ProjectFlow <no-reply@test.dev>";
};

beforeEach(() => {
  inbox.length = 0;
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
  delete process.env.MAIL_FROM;
});

describe("sendInviteEmail", () => {
  it("without SMTP_HOST it only logs the link and reports false", async () => {
    expect(await sendInviteEmail(invite)).toBe(false);
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining(invite.inviteUrl));
  });

  it("delivers a real email with the link in both the text and html parts", async () => {
    useMailServer(smtpPort);
    expect(await sendInviteEmail(invite)).toBe(true);

    expect(inbox).toHaveLength(1);
    const mail = inbox[0];
    expect(mail.subject).toBe("Sara invited you to Acme on ProjectFlow");
    expect(mail.from?.text).toContain("no-reply@test.dev");
    expect(mail.to).toMatchObject({ text: "newbie@example.com" });
    expect(mail.text).toContain(invite.inviteUrl);
    expect(mail.text).toContain("7 days");
    expect(mail.html).toContain(`href="${invite.inviteUrl}"`);
  });

  it("escapes HTML in names so nobody can inject markup into the email", async () => {
    useMailServer(smtpPort);
    await sendInviteEmail({ ...invite, organizationName: '<script>alert("x")</script>', invitedByName: "<b>Eve</b>" });

    const html = String(inbox[0].html);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>Eve</b>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("returns false instead of throwing when the mail server is unreachable", async () => {
    useMailServer(1); // nothing listens on port 1
    await expect(sendInviteEmail(invite)).resolves.toBe(false);
    expect(console.error).toHaveBeenCalled();
  });
});

describe("createInvite", () => {
  const org = oid();
  const adminId = oid();
  const auth = { userId: adminId.toString(), organizationId: org.toString(), role: "admin" as const };

  beforeEach(() => {
    // Fake database
    vi.spyOn(User, "findOne").mockImplementation((() => ({ select: async () => null })) as any);
    vi.spyOn(User, "findById").mockImplementation((() => ({ select: async () => ({ name: "Sara" }) })) as any);
    vi.spyOn(Organization, "findById").mockImplementation((() => ({ select: async () => ({ name: "Acme" }) })) as any);
    vi.spyOn(Invite, "updateMany").mockImplementation((async () => ({})) as any);
    vi.spyOn(Invite, "create").mockImplementation((async (d: any) => ({ ...d, _id: oid(), status: "pending", createdAt: new Date() })) as any);
  });

  it("reports emailSent: true and sends the mail when email is set up", async () => {
    useMailServer(smtpPort);
    const result = await createInvite({ email: "New@Example.com", role: "member" }, auth);

    expect(result.emailSent).toBe(true);
    expect(result.inviteUrl).toContain("/accept-invite?token=");
    expect(inbox).toHaveLength(1);
    expect(inbox[0].text).toContain(result.inviteUrl);
    expect(inbox[0].to).toMatchObject({ text: "new@example.com" });
  });

  it("still creates the invite, with emailSent: false, when email is not set up", async () => {
    const result = await createInvite({ email: "new@example.com", role: "member" }, auth);
    expect(result.emailSent).toBe(false);
    expect(result.inviteUrl).toContain("/accept-invite?token=");
  });

  it("still creates the invite when the mail server is down", async () => {
    useMailServer(1);
    const result = await createInvite({ email: "new@example.com", role: "member" }, auth);
    expect(result.emailSent).toBe(false);
    expect(result.invite.email).toBe("new@example.com");
  });
});