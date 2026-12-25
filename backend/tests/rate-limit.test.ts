import express, { Router } from "express";
import type { Server } from "http";
import { createServer } from "http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { errorHandler, notFoundHandler } from "../src/middleware/errorHandler.js";
import { mountRateLimits } from "../src/middleware/rateLimiter.js";

let server: Server;
let base = "";
let loginOk = false; // the fake /login accepts the password "right"

beforeAll(async () => {
  const app = express();
  mountRateLimits(app);
  app.use(express.json());

  // Stand-ins for the real routers: the limits are attached by URL, so this is enough
  const auth = Router();
  auth.post("/login", (req, res) => {
    loginOk = req.body?.password === "right";
    res.status(loginOk ? 200 : 401).json({ success: loginOk });
  });
  for (const path of ["/register", "/forgot-password", "/reset-password", "/accept-invite"]) {
    auth.post(path, (_req, res) => res.json({ success: true }));
  }
  app.use("/api/auth", auth);
  app.get("/api/health", (_req, res) => res.json({ success: true }));
  app.get("/api/ping", (_req, res) => res.json({ success: true }));
  app.use(notFoundHandler);
  app.use(errorHandler);

  server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

const post = (path: string, body: object = {}) =>
  fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("rate limiting", () => {
  it("blocks the 11th failed login with 429 and a JSON message", async () => {
    for (let i = 0; i < 10; i++) expect((await post("/api/auth/login", { password: "wrong" })).status).toBe(401);
    const res = await post("/api/auth/login", { password: "wrong" });
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBeTruthy();
    expect(await res.json()).toEqual({ success: false, message: expect.stringContaining("failed sign-in") });
  });

  it("blocks even the right password once the limit is reached", async () => {
    expect((await post("/api/auth/login", { password: "right" })).status).toBe(429);
  });

  it("limits password reset to 5 per hour, shared by forgot and reset", async () => {
    for (let i = 0; i < 3; i++) expect((await post("/api/auth/forgot-password")).status).toBe(200);
    for (let i = 0; i < 2; i++) expect((await post("/api/auth/reset-password")).status).toBe(200);
    expect((await post("/api/auth/forgot-password")).status).toBe(429);
    expect((await post("/api/auth/reset-password")).status).toBe(429);
  });

  it("limits register and accept-invite together to 10 per hour", async () => {
    for (let i = 0; i < 6; i++) expect((await post("/api/auth/register")).status).toBe(200);
    for (let i = 0; i < 4; i++) expect((await post("/api/auth/accept-invite")).status).toBe(200);
    expect((await post("/api/auth/register")).status).toBe(429);
  });

  it("does not count or block the health check or ordinary requests", async () => {
    for (let i = 0; i < 20; i++) expect((await fetch(`${base}/api/health`)).status).toBe(200);
    expect((await fetch(`${base}/api/ping`)).status).toBe(200);
  });
});