import { indexResponse } from "@/lib/sitemaps";

/* Sitemap index: points at one sitemap per section (see src/lib/sitemaps.ts).
   Written to out/sitemap.xml at build time. */
export const GET = () => indexResponse();
