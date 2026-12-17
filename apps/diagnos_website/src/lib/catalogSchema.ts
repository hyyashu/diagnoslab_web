import type { Package, Test } from "@/lib/catalog";
import { ORG_REF, cardImagePath, pageUrl } from "@/lib/schema";

/* JSON-LD for catalogue items, shared by the detail and listing pages. */

export function packageNode(p: Package) {
  const url = pageUrl(`/packages/${p.slug}/`);
  return {
    "@type": "Product",
    "@id": `${url}#product`,
    name: `${p.title} Health Package`,
    url,
    image: pageUrl(cardImagePath("packages", p.slug)),
    ...(p.description && { description: p.description }),
    brand: { "@type": "Brand", name: "Diagnos Lab" },
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url,
      seller: ORG_REF,
    },
  };
}

/* Every package, for the listing page. */
export const packageListSchema = (packages: Package[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Health packages at Diagnos Lab, Jamshedpur",
  numberOfItems: packages.length,
  itemListElement: packages.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: packageNode(p) })),
});

/* The tests a page shows, added to the one lab entity. */
export const labTestsSchema = (tests: Test[]) => ({
  "@context": "https://schema.org",
  ...ORG_REF,
  "@type": "DiagnosticLab",
  availableTest: tests.map((t) => ({ "@type": "MedicalTest", name: t.title, url: pageUrl(`/tests/${t.slug}/`), image: pageUrl(cardImagePath("tests", t.slug)) })),
});
