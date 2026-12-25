import { beforeEach, describe, expect, it, vi } from "vitest";
import { Notification, Project, Task, User } from "../src/models/index.js";
import { addMembers } from "../src/services/project.service.js";
import { updateTask } from "../src/services/task.service.js";
import { oid } from "./helpers.js";

const org = oid();
const ann = oid(); // assignee
const bob = oid(); // reporter
const cat = oid(); // the person acting
const projectId = oid();
const auth = { userId: cat.toString(), organizationId: org.toString(), role: "admin" as const };

let created: any[] = [];

beforeEach(() => {
  created = [];
  vi.restoreAllMocks();
  vi.spyOn(User, "findById").mockImplementation((() => ({ select: async () => ({ name: "Sara" }) })) as any);
  vi.spyOn(Notification, "create").mockImplementation((async (doc: any) => {
    created.push(doc);
    return { ...doc, _id: oid(), populate: async function () { return this; } };
  }) as any);
});

const fakeTask = (status: string) => {
  const t: any = {
    _id: oid(), key: "WEB-1", title: "Fix login", project: projectId, assignee: ann, reporter: bob,
    status, members: [], save: vi.fn(async () => t), populate: async () => t,
  };
  return t;
};

const mockTaskLookup = (task: any) => {
  vi.spyOn(Task, "findOne").mockResolvedValue(task);
  vi.spyOn(Project, "findOne").mockResolvedValue({ _id: projectId, members: [cat, ann, bob] } as any);
};

describe("updateTask notifications", () => {
  it("moving a task into Done notifies the assignee and the reporter", async () => {
    mockTaskLookup(fakeTask("review"));
    await updateTask("t1", { status: "done" } as any, auth);
    expect(created.map((n) => n.type)).toEqual(["task_completed", "task_completed"]);
    expect(created.map((n) => n.user.toString()).sort()).toEqual([ann.toString(), bob.toString()].sort());
  });

  it("a task that was already Done does not notify again", async () => {
    mockTaskLookup(fakeTask("done"));
    await updateTask("t1", { status: "done" } as any, auth);
    expect(created).toHaveLength(0);
  });

  it("moving a task to a column other than Done sends nothing", async () => {
    mockTaskLookup(fakeTask("todo"));
    await updateTask("t1", { status: "in_progress" } as any, auth);
    expect(created).toHaveLength(0);
  });
});

describe("addMembers notifications", () => {
  const project = () => {
    const p: any = {
      _id: projectId, name: "Website", owner: cat, members: [ann], save: vi.fn(async () => p),
      populate: async () => p,
    };
    return p;
  };

  it("notifies only the people who were newly added", async () => {
    vi.spyOn(Project, "findOne").mockResolvedValue(project());
    vi.spyOn(User, "find").mockReturnValue({ select: async () => [{}, {}] } as any);
    await addMembers(projectId.toString(), [ann.toString(), bob.toString()], auth); // ann is already a member
    expect(created).toHaveLength(1);
    expect(created[0].user).toBe(bob.toString());
    expect(created[0].type).toBe("project_member_added");
    expect(created[0].message).toBe('Sara added you to the project "Website"');
  });
});