import fs from "fs";
import os from "os";
import path from "path";
import type { Server } from "http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { oid, startApp, tokenFor } from "./helpers.js";

// Uploaded files go to a temporary folder. This must be set before the upload middleware is loaded.
const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "pm-uploads-"));
process.env.UPLOAD_DIR = uploadDir;

const org = oid();
const ann = oid(); // uploads files
const bob = oid(); // another member
const admin = oid();
const project = oid();
const task = oid();

let server: Server;
let base = "";
let db: any[] = [];
let projectMembers = [ann, bob];

const form = (name: string, body: string | Buffer, field = "file") => {
  const f = new FormData();
  f.append(field, new Blob([new Uint8Array(Buffer.from(body))]), name);
  return f;
};
const call = (method: string, p: string, token?: string, body?: FormData) =>
  fetch(base + p, { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body });
const upload = (token: string, name = "notes.txt", content = "hello world") =>
  call("POST", `/api/tasks/${task}/attachments`, token, form(name, content));

beforeAll(async () => {
  const { Attachment, Project, Task } = await import("../src/models/index.js");
  const { attachmentRoutes, taskAttachmentRoutes } = await import("../src/routes/attachment.routes.js");

  // Fake database: a task, a project and an in-memory list of attachments
  vi.spyOn(Task, "findOne").mockImplementation((async () => ({ _id: task, project })) as any);
  vi.spyOn(Project, "findOne").mockImplementation((async () => ({ members: projectMembers })) as any);
  vi.spyOn(Attachment, "create").mockImplementation((async (d: any) => {
    const a = {
      ...d,
      _id: oid(),
      populate: async function () { return this; },
      deleteOne: async function () { db = db.filter((x) => x !== this); },
    };
    db.push(a);
    return a;
  }) as any);
  vi.spyOn(Attachment, "findOne").mockImplementation((async (q: any) => db.find((a) => a._id.toString() === q._id) ?? null) as any);

  ({ server, base } = await startApp({
    "/api/tasks/:taskId/attachments": taskAttachmentRoutes,
    "/api/attachments": attachmentRoutes,
  }));
});

beforeEach(() => {
  db = [];
  projectMembers = [ann, bob];
});

afterAll(() => {
  server.close();
  fs.rmSync(uploadDir, { recursive: true, force: true });
});

describe("uploading", () => {
  it("stores the file under a random name and keeps the original name", async () => {
    const res = await upload(tokenFor(ann, org));
    expect(res.status).toBe(201);
    const { data } = await res.json();
    expect(data.originalName).toBe("notes.txt");
    expect(data.storedName).not.toBe("notes.txt");
    expect(data.storedName.endsWith(".txt")).toBe(true);
    expect(data.size).toBe(11);
    expect(fs.existsSync(path.join(uploadDir, data.storedName))).toBe(true);
  });

  it("needs a login", async () => {
    const res = await call("POST", `/api/tasks/${task}/attachments`, undefined, form("a.txt", "x"));
    expect(res.status).toBe(401);
  });

  it("refuses a file type that is not allowed", async () => {
    const res = await upload(tokenFor(ann, org), "virus.exe", "x");
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/not allowed/i);
  });

  it("refuses a file over 10 MB", async () => {
    const res = await upload(tokenFor(ann, org), "big.zip", "x".repeat(10 * 1024 * 1024 + 10));
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/too large/i);
  });

  it("answers 400 when the form field is not called 'file'", async () => {
    const res = await call("POST", `/api/tasks/${task}/attachments`, tokenFor(ann, org), form("a.txt", "x", "wrong"));
    expect(res.status).toBe(400);
  });

  it("removes the file again when the user has no access to the project", async () => {
    projectMembers = [bob]; // Ann is not a member
    const before = fs.readdirSync(uploadDir).length;
    const res = await upload(tokenFor(ann, org));
    expect(res.status).toBe(403);
    expect(fs.readdirSync(uploadDir).length).toBe(before);
  });
});

describe("downloading and deleting", () => {
  it("another project member can download the file with its original name", async () => {
    const { data } = await (await upload(tokenFor(ann, org))).json();
    const res = await call("GET", `/api/attachments/${data._id}/download`, tokenFor(bob, org));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("hello world");
    expect(res.headers.get("content-disposition")).toContain('attachment; filename="notes.txt"');
  });

  it("only the uploader or an admin can delete", async () => {
    const { data } = await (await upload(tokenFor(ann, org))).json();
    const file = path.join(uploadDir, data.storedName);

    expect((await call("DELETE", `/api/attachments/${data._id}`, tokenFor(bob, org))).status).toBe(403);
    expect(fs.existsSync(file)).toBe(true);

    expect((await call("DELETE", `/api/attachments/${data._id}`, tokenFor(ann, org))).status).toBe(200);
    expect(fs.existsSync(file)).toBe(false);
  });

  it("an admin can delete someone else's file", async () => {
    const { data } = await (await upload(tokenFor(ann, org))).json();
    const res = await call("DELETE", `/api/attachments/${data._id}`, tokenFor(admin, org, "admin"));
    expect(res.status).toBe(200);
  });
});