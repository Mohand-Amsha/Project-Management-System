import crypto from "crypto";
import jwt from "jsonwebtoken";
import type { AddressInfo } from "net";
import type { Server } from "http";
import { simpleParser, type ParsedMail } from "mailparser";
import { SMTPServer } from "smtp-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PasswordReset, User } from "../src/models/index.js";
import authRoutes from "../src/routes/auth.routes.js";
import { oid, startApp } from "./helpers.js";

const userId = oid();
const orgId = oid();
const sha256 = (v: string) => crypto.createHash("sha256").update(v).digest("hex");

// ---------- A tiny mail server that keeps every message ----------
const inbox: ParsedMail[] = [];
let smtp: SMTPServer;

// ---------- Fake database ----------
let user: any;
let resets: any[] = [];
const query = (value: unknown) => ({
  select: async () => value,
  then: (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(value).then(resolve, reject),
});

let server: Server;
let base = "";

const post = (path: string, body: unknown) =>
  fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

const waitForMail = async (count = 1) => {
  for (let i = 0; i < 40 && inbox.length < count; i++) await new Promise((r) => setTimeout(r, 50));
  return inbox.length;
};
const tokenFromMail = () => /reset-password\?token=([0-9a-f]{64})/.exec(inbox[0].text ?? "")![1];

beforeAll(async () => {
  smtp = new SMTPServer({
    authOptional: true,
    disabledCommands: ["STARTTLS"],
    onData(stream, _s, cb) {
      simpleParser(stream).then((mail) => {
        inbox.push(mail);
        cb();
      });
    },
  });
  await new Promise<void>((r) => smtp.listen(0, "127.0.0.1", r));
  process.env.SMTP_HOST = "127.0.0.1";
  process.env.SMTP_PORT = String((smtp.server.address() as AddressInfo).port);
  process.env.SMTP_SECURE = "false";
  process.env.CLIENT_URL = "http://localhost:3000";

  vi.spyOn(User, "findOne").mockImplementation(((q: any) => query(user && q.email === user.email ? user : null)) as any);
  vi.spyOn(User, "findById").mockImplementation((() => query(user)) as any);

  vi.spyOn(PasswordReset, "create").mockImplementation((async (d: any) => {
    const doc = { ...d, _id: oid(), createdAt: new Date() };
    resets.push(doc);
    return doc;
  }) as any);
  vi.spyOn(PasswordReset, "findOne").mockImplementation(((q: any) =>
    query(resets.find((r) => r.user === q.user && r.createdAt > q.createdAt.$gt) ?? null)) as any);
  vi.spyOn(PasswordReset, "findOneAndUpdate").mockImplementation((async (q: any, update: any) => {
    // Obey the filter the code really sent: if it stops asking for "not used yet", used links match again
    const unusedOnly = q.usedAt?.$exists === false;
    const hit = resets.find(
      (r) => r.tokenHash === q.tokenHash && (!unusedOnly || !r.usedAt) && (!q.expiresAt || r.expiresAt > q.expiresAt.$gt)
    );
    if (hit) Object.assign(hit, update);
    return hit ?? null;
  }) as any);
  vi.spyOn(PasswordReset, "updateMany").mockImplementation((async (q: any, update: any) => {
    resets.filter((r) => r.user === q.user && !r.usedAt).forEach((r) => Object.assign(r, update));
  }) as any);

  ({ server, base } = await startApp({ "/api/auth": authRoutes }));
});

beforeEach(() => {
  inbox.length = 0;
  resets = [];
  user = {
    _id: userId,
    email: "sara@example.com",
    name: "Sara",
    organization: orgId,
    role: "member",
    isActive: true,
    password: "old-hash",
    save: vi.fn(async () => undefined),
  };
});

afterAll(() => {
  server.close();
  smtp.close();
  delete process.env.SMTP_HOST;
});

describe("POST /api/auth/forgot-password", () => {
  it("answers 400 for something that is not an email", async () => {
    expect((await post("/api/auth/forgot-password", { email: "nope" })).status).toBe(400);
  });

  it("gives the same answer for an unknown email and sends nothing", async () => {
    const known = await post("/api/auth/forgot-password", { email: "sara@example.com" });
    const unknown = await post("/api/auth/forgot-password", { email: "nobody@example.com" });
    expect(unknown.status).toBe(200);
    expect(await unknown.json()).toEqual(await known.json());

    await waitForMail();
    expect(inbox).toHaveLength(1); // only for the real account
    expect(resets).toHaveLength(1);
  });

  it("sends nothing for a deactivated account", async () => {
    user.isActive = false;
    expect((await post("/api/auth/forgot-password", { email: "sara@example.com" })).status).toBe(200);
    await new Promise((r) => setTimeout(r, 300));
    expect(inbox).toHaveLength(0);
    expect(resets).toHaveLength(0);
  });

  it("emails a link, and stores only the hash of the token", async () => {
    await post("/api/auth/forgot-password", { email: "sara@example.com" });
    await waitForMail();

    expect(inbox[0].subject).toBe("Reset your ProjectFlow password");
    expect(inbox[0].html).toContain("Choose a new password");
    const token = tokenFromMail();
    expect(resets).toHaveLength(1);
    expect(resets[0].tokenHash).toBe(sha256(token));
    expect(JSON.stringify(resets[0])).not.toContain(token);
    // valid for about one hour
    const minutes = (resets[0].expiresAt.getTime() - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(55);
    expect(minutes).toBeLessThanOrEqual(60);
  });

  it("does not send a second email within a minute", async () => {
    await post("/api/auth/forgot-password", { email: "sara@example.com" });
    await post("/api/auth/forgot-password", { email: "sara@example.com" });
    await waitForMail();
    await new Promise((r) => setTimeout(r, 300));
    expect(inbox).toHaveLength(1);
    expect(resets).toHaveLength(1);
  });
});

describe("POST /api/auth/reset-password", () => {
  const goodPassword = "a-brand-new-password";

  const requestToken = async () => {
    await post("/api/auth/forgot-password", { email: "sara@example.com" });
    await waitForMail();
    return tokenFromMail();
  };

  it("sets the new password with a valid link", async () => {
    const token = await requestToken();
    const res = await post("/api/auth/reset-password", { token, password: goodPassword });
    expect(res.status).toBe(200);
    expect(user.password).toBe(goodPassword); // the model hook hashes it when saving
    expect(user.save).toHaveBeenCalledTimes(1);
    expect(user.passwordChangedAt).toBeInstanceOf(Date);
  });

  it("works only once", async () => {
    const token = await requestToken();
    expect((await post("/api/auth/reset-password", { token, password: goodPassword })).status).toBe(200);
    expect((await post("/api/auth/reset-password", { token, password: "another-password-1" })).status).toBe(400);
  });

  it("rejects an expired link", async () => {
    const token = await requestToken();
    resets[0].expiresAt = new Date(Date.now() - 1000);
    const res = await post("/api/auth/reset-password", { token, password: goodPassword });
    expect(res.status).toBe(400);
    expect(user.save).not.toHaveBeenCalled();
  });

  it("rejects a link that was never issued", async () => {
    const res = await post("/api/auth/reset-password", { token: "a".repeat(64), password: goodPassword });
    expect(res.status).toBe(400);
    expect(user.save).not.toHaveBeenCalled();
  });

  it("rejects a malformed token and a short password before touching the database", async () => {
    const token = await requestToken();
    expect((await post("/api/auth/reset-password", { token: "short", password: goodPassword })).status).toBe(400);
    expect((await post("/api/auth/reset-password", { token, password: "short" })).status).toBe(400);
    expect(user.save).not.toHaveBeenCalled();
  });

  it("refuses to reset a deactivated account", async () => {
    const token = await requestToken();
    user.isActive = false;
    expect((await post("/api/auth/reset-password", { token, password: goodPassword })).status).toBe(400);
  });

  it("ends old sessions: a refresh token from before the reset stops working", async () => {
    const payload = { userId: userId.toString(), organizationId: orgId.toString(), role: "member" };
    const sign = (iat: number) => jwt.sign({ ...payload, iat }, process.env.JWT_REFRESH_SECRET!, { expiresIn: "7d" });
    const now = Math.floor(Date.now() / 1000);

    const oldSession = sign(now - 120);
    expect((await post("/api/auth/refresh", { refreshToken: oldSession })).status).toBe(200); // fine before the reset

    const token = await requestToken();
    await post("/api/auth/reset-password", { token, password: goodPassword });

    expect((await post("/api/auth/refresh", { refreshToken: oldSession })).status).toBe(401);
    expect((await post("/api/auth/refresh", { refreshToken: sign(now + 5) })).status).toBe(200); // a new sign-in still works
  });
});