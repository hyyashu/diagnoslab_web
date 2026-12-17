/* Shared SEO pieces. The business itself is described once, in the
   site layout, under ORG_ID; every other block points at it with
   ORG_REF instead of repeating its name, phone and address. */

export const SITE_URL = "https://diagnoslab.in";
/* The absolute URL of a site path, e.g. "/tests/". */
export const pageUrl = (path: string) => `${SITE_URL}${path}`;
export const ORG_ID = `${SITE_URL}/#organization`;
export const ORG_REF = { "@id": ORG_ID };

/* The share image (Open Graph and Twitter). A JPG because WhatsApp,
   Facebook and X don't render AVIF previews. Next replaces a parent's whole
   openGraph object when a page sets its own, so every page spreads
   ogDefaults into its openGraph to keep the image, site name and locale. */
export const OG_IMAGE = {
  url: "/images/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Diagnos Lab, diagnostic centre in Jamshedpur",
};
export const ogDefaults = {
  siteName: "Diagnos Lab",
  locale: "en_IN",
  type: "website" as const,
  images: [OG_IMAGE],
};

/* The ListItems of a breadcrumb trail. `path` is site-relative; "" is the
   home page. For a BreadcrumbList inside an @graph. */
export const breadcrumbNode = (trail: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: path.startsWith("http") ? path : pageUrl(path),
  })),
});

/* A standalone BreadcrumbList block. */
export const breadcrumbSchema = (trail: [name: string, path: string][]) => ({
  "@context": "https://schema.org",
  ...breadcrumbNode(trail),
});

/* A page's SEO tags, in the shape the Next.js site used for its
   `metadata` exports, so each page's values carry over unchanged.
   components/seo/Seo.astro turns it into <head> tags with the same rules
   Next applied (title template, page Open Graph replacing the default). */
export type PageMeta = {
  /* Gets " | Diagnos Lab" added; `absolute` is used as it is. */
  title?: string | { absolute: string };
  description?: string;
  keywords?: string[];
  alternates?: { canonical?: string; types?: Record<string, string> };
  openGraph?: {
    title?: string;
    description?: string;
    url?: string;
    type?: string;
    siteName?: string;
    locale?: string;
    images?: { url: string; width?: number; height?: number; alt?: string }[];
  };
  robots?: { index?: boolean; follow?: boolean };
};

/* The picture of a test or package with its name on it, drawn at build
   time by pages/images/. */
export const cardImagePath = (kind: "tests" | "packages", slug: string) => `/images/${kind}/${slug}.jpg`;

/* The metadata of a test or package detail page. */
export function detailMeta({
  path,
  title,
  description,
  keywords,
  image,
}: {
  path: string;
  title: string;
  description: string;
  keywords: string[];
  /* A 1200x630 share image. */
  image: { url: string; alt: string };
}): PageMeta {
  const url = pageUrl(path);
  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: { ...ogDefaults, title, description, url, type: "website", images: [{ ...image, width: 1200, height: 630 }] },
    robots: { index: true, follow: true },
  };
}
