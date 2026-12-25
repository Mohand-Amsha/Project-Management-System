import type { Express, Request } from "express";
import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/AppError.js";

const MINUTE = 60 * 1000;

interface LimiterOptions {
  windowMs: number;
  limit: number;
  message: string;
  /** Count only failed requests (status >= 400), so normal use never runs into the limit */
  onlyFailures?: boolean;
}

/** Turns "N requests per window, per IP address" into middleware that answers 429 in our usual JSON shape. */
export const createLimiter = ({ windowMs, limit, message, onlyFailures = false }: LimiterOptions) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7", // RateLimit and Retry-After headers
    legacyHeaders: false,
    skipSuccessfulRequests: onlyFailures,
    // Lets you switch the limits off while developing: RATE_LIMIT_DISABLED=true
    skip: (_req: Request) => process.env.RATE_LIMIT_DISABLED === "true",
    // Goes through errorHandler, so the body is { success: false, message }
    handler: (_req, _res, next) => next(new AppError(message, 429)),
  });

/** Everything under /api: generous, only stops runaway scripts */
export const apiLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 1000,
  message: "Too many requests, please slow down and try again in a few minutes",
});

/** Sign-in attempts: only wrong passwords count, 10 per 15 minutes per IP */
export const loginLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 10,
  onlyFailures: true,
  message: "Too many failed sign-in attempts, please try again in 15 minutes",
});

/** Creating accounts or accepting invites: 10 per hour per IP */
export const signupLimiter = createLimiter({
  windowMs: 60 * MINUTE,
  limit: 10,
  message: "Too many attempts, please try again later",
});

/** Password reset emails and reset attempts: 5 per hour per IP */
export const passwordResetLimiter = createLimiter({
  windowMs: 60 * MINUTE,
  limit: 5,
  message: "Too many password reset attempts, please try again in an hour",
});

/**
 * Puts all the limits on the app. Call it BEFORE the routes.
 * The limits are attached by URL, so the route files do not change.
 */
export function mountRateLimits(app: Express): void {
  // Behind a proxy or load balancer every request would look like it comes from the proxy.
  // TRUST_PROXY=1 means "one proxy in front of me" and makes req.ip the real visitor.
  const hops = Number(process.env.TRUST_PROXY);
  if (Number.isInteger(hops) && hops > 0) app.set("trust proxy", hops);

  app.use("/api", (req, res, next) => (req.path === "/health" ? next() : apiLimiter(req, res, next)));
  app.use("/api/auth/login", loginLimiter);
  app.use("/api/auth/register", signupLimiter);
  app.use("/api/auth/accept-invite", signupLimiter);
  app.use("/api/auth/forgot-password", passwordResetLimiter);
  app.use("/api/auth/reset-password", passwordResetLimiter);
}