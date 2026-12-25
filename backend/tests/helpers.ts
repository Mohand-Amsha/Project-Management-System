import express, { Router } from "express";
import type { Server } from "http";
import { createServer } from "http";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import { errorHandler, notFoundHandler } from "../src/middleware/errorHandler.js";

export const oid = () => new Types.ObjectId();

export type Role = "admin" | "pm" | "member";

/** A valid access token for a fake user. */
export const tokenFor = (userId: Types.ObjectId | string, organizationId: Types.ObjectId | string, role: Role = "member") =>
  jwt.sign({ userId: userId.toString(), organizationId: organizationId.toString(), role }, process.env.JWT_SECRET!);

/** Starts a small Express app with the given routers on a random port. No database needed. */
export const startApp = async (mounts: Record<string, Router>) => {
  const app = express();
  app.use(express.json());
  for (const [path, router] of Object.entries(mounts)) app.use(path, router);
  app.use(notFoundHandler);
  app.use(errorHandler);

  const server: Server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as { port: number };
  return { server, base: `http://127.0.0.1:${port}` };
};