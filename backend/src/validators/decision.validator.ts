import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");
const DAY = 24 * 60 * 60 * 1000;

export const listDecisionsSchema = z.object({
  params: z.object({ projectId: objectId }),
});

export const createDecisionSchema = z.object({
  params: z.object({ projectId: objectId }),
  body: z.object({
    title: z.string().trim().min(3, "Use at least 3 characters").max(140, "Use 140 characters or fewer"),
    rationale: z.string().trim().min(1, "Add a short reason").max(1000, "Use 1000 characters or fewer"),
    decidedAt: z
      .string()
      .datetime()
      .refine((v) => new Date(v).getTime() <= Date.now() + DAY, "A decision cannot be dated in the future")
      .optional(),
  }),
});

export const decisionIdSchema = z.object({
  params: z.object({ id: objectId }),
});

export type CreateDecisionInput = z.infer<typeof createDecisionSchema>["body"];