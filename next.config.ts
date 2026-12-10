import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose"],
  experimental: {
    // Vercel caps request bodies at 4.5 MB; images are resized in the browser first.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
