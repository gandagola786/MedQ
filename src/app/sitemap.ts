import type { MetadataRoute } from "next";

// Public pages only — no login, register or signed-in routes.
const pages: [string, number][] = [
  ["", 1],
  ["practice", 0.9],
  ["mock", 0.9],
  ["past-papers", 0.8],
  ["learn", 0.8],
  ["flashcards", 0.7],
  ["pricing", 0.7],
  ["contact", 0.5],
  ["terms", 0.3],
  ["privacy", 0.3],
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(([slug, priority]) => ({
    url: "https://medq.site/" + slug,
    changeFrequency: slug === "" ? "daily" : "weekly",
    priority,
  }));
}
