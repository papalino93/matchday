import type { NextConfig } from "next";
import { execSync } from "node:child_process";

/** Build mostrata in fondo al sito: il commit da cui è stata fatta. */
function buildSha() {
  let sha = process.env.VERCEL_GIT_COMMIT_SHA ?? "";
  if (!sha) {
    try {
      sha = execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    } catch {
      sha = "locale";
    }
  }
  return sha.slice(0, 7);
}

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_BUILD_SHA: buildSha(),
  },
  // Bandiere: file statici che non cambiano mai di contenuto, li teniamo in cache una settimana.
  async headers() {
    return [
      // il service worker va sempre ricontrollato, così ogni aggiornamento arriva subito
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      { source: "/flags/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
