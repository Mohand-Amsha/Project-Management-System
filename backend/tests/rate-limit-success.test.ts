import express from "express";
import { createServer } from "http";
import { expect, it } from "vitest";
import { mountRateLimits } from "../src/middleware/rateLimiter.js";

// Its own file on purpose: the limits keep their counters per process, and each test file gets a fresh one.
it("successful logins never run into the login limit", async () => {
  const app = express();
  mountRateLimits(app);
  app.use(express.json());
  app.post("/api/auth/login", (_req, res) => res.json({ success: true }));

  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/auth/login`;

  for (let i = 0; i < 25; i++) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    expect(res.status).toBe(200);
  }
  await new Promise<void>((resolve) => server.close(() => resolve()));
});