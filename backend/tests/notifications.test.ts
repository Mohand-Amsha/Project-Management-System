import express from "express";
import type { Server } from "http";
import { createServer } from "http";
import { io as connect, type Socket } from "socket.io-client";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Notification, User } from "../src/models/index.js";
import { initSocket } from "../src/sockets/index.js";
import { notifyAddedToProject, notifyCommentAdded, notifyTaskAssigned, notifyTaskCompleted } from "../src/services/notification.service.js";import { oid, tokenFor } from "./helpers.js";

const org = oid();
const ann = oid(); // assignee
const bob = oid(); // reporter
const cat = oid(); // outsider

const auth = (id: ReturnType<typeof oid>) => ({ userId: id.toString(), organizationId: org.toString(), role: "member" as const });
const task: any = { _id: oid(), key: "WEB-1", title: "Fix login", project: oid(), assignee: ann, reporter: bob };

let server: Server;
let base = "";
let saved: any[] = [];
let failSave = false;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Connects as a user and records every live notification they receive. */
const listen = async (id: ReturnType<typeof oid>) => {
  const socket: Socket = connect(base, { auth: { token: tokenFor(id, org) }, reconnection: false });
  const received: any[] = [];
  socket.on("notification:new", (n) => received.push(n));
  await new Promise((resolve) => socket.on("connect", () => resolve(null)));
  return { socket, received };
};

const connectError = (auth?: Record<string, string>) =>
  new Promise<string>((resolve) => {
    const s = connect(base, { auth, reconnection: false });
    s.on("connect_error", (e) => { s.close(); resolve(e.message); });
    s.on("connect", () => { s.close(); resolve("connected"); });
  });

beforeAll(async () => {
  server = createServer(express());
  initSocket(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

  // Fake database
  vi.spyOn(User, "findById").mockImplementation((() => ({ select: async () => ({ name: "Sara" }) })) as any);
  vi.spyOn(Notification, "create").mockImplementation((async (doc: any) => {
    if (failSave) throw new Error("database is down");
    const n = { ...doc, _id: oid(), populate: async function () { return this; } };
    saved.push(n);
    return n;
  }) as any);
});

beforeEach(() => {
  saved = [];
  failSave = false;
});

afterAll(() => {
  server.close();
});

describe("socket connection", () => {
  it("rejects a bad token", async () => {
    expect(await connectError({ token: "nope" })).toBe("unauthorized");
  });

  it("rejects a connection with no token", async () => {
    expect(await connectError()).toBe("unauthorized");
  });
});

describe("notifications", () => {
  let A: Awaited<ReturnType<typeof listen>>;
  let B: Awaited<ReturnType<typeof listen>>;
  let C: Awaited<ReturnType<typeof listen>>;

  beforeAll(async () => {
    [A, B, C] = await Promise.all([listen(ann), listen(bob), listen(cat)]);
    await wait(100);
  });

  afterAll(() => [A, B, C].forEach((x) => x.socket.close()));

  beforeEach(() => [A, B, C].forEach((x) => (x.received.length = 0)));

  it("assigning a task notifies the assignee live, and nobody else", async () => {
    await notifyTaskAssigned(task, ann.toString(), auth(bob));
    await wait(100);
    expect(A.received).toHaveLength(1);
    expect(A.received[0].message).toBe("Sara assigned you WEB-1: Fix login");
    expect(B.received).toHaveLength(0);
    expect(C.received).toHaveLength(0);
  });

  it("assigning a task to yourself creates no notification", async () => {
    await notifyTaskAssigned(task, ann.toString(), auth(ann));
    expect(saved).toHaveLength(0);
  });

  it("a comment from an outsider notifies the assignee and the reporter", async () => {
    await notifyCommentAdded(task, auth(cat));
    await wait(100);
    expect(A.received).toHaveLength(1);
    expect(B.received).toHaveLength(1);
    expect(C.received).toHaveLength(0);
  });

  it("a comment from the assignee notifies only the reporter", async () => {
    await notifyCommentAdded(task, auth(ann));
    await wait(100);
    expect(A.received).toHaveLength(0);
    expect(B.received).toHaveLength(1);
  });

  it("nobody is notified when the author is the only person involved", async () => {
    await notifyCommentAdded({ ...task, assignee: ann, reporter: ann }, auth(ann));
    expect(saved).toHaveLength(0);
  });

    it("completing a task notifies the assignee and the reporter, not the person who did it", async () => {
    await notifyTaskCompleted(task, auth(cat));
    await wait(100);
    expect(A.received).toHaveLength(1);
    expect(B.received).toHaveLength(1);
    expect(A.received[0].message).toBe("Sara completed WEB-1: Fix login");
    expect(C.received).toHaveLength(0);
    expect(saved.every((n) => n.type === "task_completed")).toBe(true);
  });

  it("completing your own task notifies only the other person", async () => {
    await notifyTaskCompleted(task, auth(ann));
    await wait(100);
    expect(A.received).toHaveLength(0);
    expect(B.received).toHaveLength(1);
  });

  it("adding people to a project notifies each of them, with no task attached", async () => {
    const project = { _id: oid(), name: "Website" };
    await notifyAddedToProject(project, [ann.toString(), bob.toString()], auth(cat));
    await wait(100);
    expect(A.received[0].message).toBe('Sara added you to the project "Website"');
    expect(B.received).toHaveLength(1);
    expect(saved[0].type).toBe("project_member_added");
    expect(saved[0].task).toBeUndefined();
    expect(saved[0].project).toBe(project._id);
  });

  it("adding yourself to a project creates no notification", async () => {
    await notifyAddedToProject({ _id: oid(), name: "Website" }, [cat.toString()], auth(cat));
    expect(saved).toHaveLength(0);
  });

  it("a database failure never breaks the action that caused the notification", async () => {
    failSave = true;
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(notifyTaskAssigned(task, bob.toString(), auth(cat))).resolves.toBeUndefined();
    spy.mockRestore();
  });
});