import type { NextConfig } from "next";
import { execSync } from "node:child_process";

/** Versione mostrata in fondo al sito: data e ora della build (ora italiana) + commit. */
function buildInfo() {
  let sha = process.env.VERCEL_GIT_COMMIT_SHA ?? "";
  if (!sha) {
    try {
      sha = execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    } catch {
      sha = "locale";
    }
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("it-IT", {
      timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return {
    version: `${parts.year}.${parts.month}.${parts.day}-${parts.hour}${parts.minute}`,
    sha: sha.slice(0, 7),
  };
}
const build = buildInfo();

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: build.version,
    NEXT_PUBLIC_BUILD_SHA: build.sha,
  },
  /* config options here */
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
