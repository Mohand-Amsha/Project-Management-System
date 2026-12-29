import { describe, expect, it } from "vitest";
import { endPosition, idsFromPath, matchScore, rankItems } from "./command-palette";

describe("matchScore", () => {
  it("matches everything when nothing is typed", () => {
    expect(matchScore("", "Create task")).toBe(0);
    expect(matchScore("   ", "Create task")).toBe(0);
  });

  it("ignores case and needs every word", () => {
    expect(matchScore("CREATE", "Create task")).not.toBeNull();
    expect(matchScore("create task", "Create task")).not.toBeNull();
    expect(matchScore("create bug", "Create task")).toBeNull();
  });

  it("ranks the start of a word above the middle, and a run above scattered letters", () => {
    const start = matchScore("tas", "Create task")!;
    const middle = matchScore("eat", "Create task")!;
    const scattered = matchScore("ctk", "Create task")!;
    expect(start).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(scattered);
  });

  it("finds letters in order, but not out of order or single stray letters", () => {
    expect(matchScore("mvt", "Move task")).not.toBeNull();
    expect(matchScore("tvm", "Move task")).toBeNull();
    expect(matchScore("z", "Move task")).toBeNull();
  });
});

describe("rankItems", () => {
  const items = ["Switch project", "Create task", "Move task", "Go to notifications"];
  it("returns everything in order when empty", () => {
    expect(rankItems(items, "", (x) => x)).toEqual(items);
  });
  it("filters and puts the best match first", () => {
    // "task" starts earlier in "Move task" than in "Create task", so it ranks first
    expect(rankItems(items, "task", (x) => x)).toEqual(["Move task", "Create task"]);
    expect(rankItems(items, "move", (x) => x)[0]).toBe("Move task");
    expect(rankItems(items, "xyz", (x) => x)).toEqual([]);
  });
});

describe("endPosition", () => {
  const tasks = [
    { _id: "a", status: "todo" as const, position: 0 },
    { _id: "b", status: "todo" as const, position: 4.5 },
    { _id: "c", status: "review" as const, position: -2 },
  ];
  it("goes below the last card of the column", () => {
    expect(endPosition(tasks, "todo")).toBe(5.5);
    expect(endPosition(tasks, "review")).toBe(-1);
  });
  it("is 0 for an empty column and ignores the moving task itself", () => {
    expect(endPosition(tasks, "done")).toBe(0);
    expect(endPosition(tasks, "todo", "b")).toBe(1);
  });
});

describe("idsFromPath", () => {
  const p = "64b000000000000000000001";
  const t = "64b000000000000000000002";
  it("reads project and task ids", () => {
    expect(idsFromPath(`/projects/${p}`)).toEqual({ projectId: p, taskId: null });
    expect(idsFromPath(`/projects/${p}/members`)).toEqual({ projectId: p, taskId: null });
    expect(idsFromPath(`/projects/${p}/tasks/${t}`)).toEqual({ projectId: p, taskId: t });
  });
  it("finds nothing on other pages", () => {
    expect(idsFromPath("/")).toEqual({ projectId: null, taskId: null });
    expect(idsFromPath("/projects")).toEqual({ projectId: null, taskId: null });
    expect(idsFromPath("/projects/new")).toEqual({ projectId: null, taskId: null });
  });
});