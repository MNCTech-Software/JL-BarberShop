import type { NextConfig } from "next";

const isGitHubActions = process.env.GITHUB_ACTIONS === "true";
const repoName = "JL-BarberShop";
const basePath = isGitHubActions ? `/${repoName}` : "";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_STATIC_PREVIEW: isGitHubActions ? "true" : "false",
  },
  ...(isGitHubActions
    ? {
        output: "export",
        basePath,
        assetPrefix: basePath,
        images: {
          unoptimized: true,
        },
      }
    : {
        async headers() {
          return [
            {
              source: "/sw.js",
              headers: [
                {
                  key: "Content-Type",
                  value: "application/javascript; charset=utf-8",
                },
                {
                  key: "Cache-Control",
                  value: "no-cache, no-store, must-revalidate",
                },
                {
                  key: "Service-Worker-Allowed",
                  value: "/",
                },
              ],
            },
            {
              source: "/manifest.json",
              headers: [
                {
                  key: "Content-Type",
                  value: "application/manifest+json; charset=utf-8",
                },
                {
                  key: "Cache-Control",
                  value: "public, max-age=3600",
                },
              ],
            },
          ];
        },
      }),
};

export default nextConfig;
