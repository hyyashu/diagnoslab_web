import { useState } from "preact/hooks";
import { ChevronDown, ListChecks, MessageCircle, MessageSquareText, PhoneCall, UserRound } from "lucide-preact";
import { FieldError, leadIntent, topicValue, useLeadForm } from "@/islands/useLeadForm";
import type { BookingItem } from "@/components/detail/detailParts";
import { WHATSAPP_HREF } from "@/lib/contact";

/* Test and package detail pages: DL.pen "Enquiry Form Card", an inline
   callback form (in the body on phones, in the sidebar on the test page's
   desktop). Sends the same lead as the contact sheet. Place it from an
   .astro file with client:visible: the phone copy is display:none on
   desktop (and the sidebar copy on phones), so the hidden one never loads
   its code. */
export default function EnquiryCard({
  item,
  name: shortName,
  kind,
  className = "",
  idPrefix,
}: {
  item: BookingItem;
  /* "CBC", "ND Plus": the name in "Questions about …?". */
  name: string;
  kind: "test" | "package";
  className?: string;
  /* Unique per copy on the page ("enquiry-body", "enquiry-aside"). Preact
     11 numbers useId from the same seed in every Astro island, so ids are
     given here instead. */
  idPrefix: string;
}) {
  const topics = [`Book this ${kind}`, "Home collection", "Reports", "Something else"];
  const [topic, setTopic] = useState(topics[0]);
  const [message, setMessage] = useState("");
  const { nameInput, phoneInput, nameError, phoneError, submitting, submitted, error, handleSubmit } = useLeadForm();

  const headingId = `${idPrefix}-heading`;
  const homeCollection = topic === "Home collection";
  const onSubmit = handleSubmit(() => ({
    source: {
      ...item.sourceData,
      contact_topic: topicValue(topic),
    },
    message: message.trim() || undefined,
    intent: leadIntent({ homeCollection, booking: true }),
  }));

  const box = "flex h-12 items-center gap-2.5 rounded-xl border border-dl-line bg-white px-3.5 focus-within:border-dl-red";
  const label = "text-[13px] font-semibold text-dl-ink";
  const input = "min-w-0 flex-1 bg-transparent text-[15px] text-dl-ink outline-none placeholder:text-dl-muted";

  return (
    <section aria-labelledby={headingId} className={`flex-col gap-4 rounded-[20px] border border-dl-line bg-white p-5 md:rounded-[24px] md:p-6 ${className}`}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-dl-red-soft text-dl-red">
          <MessageSquareText className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-0.5">
          <h2 id={headingId} className="font-display text-lg font-extrabold tracking-[-0.02em] text-dl-ink">
            Questions about {shortName}?
          </h2>
          <p className="text-[13px] text-dl-ink-2">Leave your number and we&apos;ll call you back.</p>
        </div>
      </div>

      {submitted ? (
        <p className="rounded-xl bg-dl-green/10 px-4 py-3 text-sm font-semibold text-dl-green" role="status">
          Thank you! Our team will call you back shortly.
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className={label}>
              Full name <span className="text-dl-red" aria-hidden="true">*</span>
            </span>
            <span className={box}>
              <UserRound className="size-[18px] shrink-0 text-dl-muted" aria-hidden="true" />
              <input {...nameInput} placeholder="Your name" className={input} />
            </span>
            <FieldError message={nameError} />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={label}>
              Mobile number <span className="text-dl-red" aria-hidden="true">*</span>
            </span>
            <span className={box}>
              <span className="text-[15px] font-semibold text-dl-ink">+91</span>
              <span className="h-[22px] w-px bg-dl-line" aria-hidden="true" />
              <input {...phoneInput} placeholder="98765 43210" className={input} />
            </span>
            <FieldError message={phoneError} />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={label}>
              What can we help with? <span className="text-dl-red" aria-hidden="true">*</span>
            </span>
            <span className={`${box} relative`}>
              <ListChecks className="size-[18px] shrink-0 text-dl-ink-2" aria-hidden="true" />
              <select
                value={topic}
                onChange={(e) => setTopic(e.currentTarget.value)}
                className={`${input} appearance-none pr-6`}
              >
                {topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 size-4 text-dl-ink-2" aria-hidden="true" />
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={label}>
              Message <span className="font-normal text-dl-muted">(optional)</span>
            </span>
            <textarea
              value={message}
              onInput={(e) => setMessage(e.currentTarget.value.slice(0, 500))}
              rows={3}
              placeholder="Anything we should know?"
              className="resize-none rounded-xl border border-dl-line px-3.5 py-3 text-[15px] text-dl-ink outline-none placeholder:text-dl-muted focus:border-dl-red"
            />
          </label>

          {error && (
            <p className="text-sm font-semibold text-dl-red" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-dl-ink text-base font-semibold text-white disabled:opacity-60"
          >
            {submitting ? "Sending…" : "Request callback"}
            {!submitting && <PhoneCall className="size-[18px]" aria-hidden="true" />}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[13px] text-dl-muted">
            Prefer chatting?
            <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-dl-green">
              <MessageCircle className="size-4" aria-hidden="true" />
              WhatsApp us
            </a>
          </p>
        </form>
      )}
    </section>
  );
}
