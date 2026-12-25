import jwt from "jsonwebtoken";
import type { Server } from "http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { User } from "../src/models/index.js";
import authRoutes from "../src/routes/auth.routes.js";
import { oid, startApp } from "./helpers.js";

const userId = oid();
const orgId = oid();
const payload = { userId: userId.toString(), organizationId: orgId.toString(), role: "member" };

const refreshToken = (secret = process.env.JWT_REFRESH_SECRET!, expiresIn: jwt.SignOptions["expiresIn"] = "7d") =>
  jwt.sign(payload, secret, { expiresIn });

let server: Server;
let base = "";
let dbUser: any;

const refresh = (token?: string) =>
  fetch(`${base}/api/auth/refresh`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(token === undefined ? {} : { refreshToken: token }),
  });

beforeAll(async () => {
  vi.spyOn(User, "findById").mockImplementation((async () => dbUser) as any);
  ({ server, base } = await startApp({ "/api/auth": authRoutes }));
});

beforeEach(() => {
  // The user as stored in the database right now (the role may have changed since sign-in)
  dbUser = { _id: userId, organization: orgId, role: "pm", isActive: true };
});

afterAll(() => {
  server.close();
});

describe("POST /api/auth/refresh", () => {
  it("answers 400 when no token is sent", async () => {
    expect((await refresh()).status).toBe(400);
  });

  it("gives a new pair of tokens for a valid refresh token", async () => {
    const res = await refresh(refreshToken());
    expect(res.status).toBe(200);
    const { data } = await res.json();

    const access = jwt.verify(data.accessToken, process.env.JWT_SECRET!) as any;
    const refreshed = jwt.verify(data.refreshToken, process.env.JWT_REFRESH_SECRET!) as any;
    expect(access.userId).toBe(userId.toString());
    expect(refreshed.userId).toBe(userId.toString());
  });

  it("uses the role stored now, not the one from the old token", async () => {
    const { data } = await (await refresh(refreshToken())).json();
    const access = jwt.verify(data.accessToken, process.env.JWT_SECRET!) as any;
    expect(access.role).toBe("pm");
  });

  it("rejects garbage", async () => {
    expect((await refresh("not-a-token")).status).toBe(401);
  });

  it("rejects an access token used as a refresh token", async () => {
    expect((await refresh(refreshToken(process.env.JWT_SECRET!))).status).toBe(401);
  });

  it("rejects an expired refresh token", async () => {
    expect((await refresh(refreshToken(undefined, -10))).status).toBe(401);
  });

  it("rejects a deactivated account", async () => {
    dbUser.isActive = false;
    expect((await refresh(refreshToken())).status).toBe(401);
  });

  it("rejects a user that no longer exists", async () => {
    dbUser = null;
    expect((await refresh(refreshToken())).status).toBe(401);
  });
});