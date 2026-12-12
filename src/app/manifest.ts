import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "matchday · la tua agenda sportiva",
    short_name: "matchday",
    description: "Tutti gli eventi sportivi che ti interessano, giorno per giorno, con promemoria.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#070d18",
    theme_color: "#070d18",
    lang: "it",
    categories: ["sports", "lifestyle"],
    shortcuts: [
      { name: "Oggi", url: "/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Agenda", url: "/agenda", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Grandi eventi", url: "/grandi-eventi", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
