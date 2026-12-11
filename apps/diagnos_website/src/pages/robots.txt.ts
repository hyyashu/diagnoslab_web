import type { APIRoute } from "astro";
import { pageUrl } from "@/lib/schema";

/* Written to out/robots.txt at build time, in the format Next.js's
   robots.ts wrote it. /_astro/ must stay crawlable: it holds the CSS and
   JS Google needs to render pages. /lp/ is the paid landing page (noindex
   anyway). */
export const GET: APIRoute = () =>
  new Response(`User-Agent: *\nAllow: /\nDisallow: /lp/\n\nSitemap: ${pageUrl("/sitemap.xml")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
