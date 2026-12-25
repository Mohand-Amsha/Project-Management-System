import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "../src/validators/auth.validator.js";
import { createCommentSchema } from "../src/validators/comment.validator.js";

const validId = "507f1f77bcf86cd799439011";

describe("registerSchema", () => {
  const body = { name: "Sara Ali", email: "SARA@Example.com", password: "longenough1", organizationName: "Acme" };

  it("accepts valid input and lower-cases the email", () => {
    const parsed = registerSchema.parse({ body });
    expect(parsed.body.email).toBe("sara@example.com");
  });

  it("rejects a short password", () => {
    expect(registerSchema.safeParse({ body: { ...body, password: "short" } }).success).toBe(false);
  });

  it("rejects an invalid email", () => {
    expect(registerSchema.safeParse({ body: { ...body, email: "not-an-email" } }).success).toBe(false);
  });

  it("rejects a missing organization name", () => {
    const { organizationName, ...rest } = body;
    void organizationName;
    expect(registerSchema.safeParse({ body: rest }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires a password", () => {
    expect(loginSchema.safeParse({ body: { email: "a@b.co", password: "" } }).success).toBe(false);
  });
});

describe("createCommentSchema", () => {
  it("accepts a normal comment", () => {
    expect(createCommentSchema.safeParse({ params: { taskId: validId }, body: { content: "Looks good" } }).success).toBe(true);
  });

  it("rejects an empty or whitespace-only comment", () => {
    expect(createCommentSchema.safeParse({ params: { taskId: validId }, body: { content: "   " } }).success).toBe(false);
  });

  it("rejects a comment over 2000 characters", () => {
    expect(createCommentSchema.safeParse({ params: { taskId: validId }, body: { content: "x".repeat(2001) } }).success).toBe(false);
  });

  it("rejects a malformed task id", () => {
    expect(createCommentSchema.safeParse({ params: { taskId: "123" }, body: { content: "hi" } }).success).toBe(false);
  });
});