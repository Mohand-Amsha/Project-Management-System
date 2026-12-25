import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");
const content = z.string().trim().min(1, "Comment cannot be empty").max(2000);

export const listCommentsSchema = z.object({
  params: z.object({ taskId: objectId }),
});

export const createCommentSchema = z.object({
  params: z.object({ taskId: objectId }),
  body: z.object({ content }),
});

export const updateCommentSchema = z.object({
  params: z.object({ id: objectId }),
  body: z.object({ content }),
});

export const commentIdSchema = z.object({
  params: z.object({ id: objectId }),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>["body"];
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>["body"];