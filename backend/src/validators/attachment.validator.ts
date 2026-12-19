import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const taskAttachmentsSchema = z.object({
  params: z.object({ taskId: objectId }),
});

export const attachmentIdSchema = z.object({
  params: z.object({ id: objectId }),
});