import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/sitio";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITIO.url}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITIO.url}/privacidad`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
