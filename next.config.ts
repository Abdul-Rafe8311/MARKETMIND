// Next.js build and runtime settings.
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: {
    // Loaded by path, or through a dynamic require, so the file tracer can't find them on its own.
    "/api/reports/[id]/pdf": ["./fonts/**/*", "./node_modules/pdfkit/js/standard-fonts/**/*"],
  },
};

export default nextConfig;
