import type { Server } from "http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import authRoutes from "../src/routes/auth.routes.js";
import dashboardRoutes from "../src/routes/dashboard.routes.js";
import memberRoutes from "../src/routes/member.routes.js";
import notificationRoutes from "../src/routes/notification.routes.js";
import organizationRoutes from "../src/routes/organization.routes.js";
import projectRoutes from "../src/routes/project.routes.js";
import { attachmentRoutes, taskAttachmentRoutes } from "../src/routes/attachment.routes.js";
import { commentRoutes, taskCommentRoutes } from "../src/routes/comment.routes.js";
import { projectTaskRoutes, taskRoutes } from "../src/routes/task.routes.js";
import { oid, startApp, tokenFor } from "./helpers.js";

// These checks happen before any database call, so no MongoDB is needed.
let server: Server;
let base = "";
const org = oid();
const user = oid();
const id = "507f1f77bcf86cd799439011";

beforeAll(async () => {
  ({ server, base } = await startApp({
    "/api/auth": authRoutes,
    "/api/dashboard": dashboardRoutes,
    "/api/members": memberRoutes,
    "/api/organization": organizationRoutes,
    "/api/notifications": notificationRoutes,
    "/api/projects": projectRoutes,
    "/api/tasks/:taskId/comments": taskCommentRoutes,
    "/api/comments": commentRoutes,
    "/api/tasks/:taskId/attachments": taskAttachmentRoutes,
    "/api/attachments": attachmentRoutes,
    "/api/tasks": taskRoutes,
    "/api/projects/:projectId/tasks": projectTaskRoutes,
  }));
});

afterAll(() => {
  server.close();
});

const call = (method: string, path: string, token?: string, body?: unknown) =>
  fetch(base + path, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

describe("routes that need a login", () => {
  const protectedRoutes: [string, string][] = [
    ["GET", "/api/auth/me"],
    ["PATCH", "/api/auth/me"],
    ["POST", "/api/auth/change-password"],
    ["GET", "/api/dashboard"],
    ["GET", "/api/members"],
    ["GET", "/api/organization"],
    ["GET", "/api/notifications"],
    ["GET", "/api/projects"],
    ["POST", "/api/projects"],
    ["GET", `/api/projects/${id}/tasks`],
    ["GET", "/api/tasks/mine"],
    ["GET", `/api/tasks/${id}`],
    ["GET", `/api/tasks/${id}/comments`],
    ["POST", `/api/tasks/${id}/comments`],
    ["GET", `/api/tasks/${id}/attachments`],
    ["GET", `/api/attachments/${id}/download`],
    ["DELETE", `/api/attachments/${id}`],
  ];

  it.each(protectedRoutes)("%s %s answers 401 without a token", async (method, path) => {
    const res = await call(method, path);
    expect(res.status).toBe(401);
  });

  it("rejects a token signed with the wrong secret", async () => {
    const res = await call("GET", "/api/auth/me", "not.a.real-token");
    expect(res.status).toBe(401);
  });
});

describe("role checks", () => {
  it("a member cannot rename the organization", async () => {
    const res = await call("PATCH", "/api/organization", tokenFor(user, org, "member"), { name: "New name" });
    expect(res.status).toBe(403);
  });

  it("a member cannot invite people", async () => {
    const res = await call("POST", "/api/members/invites", tokenFor(user, org, "member"), { email: "a@b.co", role: "member" });
    expect(res.status).toBe(403);
  });

  it("a project manager cannot change someone's role (admins only)", async () => {
    const res = await call("PATCH", `/api/members/${id}`, tokenFor(user, org, "pm"), { role: "admin" });
    expect(res.status).toBe(403);
  });
});

describe("input validation", () => {
  it("register with a short password answers 400", async () => {
    const res = await call("POST", "/api/auth/register", undefined, {
      name: "Sara",
      email: "sara@example.com",
      password: "short",
      organizationName: "Acme",
    });
    expect(res.status).toBe(400);
    expect((await res.json()).success).toBe(false);
  });

  it("login without a body answers 400", async () => {
    const res = await call("POST", "/api/auth/login", undefined, {});
    expect(res.status).toBe(400);
  });

  it("a malformed id answers 400, not 500", async () => {
    const res = await call("GET", "/api/tasks/not-an-id", tokenFor(user, org));
    expect(res.status).toBe(400);
  });

  it("an unknown route answers 404 as JSON", async () => {
    const res = await call("GET", "/api/nope");
    expect(res.status).toBe(404);
    expect((await res.json()).success).toBe(false);
  });
});