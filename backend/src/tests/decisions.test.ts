import type { Server } from "http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { oid, startApp, tokenFor } from "./helpers.js";

const org = oid();
const ann = oid(); // author, member
const bob = oid(); // member
const carl = oid(); // not a member
const admin = oid();
const projectId = oid();

let server: Server;
let base = "";
let db: any[] = [];
let projectMembers = [ann, bob];
let lastFind: any;
let lastSort: any;

const call = (method: string, path: string, token?: string, body?: unknown) =>
  fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const create = (token: string, body: unknown) => call("POST", `/api/projects/${projectId}/decisions`, token, body);

beforeAll(async () => {
  const { Decision, Project } = await import("../src/models/index.js");
  const { decisionRoutes, projectDecisionRoutes } = await import("../src/routes/decision.routes.js");

  vi.spyOn(Project, "findOne").mockImplementation((async () => ({ members: projectMembers })) as any);
  vi.spyOn(Decision, "create").mockImplementation((async (d: any) => {
    const doc = {
      ...d,
      _id: oid(),
      populate: async function () { return this; },
      deleteOne: async function () { db = db.filter((x) => x !== this); },
    };
    db.push(doc);
    return doc;
  }) as any);
  vi.spyOn(Decision, "find").mockImplementation(((q: any) => {
    lastFind = q;
    const chain: any = {
      populate: () => chain,
      sort: (s: any) => { lastSort = s; return chain; },
      limit: async () => db,
    };
    return chain;
  }) as any);
  vi.spyOn(Decision, "findOne").mockImplementation((async (q: any) =>
    db.find((d) => d._id.toString() === q._id && d.organization.toString() === q.organization.toString()) ?? null) as any);

  ({ server, base } = await startApp({
    "/api/projects/:projectId/decisions": projectDecisionRoutes,
    "/api/decisions": decisionRoutes,
  }));
});

beforeEach(() => {
  db = [];
  projectMembers = [ann, bob];
  lastFind = undefined;
});

afterAll(() => server.close());

describe("logging a decision", () => {
  it("saves it with the caller as author", async () => {
    const res = await create(tokenFor(ann, org), { title: "  Use Postgres for billing  ", rationale: "Needs transactions." });
    expect(res.status).toBe(201);
    const { data } = await res.json();
    expect(data.title).toBe("Use Postgres for billing");
    expect(data.author).toBe(ann.toString());
    expect(data.project).toBe(projectId.toString());
    expect(data.organization).toBe(org.toString());
    expect(new Date(data.decidedAt).getTime()).toBeLessThanOrEqual(Date.now());
  });

  it("keeps a past decision date", async () => {
    const res = await create(tokenFor(ann, org), { title: "Drop IE11", rationale: "Traffic is <1%.", decidedAt: "2026-11-02T12:00:00.000Z" });
    expect((await res.json()).data.decidedAt).toBe("2026-11-02T12:00:00.000Z");
  });

  it.each([
    [{ title: "ab", rationale: "why" }, "title too short"],
    [{ title: "Good title", rationale: "   " }, "empty reason"],
    [{ title: "x".repeat(141), rationale: "why" }, "title too long"],
    [{ title: "Good title", rationale: "x".repeat(1001) }, "reason too long"],
    [{ title: "Good title", rationale: "why", decidedAt: "2999-01-01T00:00:00.000Z" }, "future date"],
    [{ title: "Good title", rationale: "why", decidedAt: "yesterday" }, "bad date"],
  ])("refuses %j (%s)", async (body) => {
    const res = await create(tokenFor(ann, org), body);
    expect(res.status).toBe(400);
    expect(db).toHaveLength(0);
  });

  it("needs a login, and membership (an admin may always)", async () => {
    const body = { title: "Valid title", rationale: "why" };
    expect((await create("", body)).status).toBe(401);
    expect((await create(tokenFor(carl, org), body)).status).toBe(403);
    expect((await create(tokenFor(admin, org, "admin"), body)).status).toBe(201);
  });
});

describe("listing decisions", () => {
  it("asks for this project and organization only, newest decision first", async () => {
    await create(tokenFor(ann, org), { title: "First decision", rationale: "why" });
    const res = await call("GET", `/api/projects/${projectId}/decisions`, tokenFor(bob, org));
    expect(res.status).toBe(200);
    expect((await res.json()).count).toBe(1);
    expect(lastFind).toEqual({ project: projectId.toString(), organization: org.toString() });
    expect(lastSort).toEqual({ decidedAt: -1, createdAt: -1 });
  });

  it("refuses non-members", async () => {
    expect((await call("GET", `/api/projects/${projectId}/decisions`, tokenFor(carl, org))).status).toBe(403);
  });
});

describe("deleting a decision", () => {
  const make = async () => (await (await create(tokenFor(ann, org), { title: "Some decision", rationale: "why" })).json()).data._id as string;

  it("lets the author delete it", async () => {
    const id = await make();
    expect((await call("DELETE", `/api/decisions/${id}`, tokenFor(ann, org))).status).toBe(200);
    expect(db).toHaveLength(0);
  });

  it("lets an admin delete it", async () => {
    const id = await make();
    expect((await call("DELETE", `/api/decisions/${id}`, tokenFor(admin, org, "admin"))).status).toBe(200);
  });

  it("does not let another member delete it", async () => {
    const id = await make();
    expect((await call("DELETE", `/api/decisions/${id}`, tokenFor(bob, org))).status).toBe(403);
    expect(db).toHaveLength(1);
  });

  it("hides decisions of another organization (404)", async () => {
    const id = await make();
    expect((await call("DELETE", `/api/decisions/${id}`, tokenFor(ann, oid()))).status).toBe(404);
  });

  it("answers 400 for a malformed id", async () => {
    expect((await call("DELETE", `/api/decisions/nope`, tokenFor(ann, org))).status).toBe(400);
  });
});