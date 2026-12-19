import { z } from "zod";

export const updateOrganizationSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  }),
});

export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>["body"];