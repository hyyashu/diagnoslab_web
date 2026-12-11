import type { ComponentChildren } from "preact";
import { contactAttr } from "@/lib/contactSheet";

/* The Book button on a card. It has no script of its own: the page's one
   contact sheet opens for it (see lib/contactSheet), with the card's test
   or package shown in the sheet and sent with the lead. A plain button, so
   it works the same in static HTML and inside an island. */

/* What the card is booking; shown in the sheet and sent with the lead. */
type BookForm = {
  testName?: string;
  testPrice?: number;
  testOriginalPrice?: number;
  additionalSourceData?: Record<string, unknown>;
};

type BookButtonProps = {
  children: ComponentChildren;
  className?: string;
  form: BookForm;
};

export default function BookButton({ children, className, form }: BookButtonProps) {
  return (
    <button
      type="button"
      className={className}
      {...contactAttr({
        topic: "Book a test",
        item: form.testName
          ? { name: form.testName, price: form.testPrice, originalPrice: form.testOriginalPrice }
          : undefined,
        sourceData: form.additionalSourceData,
        event: "booking_sheet_opened",
      })}
    >
      {children}
    </button>
  );
}
