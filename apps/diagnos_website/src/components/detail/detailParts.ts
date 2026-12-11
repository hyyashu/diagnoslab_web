import type { AstroComponent } from "@lucide/astro";
import type { Package, Test } from "@/lib/catalog";
import { leadMeta } from "@/lib/leadMeta";

/* DL.pen "Test Details" / "Package Details": the data, types and class
   names the test and package detail pages share. The blocks themselves are
   the .astro files beside this one (DetailLayout, TitleCard, BookingAside,
   …); the inline enquiry form is islands/EnquiryCard.tsx.
   Desktop is a content column beside a sticky booking card; phones stack
   the same cards with a price card up top and a sticky booking bar. */

export type BookingItem = {
  name: string;
  price: number;
  originalPrice: number;
  /* The lead metadata the package cards send. */
  sourceData: Record<string, unknown>;
};

/* What the Book and Enquire forms on a detail page get about the item. */
export function bookingItem(
  item: ({ kind: "test" } & Test) | ({ kind: "package" } & Package),
): BookingItem {
  return {
    name: item.title,
    price: item.price,
    originalPrice: item.originalPrice,
    sourceData: leadMeta(item),
  };
}

/* `icon` is a @lucide/astro icon. */
export type DetailFact = { icon: AstroComponent; label: string; value: string };
export type PrepStep = { title: string; text: string };

export const detailCard =
  "flex flex-col gap-4 rounded-[20px] border border-dl-line bg-white p-5 md:gap-5 md:rounded-[24px] md:p-8";
export const detailCardTitle =
  "font-display text-lg font-extrabold tracking-[-0.02em] text-dl-ink md:text-[22px] md:tracking-[-0.025em]";
