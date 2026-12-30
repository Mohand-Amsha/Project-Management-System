/** Mirrors the backend's slugify so the sign-up form can preview the workspace ID. */
export function workspaceSlug(name: string): string {
  return name
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}