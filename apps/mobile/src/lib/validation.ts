import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email.").email("That doesn't look like an email address."),
  password: z.string().min(1, "Enter your password."),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters.").max(80, "Use 80 characters or fewer."),
  email: z.string().trim().min(1, "Enter your work email.").email("That doesn't look like an email address."),
  password: z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer."),
  organizationName: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters.")
    .max(100, "Use 100 characters or fewer.")
    .refine((v) => /[a-z0-9]/i.test(v), "Use at least one letter or number."),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;

/** First message per field, or null when the data is valid. */
export function fieldErrors(schema: z.ZodType, data: unknown): Record<string, string> | null {
  const result = schema.safeParse(data);
  if (result.success) return null;
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}