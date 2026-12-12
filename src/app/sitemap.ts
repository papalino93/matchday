import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { allBigEventSlugs } from "@/lib/big-events";
import real from "../../data/events.json";

export default function sitemap(): MetadataRoute.Sitemap {
  const updated = real.generatedAt ? new Date(real.generatedAt) : undefined;
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1, lastModified: updated },
    { url: `${SITE_URL}/agenda`, changeFrequency: "daily", priority: 0.8, lastModified: updated },
    { url: `${SITE_URL}/calendario`, changeFrequency: "daily", priority: 0.7, lastModified: updated },
    { url: `${SITE_URL}/grandi-eventi`, changeFrequency: "weekly", priority: 0.8, lastModified: updated },
    { url: `${SITE_URL}/olimpiadi`, changeFrequency: "weekly", priority: 0.8, lastModified: updated },
    { url: `${SITE_URL}/info`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
  const big = allBigEventSlugs().map((slug) => ({
    url: `${SITE_URL}/grandi-eventi/${encodeURIComponent(slug)}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
    lastModified: updated,
  }));
  const events = (real.events as { id: string }[]).map((e) => ({
    url: `${SITE_URL}/evento/${encodeURIComponent(e.id)}`,
    changeFrequency: "weekly" as const,
    priority: 0.5,
    lastModified: updated,
  }));
  return [...pages, ...big, ...events];
}
