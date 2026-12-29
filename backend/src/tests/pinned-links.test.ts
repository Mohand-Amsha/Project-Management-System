import type { Server } from "http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { oid, startApp, tokenFor } from "./helpers.js";

const org = oid();
const ann = oid(); // project member
const bob = oid(); // not a member
const admin = oid(); // org admin, not a member
const projectId = oid();

let server: Server;
let base = "";
let project: any;

const call = (method: string, path: string, token?: string, body?: unknown) =>
  fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const add = (token: string, body: unknown) => call("POST", `/api/projects/${projectId}/links`, token, body);

const freshProject = (links: any[] = []) => {
  const p: any = {
    _id: projectId,
    members: [ann],
    links,
    save: vi.fn(async () => p),
    populate: async () => p,
  };
  return p;
};

beforeAll(async () => {
  const { Project } = await import("../src/models/index.js");
  const projectRoutes = (await import("../src/routes/project.routes.js")).default;
  vi.spyOn(Project, "findOne").mockImplementation((async () => project) as any);
  ({ server, base } = await startApp({ "/api/projects": projectRoutes }));
});

beforeEach(() => {
  project = freshProject();
});

afterAll(() => server.close());

describe("adding a link", () => {
  it("pins the link and uses the website name when no label is given", async () => {
    const res = await add(tokenFor(ann, org), { url: "https://www.figma.com/file/abc" });
    expect(res.status).toBe(201);
    const { data } = await res.json();
    expect(data.links).toEqual([{ label: "figma.com", url: "https://www.figma.com/file/abc" }]);
    expect(project.save).toHaveBeenCalledTimes(1);
  });

  it("uses the label when there is one", async () => {
    const res = await add(tokenFor(ann, org), { url: "https://github.com/acme/web", label: "  Repo  " });
    expect((await res.json()).data.links[0].label).toBe("Repo");
  });

  it.each(["javascript:alert(1)", "ftp://files.example.com/a", "data:text/html,hi", "figma.com/file/abc", "not a link", ""])(
    "refuses %j",
    async (url) => {
      const res = await add(tokenFor(ann, org), { url });
      expect(res.status).toBe(400);
      expect(project.save).not.toHaveBeenCalled();
    }
  );

  it("refuses a label over 40 characters", async () => {
    const res = await add(tokenFor(ann, org), { url: "https://a.com", label: "x".repeat(41) });
    expect(res.status).toBe(400);
  });

  it("answers 409 when the same link is already pinned", async () => {
    project = freshProject([{ _id: oid(), label: "Repo", url: "https://github.com/acme/web" }]);
    const res = await add(tokenFor(ann, org), { url: "https://github.com/acme/web" });
    expect(res.status).toBe(409);
  });

  it("allows at most 12 links", async () => {
    project = freshProject(Array.from({ length: 12 }, (_, i) => ({ _id: oid(), label: `L${i}`, url: `https://a.com/${i}` })));
    const res = await add(tokenFor(ann, org), { url: "https://a.com/new" });
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/at most 12/);
  });

  it("needs a login", async () => {
    expect((await add("", { url: "https://a.com" })).status).toBe(401);
  });

  it("refuses someone who is not on the project, but lets an admin in", async () => {
    expect((await add(tokenFor(bob, org), { url: "https://a.com" })).status).toBe(403);
    expect((await add(tokenFor(admin, org, "admin"), { url: "https://a.com" })).status).toBe(201);
  });
});

describe("removing a link", () => {
  const linkId = oid();

  it("removes it", async () => {
    project = freshProject([
      { _id: linkId, label: "Repo", url: "https://github.com/a/b" },
      { _id: oid(), label: "Figma", url: "https://figma.com/x" },
    ]);
    const res = await call("DELETE", `/api/projects/${projectId}/links/${linkId}`, tokenFor(ann, org));
    expect(res.status).toBe(200);
    expect((await res.json()).data.links.map((l: any) => l.label)).toEqual(["Figma"]);
  });

  it("answers 404 for a link that is not there", async () => {
    const res = await call("DELETE", `/api/projects/${projectId}/links/${oid()}`, tokenFor(ann, org));
    expect(res.status).toBe(404);
  });

  it("answers 400 for a malformed id and 403 for a non-member", async () => {
    expect((await call("DELETE", `/api/projects/${projectId}/links/nope`, tokenFor(ann, org))).status).toBe(400);
    project = freshProject([{ _id: linkId, label: "Repo", url: "https://a.com" }]);
    expect((await call("DELETE", `/api/projects/${projectId}/links/${linkId}`, tokenFor(bob, org))).status).toBe(403);
  });
});