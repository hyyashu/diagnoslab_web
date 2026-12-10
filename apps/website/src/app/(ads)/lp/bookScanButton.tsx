"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import posthog from "posthog-js";
import { ArrowRight } from "lucide-react";
import { LP_PHONE_HREF, whatsappHref } from "@/lib/contact";

/* As in BookButton: the sheet's code loads on first hover/touch/focus and
   the sheet mounts only when opened, not once per card. */
const loadSheet = () => import("@/components/forms/contactSheet");
const ContactSheet = dynamic(loadSheet, { ssr: false });

type Props = {
  scan: string;
  /* Starts the lead's scan name: "Ultrasound: NT Scan". */
  prefix: string;
  /* Every scan on the page, for the pop-up's "Which scan?" select. */
  groups: { title: string; options: string[] }[];
};

/* "Book this scan" on a scan card: opens the booking pop-up (a bottom
   sheet on phones) with this scan chosen in its "Which scan?" select.
   The phone's back gesture closes the pop-up instead of leaving the page. */
export default function BookScanButton({ scan, prefix, groups }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    history.pushState({ dlSheet: true }, "");
    const onPop = () => setOpen(false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open]);

  /* Closing by button or Esc takes back the history entry added on open. */
  const close = useCallback(() => {
    if (history.state?.dlSheet) history.back();
    else setOpen(false);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
            posthog.capture("booking_sheet_opened");
          }
          setOpen(true);
        }}
        onPointerEnter={loadSheet}
        onTouchStart={loadSheet}
        onFocus={loadSheet}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dl-red/30 bg-white px-3.5 py-2 text-[13px] font-bold text-dl-red transition-colors hover:border-dl-red hover:bg-dl-red hover:text-white"
      >
        Book this scan
        <ArrowRight className="size-3.5" aria-hidden />
      </button>
      {open && (
        <ContactSheet
          isOpen
          onClose={close}
          topic="Book a test"
          item={{ name: scan }}
          choice={{
            label: "Which scan?",
            groups,
            extra: ["Not sure"],
            initial: scan,
            sourceKey: "radiology_name",
            prefix,
          }}
          phoneHref={LP_PHONE_HREF}
          whatsappHref={(chosen) =>
            whatsappHref(
              !chosen || chosen === "Not sure"
                ? `Hi Diagnos Lab, I need an ${prefix.toLowerCase()} but I'm not sure which scan. Can you help?`
                : `Hi Diagnos Lab, I want to book: ${chosen} (${prefix}). Please share the price and available slots.`,
            )
          }
        />
      )}
    </>
  );
}
