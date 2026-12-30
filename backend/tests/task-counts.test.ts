import type { Server } from "http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { oid, startApp, tokenFor } from "./helpers.js";

const org = oid();
const ann = oid();
const projectId = oid();
const t1 = oid(); // 3 comments, 1 file
const t2 = oid(); // nothing
const t3 = oid(); // 0 comments, 2 files

let server: Server;
let base = "";
let commentPipeline: any[] = [];
let attachmentPipeline: any[] = [];
let aggregateCalls = 0;

const doc = (_id: any, title: string) => ({ _id, title, toObject: () => ({ _id, title }) });

beforeAll(async () => {
  const { Project, Task } = await import("../src/models/index.js");
  const { Comment } = await import("../src/models/Comment.js");
  const { Attachment } = await import("../src/models/Attachment.js");
  const { projectTaskRoutes } = await import("../src/routes/task.routes.js");

  vi.spyOn(Project, "findOne").mockImplementation((async () => ({ members: [ann] })) as any);
  vi.spyOn(Task, "find").mockImplementation((() => {
    const chain: any = {
      populate: () => chain,
      sort: async () => [doc(t1, "One"), doc(t2, "Two"), doc(t3, "Three")],
    };
    return chain;
  }) as any);
  vi.spyOn(Comment, "aggregate").mockImplementation((async (p: any[]) => {
    aggregateCalls++;
    commentPipeline = p;
    return [{ _id: t1, n: 3 }];
  }) as any);
  vi.spyOn(Attachment, "aggregate").mockImplementation((async (p: any[]) => {
    aggregateCalls++;
    attachmentPipeline = p;
    return [
      { _id: t1, n: 1 },
      { _id: t3, n: 2 },
    ];
  }) as any);

  ({ server, base } = await startApp({ "/api/projects/:projectId/tasks": projectTaskRoutes }));
});

afterAll(() => server.close());

describe("task list counters", () => {
  it("adds commentCount and attachmentCount to every task (0 when none)", async () => {
    const res = await fetch(`${base}/api/projects/${projectId}/tasks`, {
      headers: { authorization: `Bearer ${tokenFor(ann, org)}` },
    });
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data.map((t: any) => [t.title, t.commentCount, t.attachmentCount])).toEqual([
      ["One", 3, 1],
      ["Two", 0, 0],
      ["Three", 0, 2],
    ]);
  });

  it("counts with one grouped query per collection, only for this list's tasks", async () => {
    aggregateCalls = 0;
    await fetch(`${base}/api/projects/${projectId}/tasks`, {
      headers: { authorization: `Bearer ${tokenFor(ann, org)}` },
    });
    expect(aggregateCalls).toBe(2);
    for (const pipeline of [commentPipeline, attachmentPipeline]) {
      expect(pipeline[0].$match.task.$in.map(String)).toEqual([t1, t2, t3].map(String));
      expect(pipeline[1].$group).toEqual({ _id: "$task", n: { $sum: 1 } });
    }
  });
});