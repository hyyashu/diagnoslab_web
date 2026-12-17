/* The contact sheet (islands/ContactSheet.tsx) is mounted once per page.
   Any element with a data-contact attribute opens it when clicked: Book
   buttons on cards, the menu, "How it works", detail-page booking bars.
   Put the attribute on with contactAttr():

     <button {...contactAttr({ topic: "Home collection" })}>…</button>

   A click before the sheet's code has loaded is kept and opens it as soon
   as it is ready (see components/layout/ContactSheetMount.astro). */

export const contactTopics = ["Book a test", "Home collection", "Reports", "Radiology", "Something else"] as const;
export type ContactTopic = (typeof contactTopics)[number];

export type ContactRequest = {
  /* The heading. Default "Book" with an item, else "Contact us". */
  title?: string;
  /* The chip selected when the sheet opens. Default "Book a test". */
  topic?: ContactTopic;
  /* The test or package being booked, shown at the top of the sheet. */
  item?: { name: string; price?: number; originalPrice?: number };
  /* The card's lead metadata, sent with the lead. */
  sourceData?: Record<string, unknown>;
  /* A PostHog event to record on the click, e.g. "booking_sheet_opened". */
  event?: string;
  /* The Call now button's link, when the page has its own number (paid
     landing pages do). */
  phoneHref?: string;
  /* The WhatsApp button's message, in place of a plain chat link. It can
     follow the `choice`: once an option from its groups is picked,
     `chosen` is sent with {choice} replaced by it; otherwise `text`. */
  whatsapp?: { text: string; chosen?: string };
  /* An optional "Which scan?" select in place of the item box. */
  choice?: SheetChoice;
  /* The phone's back gesture closes the sheet instead of leaving the page. */
  backCloses?: boolean;
};

/* The sheet's optional "Which scan?" select, set to `initial`. The chosen
   option goes in the lead's source under `sourceKey`, after `prefix`
   ("Ultrasound: NT Scan"). */
export type SheetChoice = {
  label: string;
  groups: { title: string; options: string[] }[];
  /* Options after the groups, e.g. "Not sure". */
  extra?: string[];
  initial: string;
  sourceKey: string;
  prefix?: string;
};

export const CONTACT_EVENT = "dl:contact";

export const contactAttr = (request: ContactRequest = {}) => ({
  "data-contact": JSON.stringify(request),
});

declare global {
  interface Window {
    /* A request made before the sheet was ready; the sheet takes it. */
    __dlContact?: ContactRequest | null;
  }
  interface WindowEventMap {
    [CONTACT_EVENT]: CustomEvent<ContactRequest>;
  }
}

/* Opens the sheet from code (e.g. a form's own "Contact us" link). */
export function openContactSheet(request: ContactRequest = {}) {
  window.__dlContact = request;
  window.dispatchEvent(new CustomEvent(CONTACT_EVENT, { detail: request }));
}
