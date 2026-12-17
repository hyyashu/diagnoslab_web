import { getTestSlugs, getPackageSlugs, areas, pregnancyScans } from "@/lib/catalog";
import { ultrasoundPhotos } from "@/features/ultrasound/photos";
import { SITE_URL, cardImagePath } from "@/lib/schema";

/* The site's sitemaps, split by section so Search Console reports indexing
   for each one separately. /sitemap.xml is an index pointing at these; each
   is served by a static route handler under src/app/sitemap-<name>.xml/. */

type ChangeFrequency = "daily" | "weekly" | "monthly" | "yearly";

type Entry = {
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  /* Photos on the page, as site paths, so Google Images finds them. */
  images: string[];
};

/* trailingSlash is on, so every page lives at /path/; listing /path would
   send crawlers through a 301 for each URL. */
const absolute = (path: string) => `${SITE_URL}${path.replace(/\/?$/, "/")}`;

const page = (
  path: string,
  changeFrequency: ChangeFrequency,
  priority: number,
  images: string[] = [],
): Entry => ({ path, changeFrequency, priority, images });

const SCAN = {
  usg: "/images/radiology/ultrasound-scan-jamshedpur.avif",
  ecg: "/images/radiology/ecg-test-jamshedpur.avif",
  xray: "/images/radiology/digital-x-ray-jamshedpur.avif",
  pft: "/images/radiology/pft-lung-function-test-jamshedpur.avif",
};

export const sitemaps = {
  main: (): Entry[] => [
    page("/", "weekly", 1, ["/images/hero/pathologist-microscope-diagnos-lab-jamshedpur.avif"]),
    page("/book-a-test", "monthly", 0.9),
    page("/services", "monthly", 0.8),
    page("/contact-us", "yearly", 0.7),
    page("/aboutUs", "yearly", 0.6, [
      "/images/about/diagnos-lab-team-sakchi.avif",
      "/images/about/blood-sample-collection-jamshedpur.avif",
    ]),
    page("/corporate", "monthly", 0.6),
    page("/policy", "yearly", 0.3),
    ...areas.map((area) => page(`/area/${area.slug}`, "monthly", 0.7)),
  ],
  tests: (): Entry[] => [
    page("/tests", "weekly", 0.9),
    ...getTestSlugs().map((slug) => page(`/tests/${slug}`, "monthly", 0.7, [cardImagePath("tests", slug)])),
  ],
  radiology: (): Entry[] => [
    page("/ultrasound-in-jamshedpur", "monthly", 0.9, [SCAN.usg, ...ultrasoundPhotos.map((p) => p.src)]),
    ...pregnancyScans.map((s) => page(`/ultrasound-in-jamshedpur/${s.slug}`, "monthly", 0.8)),
    page("/radiology", "monthly", 0.8, Object.values(SCAN)),
    page("/xray", "monthly", 0.8, [SCAN.xray]),
    page("/ecg", "monthly", 0.8, [SCAN.ecg]),
  ],
  packages: (): Entry[] => [
    page("/packages", "weekly", 0.8),
    ...getPackageSlugs().map((slug) => page(`/packages/${slug}`, "monthly", 0.7, [cardImagePath("packages", slug)])),
  ],
} as const;

export type SitemapName = keyof typeof sitemaps;

export const sitemapUrl = (name: SitemapName) => `${SITE_URL}/sitemap-${name}.xml`;

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const xmlResponse = (body: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });

export function urlsetResponse(name: SitemapName) {
  const lastmod = new Date().toISOString();
  const urls = sitemaps[name]()
    .map(
      (e) =>
        `<url>\n<loc>${escapeXml(absolute(e.path))}</loc>\n<lastmod>${lastmod}</lastmod>\n<changefreq>${e.changeFrequency}</changefreq>\n<priority>${e.priority}</priority>\n${e.images
          .map((src) => `<image:image>\n<image:loc>${escapeXml(SITE_URL + src)}</image:loc>\n</image:image>\n`)
          .join("")}</url>`,
    )
    .join("\n");
  return xmlResponse(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>`,
  );
}

export function indexResponse() {
  const lastmod = new Date().toISOString();
  const entries = (Object.keys(sitemaps) as SitemapName[])
    .map(
      (name) =>
        `<sitemap>\n<loc>${sitemapUrl(name)}</loc>\n<lastmod>${lastmod}</lastmod>\n</sitemap>`,
    )
    .join("\n");
  return xmlResponse(
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>`,
  );
}
