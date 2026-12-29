import type { Task, TaskStatus } from "@/types/task";

/**
 * How well `text` matches what was typed, or null for no match.
 * Every word typed must match. A run of letters beats scattered letters,
 * and a match at the start of a word beats one in the middle.
 */
export function matchScore(query: string, text: string): number | null {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;
  const hay = text.toLowerCase();

  let total = 0;
  for (const word of words) {
    const at = hay.indexOf(word);
    if (at >= 0) {
      const wordStart = at === 0 || /[\s\-_/·]/.test(hay[at - 1]);
      total += 100 - Math.min(at, 50) + (wordStart ? 25 : 0);
      continue;
    }
    // Letters in order but not together: "mvt" finds "Move task"
    let from = 0;
    let gaps = 0;
    for (const ch of word) {
      const i = hay.indexOf(ch, from);
      if (i < 0) return null;
      gaps += i - from;
      from = i + 1;
    }
    if (word.length < 2) return null;
    total += Math.max(1, 40 - gaps);
  }
  return total;
}

/** Keeps matching items, best first. Equal scores keep their original order. */
export function rankItems<T>(items: T[], query: string, textOf: (item: T) => string): T[] {
  if (!query.trim()) return items;
  return items
    .map((item, order) => ({ item, order, score: matchScore(query, textOf(item)) }))
    .filter((r): r is { item: T; order: number; score: number } => r.score !== null)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((r) => r.item);
}

/** Position that puts a task at the bottom of a column. */
export function endPosition(tasks: Pick<Task, "_id" | "status" | "position">[], status: TaskStatus, movingId?: string): number {
  const others = tasks.filter((t) => t.status === status && t._id !== movingId);
  return others.length === 0 ? 0 : Math.max(...others.map((t) => t.position)) + 1;
}

/** Which project and task the current page is about, from its address. */
export function idsFromPath(pathname: string): { projectId: string | null; taskId: string | null } {
  const m = /^\/projects\/([0-9a-f]{24})(?:\/tasks\/([0-9a-f]{24}))?(?:\/|$)/i.exec(pathname);
  return { projectId: m?.[1] ?? null, taskId: m?.[2] ?? null };
}