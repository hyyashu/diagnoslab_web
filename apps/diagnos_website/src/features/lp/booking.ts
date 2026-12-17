import { LP_PHONE_HREF } from "@/lib/contact";
import type { ContactRequest } from "@/lib/contactSheet";
import { leadMeta } from "@/lib/leadMeta";
import type { LpOffer } from "./offers";

/* The booking pop-up on paid landing pages, with their own call number.
   The phone's back gesture closes it instead of leaving the page. */
const base = {
  topic: "Book a test",
  phoneHref: LP_PHONE_HREF,
  backCloses: true,
} satisfies ContactRequest;

export type ScanList = {
  /* Starts the lead's scan name: "Ultrasound: NT Scan". */
  prefix: string;
  /* Every scan on the page, for the pop-up's "Which scan?" select. */
  groups: { title: string; options: string[] }[];
};

/* Pages with a scan list: a "Which scan?" select, set to `scan` if given.
   The WhatsApp message follows the chosen scan. */
export const scanRequest = ({ prefix, groups }: ScanList, scan = ""): ContactRequest => ({
  ...base,
  item: { name: scan || prefix },
  choice: {
    label: "Which scan?",
    groups,
    extra: ["Not sure"],
    initial: scan,
    sourceKey: "radiology_name",
    prefix,
  },
  whatsapp: {
    text: `Hi Diagnos Lab, I need an ${prefix.toLowerCase()} but I'm not sure which scan. Can you help?`,
    chosen: `Hi Diagnos Lab, I want to book: {choice} (${prefix}). Please share the price and available slots.`,
  },
});

/* Pages for one test, package or scan show its name (and price, if the
   page has one). Home collection has no single item, so the pop-up opens
   on that topic. */
const offerRequest = (offer: LpOffer, name: string, whatsappText: string): ContactRequest => ({
  ...base,
  ...(offer.homeCollection
    ? { topic: "Home collection" }
    : {
        item: { name, price: offer.price, originalPrice: offer.originalPrice },
        sourceData: leadMeta(offer.booking ?? { kind: "scan", title: offer.topic }),
      }),
  whatsapp: { text: whatsappText },
});

/* The pop-up that opens by itself (see TimedPopup.astro). Its leads carry
   `opened_by`, so they can be told apart from the page's own form. */
export function timedRequest(offer: LpOffer, name: string, whatsappText: string, scans?: ScanList): ContactRequest {
  const request = scans ? scanRequest(scans) : offerRequest(offer, name, whatsappText);
  return {
    ...request,
    title: "Want us to call you?",
    sourceData: { ...request.sourceData, opened_by: "timed_popup" },
  };
}
