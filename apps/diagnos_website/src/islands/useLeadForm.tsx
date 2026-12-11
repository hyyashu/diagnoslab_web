import { useState } from "preact/hooks";
import type { TargetedEvent, TargetedSubmitEvent } from "preact";
import { withPosthog } from "@/scripts/analytics";
import { submitLeadForm, type LeadIntent } from "@/lib/api";
import { attribution, istLabel } from "@/lib/attribution";
import { THANK_YOU_PATH, markLeadSubmitted, saveEnhancedConversion } from "@/lib/leadConversion";
import { normalizePhone, sanitizeName, validateName, validatePhone } from "@/lib/leadValidation";

/* The one intent rule for every form: home collection asks for a visit;
   booking a specific test, package or scan sends no intent (as Book
   buttons always have); anything else is a general enquiry. */
export function leadIntent({ homeCollection = false, booking = false }): LeadIntent | undefined {
  if (homeCollection) return "book_home_collection";
  return booking ? undefined : "general_enquiry";
}

/* The booking chip reads "Book a test" in the sheet and "Book this
   package" on a detail page; the CRM gets one value for all of them. */
export const topicValue = (topic: string) => (/^Book /.test(topic) ? "Booking" : topic);

type Lead = {
  /* The form's own details, added to the attribution in `source`. */
  source: Record<string, unknown>;
  intent?: LeadIntent;
  /* Sent as the lead's own fields, not in `source`, so the lead message
     shows them on their own lines. */
  message?: string;
  email?: string;
};

/* State, validation and submission shared by every lead form. Each form
   keeps its own design: spread `nameInput` / `phoneInput` onto its inputs
   and render the errors where it likes. */
export function useLeadForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameInput = {
    type: "text",
    autoComplete: "name",
    value: name,
    onInput: (e: TargetedEvent<HTMLInputElement>) => {
      const v = sanitizeName(e.currentTarget.value);
      /* Preact doesn't redraw an input whose state didn't change, so a
         rejected character would stay on screen; put the clean value back. */
      if (e.currentTarget.value !== v) e.currentTarget.value = v;
      setName(v);
      if (nameError) setNameError(validateName(v));
    },
    onBlur: () => name && setNameError(validateName(name)),
  } as const;

  const phoneInput = {
    type: "tel",
    autoComplete: "tel-national",
    inputMode: "numeric",
    value: phone,
    onInput: (e: TargetedEvent<HTMLInputElement>) => {
      /* normalizePhone drops a +91 / 0 in front first, so the cut to 10
         digits only ever removes extra digits at the end. */
      const digits = normalizePhone(e.currentTarget.value).slice(0, 10);
      if (e.currentTarget.value !== digits) e.currentTarget.value = digits;
      setPhone(digits);
      if (phoneError) setPhoneError(validatePhone(digits));
    },
    onBlur: () => phone && setPhoneError(validatePhone(phone)),
  } as const;

  /* `build` runs after name and phone are checked. It can check the form's
     own fields and return null to stop; it returns the lead otherwise. */
  const handleSubmit =
    (build: () => Lead | null, onSuccess?: () => void) => async (e: TargetedSubmitEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);
      const nErr = validateName(name);
      const pErr = validatePhone(phone);
      setNameError(nErr);
      setPhoneError(pErr);
      const lead = build();
      if (nErr || pErr || !lead) return;

      setSubmitting(true);
      try {
        await submitLeadForm({
          name: name.trim(),
          phone: normalizePhone(phone),
          ...(lead.email && { email: lead.email }),
          ...(lead.message && { message: lead.message }),
          source: { ...attribution(), ...lead.source, submitted_at: istLabel() },
          ...(lead.intent && { lead_intent: lead.intent }),
        });
        const intentLabel = lead.intent ?? "booking";
        withPosthog((posthog) => {
          posthog.capture("lead_submitted", { lead_intent: intentLabel });
          posthog.logger.info("lead submission accepted", { lead_intent: intentLabel });
        });
        setName("");
        setPhone("");
        setSubmitted(true);
        onSuccess?.();
        /* The conversion is counted on the thank-you page (see
           lib/leadConversion). The form's own "Thank you" shows while it
           loads. */
        markLeadSubmitted();
        await saveEnhancedConversion(phone, lead.email);
        window.location.assign(THANK_YOU_PATH);
      } catch {
        withPosthog((posthog) => posthog.logger.error("lead submission failed"));
        setError("Something went wrong. Please try again.");
      } finally {
        setSubmitting(false);
      }
    };

  return { name, nameInput, phoneInput, nameError, phoneError, submitting, submitted, error, handleSubmit };
}

export function FieldError({ message }: { message?: string | null }) {
  return message ? <span className="text-xs text-dl-red">{message}</span> : null;
}
