import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a minimal self-contained server in .next/standalone (used by the Docker image)
  output: "standalone",
  // In this monorepo the traced files live above apps/web, so tell Next where the repo root is
  outputFileTracingRoot: path.join(__dirname, "../../"),
};

export default nextConfig;