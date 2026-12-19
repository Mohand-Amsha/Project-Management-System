import { describe, expect, it } from "vitest";
import { wouldCreateCycle } from "../src/utils/dependencies.js";

// C waits for B, B waits for A
const graph = new Map<string, string[]>([
  ["A", []],
  ["B", ["A"]],
  ["C", ["B"]],
]);

describe("wouldCreateCycle", () => {
  it("detects a direct loop (A waits for B, but B already waits for A)", () => {
    expect(wouldCreateCycle(graph, "A", ["B"])).toBe(true);
  });

  it("detects a longer loop (A -> C -> B -> A)", () => {
    expect(wouldCreateCycle(graph, "A", ["C"])).toBe(true);
  });

  it("detects a task depending on itself", () => {
    expect(wouldCreateCycle(graph, "A", ["A"])).toBe(true);
  });

  it("allows a valid dependency", () => {
    expect(wouldCreateCycle(graph, "C", ["A"])).toBe(false);
  });

  it("allows a brand new task to depend on an existing chain", () => {
    expect(wouldCreateCycle(graph, "D", ["C"])).toBe(false);
  });

  it("allows clearing all dependencies", () => {
    expect(wouldCreateCycle(graph, "C", [])).toBe(false);
  });

  it("does not hang when the stored graph already contains a loop", () => {
    const loop = new Map<string, string[]>([
      ["X", ["Y"]],
      ["Y", ["X"]],
    ]);
    expect(wouldCreateCycle(loop, "Z", ["X"])).toBe(false);
  });
});