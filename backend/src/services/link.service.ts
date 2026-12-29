import { AppError } from "../utils/AppError.js";
import type { JwtPayload } from "../utils/jwt.js";
import type { AddLinkInput } from "../validators/link.validator.js";
import { assertProjectAccess } from "./task.service.js";

export const MAX_LINKS = 12;

const POPULATE = [
  { path: "owner", select: "name email avatar" },
  { path: "members", select: "name email avatar role" },
];

/** "https://www.figma.com/file/x" -> "figma.com" (used when no label is given) */
const hostLabel = (url: string): string => new URL(url).hostname.replace(/^www\./, "").slice(0, 40);

/** Any project member can pin a link. Returns the updated project. */
export const addLink = async (projectId: string, input: AddLinkInput, auth: JwtPayload) => {
  const project = await assertProjectAccess(projectId, auth);
  // validate() checks the input but does not clean it, so trim here
  const url = input.url.trim();
  const label = input.label?.trim();
  if (project.links.length >= MAX_LINKS) {
    throw new AppError(`A project can have at most ${MAX_LINKS} pinned links`, 400);
  }
  if (project.links.some((l) => l.url === url)) {
    throw new AppError("This link is already pinned", 409);
  }

  project.links.push({ label: label || hostLabel(url), url });
  await project.save();
  return project.populate(POPULATE);
};

/** Any project member can remove a pinned link. Returns the updated project. */
export const removeLink = async (projectId: string, linkId: string, auth: JwtPayload) => {
  const project = await assertProjectAccess(projectId, auth);
  const index = project.links.findIndex((l) => l._id.toString() === linkId);
  if (index === -1) throw new AppError("Link not found", 404);

  project.links.splice(index, 1);
  await project.save();
  return project.populate(POPULATE);
};