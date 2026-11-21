import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the root to this checkout so a git worktree nested inside another checkout
  // (each with its own lockfile) builds and watches only its own files.
  turbopack: { root: path.resolve(process.cwd()) },
};

export default nextConfig;
