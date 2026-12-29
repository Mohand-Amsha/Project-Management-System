import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

/** Only web links. Blocks javascript:, data:, file: and similar. */
const webUrl = z
  .string()
  .trim()
  .max(500, "Link is too long")
  .url("Enter a valid link")
  .refine((v) => /^https?:\/\//i.test(v), "Link must start with http:// or https://");

export const addLinkSchema = z.object({
  params: z.object({ id: objectId }),
  body: z.object({
    url: webUrl,
    label: z.string().trim().max(40, "Use 40 characters or fewer").optional(),
  }),
});

export const removeLinkSchema = z.object({
  params: z.object({ id: objectId, linkId: objectId }),
});

export type AddLinkInput = z.infer<typeof addLinkSchema>["body"];