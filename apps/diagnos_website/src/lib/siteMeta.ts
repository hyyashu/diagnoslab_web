import { PHONE_DISPLAY } from "@/lib/contact";
import { OG_IMAGE, SITE_URL, ogDefaults, pageUrl, type PageMeta } from "@/lib/schema";

/* The site-wide SEO defaults (the Next.js root layout's `metadata`). A
   page's PageMeta is merged over these by components/seo/Seo.astro. */

/* Pages give only their own words ("Book ECG in Jamshedpur") and this adds
   " | Diagnos Lab", to the page title and the share (Open Graph) title
   alike. Use `title: { absolute }` only for a title that must not carry the
   brand. */
export const BRAND_SUFFIX = " | Diagnos Lab";
export const DEFAULT_TITLE = "Blood Test, Ultrasound & Radiology in Jamshedpur | Diagnos Lab";

export const rootMeta = {
  title: DEFAULT_TITLE,
  description: `Jamshedpur's top-rated diagnostic lab in Sakchi: blood tests, ultrasound by a female radiologist, ECG, X-ray. Home collection from 6 AM. Call ${PHONE_DISPLAY}.`,
  keywords: [
    "Blood Test in Jamshedpur",
    "Best Lab in Jamshedpur",
    "Diagnostic Center in Jamshedpur",
    "Pathology Lab Jamshedpur",
    "Ultrasound in Jamshedpur",
    "Home Blood Collection Jamshedpur",
    "Lab in Sakchi Jamshedpur",
    "Diagnos Lab Jamshedpur",
    "Blood Test in Sakchi",
    "ECG in Jamshedpur",
    "X-Ray in Jamshedpur",
    "Health Packages Jamshedpur",
  ],
  openGraph: {
    ...ogDefaults,
    title: DEFAULT_TITLE,
    description:
      "Top-rated diagnostic centre in Sakchi, Jamshedpur. Blood tests, USG, ECG, X-Ray, and health packages with home collection.",
    url: SITE_URL,
  },
  twitter: { card: "summary_large_image", image: OG_IMAGE.url },
  alternates: {
    canonical: SITE_URL,
    types: { "text/plain": pageUrl("/llms.txt") },
  },
} satisfies PageMeta & { twitter: unknown };
