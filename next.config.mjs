import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Static export for Cloudflare Pages deployment.
  output: "export",
  images: { unoptimized: true },
  // TypeScript 7 no longer ships lib/typescript.js, so Next 14 may not load
  // tsconfig path mappings via the TypeScript API. Keep @/* working in webpack.
  // (postinstall also bridges a classic TS API for Next's build setup.)
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@": rootDir,
    };
    return config;
  },
};

export default nextConfig;
