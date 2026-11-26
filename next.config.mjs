import { readdirSync } from "node:fs";

export const bundledAssetDirectories = ["assets", "icons"];
export const bundledAssetCacheControl = "public, max-age=3600, must-revalidate";

// Next applies headers before checking the filesystem. Match only shipped files
// so a missing asset cannot be cached, and keep each route below its 4096 limit.
function assetHeaders(directory) {
  const entries = readdirSync(new URL("./public/" + directory + "/", import.meta.url), {
    withFileTypes: true,
  });
  const nestedRules = entries
    .filter(entry => entry.isDirectory())
    .flatMap(entry => assetHeaders(directory + "/" + entry.name));
  const patterns = [];
  for (const entry of entries.filter(entry => entry.isFile())) {
    const name = encodeURIComponent(entry.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const previous = patterns.at(-1);
    if (previous && directory.length + previous.length + name.length < 3000) {
      patterns[patterns.length - 1] += "|" + name;
    } else {
      patterns.push(name);
    }
  }
  return nestedRules.concat(patterns.map(pattern => ({
    source: "/" + directory + "/:asset(" + pattern + ")",
    headers: [{ key: "Cache-Control", value: bundledAssetCacheControl }],
  })));
}

/** @type {import('next').NextConfig} */
export const sharedConfig = {
  trailingSlash: true,
  distDir: process.env.KD_NEXT_DIST || ".next",
  devIndicators: false,
  agentRules: false,
  experimental: { globalNotFound: true },
};

const config = {
  ...sharedConfig,
  experimental: { ...sharedConfig.experimental, caseSensitiveRoutes: true },
  async headers() {
    if (process.env.NODE_ENV === "development") return [];
    return bundledAssetDirectories.flatMap(assetHeaders);
  },
};

export default config;
