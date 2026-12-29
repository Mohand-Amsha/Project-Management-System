import { Decision } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import type { JwtPayload } from "../utils/jwt.js";
import type { CreateDecisionInput } from "../validators/decision.validator.js";
import { assertProjectAccess } from "./task.service.js";

const POPULATE = { path: "author", select: "name email avatar" };

export const listDecisions = async (projectId: string, auth: JwtPayload) => {
  await assertProjectAccess(projectId, auth);
  return Decision.find({ project: projectId, organization: auth.organizationId })
    .populate(POPULATE)
    .sort({ decidedAt: -1, createdAt: -1 })
    .limit(200);
};

export const createDecision = async (projectId: string, input: CreateDecisionInput, auth: JwtPayload) => {
  await assertProjectAccess(projectId, auth);
  const decision = await Decision.create({
    project: projectId,
    organization: auth.organizationId,
    author: auth.userId,
    title: input.title.trim(),
    rationale: input.rationale.trim(),
    decidedAt: input.decidedAt ? new Date(input.decidedAt) : new Date(),
  });
  return decision.populate(POPULATE);
};

/** The author or an admin can delete a decision. Access to the project is re-checked. */
export const deleteDecision = async (decisionId: string, auth: JwtPayload): Promise<void> => {
  const decision = await Decision.findOne({ _id: decisionId, organization: auth.organizationId });
  if (!decision) throw new AppError("Decision not found", 404);
  await assertProjectAccess(decision.project.toString(), auth);
  if (decision.author.toString() !== auth.userId && auth.role !== "admin") {
    throw new AppError("Only the author or an admin can delete this decision", 403);
  }
  await decision.deleteOne();
};