/**
 * "Task A depends on task B" means A cannot start until B is finished.
 * Dependencies must never loop (A -> B -> A), so before saving a new list of
 * dependencies for `taskId` we walk the existing graph and make sure none of
 * the new dependencies leads back to `taskId`.
 *
 * `graph` maps a task id to the ids it depends on.
 */
export const wouldCreateCycle = (
  graph: Map<string, string[]>,
  taskId: string,
  newDependencies: string[]
): boolean => {
  const seen = new Set<string>();
  const stack = [...newDependencies];

  while (stack.length > 0) {
    const id = stack.pop()!;
    if (id === taskId) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(graph.get(id) ?? []));
  }
  return false;
};